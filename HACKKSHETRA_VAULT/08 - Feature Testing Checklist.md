# Feature Testing Checklist

#testing #checklist #qa

Related: [[00 - Index]] | [[02 - Mobile App (Edge PWA)]] | [[03 - Backend (FastAPI & FHIR)]]

---

## 0. Environment Startup & Role Gate Parity

| ID      | Check                 | Command / Action                                                                   | Expected Result                                                                                         | Web `:5176` | Android APK |
| :------ | :-------------------- | :--------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------ | :---------- | :---------- |
| ENV-01  | FastAPI Cloud Backend | `cd backend; uvicorn main:app --host 0.0.0.0 --port 8000`                          | `GET /api/health` returns `{"status":"online"}` and `/docs` loads Swagger UI                            | `[PASS]`    | `[PASS]`    |
| ENV-02  | Vite Edge PWA Server  | `cd mobile-app; npm run dev`                                                       | App serves on `http://localhost:5176` with zero console/WASM errors                                     | `[PASS]`    | N/A         |
| ENV-03  | Android APK Build     | `mobile-app/android/app/build/outputs/apk/debug/app-debug.apk`                     | Launches Capacitor WebView; `API_BASE` points to `VITE_API_BASE` / `ss_api_base` / `192.168.176.1:8000` | N/A         | `[PASS]`    |
| ROLE-01 | ASHA Worker Login     | Select **ASHA Worker** -> **Demo Fill** (`ASHA-KA-104` / `1234`) -> **Sign In**    | Shows `1. Kavitha Intake` & `3. ASHA Recovery` tabs with `Kavitha (ASHA)` header                        | `[PASS]`    | `[PASS]`    |
| ROLE-02 | PHC Doctor Login      | **Switch Role** -> **PHC / Camp Doctor** (`HPR-KA-88421` / `ravi2026`)             | Shows `2. Dr. Ravi` tab only                                                                            | `[PASS]`    | `[PASS]`    |
| ROLE-03 | ABDM Auditor Login    | **Switch Role** -> **ABDM / Privacy Auditor** (`ABDM-COMP-01` / `ABDM-AUDIT-2026`) | Shows `4. Privacy & FHIR` tab only                                                                      | `[PASS]`    | `[PASS]`    |

---

## 1. End-to-End Web (`:5176`) & Android APK Parity Matrix

| Step   | Stage                            | Action                                                                                                                   | Expected Parity Behavior                                                                                                                                       | Web `:5176` | Android APK |
| :----- | :------------------------------- | :----------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------- | :---------- |
| E2E-01 | **Offline Airplane Mode Intake** | Verify header defaults to `Airplane Mode (Offline)`; switch language (`en`/`kn`/`hi`/`ta`/`te`/`mr`/`bn`)                | All UI labels translate immediately; zero network requests required                                                                                            | `[ ]`       | `[ ]`       |
| E2E-02 | **ABHA QR Scan / Preset**        | Scan QR (`ml-pipeline/artifacts/qr_cards/*.png`) or load **Ramesh Kumar** (`91-4829-1034-5521`) or **Walk-In (`TMP-*`)** | Patient demographics, village, and prior visit history populate locally from `localStorage`                                                                    | `[ ]`       | `[ ]`       |
| E2E-03 | **Paper Rx OCR (Optional)**      | Open OCR modal and scan sample PHC slip                                                                                  | Extracts BP, glucose, and medications (`POST /api/ocr/prescription` online or `tesseract.js` WASM offline)                                                     | `[ ]`       | `[ ]`       |
| E2E-04 | **ONNX XGBoost + SHAP Triage**   | Enter high-risk vitals (e.g., BP `168/98`, Sugar `252`, SpO2 `94`, overdue `18d`) and submit                             | `triageEngine.js` runs 13-feature `triage_model.onnx` offline (`HIGH >= 0.65`, `MODERATE >= 0.35`) and computes top SHAP ablation drivers                      | `[ ]`       | `[ ]`       |
| E2E-05 | **Voice-to-Rx & HITL Sign-Off**  | Switch to `Dr. Ravi` -> expand card -> dictate/apply Rx -> click **Sign Off**                                            | `clinicalNer.js` extracts `DRUG`/`DOSAGE`/`FREQUENCY`/`DURATION`/`FOLLOWUP` tokens; sets `doctor_signed_off = true`                                            | `[ ]`       | `[ ]`       |
| E2E-06 | **CRDT Delta Sync**              | Toggle **Airplane Mode OFF** (`Network Online`) and click **Sync** in header                                             | `POST /api/sync` merges via CRDT `(version, updated_at)`, runs Presidio + SHA-256 + FHIR R4, and creates `asha_tasks` for signed-off High/Moderate risk visits | `[ ]`       | `[ ]`       |
| E2E-07 | **ASHA Dashboard Handoff**       | Switch to `Kavitha (ASHA)` -> open `3. ASHA Recovery`                                                                    | Signed-off High/Moderate risk patients appear immediately (both from `/api/asha/tasks` online and `ss_visits_v1` offline fallback)                             | `[ ]`       | `[ ]`       |
| E2E-08 | **Privacy & FHIR Audit**         | Switch to `ABDM Auditor` -> open `4. Privacy & FHIR`                                                                     | Side-by-side raw edge payload, Presidio-redacted cloud record, and HL7 FHIR R4 Bundle (`MedicationRequest.status = "active"`)                                  | `[ ]`       | `[ ]`       |

