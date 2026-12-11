# V2 Roadmap

#roadmap #v2 #production

Related: [[00 - Index]] | [[01 - Architecture Overview]]

## Planned Production Upgrades (from `gemini_chat.txt`)

1. **Encrypted Native Edge Storage**: Replace `localStorage` with Capacitor native **SQLite + SQLCipher (AES-256)** (and/or IndexedDB).
2. **Live Indic Voice & Translation (Low Priority)**: Wire live **Bhashini** API credentials (`BHASHINI_USER_ID`, `BHASHINI_ULCA_API_KEY`) and **Whisper-Tiny** offline ASR. *(Current MVP uses `POST /api/voice/clinical-check` + `CLINICAL_INDIC_GLOSSARY` + Web Speech API).*
3. **ABDM & Telecom Integrations**: Connect `build_fhir_r4_bundle()` to live **ABDM Health Locker** endpoints and live **Exotel IVR/SMS** webhooks.
4. **Cloud Forecasting & Clinical Pilot**: Cloud forecasting/KG layer (Time-Aware LSTM + Neo4j + TimescaleDB) & 30-day PHC shadow clinical pilot.
