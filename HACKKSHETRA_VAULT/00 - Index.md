# SwasthyaSetu AI — HACKKSHETRA 3.0 Vault

#swasthyasetu #hackathon #architecture #moc

> **SwasthyaSetu AI** is an **offline-first rural chronic care triage and continuity platform** built for rural health camps (e.g., PHC Holebenavalli) where internet connectivity is absent or intermittent, patients carry paper slips or no ABHA cards, and chronic deterioration (hypertension/diabetes) goes undetected between sparse visits.

## Vault Navigation

- [[01 - Architecture Overview]] — End-to-end Edge-to-Cloud system design & data flow
- [[02 - Mobile App (Edge PWA)]] — React 19 + Vite 8 + ONNX Runtime Web + Tesseract.js + localStorage
- [[03 - Backend (FastAPI & FHIR)]] — FastAPI CRDT sync, Microsoft Presidio PII masking, HL7 FHIR R4, Bhashini/PaddleOCR
- [[04 - ML Pipeline (XGBoost & ONNX)]] — 13-feature XGBoost triage model, ONNX export, SHAP ablation, QR seeding
- [[05 - Key Decisions & Bug Fixes]] — Engineering fixes from `gemini_chat.txt` & known codebase quirks
- [[06 - V2 Roadmap]] — Production hardening, SQLCipher, live Bhashini/ABDM/Exotel, Cloud LSTM
- [[07 - Backend Audit & Backlog]] — Verified backend status, loopholes, security gaps, and fixes needed
- [[08 - Feature Testing Checklist]] — Step-by-step manual QA checklist for all 4 tabs & sync
- [[09 - Hackathon Evaluation & High-Impact Features]] — Benchmark vs. top teams + practical Indian rural features to add
- [[10 - Architecture Bottlenecks & Stack Alternatives]] — Deep bottleneck analysis & better tech-stack alternatives
- [[11 - Triage Engine Stress Test & Safety Guardrails]] — XGBoost extreme-input stress test, U-shaped retraining, and physiological bounds
- [[12 - Future High-Impact Features & Innovations]] — 13 practical, high-impact rural healthcare features to add next
- [[13 - Judge Demo Patients & Edge Cases]] — 7 named demo patients (Swaroop, Shishir, Pannaga, Chinmai, Ashwin, Dheemanth, Abhiram) & edge cases

## Target Users & Closed-Loop Workflow

1. **ASHA Workers (e.g., "Kavitha")** — Offline camp intake (ABHA QR scan, paper Rx OCR, walk-in registration, vitals, pill-strip adherence, multi-Indic voice notes) and post-camp **3-day home recovery check-ins** (`1. Kavitha Intake` & `3. ASHA Recovery`).
2. **Rural Camp / PHC Doctors (e.g., "Dr. Ravi")** — AI-ranked patient queue sorted by 30-day deterioration risk, SHAP reason codes, ICMR guidelines, Voice-to-Rx clinical NER, and mandatory **Human-in-the-Loop (HITL) Sign-Off** (`2. Dr. Ravi`).
3. **Compliance / ABDM Auditors** — Side-by-side inspection of raw edge payloads, Presidio PII-masked records, and HL7 FHIR R4 bundles (`4. Privacy & FHIR`).

## Terminal Run Commands
- **Backend (FastAPI)**:
  ```powershell
  cd backend
  # Optional: $env:DATABASE_URL="your_neon_postgresql_url"
  uvicorn main:app --host 0.0.0.0 --port 8000
  ```
- **Frontend (Vite PWA)**:
  ```powershell
  cd mobile-app
  npm run dev
  ```
  Open `http://localhost:5176` in your browser.