---

## 2. Member 3 Feature Verification (`AshaDashboard.jsx` & `IvrReminderModal.jsx`)

| Test ID | Feature Area | Verification Steps | Pass Criteria | Web `:5176` | Android APK |
| :--- | :--- | :--- | :--- | :--- | :--- |
| M3-01 | **Header Queue & Filter Tabs** | Inspect `3. ASHA Recovery` header and click `All High-Risk`, `Pending Day-3 Visit`, `Stabilizing`, `Urgent PHC Referral` | Active high-risk count matches cards; Offline/Cloud badge reflects `airplaneMode` & backend reachability; filter counts update accurately | `[ ]` | `[ ]` |
| M3-02 | **Patient Card Vitals & Top 3 SHAP** | Inspect patient card for Name, Age/Gender, Village, 14-digit ABHA ID, vitals, XGBoost score, and SHAP block | Displays BP, Sugar, SpO2, XGBoost %, risk badge, and up to 3 SHAP drivers with percentage impact | `[ ]` | `[ ]` |
| M3-03 | **WhatsApp Deep-Link (`wa.me/?text=`)** | Click **1-Tap WhatsApp ASHA Alert** and inspect opened URL/preview | Opens `https://wa.me/?text=...` in new tab/Android intent with URL-encoded Patient Name, 14-digit ABHA ID, Risk Score, Top SHAP drivers, Rx, and Day-3 instructions | `[ ]` | `[ ]` |
| M3-04 | **108 & PHC Dialer Links (`tel:`)** | Reveal/view **108 / PHC Emergency Referral Card**; click **Call 108 Ambulance** and **Call Nearest PHC** | Links resolve to `href="tel:108"` and `href="tel:+91..."` (configurable PHC contact persists in `ss_phc_contact_v1`) and launch native dialer cleanly | `[ ]` | `[ ]` |
| M3-05 | **Copy / Share PHC Referral Summary** | Click **Copy / Share PHC Summary** on Emergency Referral Card | Copies formatted handoff text (or invokes `navigator.share` on Android) and displays `Copied Summary` confirmation | `[ ]` | `[ ]` |
| M3-06 | **IvrReminderModal Regional Scripts** | Click **Send Regional IVR / SMS**; switch language across `en`, `kn`, `hi`, `ta`, `te`, `mr`, `bn`; click **Play Voice Preview** and DTMF `1` / `2` | Voice prompt and SMS preview render in selected script; `speechSynthesis` plays/stops cleanly; DTMF selection updates without errors | `[ ]` | `[ ]` |
| M3-07 | **IvrReminderModal API / Offline Dispatch & Clean Close** | Click **Send SMS + IVR Call Now** (online & offline), then close and reopen modal for another patient | Shows `Queued for SMS + IVR Call` with timestamp in Delivery Log (`ss_asha_ivr_logs_v1`); cancels audio and resets transient state on close with zero state leaks | `[ ]` | `[ ]` |
| M3-08 | **Day-3 Status Persistence (`Stabilizing`)** | Enter safe Day-3 vitals (`132/82`, Sugar `154`, SpO2 `98`), check `Taking tablets daily`, click **Mark Stabilizing**, then reload page | Updates status to `Stabilizing` via `POST /api/asha/tasks/{id}/checkin` (or queues offline in `ss_asha_local_state_v1` and auto-syncs when online); persists across reload | `[ ]` | `[ ]` |
| M3-09 | **Day-3 Escalation (`Urgent PHC Referral`)** | Click **Trigger Urgent PHC Referral** (both offline and online), reload page, and inspect card | Escalates status to `Urgent PHC Referral`, reveals/highlights high-contrast **108 / PHC Emergency Referral Card**, and persists across reload & sync | `[ ]` | `[ ]` |
| M3-10 | **Offline-to-Online Recovery Flush** | Log Day-3 outcome while `Airplane Mode (Offline)` is ON -> toggle `Network Online` -> click **Refresh Queue / Sync** | Card shows `Pending Offline Sync` while offline, then flushes check-in to FastAPI and switches to `Cloud Synced` | `[ ]` | `[ ]` |

