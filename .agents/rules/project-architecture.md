---
description: Core architectural and safety rules for SwasthyaSetu AI
---

# SwasthyaSetu AI Project Rules

1. **Offline-First Edge Guarantee**:
   - All camp intake, 13-feature ONNX triage inference (`mobile-app/src/ml/triageEngine.js`), SHAP ablation, clinical NER (`mobile-app/src/ml/clinicalNer.js`), and local storage (`mobile-app/src/db/localstore.js`) MUST work with zero network connectivity.
   - Any cloud-enhanced feature (PaddleOCR, Bhashini NMT, CRDT sync) MUST have an offline fallback (Tesseract.js WASM, local glossary, `localStorage` queue). Note: `paddlepaddle` has no Python 3.14 wheel, so `backend/ocr_bhashini.py` uses `# type: ignore` on `paddleocr` and falls back to local Rx / `tesseract.js`.

2. **13-Feature ONNX Contract**:
   - Never change the order or count of the 13 features in `ml-pipeline/train_and_seed.py` without updating `mobile-app/src/ml/triageEngine.js` and re-exporting `triage_model.onnx` + `model_metadata.json`.
   - Always pass `df[FEATURES].astype(np.float32).to_numpy()` to `XGBClassifier.fit()` so `onnxmltools` does not fail on feature names.

3. **Privacy & Human-in-the-Loop (HITL)**:
   - Never send raw PII (`PERSON`, `PHONE_NUMBER`, `LOCATION`, `EMAIL_ADDRESS`, raw ABHA IDs) to analytics or FHIR stores without passing through `backend/privacy_fhir.py` (`anonymize_visit_for_cloud()` + `hash_abha_id()`).
   - `MedicationRequest` in FHIR R4 bundles MUST remain `status: "draft"` until `doctor_signed_off` is `true`.

4. **Vite, Role-Based Access, APK & ONNX WASM Dev/Build**:
   - Keep `mobile-app` dev server on port `5176` (`vite.config.js`) and `ort-wasm*` out of `public/` to avoid Vite `?import` 500 errors and stale Service Worker caches.
   - `RoleLoginGate.jsx` gates `App.jsx` tabs by role (`asha`, `doctor`, `auditor`) using `ss_auth_session_v1` in `localStorage`.
   - For Android APK builds (`mobile-app/android/`), `API_BASE` in `App.jsx` automatically uses `192.168.176.1:8000` (or `VITE_API_BASE` / `ss_api_base`) when running on Capacitor native, and backend must be started with `uvicorn main:app --host 0.0.0.0 --port 8000`.

- **Async Sync & Cloud DB**: `POST /api/sync` in `backend/main.py` uses FastAPI `BackgroundTasks` (`_dispatch_asha_tasks_bg`), and `get_db()` supports PostgreSQL via `DATABASE_URL` (`psycopg2`) with SQLite WAL fallback.
- **Continuous `.agents` & Vault Self-Maintenance**: After each prompt, automatically inspect and update both `HACKKSHETRA_VAULT/` and `.agents/` (`rules/` and `skills/`) whenever code changes, fixes, or new architectural facts emerge—without waiting to be asked.

5. **No Emojis Anywhere**:
   - Never use emojis in `HACKKSHETRA_VAULT/`, `.agents/`, or project source code/UI. Use plain text labels (e.g., `[DONE]`, `[PARTIAL]`, `[TODO]`) instead.

6. **Team & Frontend Handoff Status**:
   - **Done (Backend & Core)**: FastAPI (`main.py`) with Neon PostgreSQL (`DATABASE_URL`) + SQLite WAL fallback, `BackgroundTasks` async sync, Microsoft Presidio PII masking + HL7 FHIR R4 (`privacy_fhir.py`), OCR/Bhashini router (`ocr_bhashini.py`), 13-feature XGBoost ONNX (`triage_model.onnx`), `RoleLoginGate.jsx` (ASHA / Doctor / Auditor), and Capacitor Android APK (`mobile-app/android/`).
   - **Next (Frontend Team)**: Build high-impact UI features in `mobile-app/src/components/` (see `HACKKSHETRA_VAULT/09 - Hackathon Evaluation & High-Impact Features.md`): Bilingual Take-Home Slip, Village Cluster Radar, 1-Tap WhatsApp ASHA Alert, Offline Drug Interaction Guard, and 1-Tap 108 Referral Card.

7. **Git Commit & Push Policy**:
   - Never run `git commit` or `git push` automatically. Only commit and push when the user explicitly asks.
