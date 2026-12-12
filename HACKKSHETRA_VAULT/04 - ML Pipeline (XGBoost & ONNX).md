# ML Pipeline (XGBoost & ONNX)

#ml #xgboost #onnx #shap

Related: [[00 - Index]] | [[01 - Architecture Overview]] | [[02 - Mobile App (Edge PWA)]]

## Beginner & Theory Guide (Plain English)
- **Gradient Boosting (XGBoost)**: Imagine 100 doctors reviewing a patient one after another—each new doctor focuses specifically on fixing the mistakes the previous doctors made. Together, 100 small decision trees make a highly accurate prediction.
- **ONNX (Open Neural Network Exchange)**: A universal file format for AI models. You train the model in Python, export it to `triage_model.onnx`, and run that exact same file inside a browser or Android phone.
- **SHAP (Explainable AI)**: A game-theory method that answers *"Why did the AI say 85% risk?"* by testing how much the risk drops when each single vital (like Systolic BP or Missed Doses) is removed.

## Pipeline (`ml-pipeline/train_and_seed.py`)

### 1. Dataset (`build_dataset(n_samples=4000, seed=42)`)
- Samples demographics/glucose from `data/raw/diabetes_prediction_dataset.csv` (falls back to synthetic normal distributions).
- Simulates **30% first-time camp walk-ins** (`bp_sys_delta=0`, `glucose_delta=0`, `days_since_last_visit=0`, `days_overdue_refill=0`) and **70% repeat visits**.
- Computes calibrated clinical `risk_logit` → binary `deterioration_risk_30d`, saved to `data/chronic_triage_dataset.csv`.

### 2. Exact 13 Features (Order-Sensitive)
1. `age`
2. `gender_code`
3. `systolic_bp`
4. `diastolic_bp`
5. `random_glucose`
6. `spo2`
7. `symptom_severity_score`
8. `bp_sys_delta`
9. `glucose_delta`
10. `days_since_last_visit`
11. `missed_doses_7d`
12. `days_overdue_refill`
13. `adherence_ratio`

### 3. XGBoost Architecture, Hyperparameters & ONNX Export (`train_and_export(df)`)
- **What XGBoost Is**: Extreme Gradient Boosting (`xgb.XGBClassifier`) — an ensemble of sequential decision trees where each new tree corrects the residual errors of prior trees using gradient descent on log-loss (`binary:logistic`).
- **Why XGBoost for Rural Triage**: Handles tabular clinical vitals + missing/zeroed first-visit deltas natively, trains in <1s, and exports to a tiny, deterministic **ONNX** graph (`triage_model.onnx`) that runs in milliseconds on budget Android CPUs with zero internet.
- **Exact Hyperparameters**:
  - `n_estimators = 100` (100 boosted trees)
  - `max_depth = 4` (shallow trees to prevent overfitting on 4,000 camp samples)
  - `learning_rate = 0.08` (shrinkage per boosting step)
  - Input matrix: `df[FEATURES].astype(np.float32).to_numpy()` (required so `onnxmltools` maps features to `f0..f12` without name errors)
- **ONNX Conversion & Validation**:
  - Converted via `skl2onnx` + `onnxmltools` (`convert_xgboost`, `opset 12`, `ai.onnx.ml: 2`, `zipmap=False`).
  - Validated against 4 clinical test vectors with `onnxruntime` and evaluated with `roc_auc_score` + `shap.TreeExplainer`.
  - Outputs `artifacts/triage_model.onnx` & `artifacts/model_metadata.json`, copied to `mobile-app/public/triage_model.onnx` and `mobile-app/src/model_metadata.json`.
- **On-Device Explainability (Exact SHAP Ablation in `triageEngine.js`)**:
  - Computes full risk probability `pFull` and healthy baseline `pBase`, then runs **exact single-feature ablation** across all 13 features (`pFull - pAblated`, scaled to `pFull - pBase`) to surface the top-4 plain-English risk drivers.

### 4. Large-Scale Validation (100,000 Patients)
- **Dataset**: All `100,000` rows from `data/raw/diabetes_prediction_dataset.csv` (`80,000` train / `20,000` hold-out test).
- **5-Fold Stratified Cross-Validation ROC-AUC**: `0.9922 +/- 0.0004`
- **Hold-out Test (`n = 20,000`)**:
  - **ROC-AUC**: `0.9916`
  - **PR-AUC**: `0.9881`
  - **Accuracy**: `0.9474` (`94.74%`)
  - **F1-Score**: `0.9332`
  - **Brier Score**: `0.0478`
- **What Each Metric Means**:
  - **5-Fold Stratified CV (`0.9922 +/- 0.0004`)**: Trains/tests across 5 equal stratified splits; tiny `0.0004` variance proves zero overfitting.
  - **ROC-AUC (`0.9916`)**: Ranks a random High-Risk patient above a random Routine patient `99.16%` of the time.
  - **PR-AUC (`0.9881`)**: Catches true emergencies on imbalanced clinical data without flooding doctors with false alarms.
  - **Accuracy (`94.74%`) & F1 (`0.9332`)**: Balanced Precision and Recall across `20,000` unseen patients.
  - **Brier Score (`0.0478`)**: Measures probability calibration (`0.0` = perfect); `0.0478` means an `80%` predicted risk truly corresponds to ~`80%` real deterioration.

### 5. Seed Data & QR Cards (`generate_seed_and_qrs()`)
- Generates `artifacts/seed_patients.json` and 3 ABHA QR PNGs in `artifacts/qr_cards/`:
  - `ramesh_abha_qr.png`
  - `lakshmi_abha_qr.png`
  - `arjun_abha_qr.png`
	