# Mobile App (Edge PWA)

#frontend #pwa #onnx #react

Related: [[00 - Index]] | [[01 - Architecture Overview]] | [[04 - ML Pipeline (XGBoost & ONNX)]]

## Beginner & Theory Guide (Plain English)
- **PWA (Progressive Web App)**: A website built with React + Vite that behaves like a native mobile app—it caches its code, AI model, and assets on the phone so it opens even in Airplane Mode.
- **WASM (WebAssembly)**: A fast binary format that lets browsers run heavy C/C++ engines (like `onnxruntime-web` for AI and `tesseract.js` for OCR) at near-native speed.
- **Clinical NER (Named Entity Recognition)**: A text-scanning technique that reads messy doctor dictation (e.g., *"Tab Metformin 500mg BD"*) and tags each word's role (`DRUG`, `DOSAGE`, `FREQUENCY`).

## Tech Stack (`mobile-app/package.json` & `vite.config.js`)
- **Framework**: React `19.3.1`, Vite `8.4.2` (dev server on `port: 5176`), Tailwind CSS `4.3.5` (`@tailwindcss/vite`), `lucide-react`.
- **PWA**: `vite-plugin-pwa` with Workbox `globPatterns: ['**/*.{js,css,html,onnx,wasm,mjs,json,png,svg}']` (25 MB max cache).
- **ONNX WASM Build**: Custom Vite plugin `copyOnnxWasmToDist()` copies `node_modules/onnxruntime-web/dist/ort-wasm*` into `dist/assets/`.

## Key Modules

### 1. Offline Storage (`src/db/localstore.js`)
- Uses `localStorage` (`PATIENTS_KEY = 'ss_patients_v1'`, `VISITS_KEY = 'ss_visits_v1'`) seeded from `src/assets/seed_patients.json`.
- Key functions: `initLocalStore()`, `getAllPatients()`, `findPatientByAbha()`, `upsertPatient()`, `computePatientDeltas()`, `getAllVisits()`, `saveVisitOffline()`, `markVisitsSynced()`, `resetDemoDatabase()`.

### 2. On-Device ML (`src/ml/triageEngine.js`)
- Uses `onnxruntime-web` (`ort.env.wasm.numThreads = 1`, `executionProviders: ['wasm']`) loading `/triage_model.onnx`.
- `runOfflineTriage(features)` packs a `[1, 13]` `Float32` tensor, computes `pFull` and healthy baseline `pBase`, and runs **exact single-feature Shapley ablation** across all 13 features to return top-4 `shap_drivers`.
- Risk thresholds: `HIGH` (`>= 0.65`), `MODERATE` (`>= 0.35`), `ROUTINE` (`< 0.35`).

### 3. Clinical NLP & Guidelines (`src/ml/clinicalNer.js`)
- `extractClinicalEntities(transcript)`: Regex + `DRUG_LEXICON` extracting `DRUG`, `DOSAGE`, `FREQUENCY`, `DURATION`, `FOLLOWUP` and formatting `structuredRx`.
- `getIcmrGuidelineAdvice(visit)`: Offline ICMR Stage-1/2 Hypertension & T2DM guidance.

### 4. UI Components (`src/components/` & `src/i18n/`)
- `RoleLoginGate.jsx`: Offline-first role-based login gate (`ss_auth_session_v1` in `localStorage`) with unique credentials per role:
  - **ASHA Worker** (`ASHA-KA-104` / PIN `1234`) → Tabs `1. Kavitha Intake` & `3. ASHA Recovery`
  - **PHC / Camp Doctor** (`HPR-KA-88421` / Passcode `ravi2026`) → Tab `2. Dr. Ravi`
  - **ABDM / Privacy Auditor** (`ABDM-COMP-01` / Passkey `ABDM-AUDIT-2026`) → Tab `4. Privacy & FHIR`
- `App.jsx`: 7-language selector (`en`, `kn`, `hi`, `ta`, `te`, `mr`, `bn`), Airplane Mode simulator toggle (default `true`), CRDT delta sync button, role-filtered tab navigation, and Switch Role/Logout button.
- `kavithaIntake.jsx`: `Html5QrcodeScanner` (`html5-qrcode`), walk-in `TMP-*` ID generator, 3 longitudinal presets (Ramesh, Lakshmi, Arjun), Web Speech API voice notes + `translateWithBhashiniIfNeeded()`.
- `PrescriptionOcrModal.jsx`: Hybrid OCR — tries `POST /api/ocr/prescription` (8s `AbortController` timeout), falls back offline to `tesseract.js` WASM + `parsePrescriptionText()`.
- `DoctorQueue.jsx`: Risk-sorted queue, ICMR drawer, SHAP bars, Voice-to-Rx dictation, HITL `handleSignOff()`.
- `AshaDashboard.jsx` & `IvrReminderModal.jsx`: `GET /api/asha/tasks`, `POST /api/asha/tasks/{task_id}/checkin`, Exotel IVR simulator (Web `speechSynthesis` + DTMF keypad).
- `PrivacyInspector.jsx`: Side-by-side Raw Edge vs. Presidio Masked vs. HL7 FHIR R4 Bundle.
