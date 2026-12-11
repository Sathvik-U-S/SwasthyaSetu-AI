# Backend Audit & Backlog

#audit #backend #security #backlog

Related: [[00 - Index]] | [[03 - Backend (FastAPI & FHIR)]] | [[05 - Key Decisions & Bug Fixes]]

## Runtime Verification Summary
- `GET /api/health` → `200 OK`
- `GET /api/capabilities/ai` → `200 OK` (`paddle_ocr_ready: False`, `bhashini_live_keys: False`)
- `GET /api/asha/tasks` → `200 OK` (returns `list`)
- `GET /api/privacy-inspector` → `200 OK`
- `privacy_fhir.PRESIDIO_READY` → `True`

## Loopholes, Lags & Fixes Needed

### 1. Missing Optional AI Dependencies / Keys
- **PaddleOCR**: `No module named 'paddleocr'` (`POST /api/ocr/prescription` falls back to local Rx stub).
- **Bhashini**: `BHASHINI_USER_ID` / `BHASHINI_ULCA_API_KEY` not set (`POST /api/bhashini/translate` falls back to `CLINICAL_INDIC_GLOSSARY`).

### 2. Privacy & Security Loopholes
- **Fail-Open PII Masking (`privacy_fhir.py`)**: [DONE] **Fixed** — Added regex fallback (`[REDACTED_PHONE]`, `[REDACTED_ID]`) when `PRESIDIO_READY` is `False`.
- **Plaintext PII in SQLite (`main.py`)**: `synced_visits.raw_json` and `asha_tasks` (`patient_name`, `mobile`, `village`, `abha_id`) store raw PII in `cloud_swasthyasetu.db` (V2: encrypt/remove `raw_json`).
- **No Auth / RBAC**: All endpoints are unauthenticated with `allow_origins=["*"]` (V2: JWT/ABDM auth).
- **Hardcoded Salt**: [DONE] **Fixed** — `hash_abha_id()` now reads `SWASTHYASETU_ABHA_SALT` env var.

### 3. Logic, Concurrency & Data Integrity Lags
- **ASHA Task Dispatch (`main.py:134`)**: [DONE] **Fixed** — Now requires `visit.doctor_signed_off` before auto-creating `asha_tasks`.
- **CRDT Timestamp Comparison (`main.py:101`)**: [DONE] **Fixed** — Added `_parse_iso_utc()` for timezone-aware UTC `datetime` comparison.
- **SQLite Connection Handling (`main.py:25`)**: [DONE] **Fixed** — Enabled `PRAGMA journal_mode=WAL` in `get_db()`.
- **OCR Default Vitals (`ocr_bhashini.py:59-60`)**: [DONE] **Fixed** — `parse_prescription_lines()` now returns `None` for missing `visit_date` and `systolic_bp`.
