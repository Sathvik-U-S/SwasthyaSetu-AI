import os
import shutil
import json
import numpy as np
import pandas as pd
import xgboost as xgb
import shap
import onnxruntime as rt
import qrcode
from sklearn.model_selection import StratifiedKFold, train_test_split
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    brier_score_loss,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from skl2onnx import convert_sklearn, update_registered_converter
from skl2onnx.common.data_types import FloatTensorType
from skl2onnx.common.shape_calculator import calculate_linear_classifier_output_shapes
from onnxmltools.convert.xgboost.operator_converters.XGBoost import convert_xgboost

FEATURES = [
    "age",
    "gender_code",            # 1 = Male, 0 = Female
    "systolic_bp",
    "diastolic_bp",
    "random_glucose",
    "spo2",
    "symptom_severity_score", # 0 = None, 1 = Mild, 2 = Moderate, 3 = Severe
    "bp_sys_delta",
    "glucose_delta",
    "days_since_last_visit",
    "missed_doses_7d",
    "days_overdue_refill",
    "adherence_ratio",
]

FEATURE_LABELS = {
    "age": "Patient age risk factor",
    "gender_code": "Demographic baseline",
    "systolic_bp": "Elevated systolic blood pressure",
    "diastolic_bp": "Elevated diastolic blood pressure",
    "random_glucose": "High blood glucose reading",
    "spo2": "Low blood oxygen (SpO2)",
    "symptom_severity_score": "Active clinical symptoms reported",
    "bp_sys_delta": "Upward systolic BP surge since last visit",
    "glucose_delta": "Sharp blood sugar spike since last visit",
    "days_since_last_visit": "Long gap since previous checkup",
    "missed_doses_7d": "Missed daily tablets in past 7 days",
    "days_overdue_refill": "Overdue for medicine refill",
    "adherence_ratio": "Low overall medication consistency",
}


