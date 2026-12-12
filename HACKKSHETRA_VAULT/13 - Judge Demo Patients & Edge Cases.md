# Judge Demo Patients & Edge Cases

#demo #testing #outliers #judge-guide

Related: [[00 - Index]] | [[11 - Triage Engine Stress Test & Safety Guardrails]]

## 7 Demo Patients (In `1. Kavitha Intake` Presets)

| #   | Patient Name        | Vitals                                              | Expected Risk          | Edge Case Demonstrated                          |
| :-- | :------------------ | :-------------------------------------------------- | :--------------------- | :---------------------------------------------- |
| 1   | **Swaroop (62y)**   | BP `188/112`, Sugar `265`, SpO2 `95%`, Missed `5/7` | **HIGH** (`>= 0.85`)   | Acute Hypertensive Crisis + High Sugar          |
| 2   | **Shishir (58y)**   | BP `152/94`, Sugar `194`, SpO2 `98%`, Missed `4/7`  | **MODERATE / HIGH**    | Silent Drift (asymptomatic upward trend)        |
| 3   | **Pannaga (54y)**   | BP `112/72`, Sugar `52`, SpO2 `97%`, Symp `3`       | **HIGH** (`>= 0.90`)   | Severe Hypoglycemia (`< 70 mg/dL` safety floor) |
| 4   | **Chinmai (65y)**   | BP `138/86`, Sugar `145`, SpO2 `86%`, Symp `3`      | **HIGH** (`>= 0.92`)   | Critical Hypoxia (`<= 90%` SpO2 safety floor)   |
| 5   | **Ashwin (48y)**    | BP `82/54`, Sugar `108`, SpO2 `95%`, Symp `3`       | **HIGH** (`>= 0.88`)   | Hypotensive Shock (`< 90 mmHg` safety floor)    |
| 6   | **Dheemanth (45y)** | BP `148/92`, Sugar `168`, SpO2 `98%`, Missed `3/7`  | **MODERATE**           | Moderate Adherence Gap                          |
| 7   | **Abhiram (34y)**   | BP `118/76`, Sugar `102`, SpO2 `99%`, Missed `0/7`  | **ROUTINE** (`< 0.15`) | Healthy Visit 1 Baseline                        |

## Impossible Input Demo (Live Validation)
- Enter **BP `1000/80`** or **SpO2 `150%`** or **Dia `140` > Sys `110`** → `kavithaIntake.jsx` blocks submission and displays the red `intakeError` banner.
