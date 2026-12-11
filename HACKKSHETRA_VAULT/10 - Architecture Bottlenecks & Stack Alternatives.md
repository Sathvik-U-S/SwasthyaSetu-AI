# Architecture Bottlenecks & Stack Alternatives

#architecture #bottlenecks #techstack #optimization

Related: [[00 - Index]] | [[01 - Architecture Overview]] | [[06 - V2 Roadmap]]

## 1. Current Architecture Bottlenecks

1. **`localStorage` (5–10 MB limit, unencrypted, synchronous)**
   - *Bottleneck*: Blocks the main UI thread on large JSON reads/writes, has a ~5 MB cap, and stores patient PII in plaintext.
2. **ONNX Runtime Web + Tesseract.js WASM Bundle Size (~30+ MB)**
   - *Bottleneck*: `ort-wasm-simd-threaded.jsep.wasm` (29.5 MB) + `tesseract.js` language packs bloat the APK/PWA and exceed Workbox's default 2 MB precache limit.
3. **Browser Web Speech API (`SpeechRecognition`)**
   - *Bottleneck*: Depends on Google/cloud speech servers on most Android WebViews—not truly offline in rural camps.
4. **SQLite (`cloud_swasthyasetu.db`) + Single-Process FastAPI**
   - *Bottleneck*: SQLite locks under concurrent writes from hundreds of ASHA workers syncing simultaneously; no async job queue for heavy OCR/IVR/ML.
5. **Manual CRDT Sync**
   - *Bottleneck*: Requires the user to toggle Airplane Mode and click Sync; no background OS-level sync when connectivity returns.

---

## 2. Better Tech-Stack Alternatives (Drastic Improvements)

| Layer | Current Stack | Better Alternative | Why It's Drastically Better |
| :--- | :--- | :--- | :--- |
| **Edge Storage** | `localStorage` | **Capacitor SQLite + SQLCipher (AES-256)** *(or **RxDB / PowerSync**)* | Unlimited storage, indexed queries, encrypted at rest (DPDP Act), and automatic background CRDT sync. |
| **Edge ML Runtime** | `onnxruntime-web` (WASM, 29.5 MB) | **Native ONNX Runtime Mobile (Android NNAPI)** via Capacitor plugin *(or **TensorFlow Lite**)* | 10× smaller binary (~2–4 MB), hardware-accelerated on budget Android NPUs/CPUs, zero WASM memory overhead. |
| **Offline Voice ASR** | Browser `SpeechRecognition` | **Whisper-Tiny / Vosk** (native Android or `whisper.cpp` JNI) | 100% offline Indic/English dictation with zero cloud dependency. |
| **Offline OCR** | `tesseract.js` (WASM) | **Google ML Kit Text Recognition** (on-device Android) | Sub-second, far higher accuracy on handwritten/skewed prescriptions, tiny footprint. |
| **Cloud Database** | SQLite (`cloud_swasthyasetu.db`) | **PostgreSQL + TimescaleDB** | Handles thousands of concurrent ASHA syncs, time-series vitals queries, and row-level security. |
| **Async Jobs & IVR** | Synchronous in `POST /api/sync` | [DONE] **Upgraded to FastAPI `BackgroundTasks`** (MVP) → **Redis + Celery / Temporal** (Scale) | Non-blocking sync, automatic retries for Exotel IVR/SMS and ABDM Health Locker pushes. |