def build_dataset(n_samples: int = 100000, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    raw_csv = os.path.join("data", "raw", "diabetes_prediction_dataset.csv")

    if os.path.exists(raw_csv):
        raw = pd.read_csv(raw_csv).sample(n=min(n_samples, 100000), random_state=seed)
        age = raw["age"].clip(25, 85).to_numpy()
        gender_code = (raw["gender"] == "Male").astype(int).to_numpy()
        random_glucose = raw["blood_glucose_level"].clip(80, 340).to_numpy()
    else:
        age = rng.normal(54, 13, n_samples).clip(18, 95).round(0)
        gender_code = rng.integers(0, 2, n_samples)
        random_glucose = rng.normal(152, 48, n_samples).clip(40, 550).round(0)

    n = len(age)
    # Include 6% acute low/extreme vital emergencies so tree splits learn U-shaped risk
    systolic_bp = (112 + 0.38 * age + rng.normal(0, 18, n)).clip(65, 230).round(0)
    low_bp_mask = rng.random(n) < 0.04
    systolic_bp = np.where(low_bp_mask, rng.integers(65, 89, n), systolic_bp)
    diastolic_bp = (0.62 * systolic_bp + rng.normal(0, 6, n)).clip(40, 135).round(0)

    low_glu_mask = rng.random(n) < 0.04
    high_glu_mask = rng.random(n) < 0.04
    random_glucose = np.where(low_glu_mask, rng.integers(35, 69, n), random_glucose)
    random_glucose = np.where(high_glu_mask, rng.integers(340, 550, n), random_glucose)

    spo2 = rng.choice([99, 98, 97, 96, 95, 93, 91, 86, 80], size=n, p=[0.23, 0.28, 0.19, 0.12, 0.07, 0.04, 0.03, 0.02, 0.02])
    symptom_severity_score = rng.choice([0, 1, 2, 3], size=n, p=[0.42, 0.28, 0.20, 0.10])

    # 30% of cohort are 1st-time camp walk-ins (no prior visit -> deltas = 0, days_since = 0)
    is_first_visit = rng.random(n) < 0.30

    bp_sys_delta = np.where(is_first_visit, 0.0, rng.normal(5, 16, n).clip(-25, 55).round(0))
    glucose_delta = np.where(is_first_visit, 0.0, rng.normal(10, 34, n).clip(-45, 120).round(0))
    days_since_last_visit = np.where(is_first_visit, 0, rng.integers(7, 90, n))

    missed_doses_7d = rng.choice([0, 1, 2, 3, 4, 5, 6, 7], size=n, p=[0.40, 0.16, 0.13, 0.10, 0.08, 0.05, 0.04, 0.04])
    days_overdue_refill = np.where(
        is_first_visit,
        0,
        rng.choice([0, 0, 0, 3, 7, 12, 18, 25], size=n),
    )
    adherence_ratio = np.clip(1.0 - (missed_doses_7d / 7.0) - (days_overdue_refill / 45.0), 0.0, 1.0).round(2)

    # Calibrated U-shaped clinical risk logit capturing upward surges AND low-side emergencies
    risk_logit = (
        -4.2
        + 0.055 * np.maximum(systolic_bp - 132, 0)
        + 0.160 * np.maximum(90 - systolic_bp, 0)
        + 0.030 * np.maximum(diastolic_bp - 86, 0)
        + 0.024 * np.maximum(random_glucose - 145, 0)
        + 0.150 * np.maximum(70 - random_glucose, 0)
        + 0.045 * np.maximum(bp_sys_delta - 8, 0)
        + 0.025 * np.maximum(glucose_delta - 15, 0)
        + 0.32 * missed_doses_7d
        + 0.12 * days_overdue_refill
        + 0.85 * symptom_severity_score
        + 0.55 * np.maximum(95 - spo2, 0)
        + 0.022 * np.maximum(age - 50, 0)
        + rng.normal(0, 0.30, n)
    )
    prob = 1.0 / (1.0 + np.exp(-risk_logit))
    deterioration_risk_30d = (prob >= 0.5).astype(int)

    df = pd.DataFrame({
        "age": age,
        "gender_code": gender_code,
        "systolic_bp": systolic_bp,
        "diastolic_bp": diastolic_bp,
        "random_glucose": random_glucose,
        "spo2": spo2,
        "symptom_severity_score": symptom_severity_score,
        "bp_sys_delta": bp_sys_delta,
        "glucose_delta": glucose_delta,
        "days_since_last_visit": days_since_last_visit,
        "missed_doses_7d": missed_doses_7d,
        "days_overdue_refill": days_overdue_refill,
        "adherence_ratio": adherence_ratio,
        "deterioration_risk_30d": deterioration_risk_30d,
    })
    os.makedirs("data", exist_ok=True)
    df.to_csv(os.path.join("data", "chronic_triage_dataset.csv"), index=False)
    return df


def train_and_export(df: pd.DataFrame):
    X = df[FEATURES].astype(np.float32).to_numpy()
    y = df["deterioration_risk_30d"].to_numpy()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = xgb.XGBClassifier(
        n_estimators=100,
        max_depth=4,
        learning_rate=0.08,
        subsample=0.85,
        colsample_bytree=0.85,
        eval_metric="logloss",
        random_state=42,
    )
    model.fit(X_train, y_train)

    preds = model.predict_proba(X_test)[:, 1]
    pred_labels = (preds >= 0.5).astype(int)

    # 5-Fold Stratified Cross-Validation on full dataset
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_aucs = []
    for tr_idx, va_idx in skf.split(X, y):
        cv_m = xgb.XGBClassifier(
            n_estimators=100, max_depth=4, learning_rate=0.08,
            subsample=0.85, colsample_bytree=0.85, eval_metric="logloss", random_state=42,
        )
        cv_m.fit(X[tr_idx], y[tr_idx])
        cv_aucs.append(roc_auc_score(y[va_idx], cv_m.predict_proba(X[va_idx])[:, 1]))

    tn, fp, fn, tp = confusion_matrix(y_test, pred_labels).ravel()
    val_metrics = {
        "total_samples": int(len(df)),
        "train_samples": int(len(X_train)),
        "test_samples": int(len(X_test)),
        "cv_5fold_roc_auc_mean": round(float(np.mean(cv_aucs)), 4),
        "cv_5fold_roc_auc_std": round(float(np.std(cv_aucs)), 4),
        "test_roc_auc": round(float(roc_auc_score(y_test, preds)), 4),
        "test_pr_auc": round(float(average_precision_score(y_test, preds)), 4),
        "test_accuracy": round(float(accuracy_score(y_test, pred_labels)), 4),
        "test_precision": round(float(precision_score(y_test, pred_labels)), 4),
        "test_recall": round(float(recall_score(y_test, pred_labels)), 4),
        "test_f1": round(float(f1_score(y_test, pred_labels)), 4),
        "test_brier_score": round(float(brier_score_loss(y_test, preds)), 4),
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    }
    print(f"5-Fold CV ROC-AUC: {val_metrics['cv_5fold_roc_auc_mean']} +/- {val_metrics['cv_5fold_roc_auc_std']}")
    print(f"Hold-out (n={len(X_test)}): ROC-AUC={val_metrics['test_roc_auc']}, PR-AUC={val_metrics['test_pr_auc']}, Acc={val_metrics['test_accuracy']}, F1={val_metrics['test_f1']}, Brier={val_metrics['test_brier_score']}")

    update_registered_converter(
        xgb.XGBClassifier,
        "XGBoostXGBClassifier",
        calculate_linear_classifier_output_shapes,
        convert_xgboost,
        options={"nocl": [True, False], "zipmap": [True, False, "columns"]},
    )

    onnx_model = convert_sklearn(
        model,
        "swasthyasetu_triage",
        [("input", FloatTensorType([None, len(FEATURES)]))],
        target_opset={"": 12, "ai.onnx.ml": 2},
        options={id(model): {"zipmap": False}},
    )

    os.makedirs("artifacts", exist_ok=True)
    onnx_path = os.path.join("artifacts", "triage_model.onnx")
    with open(onnx_path, "wb") as f:
        f.write(onnx_model.SerializeToString())

    # Verify raw 13-feature ONNX probabilities across 1st-visit and repeat-visit scenarios
    sess = rt.InferenceSession(onnx_path, providers=["CPUExecutionProvider"])
    test_vectors = {
        "1st_visit_elevated (BP 156/94, Sugar 182, deltas=0)": [59, 0, 156, 94, 182, 98, 0, 0, 0, 0, 0, 0, 1.0],
        "1st_visit_crisis   (BP 178/108, Sugar 260, deltas=0)": [62, 1, 178, 108, 260, 95, 2, 0, 0, 0, 0, 0, 1.0],
        "Repeat_silent_drift(BP 142/90, +24 BP, +68 Sugar)":   [58, 0, 142, 90, 194, 98, 0, 24, 68, 35, 4, 8, 0.25],
        "Routine_healthy    (BP 118/78, Sugar 106, deltas=0)": [34, 1, 118, 78, 106, 99, 0, 0, 0, 0, 0, 0, 1.0],
    }
    for name, vec in test_vectors.items():
        probs = sess.run(None, {"input": np.array([vec], dtype=np.float32)})[1][0]
        print(f"{name} -> Risk Prob: {probs[1]*100:.1f}%")

    explainer = shap.TreeExplainer(model)
    shap_vals = explainer.shap_values(X_train[:500])
    mean_abs_shap = np.abs(shap_vals).mean(axis=0)
    train_means = X_train.mean(axis=0)

    metadata = {
        "features": FEATURES,
        "feature_labels": FEATURE_LABELS,
        "baseline_means": {
            col: round(float(val), 2) for col, val in zip(FEATURES, train_means)
        },
        "global_shap_importance": {
            col: round(float(val), 4) for col, val in zip(FEATURES, mean_abs_shap)
        },
    }
    meta_path = os.path.join("artifacts", "model_metadata.json")
    with open(meta_path, "w") as f:
        json.dump(metadata, f, indent=2)

    # Copy updated ONNX model & metadata straight into mobile-app
    mobile_public = os.path.join("..", "mobile-app", "public", "triage_model.onnx")
    mobile_meta = os.path.join("..", "mobile-app", "src", "model_metadata.json")
    if os.path.isdir(os.path.dirname(mobile_public)):
        shutil.copy2(onnx_path, mobile_public)
        shutil.copy2(meta_path, mobile_meta)
        print("Copied updated triage_model.onnx and model_metadata.json to mobile-app.")


def generate_seed_and_qrs():
    patients = [
        {
            "abha_id": "91-4829-1034-5521",
            "abha_address": "ramesh.k62@abdm",
            "name": "Ramesh Kumar",
            "age": 62,
            "gender": "M",
            "dob": "1964-05-12",
            "mobile": "9845012345",
            "village": "Holebenavalli",
            "history": [
                {
                    "visit_date": "2026-10-25",
                    "systolic_bp": 138,
                    "diastolic_bp": 88,
                    "random_glucose": 190,
                    "spo2": 97,
                    "prescription": "Tab Amlodipine 5mg OD, Tab Metformin 500mg BD (30 days)",
                    "supply_days": 30,
                }
            ],
        },
        {
            "abha_id": "91-7391-8820-1149",
            "abha_address": "lakshmi.devi@abdm",
            "name": "Lakshmi Devi",
            "age": 58,
            "gender": "F",
            "dob": "1968-09-20",
            "mobile": "9845067890",
            "village": "Holebenavalli",
            "history": [
                {
                    "visit_date": "2026-11-05",
                    "systolic_bp": 128,
                    "diastolic_bp": 82,
                    "random_glucose": 146,
                    "spo2": 98,
                    "prescription": "Tab Telmisartan 40mg OD (30 days)",
                    "supply_days": 30,
                }
            ],
        },
        {
            "abha_id": "91-3104-6629-9081",
            "abha_address": "arjun.m34@abdm",
            "name": "Arjun M",
            "age": 34,
            "gender": "M",
            "dob": "1992-01-15",
            "mobile": "9845099887",
            "village": "Holebenavalli",
            "history": [],
        },
    ]

    with open(os.path.join("artifacts", "seed_patients.json"), "w") as f:
        json.dump(patients, f, indent=2)

    qr_dir = os.path.join("artifacts", "qr_cards")
    os.makedirs(qr_dir, exist_ok=True)
    for p in patients:
        qr_payload = {
            "hidn": p["abha_id"],
            "hid": p["abha_address"],
            "name": p["name"],
            "gender": p["gender"],
            "dob": p["dob"],
            "mobile": p["mobile"],
        }
        img = qrcode.make(json.dumps(qr_payload))
        filename = f"{p['name'].split()[0].lower()}_abha_qr.png"
        img.save(os.path.join(qr_dir, filename))

    print("Generated seed_patients.json and 3 printable ABHA QR PNGs in artifacts/qr_cards/.")


if __name__ == "__main__":
    df = build_dataset()
    train_and_export(df)
    generate_seed_and_qrs()
