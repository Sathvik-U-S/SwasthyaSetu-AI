# ML Pipeline (XGBoost & ONNX)

#ml #xgboost #onnx #shap

Related: [[00 - Index]] | [[01 - Architecture Overview]] | [[02 - Mobile App (Edge PWA)]]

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

### 3. Training & ONNX Export (`train_and_export(df)`)
- Trains `xgb.XGBClassifier(n_estimators=100, max_depth=4, learning_rate=0.08)` on `df[FEATURES].astype(np.float32).to_numpy()`.
- Converts to ONNX (`opset 12`, `ai.onnx.ml: 2`, `zipmap=False`) via `skl2onnx` + `onnxmltools` (`convert_xgboost`).
- Validates 4 clinical test vectors with `onnxruntime` and computes global SHAP importances via `shap.TreeExplainer`.
- Outputs `artifacts/triage_model.onnx` & `artifacts/model_metadata.json`, and copies both to `mobile-app/public/triage_model.onnx` and `mobile-app/src/model_metadata.json`.

### 4. Seed Data & QR Cards (`generate_seed_and_qrs()`)
- Generates `artifacts/seed_patients.json` and 3 ABHA QR PNGs in `artifacts/qr_cards/`:
  - `ramesh_abha_qr.png`
  - `lakshmi_abha_qr.png`
  - `arjun_abha_qr.png`
