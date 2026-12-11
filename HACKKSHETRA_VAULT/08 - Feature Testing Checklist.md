# Feature Testing Checklist

#testing #checklist #qa

Related: [[00 - Index]] | [[02 - Mobile App (Edge PWA)]] | [[03 - Backend (FastAPI & FHIR)]]

## 0. Start Both Servers
- [x] **Terminal 1 (Backend)**: `cd backend; uvicorn main:app --reload --port 8000`
  - *What to see*: `Uvicorn running on http://127.0.0.1:8000` and `http://localhost:8000/docs` loads Swagger UI.
- [x] **Terminal 2 (Frontend)**: `cd mobile-app; npm run dev`
  - *What to see*: Vite dev server running on `http://localhost:5176` (open in Chrome/Edge).

---

## 0.5 Role-Based Login Gate
- [x] **ASHA Worker Login**: Select **ASHA Worker**, click **Demo Fill** (`ASHA-KA-104` / `1234`), and click **Sign In**.
  - *What to see*: Portal opens showing only `1. Kavitha Intake` and `3. ASHA Recovery` tabs, with `Kavitha (ASHA)` in the top-right Switch Role button.
- [x] **PHC / Camp Doctor Login**: Click **Switch Role** in the header, select **PHC / Camp Doctor**, click **Demo Fill** (`HPR-KA-88421` / `ravi2026`), and click **Sign In**.
  - *What to see*: Portal opens showing only `2. Dr. Ravi` tab.
- [x] **ABDM / Privacy Auditor Login**: Click **Switch Role**, select **ABDM / Privacy Auditor**, click **Demo Fill** (`ABDM-COMP-01` / `ABDM-AUDIT-2026`), and click **Sign In**.
  - *What to see*: Portal opens showing only `4. Privacy & FHIR` tab.

---

## 1. Top Bar: Language & Airplane Mode
- [x] **Switch Languages**: Change the language dropdown (`en`, `kn`, `hi`, `ta`, `te`, `mr`, `bn`).
  - *What to see*: UI labels, buttons, and headers immediately translate.
- [x] **Airplane Mode Toggle**: Verify it defaults to **ON** (Offline Camp Mode).
  - *What to see*: Offline badge is active; all intake and triage still work with zero backend calls.

---

## 2. Tab 1 — `1. Kavitha Intake` (ASHA Camp Intake)
- [x] **Load a Preset or Walk-In**: Click a preset (e.g., **Ramesh**, **Lakshmi**, **Arjun**) or generate a walk-in `TMP-*` ID.
  - *What to see*: Patient demographics and vitals populate; first-time walk-ins show `Baseline` (no false delta).
- [ ] **ABHA QR Scan (Optional)**: Click QR Scan and point camera/upload one of `ml-pipeline/artifacts/qr_cards/*.png`.
  - *What to see*: ABHA ID and patient details auto-fill.
- [ ] **Paper Prescription OCR**: Open the Rx OCR modal and test with a sample PHC slip or image.
  - *What to see*: Extracts drug/dosage/vitals (uses `POST /api/ocr/prescription` if online, or `tesseract.js` WASM offline).
- [ ] **Voice Note**: Record a short voice note (if mic allowed) or type symptoms.
  - *What to see*: Transcript appears and translates via Bhashini/local glossary when online.
- [ ] **Save Visit Offline**: Submit the intake form.
  - *What to see*: Instant on-device ONNX triage runs (`HIGH >= 0.65`, `MODERATE >= 0.35`, `ROUTINE < 0.35`) and visit is saved to `localStorage`.

---

## 3. Tab 2 — `2. Dr. Ravi` (Doctor Queue & HITL Sign-Off)
- [ ] **Risk-Sorted Queue**: Open `2. Dr. Ravi`.
  - *What to see*: Patients are sorted highest 30-day deterioration risk first, with color-coded risk badges.
- [ ] **SHAP & ICMR Guidelines**: Expand a patient card.
  - *What to see*: Top-4 SHAP reason bars (from exact ONNX ablation) and offline ICMR Hypertension/T2DM guideline advice.
