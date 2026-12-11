---
name: onnx-triage-pipeline
description: Retrain, validate, and export the 13-feature XGBoost triage model to ONNX for the mobile-app PWA.
---

# ONNX Triage Pipeline Skill

Use this skill when modifying features, retraining the 30-day deterioration risk model, or updating seed patients/QR cards.

## Steps
1. Edit `ml-pipeline/train_and_seed.py`.
2. Ensure `FEATURES` has the exact 13 features in order and `model.fit()` receives `np.float32` numpy arrays (not a DataFrame).
3. Run `python ml-pipeline/train_and_seed.py` from the workspace root (or `ml-pipeline/`).
4. Verify `artifacts/triage_model.onnx`, `artifacts/model_metadata.json`, `mobile-app/public/triage_model.onnx`, and `mobile-app/src/model_metadata.json` are updated.
5. Verify `mobile-app/src/ml/triageEngine.js` matches the 13-feature tensor shape `[1, 13]`, ablation logic, `validateVitals()` physiological bounds, and clinical safety guardrails.
