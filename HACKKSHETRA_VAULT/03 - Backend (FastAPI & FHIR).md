# Backend (FastAPI & FHIR)

#backend #fastapi #fhir #presidio #sqlite

Related: [[00 - Index]] | [[01 - Architecture Overview]]

## Beginner & Theory Guide (Plain English)
- **FastAPI**: A modern Python web framework that turns Python functions into fast HTTP APIs and automatically generates interactive docs at `/docs`.
- **PII Masking (Microsoft Presidio) & Hashing (SHA-256)**: Under India's DPDP Act, patient names, phone numbers, and villages cannot be exposed in cloud analytics. Presidio redacts names/phones, while SHA-256 turns a 14-digit ABHA ID into a one-way scrambled ID (`ABHA-SHA256-...`).
- **HL7 FHIR R4**: The global healthcare data standard (used by India's ABDM). Instead of custom JSON, it packages a visit into standard `Patient`, `Observation` (vitals/risk), and `MedicationRequest` blocks so any hospital system can read it.

## Tech Stack (`backend/`)
- **Framework**: FastAPI (`title="SwasthyaSetu AI Cloud Sync & ASHA API"`) with wildcard CORS.
- **Database**: SQLite (`cloud_swasthyasetu.db`) with tables `synced_visits` and `asha_tasks`.
- **Schemas (`schemas.py`)**: `ShapDriver`, `VisitPayload`, `SyncBatchRequest`, `AshaCheckInRequest`.

## API Endpoints

| Endpoint                                 | File              | Purpose                                                                                                                                                                              |
| :--------------------------------------- | :---------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/health`                        | `main.py`         | Health check                                                                                                                                                                         |
| `POST /api/sync`                         | `main.py`         | CRDT Last-Writer-Wins merge `(version, updated_at)`, Presidio masking, FHIR R4 generation, auto-creates `asha_tasks` if `risk_score >= 0.55` or `risk_level in ("HIGH", "MODERATE")` |
| `GET /api/privacy-inspector`             | `main.py`         | Returns raw, Presidio-masked, and FHIR R4 bundles                                                                                                                                    |
| `GET /api/asha/tasks`                    | `main.py`         | Lists ASHA 3-day follow-up tasks                                                                                                                                                     |
| `POST /api/asha/tasks/{task_id}/checkin` | `main.py`         | Updates task status (`Urgent PHC Referral`, `Stabilizing`, or `Needs Doctor Review`)                                                                                                 |
| `GET /api/capabilities/ai`               | `ocr_bhashini.py` | Reports PaddleOCR / Bhashini availability                                                                                                                                            |
| `POST /api/ocr/prescription`             | `ocr_bhashini.py` | Lazy-loads `PaddleOCR(use_textline_orientation=True, lang="en")` + `parse_prescription_lines()`                                                                                      |
| `POST /api/bhashini/translate`           | `ocr_bhashini.py` | Bhashini ULCA/Dhruva NMT pipeline with `CLINICAL_INDIC_GLOSSARY` fallback                                                                                                            |

## Privacy & FHIR R4 (`privacy_fhir.py`)
- `hash_abha_id()`: Salted SHA-256 truncated to 24 chars (`ABHA-SHA256-...`).
- `mask_text_pii()`: Microsoft Presidio (`AnalyzerEngine`, `AnonymizerEngine`) redacting `PERSON`, `PHONE_NUMBER`, `LOCATION`, `EMAIL_ADDRESS`.
- `anonymize_visit_for_cloud()`: Converts `age` to 10-year `age_bracket` and strips PII.
- `build_fhir_r4_bundle()`: Generates HL7 FHIR R4 `Bundle` (`type: "collection"`) with pseudonymized `Patient`, `Observation` (BP, Random Glucose, AI 30-Day Deterioration Risk), and `MedicationRequest` (`active` if `doctor_signed_off`, else `draft`).
