# Architecture Overview

#architecture #offline-first #edge-ai

Related: [[00 - Index]] | [[02 - Mobile App (Edge PWA)]] | [[03 - Backend (FastAPI & FHIR)]] | [[04 - ML Pipeline (XGBoost & ONNX)]]

## Beginner & Theory Guide (Plain English)
- **Offline-First Edge Computing**: Instead of sending every button click to a cloud server, the phone stores data and runs AI models locally. This is critical in rural Indian villages where 4G/5G is unavailable.
- **CRDT (Conflict-Free Replicated Data Type)**: A math/data rule for syncing offline devices without losing data. When two devices edit the same record offline, CRDT Last-Writer-Wins compares `(version, updated_at)` and keeps the newest update cleanly.
- **HITL (Human-in-the-Loop)**: AI never prescribes medicine on its own. It ranks risk and explains why, but a real doctor must click **Approve & Sign Off** before any prescription becomes active.

## System Diagram

```mermaid
flowchart LR
    subgraph Edge["Edge Device (Budget Android / PWA - Offline-First)"]
        UI["React 19 + Tailwind 4 UI\n(7 Indic Languages)"]
        QR["html5-qrcode\n(ABHA QR)"]
        OCR_L["Tesseract.js WASM\n(Offline Rx OCR)"]
        ONNX["ONNX Runtime Web\n(triage_model.onnx + SHAP)"]
        NER["Clinical NER + ICMR\n(Regex + Lexicon)"]
        DB_L["localStorage\n(ss_patients_v1, ss_visits_v1)"]
    end

    subgraph Cloud["Cloud / PHC Server (FastAPI + SQLite)"]
        SYNC["POST /api/sync\n(CRDT Last-Writer-Wins)"]
        PII["Microsoft Presidio\n+ SHA-256 ABHA Hash"]
        FHIR["HL7 FHIR R4 Bundle\n(Patient, Observation, MedReq)"]
        ASHA["ASHA Recovery API\n(/api/asha/tasks)"]
        OCR_C["PaddleOCR + Bhashini\n(/api/ocr/prescription, /api/bhashini/translate)"]
        DB_C["SQLite\n(cloud_swasthyasetu.db)"]
    end

    UI --> QR & OCR_L & ONNX & NER
    ONNX --> DB_L
    DB_L -- "CRDT Delta Sync\n(When Online)" --> SYNC
    SYNC --> PII --> FHIR --> DB_C
    SYNC --> ASHA
    UI -. "Online Fallback" .-> OCR_C
```

## Core Architectural Principles

1. **Zero-Cloud Camp Execution**: All triage inference (`triage_model.onnx`), SHAP explainability, clinical NER, ICMR guideline lookup, and patient/visit storage run 100% locally in the browser/PWA.
2. **CRDT Delta Sync**: When connectivity returns, `POST /api/sync` merges edge visits using `(version, updated_at)` Last-Writer-Wins semantics.
3. **Privacy-by-Design**: Raw PII never enters the cloud analytics/FHIR store unmasked; `privacy_fhir.py` hashes ABHA IDs with salted SHA-256 and redacts `PERSON`, `PHONE_NUMBER`, `LOCATION`, and `EMAIL_ADDRESS` via Microsoft Presidio before generating HL7 FHIR R4 bundles.
4. **Human-in-the-Loop (HITL)**: AI risk scores and SHAP drivers assist the doctor, but `MedicationRequest` FHIR resources remain `draft` until `doctor_signed_off` is `true`.
5. **Offline Simulator**: `App.jsx` defaults `airplaneMode` to `true` (`Airplane Mode (Offline)`) so zero-network camp intake can be demoed without disconnecting Wi-Fi; toggling to `Network Online` unlocks manual CRDT `Sync`, `AshaDashboard`, and `PrivacyInspector`.
