# Key Decisions & Bug Fixes

#decisions #bugfixes #lessons-learned

Related: [[00 - Index]] | [[02 - Mobile App (Edge PWA)]] | [[04 - ML Pipeline (XGBoost & ONNX)]]

## Key Engineering Fixes (from `gemini_chat.txt`)

1. **ONNX Export Feature-Name Error**: `onnxmltools` failed with `RuntimeError: Unable to interpret 'adherence_ratio', feature names should follow pattern 'f%d'` when fitting `XGBClassifier` on a Pandas DataFrame.
   - **Fix**: Cast `df[FEATURES].astype(np.float32).to_numpy()` before `model.fit()` in `train_and_seed.py`.
2. **Vite 500 Error on `ort-wasm*` Dynamic Import**: Placing `ort-wasm*` in `public/` with `ort.env.wasm.wasmPaths = '/'` caused Vite dev server `500 Internal Server Error` on `?import`.
   - **Fix**: Removed `ort-wasm*` from `public/` and cleared `wasmPaths`; configured `vite.config.js` (`optimizeDeps: { exclude: ['onnxruntime-web'] }`) for dev and `copyOnnxWasmToDist()` for production PWA builds (`port: 5176` to bypass stale Service Worker cache on `5173`).
3. **12- vs 13-Feature ONNX Mismatch & Uncalibrated `1.0%` Risk Bug**: Earlier `triageEngine.js` dropped `adherence_ratio` (`[1, 12]` vs `[None, 13]`) and combined hardcoded heuristic SHAP drivers with low raw ONNX outputs.
   - **Fix**: Recalibrated `train_and_seed.py` (including 30% first-visit walk-ins) and rewrote `triageEngine.js` to pass all 13 features (`[1, 13]`) into ONNX and derive SHAP drivers via exact ONNX graph ablation (`pFull - pAblated`, scaled to `pFull - pBase`).
4. **First-Visit Baseline Handling**: Fixed false delta progression on first-time walk-ins (`VitalsTrendChart.jsx` displays "Visit 1 — Initial Clinical Baseline Established" with `Delta = N/A`, and `DoctorQueue.jsx` displays `Baseline` when `history.length === 0`).
5. **Multimodal & Rural Accessibility Pivot**: Evolved from EN/Kannada toggle to a 7-language Indic selector (`i18n/translations.js`) + hybrid `ocr_bhashini.py` router (PaddleOCR online + Tesseract.js offline; Bhashini online + glossary fallback) + non-smartphone ASHA fallback design (Exotel IVR DTMF + weekly PHC paper-roster OCR).

## Minor Codebase Discrepancies to Watch
- **Case-sensitivity in imports**: `mobile-app/src/App.jsx` imports `./db/localStore` and `./components/KavithaIntake`, while filenames on disk are `src/db/localstore.js` and `src/components/kavithaIntake.jsx` (works on Windows, would fail on Linux).
- **`localstore.js` legacy key check**: Lines 91–107 read `'swasthyasetu_patients_v1'` instead of `PATIENTS_KEY` (`'ss_patients_v1'`).
- **`VitalsTrendChart` unused in JSX**: `DoctorQueue.jsx` imports `VitalsTrendChart` on line 1, but does not render `<VitalsTrendChart />` inside the card JSX.
