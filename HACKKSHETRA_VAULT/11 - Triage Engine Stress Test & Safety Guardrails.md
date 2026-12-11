# Triage Engine Stress Test & Safety Guardrails

#ml #xgboost #onnx #validation #safety

Related: [[00 - Index]] | [[04 - ML Pipeline (XGBoost & ONNX)]] | [[02 - Mobile App (Edge PWA)]]

## 1. Why Pure Tree Models Fail on Extreme / Out-of-Range Vitals
- **Tree Saturation**: Decision trees (like XGBoost) split data using thresholds learned from training ranges. If the model was only trained on `systolic_bp` in `[95, 210]` and `random_glucose` in `[80, 340]`, any input below the lowest split (e.g., `38 mg/dL` hypoglycemia or `68/42` hypotensive shock) falls into the "lowest/safest" leaf and scores `~0.007 (ROUTINE)`.
- **Upward-Only Risk Bias**: The original `risk_logit` only penalized high BP and high glucose, completely ignoring fatal **low-side** emergencies (hypoglycemia, hypotension, severe hypoxia).
- **No Plausibility Bounds**: Impossible inputs like `SpO2 = 150%`, `BP = 90/140 (Diastolic >= Systolic)`, or `Age = 150` were accepted silently.

---

## 2. Stress-Test Results (Before vs. After)

| Clinical Test Case                                   | Before (Old ONNX)           | After (U-Shaped XGBoost ONNX)  | After (+ Safety Guardrails in `triageEngine.js`) |
| :--------------------------------------------------- | :-------------------------- | :----------------------------- | :----------------------------------------------- |
| Healthy Baseline (`40y, 118/76, 105, 98%`)           | `0.0024 (ROUTINE)`          | `0.0137 (ROUTINE)`             | `0.0137 (ROUTINE)`                               |
| Silent Drift (`58y, 148/92, 185, +18BP, +40G`)       | `0.7668 (HIGH)`             | `0.7728 (HIGH)`                | `0.7728 (HIGH)`                                  |
| Severe Hypoglycemia (`38 mg/dL`)                     | `0.0069 (ROUTINE)`          | `0.6921 (HIGH)`                | `>= 0.900 (HIGH)`                                |
| Hypotensive Shock (`68/42 mmHg`)                     | `0.0077 (ROUTINE)`          | `0.5978 (MODERATE)`            | `>= 0.880 (HIGH)`                                |
| Critical Hypoxia (`78% SpO2`)                        | `0.0299 (ROUTINE)`          | `0.8767 (HIGH)`                | `>= 0.920 (HIGH)`                                |
| Extreme Hyperglycemia (`950 mg/dL`)                  | `0.3875 (MODERATE)`         | `0.9257 (HIGH)`                | `>= 0.926 (HIGH)`                                |
| Acute HTN Crisis (`195/115 mmHg`)                    | `0.7504 (HIGH)`             | `0.6335 (MODERATE)`            | `>= 0.850 (HIGH)`                                |
| Impossible Inputs (`SpO2 150%`, `90/140`, `Age 150`) | `0.0024 - 0.0096 (ROUTINE)` | Rejected by `validateVitals()` | Throws `Invalid clinical input`                  |

---

## 3. Two-Layer Fix Implemented

### Layer 1: U-Shaped Retrained XGBoost (`ml-pipeline/train_and_seed.py`)
- Added `4%` low-BP emergencies (`65-88 mmHg`), `4%` hypoglycemia (`35-68 mg/dL`), `4%` severe hyperglycemia (`340-550 mg/dL`), and hypoxia (`80-86% SpO2`) to training data.
- Updated `risk_logit` to penalize both upward surges and low-side emergencies (`0.160 * max(90 - systolic_bp, 0)`, `0.150 * max(70 - random_glucose, 0)`, `0.55 * max(95 - spo2, 0)`).
- Validation **ROC-AUC: `0.9843`**.

### Layer 2: Physiological Bounds & Clinical Safety Floor (`mobile-app/src/ml/triageEngine.js`)
- **`validateVitals(features)`** enforces realistic human ranges:
  - `age`: `1 - 120` yrs
  - `systolic_bp`: `40 - 300` mmHg
  - `diastolic_bp`: `20 - 200` mmHg (and strictly `< systolic_bp`)
  - `random_glucose`: `20 - 1000` mg/dL
  - `spo2`: `40 - 100` %
  - `symptom_severity_score`: `0 - 3`, `missed_doses_7d`: `0 - 7`, `days_overdue_refill`: `0 - 365`
- **Deterministic Clinical Safety Guardrails**: Guarantees `HIGH` risk for `<70 mg/dL` hypoglycemia, `<90 mmHg` shock, `<=90%` hypoxia, `>=400 mg/dL` hyperglycemic crisis, and `>=180/120 mmHg` hypertensive crisis.

---

## 4. Complete Per-Feature Outlier & Bound Matrix (Frontend + Backend)

Every parameter is validated at **three** layers: `kavithaIntake.jsx` (blocks UI submit + displays error banner), `triageEngine.js` (`validateVitals()`), and `backend/schemas.py` (Pydantic `Field` + `@model_validator` returning HTTP `422` on `/api/sync` and `/api/asha/tasks/{id}/checkin`).

| Feature / Parameter | Hard Rejection Bounds (Impossible) | Clinical Emergency Floor (Valid but Critical -> `HIGH`) |
| :--- | :--- | :--- |
| `age` | `< 1` or `> 120` years | Included in XGBoost (`age > 50` risk slope) |
| `gender` | Mapped to `0` (F) or `1` (M) | Baseline demographic feature |
| `systolic_bp` | `< 40` or `> 300` mmHg (e.g. `1000` rejected) | `< 90` mmHg (Shock >= `0.88`) or `>= 180` mmHg (Crisis >= `0.85`) |
| `diastolic_bp` | `< 20` or `> 200` mmHg, or `>= systolic_bp` | `>= 120` mmHg (Crisis >= `0.85`) |
| `random_glucose` | `< 20` or `> 1000` mg/dL | `< 70` mg/dL (Hypoglycemia >= `0.90`) or `>= 400` mg/dL (Crisis >= `0.90`) |
| `spo2` | `< 40` or `> 100` % (e.g. `150%` rejected) | `<= 90%` (Critical hypoxia >= `0.92`) |
| `symptom_severity_score` | `< 0` or `> 3` | Weighted directly in XGBoost (`+0.85` per level) |
| `missed_doses_7d` | `< 0` or `> 7` days | Weighted in XGBoost + reduces `adherence_ratio` |
| `days_overdue_refill` | `< 0` or `> 365` days | Weighted in XGBoost + reduces `adherence_ratio` |
| `adherence_ratio` | Clamped `[0.0, 1.0]` | Computed deterministically from `missed_doses_7d` & `days_overdue_refill` |
| `bp_sys_delta` / `glucose_delta` | Computed from prior visit (`0` for walk-ins) | Captures silent upward drift across visits |
| `days_since_last_visit` | `>= 0` (`0` for walk-ins) | Context for longitudinal drift |