- [ ] **Voice-to-Rx Clinical NER**: Dictate or type a prescription (e.g., *"Tab Metformin 500mg BD for 30 days, review after 2 weeks"*).
  - *What to see*: Extracted `DRUG`, `DOSAGE`, `FREQUENCY`, `DURATION`, `FOLLOWUP` badges and formatted `structuredRx`.
- [ ] **HITL Sign-Off**: Click **Sign Off** on a High/Moderate risk patient.
  - *What to see*: Patient is marked `doctor_signed_off = true`.

---

## 4. CRDT Delta Sync (Offline → Online)
- [ ] **Sync to Cloud**: Turn **Airplane Mode OFF** in the top bar and click **Sync**.
  - *What to see*: `POST /api/sync` merges local visits into `cloud_swasthyasetu.db`, runs Presidio masking + FHIR R4 generation, and auto-creates ASHA tasks **only** for signed-off High/Moderate risk visits.

---

## 5. Tab 3 — `3. ASHA Recovery` (3-Day Home Check-In)
- [ ] **View Follow-Up Tasks**: Open `3. ASHA Recovery` (ensure **Network Online**).
  - *What to see*: Only **signed-off** `HIGH`/`MODERATE` risk patients (e.g., **Ramesh**) appear with status `Follow-Up Due`. (`ROUTINE` patients like **Lakshmi**/`0.219` or **Arjun**/`0.002` do not.)
- [ ] **IVR Simulator**: Click the IVR Call button on a task.
  - *What to see*: Web `speechSynthesis` plays voice prompt, DTMF keypad (`1`/`2`) responds, and Kannada/English SMS preview renders.
- [ ] **Submit Check-In**: Enter follow-up BP/glucose, symptom status (`Improved` / `Worsened`), and adherence, then submit.
  - *What to see*: Status updates to `Urgent PHC Referral` (if worsened or BP `>= 160/100` or glucose `>= 250`), `Stabilizing` (if improved + adherent), or `Needs Doctor Review`.

---

## 6. Tab 4 — `4. Privacy & FHIR` (ABDM & Presidio Inspector)
- [ ] **Inspect Records**: Open `4. Privacy & FHIR`.
  - *What to see*: Side-by-side view of:
    1. **Raw Edge Payload** (original patient name, mobile, village, ABHA).
    2. **Presidio + SHA-256 Masked Record** (`[REDACTED_NAME]`, `[REDACTED_PHONE]`, `[VILLAGE_CLUSTER]`, `ABHA-SHA256-...`, 10-year `age_bracket`).
    3. **HL7 FHIR R4 Bundle** (`Patient`, `Observation`, and `MedicationRequest` with `status: "active"` if signed off, `"draft"` if not).

---

## 7. Automated Verification & Practicality Notes
- **Verified Working**:
  - Role-Based Login Gate (`RoleLoginGate.jsx`), 7-language i18n, Airplane Mode simulator, `localStorage` persistence, 13-feature ONNX triage + SHAP ablation, `clinicalNer.js`, and all FastAPI endpoints (`/api/health`, `/api/sync`, `/api/asha/tasks`, `/api/privacy-inspector`, `/api/capabilities/ai`, `/api/bhashini/translate`).
  - Android APK built at `mobile-app/android/app/build/outputs/apk/debug/app-debug.apk`.
- **Practicality Caveats**:
  - **APK Sync (`API_BASE`)**: `App.jsx` uses `window.location.hostname:8000`, which is `localhost` inside an APK; point `API_BASE` to your laptop's LAN IP or cloud URL to sync from a phone.
  - **Voice (`SpeechRecognition`)**: Web Speech API works in Chrome/Android WebView with mic permission, but may require internet on some Android devices (V2 replaces this with offline Whisper-Tiny).
  - **PaddleOCR**: `paddlepaddle` has no Python 3.14 wheel; `tesseract.js` WASM handles offline OCR cleanly.