---

## 3. Live Demo Flow Runbook (3-Minute Stage Script)

### Pre-Stage Setup (30 Seconds Before Demo)
1. Start Backend: `cd backend; uvicorn main:app --host 0.0.0.0 --port 8000` (verify `GET http://localhost:8000/api/health`).
2. Start Frontend: `cd mobile-app; npm run dev` and open `http://localhost:5176` (mobile viewport or standard browser).
3. Click the **Reset** icon (`RotateCcw`) in the top-right header so `ss_patients_v1` and `ss_visits_v1` start clean. Clear `ss_asha_local_state_v1` / `ss_asha_ivr_logs_v1` if re-running back-to-back.
4. Ensure **Airplane Mode (Offline)** is **ON** at the start of the demo.

### Step-by-Step 3-Minute Stage Sequence
- **0:00 - 0:45 | Offline Camp Intake (`Kavitha (ASHA)`)**
  1. Sign in as **ASHA Worker** -> **Demo Fill** -> **Sign In**.
  2. Switch top-bar language briefly to **Kannada** and back to **English** (proving 7-language UI).
  3. On `1. Kavitha Intake`, select **Ramesh Kumar** preset (or scan `ramesh_abha_qr.png`).
  4. Enter elevated vitals: Systolic `168`, Diastolic `98`, Sugar `252`, SpO2 `94`, Missed Doses `4`, Overdue `18` days, Symptom Severity `2`.
  5. Click **Save Offline & Run On-Device AI Triage** -> highlight instant on-device ONNX `HIGH` risk score and zero network calls.

- **0:45 - 1:30 | Doctor AI Triage & HITL Sign-Off (`Dr. Ravi Kumar`)**
  1. Click **Switch Role** -> **PHC / Camp Doctor** -> **Demo Fill** -> **Sign In**.
  2. On `2. Dr. Ravi`, show Ramesh ranked **#1** with exact SHAP ablation drivers and **ICMR Guide**.
  3. Click **Sample Rx** (or **Dictate Rx**) to extract `DRUG` / `DOSAGE` / `FREQUENCY` entities, then click **Sign Off**.

- **1:30 - 2:05 | CRDT Cloud Sync & Presidio/FHIR Proof (`ABDM Auditor` -> Back to `Kavitha`)**
  1. Toggle **Airplane Mode OFF** (`Network Online`) and click **Sync (1)** in the header.
  2. Call out the sync banner: CRDT merge + Presidio PII masking + 1 ASHA follow-up task created.
  3. (Quick 10s flash) Switch to **ABDM / Privacy Auditor** to show Raw vs. Presidio-masked vs. HL7 FHIR R4 Bundle (`status: "active"`).

- **2:05 - 3:00 | ASHA Day-3 Recovery, WhatsApp/IVR & 108 Escalation (`Kavitha (ASHA)`)**
  1. Switch back to **ASHA Worker** -> open `3. ASHA Recovery`.
  2. Show Ramesh's card (`All High-Risk` count, `Cloud Synced` badge, latest vitals, XGBoost %, Top 3 SHAP drivers).
  3. Click **Send Regional IVR / SMS** -> switch to **Kannada**, click **Play Voice Preview**, click **Send SMS + IVR Call Now** -> show `Queued for SMS + IVR Call` timestamp log -> close modal.
  4. Click **1-Tap WhatsApp ASHA Alert** -> show pre-filled WhatsApp summary with ABHA ID, risk score, SHAP drivers, and Day-3 instructions.
  5. Click **Trigger Urgent PHC Referral** -> highlight the escalated **108 / PHC Emergency Referral Card** with **Call 108 Ambulance**, **Call Nearest PHC**, and **Copy / Share PHC Summary**.

### Stage Fallback Checks (If Network / Mic / Clipboard Fails Live)
- **If Backend Port 8000 Drops:** Leave `Airplane Mode` ON (or let `AshaDashboard` auto-enter `Offline Fallback`). All intake, ONNX triage, ASHA cards, Day-3 outcome buttons, WhatsApp alert, `tel:108`, and IVR queue simulation still work end-to-end from `localStorage`.
- **If Browser Blocks `SpeechSynthesis` or `SpeechRecognition`:** `DoctorQueue` and `KavithaIntake` fall back to sample clinical text, and `IvrReminderModal` completes audio preview timer + regional SMS/IVR queue logging cleanly.
- **If `navigator.share` Is Unsupported on Desktop Chrome:** `Copy / Share PHC Summary` automatically falls back to `navigator.clipboard.writeText` with `Copied Summary` confirmation.
