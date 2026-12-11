# Hackathon Evaluation & High-Impact Features

#evaluation #hackathon #india #innovation

Related: [[00 - Index]] | [[06 - V2 Roadmap]]

## 1. Honest Evaluation vs. Top Hackathon Teams

### Where SwasthyaSetu AI Already Beats 90% of Teams
- **Real Offline-First Edge ML**: Actual 13-feature XGBoost → ONNX (`triage_model.onnx`) running in-browser/APK with exact SHAP ablation—not a fake `Math.random()` or OpenAI wrapper.
- **Closed-Loop Continuity**: Intake (`Kavitha`) → Risk-Sorted Doctor Queue + HITL Sign-Off (`Dr. Ravi`) → CRDT Sync → 3-Day ASHA Home Check-In (`ASHA Recovery`).
- **ABDM & DPDP Act Ready**: Microsoft Presidio PII masking + SHA-256 ABHA pseudonymization + HL7 FHIR R4 bundles.
- **Zero-Internet & Multilingual**: 7 Indic languages + offline Tesseract.js OCR + Capacitor Android APK.

### Where Top Teams Could Beat You Right Now
1. **Live Demo Polish**: Web Speech API & Exotel IVR are simulated; if a judge tests voice offline on an Android phone, Web Speech may fail.
2. **No "Wow" Visual on Camp Load**: Judges love seeing a **PHC / District Heatmap** or **1-click Outbreak/Cluster Alert** when 3+ patients in the same village show high BP/glucose or fever.
3. **Paper-First Reality**: Many rural patients don't have smartphones or ABHA cards—having a **printable/WhatsApp-ready Bilingual Patient Slip** with a QR code is huge.

---

## 2. Practical, Simple & High-Impact Indian Features to Add

1. **Bilingual Patient Take-Home Slip (QR + Pictogram Dosage)**
   - *Problem*: Elderly rural patients often cannot read English prescriptions (`OD`/`BD`/`TDS`).
   - *Solution*: Auto-generate a simple **Sun / Noon / Moon** (Morning / Afternoon / Night) visual dosage card in Kannada/Hindi + a QR code for their next camp visit.
2. **Village Cluster / Outbreak Radar (PHC Heatmap)**
   - *Problem*: ASHA workers see individual patients, but PHC doctors miss village-level spikes.
   - *Solution*: [DONE — Backend] `GET /api/analytics/village-clusters` in `backend/main.py` groups synced visits by `village` + `risk_level` and flags `cluster_alert: true` when `high + moderate >= 2`. Frontend card to be wired by Member 2.
3. **1-Tap "Missed Call / WhatsApp" ASHA Alert**
   - *Problem*: ASHA workers use WhatsApp daily, not complex dashboards.
   - *Solution*: A 1-tap `Share on WhatsApp` (`wa.me/?text=...`) button on `AshaDashboard` that pre-fills the patient's follow-up summary in local language.
4. **Offline Drug Interaction & Contraindication Guard**
   - *Problem*: Rural camps have limited drug formularies and high comorbidity (HTN + T2DM + CKD).
   - *Solution*: A lightweight JSON rule check in `clinicalNer.js` (e.g., warning if prescribing NSAIDs to a high-BP/CKD patient or Metformin with low SpO2/distress).
5. **108 / PHC Emergency Referral Card (1-Tap)**
   - *Problem*: When `risk_score >= 0.85` or `Urgent PHC Referral` triggers, ASHA workers need to hand off fast.
   - *Solution*: Generate a 1-screen **Emergency Referral Summary** (vitals + top SHAP driver + nearest PHC) ready to show the 108 ambulance/PHC.

---

## 3. Native Offline Android Upgrades (Features to Add)

| Technology                                 | What It Does                                                                                                              | App Feature Responsible For                                                                    |
| :----------------------------------------- | :------------------------------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------- |
| **Capacitor SQLite + SQLCipher (AES-256)** | Stores unlimited patient & visit records in an encrypted on-device SQLite DB (`localstore.js` replacement).               | **Offline Patient Registry, Visit History & Sync Queue** (`1. Kavitha Intake`, `2. Dr. Ravi`)  |
| **Google ML Kit Text Recognition**         | Runs on-device Android vision OCR in ~100–300 ms on tilted/low-light paper slips (`tesseract.js` replacement).            | **Paper Prescription OCR** (`PrescriptionOcrModal.jsx`)                                        |
| **Native ONNX Runtime Mobile (NNAPI)**     | Runs `triage_model.onnx` natively on Android NPU/GPU/CPU without the 29.5 MB WASM bundle (`onnxruntime-web` replacement). | **On-Device 30-Day Risk Triage & SHAP Drivers** (`triageEngine.js`)                            |
| **Offline Whisper-Tiny (`whisper.cpp`)**   | Transcribes recorded mic audio 100% locally via `ggml-tiny.bin` (`SpeechRecognition` replacement).                        | **Offline Indic Voice Notes & Voice-to-Rx Dictation** (`kavithaIntake.jsx`, `DoctorQueue.jsx`) |
