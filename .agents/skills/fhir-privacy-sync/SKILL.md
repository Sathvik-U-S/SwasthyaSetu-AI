---
name: fhir-privacy-sync
description: Modify CRDT delta sync, Microsoft Presidio PII masking, or HL7 FHIR R4 bundle generation in the FastAPI backend.
---

# FHIR & Privacy Sync Skill

Use this skill when updating `backend/main.py`, `backend/schemas.py`, or `backend/privacy_fhir.py`.

## Steps
1. Update Pydantic models in `backend/schemas.py` if visit or ASHA check-in fields change.
2. Preserve CRDT Last-Writer-Wins `(version, updated_at)` conflict resolution in `POST /api/sync` (`backend/main.py`).
3. Ensure `anonymize_visit_for_cloud()` and `mask_text_pii()` in `backend/privacy_fhir.py` redact all PII before storing `masked_json` or generating `fhir_bundle_json`.
4. Test locally with `uvicorn main:app --host 0.0.0.0 --port 8000` inside `backend/` (set `$env:DATABASE_URL` for Neon PostgreSQL, or omit for SQLite WAL fallback) and verify `GET /api/health` and `GET /api/privacy-inspector`.
