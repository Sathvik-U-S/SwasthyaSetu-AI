import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  QrCode,
  UserCheck,
  Activity,
  Pill,
  AlertTriangle,
  CheckCircle2,
  UserPlus,
  Shuffle,
  Database,
  SlidersHorizontal,
  FileText,
  Mic,
  MicOff,
  Camera,
  Check,
  ChevronDown,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import {
  findPatientByAbha,
  upsertPatient,
  computePatientDeltas,
  saveVisitOffline,
  getAllPatients,
} from '../db/localStore';
import { runOfflineTriage, validateVitals } from '../ml/triageEngine';
import { INDIC_LANGUAGES, TRANSLATIONS } from '../i18n/translations';
import PrescriptionOcrModal from './PrescriptionOcrModal';

const API_BASE = `http://${window.location.hostname || 'localhost'}:8000`;

const BLANK_PATIENT = {
  abha_id: '',
  abha_address: '',
  name: '',
  age: '',
  gender: 'M',
  mobile: '',
  village: 'Holebenavalli',
};

const BLANK_VITALS = {
  systolic_bp: '',
  diastolic_bp: '',
  random_glucose: '',
  spo2: 98,
  symptom_severity_score: 0,
  symptoms_text: '',
  missed_doses_7d: 0,
  days_overdue_refill: 0,
};

const RANDOM_NAMES = [
  { name: 'Savitha Bai', gender: 'F', age: 51 },
  { name: 'Manjunath Gowda', gender: 'M', age: 64 },
  { name: 'Basavaraj K', gender: 'M', age: 47 },
  { name: 'Shanthamma R', gender: 'F', age: 59 },
  { name: 'Prakash Naik', gender: 'M', age: 42 },
];

function CustomSelect({ value, onChange, options, ariaLabel }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const selected = options.find((o) => o.value === value) || options[0];

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`h-11 w-full rounded-xl border px-3.5 text-sm flex items-center justify-between gap-2 transition-all cursor-pointer ${
          open
            ? 'border-[#FF6B00] ring-4 ring-[#FF6B00]/10 bg-white'
            : 'border-slate-200 hover:border-[#FF6B00]/60 bg-white'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate text-slate-900 font-medium">
          {selected?.dotClass && (
            <span className={`w-2 h-2 rounded-full shrink-0 ${selected.dotClass}`} />
          )}
          <span className="truncate">{selected?.label}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 rounded-xl bg-white border border-slate-200 shadow-xl shadow-slate-900/10 p-1.5 mt-1.5 z-50 space-y-0.5">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-xl text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#FFF7ED] text-[#C2410C] font-semibold'
                    : opt.hoverClass || 'text-slate-700 hover:bg-[#FFF7ED]/70'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0 truncate">
                  {opt.dotClass && (
                    <span className={`w-2 h-2 rounded-full shrink-0 ${opt.dotClass}`} />
                  )}
                  <span className="truncate">{opt.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {opt.badge && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                      {opt.badge}
                    </span>
                  )}
                  {isSelected && <Check className="w-4 h-4 text-[#FF6B00]" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function KavithaIntake({ onVisitSaved, lang = 'en' }) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const activeLangObj = INDIC_LANGUAGES.find((l) => l.code === lang) || INDIC_LANGUAGES[0];

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanStage, setScanStage] = useState('scanning');
  const [cameras, setCameras] = useState([]);
  const [activeCameraId, setActiveCameraId] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [cameraStarting, setCameraStarting] = useState(false);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [scanBanner, setScanBanner] = useState('');
  const [patient, setPatient] = useState(BLANK_PATIENT);
  const [vitals, setVitals] = useState(BLANK_VITALS);
  const [ocrHistoryEntry, setOcrHistoryEntry] = useState(null);
  const [lastTriageResult, setLastTriageResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [voiceMeta, setVoiceMeta] = useState(null);
  const [intakeError, setIntakeError] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const [registryCount, setRegistryCount] = useState(() => getAllPatients().length);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    fetch(`${API_BASE}/api/privacy-inspector`)
      .then((r) => (r.ok ? r.json() : []))
      .then((records) => {
        if (Array.isArray(records) && records.length > 0) {
          const uniqueAbhas = new Set(records.map((rec) => rec.raw_payload?.abha_id).filter(Boolean));
          setRegistryCount(Math.max(getAllPatients().length, uniqueAbhas.size || records.length));
        }
      })
      .catch(() => {});
  }, []);
  const scannerRef = useRef(null);

  useEffect(() => {
    if (!patient.abha_id) return;
    const existing = findPatientByAbha(patient.abha_id);
    if (existing) {
      const deltas = computePatientDeltas(existing, vitals);
      setVitals((prev) => ({
        ...prev,
        days_overdue_refill: deltas.days_overdue_refill,
      }));
    }
  }, [patient.abha_id]);

  const stopScanner = async () => {
    const qr = scannerRef.current;
    if (qr) {
      try {
        await qr.stop();
      } catch {
        // Ignore if not scanning
      }
      try {
        qr.clear();
      } catch {
        // Ignore clear errors
      }
      scannerRef.current = null;
    }
    // Force-release any active video MediaStreamTracks so camera never stays locked
    try {
      document.querySelectorAll('video').forEach((vid) => {
        if (vid.srcObject && typeof vid.srcObject.getTracks === 'function') {
          vid.srcObject.getTracks().forEach((t) => t.stop());
          vid.srcObject = null;
        }
      });
    } catch {
      // Ignore DOM cleanup errors
    }
  };

  function triggerVerificationSequence(decodedText) {
    setScanStage('verifying');
    setTimeout(() => {
      setScanStage('verified');
      setTimeout(() => {
        handleDecodedQr(decodedText);
        setScannerOpen(false);
        setScanStage('scanning');
      }, 700);
    }, 450);
  }

  useEffect(() => {
    if (!scannerOpen) {
      setScanStage('scanning');
      stopScanner();
      setCameraError('');
      return;
    }

    let cancelled = false;

    async function startCamera() {
      setCameraStarting(true);
      setCameraError('');
      try {
        const devices = await Html5Qrcode.getCameras();
        if (cancelled) return;
        if (!devices || devices.length === 0) {
          setCameraError('No camera found on this device. You can upload a QR image below.');
          setCameraStarting(false);
          return;
        }
        setCameras(devices);
        const preferred =
          activeCameraId && devices.some((d) => d.id === activeCameraId)
            ? activeCameraId
            : (devices.find((d) => /back|rear|environment/i.test(d.label)) || devices[0]).id;
        if (preferred !== activeCameraId) {
          setActiveCameraId(preferred);
        }

        await stopScanner();
        if (cancelled) return;

        const qr = new Html5Qrcode('abha-qr-reader');
        scannerRef.current = qr;

        await qr.start(
          activeCameraId ? preferred : { facingMode: 'environment' },
          { fps: 12, qrbox: { width: 220, height: 220 }, aspectRatio: 1.0 },
          (decodedText) => {
            stopScanner();
            triggerVerificationSequence(decodedText);
          },
          () => {}
        );
      } catch (err) {
        if (!cancelled) {
          const msg = err?.message || String(err || '');
          if (/permission|notallowed|denied/i.test(msg)) {
            setCameraError('Camera permission was denied. Allow camera access in your browser bar and click Retry, or upload a QR image.');
          } else {
            setCameraError('Could not start camera. Make sure no other app is using it, or upload a QR image.');
          }
        }
      } finally {
        if (!cancelled) setCameraStarting(false);
      }
    }

    startCamera();

    return () => {
      cancelled = true;
      stopScanner();
    };
  }, [scannerOpen, activeCameraId]);

  async function handleQrFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError('');
    try {
      await stopScanner();
      const qr = new Html5Qrcode('abha-qr-reader');
      const decodedText = await qr.scanFile(file, false);
      qr.clear();
      triggerVerificationSequence(decodedText);
    } catch {
      setCameraError('Could not read a valid ABHA QR code from that image. Please try another.');
    } finally {
      e.target.value = '';
    }
  }

  function handleDecodedQr(rawText) {
    try {
      const data = JSON.parse(rawText);
      const abhaId =
        data.hidn ||
        data.abha_id ||
        `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`;
      const existing = findPatientByAbha(abhaId);

      const calcAge = data.dob
        ? Math.max(1, new Date().getFullYear() - new Date(data.dob).getFullYear())
        : existing?.age || 45;

      const resolved = {
        abha_id: abhaId,
        abha_address: data.hid || `${(data.name || 'villager').toLowerCase().replace(/\s+/g, '.')}@abdm`,
        name: data.name || existing?.name || 'ABHA Beneficiary',
        age: calcAge,
        gender: data.gender || existing?.gender || 'M',
        mobile: data.mobile || existing?.mobile || '9845000000',
        village: existing?.village || 'Holebenavalli',
      };

      setPatient(resolved);
      const lastVisit =
        existing?.history && existing.history.length > 0
          ? existing.history[existing.history.length - 1]
          : null;
      const deltas = existing ? computePatientDeltas(existing) : null;
      if (lastVisit || data.systolic_bp != null || data.random_glucose != null || data.spo2 != null) {
        setVitals((prev) => ({
          ...prev,
          systolic_bp: data.systolic_bp ?? lastVisit?.systolic_bp ?? prev.systolic_bp,
          diastolic_bp: data.diastolic_bp ?? lastVisit?.diastolic_bp ?? prev.diastolic_bp,
          random_glucose: data.random_glucose ?? lastVisit?.random_glucose ?? prev.random_glucose,
          spo2: data.spo2 ?? lastVisit?.spo2 ?? prev.spo2,
          days_overdue_refill: deltas?.days_overdue_refill ?? prev.days_overdue_refill,
        }));
      }
      setScanBanner(
        existing
          ? `ABHA QR Verified: Matched ${resolved.name} with ${existing.history?.length || 0} prior local visit(s)`
          : `New ABHA QR Parsed: Registered ${resolved.name} (${resolved.abha_id}) locally`
      );
    } catch {
      const cleanId = rawText.trim();
      const existing = findPatientByAbha(cleanId);
      setPatient((prev) => ({
        ...prev,
        abha_id: cleanId,
        name: existing?.name || prev.name,
        age: existing?.age || prev.age,
        gender: existing?.gender || prev.gender,
        mobile: existing?.mobile || prev.mobile,
      }));
      const lastVisit =
        existing?.history && existing.history.length > 0
          ? existing.history[existing.history.length - 1]
          : null;
      const deltas = existing ? computePatientDeltas(existing) : null;
      if (lastVisit) {
        setVitals((prev) => ({
          ...prev,
          systolic_bp: lastVisit.systolic_bp ?? prev.systolic_bp,
          diastolic_bp: lastVisit.diastolic_bp ?? prev.diastolic_bp,
          random_glucose: lastVisit.random_glucose ?? prev.random_glucose,
          spo2: lastVisit.spo2 ?? prev.spo2,
          days_overdue_refill: deltas?.days_overdue_refill ?? prev.days_overdue_refill,
        }));
      }
      setScanBanner(`Scanned ABHA / Health ID: ${cleanId}`);
    }
  }

  function startWalkInRegistration() {
    const tempId = `TMP-${Math.floor(100000 + Math.random() * 900000)}`;
    setPatient({
      ...BLANK_PATIENT,
      abha_id: tempId,
      abha_address: 'unlinked-walkin@local',
    });
    setVitals(BLANK_VITALS);
    setOcrHistoryEntry(null);
    setScanBanner(`Walk-In Mode: Assigned offline temporary ID ${tempId} (no ABHA card required)`);
  }

  function simulateNewRandomAbha() {
    const pick = RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    const newAbha = `91-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`;
    const randomMobile = `9845${Math.floor(100000 + Math.random() * 900000)}`;
    const birthYear = new Date().getFullYear() - pick.age;

    handleDecodedQr(
      JSON.stringify({
        hidn: newAbha,
        hid: `${pick.name.toLowerCase().replace(/\s+/g, '.')}@abdm`,
        name: pick.name,
        gender: pick.gender,
        dob: `${birthYear}-06-15`,
        mobile: randomMobile,
      })
    );
    setVitals({
      systolic_bp: Math.floor(118 + Math.random() * 58),
      diastolic_bp: Math.floor(76 + Math.random() * 28),
      random_glucose: Math.floor(105 + Math.random() * 165),
      spo2: Math.random() > 0.2 ? 98 : 94,
      symptom_severity_score: Math.random() > 0.6 ? 1 : 0,
      symptoms_text: 'New camp screening intake',
      missed_doses_7d: Math.floor(Math.random() * 5),
      days_overdue_refill: Math.random() > 0.5 ? Math.floor(Math.random() * 14) : 0,
    });
  }

  function handleOcrHistoryImported(extracted) {
    setOcrHistoryEntry(extracted);
    setVitals((prev) => ({
      ...prev,
      ...(extracted.systolic_bp ? { systolic_bp: extracted.systolic_bp } : {}),
      ...(extracted.diastolic_bp ? { diastolic_bp: extracted.diastolic_bp } : {}),
      ...(extracted.random_glucose ? { random_glucose: extracted.random_glucose } : {}),
      ...(extracted.prescription
        ? {
            symptoms_text: prev.symptoms_text
              ? `${prev.symptoms_text}; Prior Rx: ${extracted.prescription}`
              : `Prior Rx: ${extracted.prescription}`,
          }
        : {}),
    }));
    setScanBanner(
      `OCR Slip Digitized (${extracted.visit_date}): Imported BP ${extracted.systolic_bp}/${extracted.diastolic_bp}, Sugar ${extracted.random_glucose}, Rx: ${extracted.prescription}`
    );
  }

  async function translateWithBhashiniIfNeeded(rawNote, sourceLang) {
    if (!rawNote || sourceLang === 'en') return rawNote;
    try {
      const resp = await fetch(`${API_BASE}/api/bhashini/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: rawNote,
          source_lang: sourceLang,
          target_lang: 'en',
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        return data.translated_text || rawNote;
      }
    } catch {
      // Offline mode: preserve original Indic script and queue for Bhashini NMT on sync
    }
    return `${rawNote} [Queued for Bhashini ${sourceLang}->en NMT]`;
  }

  async function startIndicVoiceNote() {
    if (isListening && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsListening(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Microphone not supported in this browser.');
      return;
    }

    try {
      setVoiceError('');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setIsTranscribing(true);
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const fd = new FormData();
        fd.append('audio', blob, 'asha_note.webm');
        fd.append('language_hint', lang === 'en' ? 'auto' : lang);
        try {
          const res = await fetch(`${API_BASE}/api/voice/indic-transcribe`, { method: 'POST', body: fd });
          const data = await res.json();
          const finalNote = (data.bilingual_text || data.english_translation || '').trim();
          if (finalNote) {
            setVoiceMeta({
              lang: data.detected_language || 'en',
              regional: data.regional_transcript || '',
              english: data.english_translation || finalNote,
            });
            setVitals((prev) => ({
              ...prev,
              symptoms_text: prev.symptoms_text ? `${prev.symptoms_text}; ${finalNote}` : finalNote,
            }));
          } else {
            setVoiceError(data.error || 'No speech detected. Try speaking closer to the mic.');
          }
        } catch (err) {
          setVoiceError('Could not reach backend Whisper ASR. Ensure backend is running.');
        } finally {
          setIsTranscribing(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsListening(true);
    } catch (err) {
      setIsListening(false);
      setVoiceError('Microphone permission denied.');
    }
  }

  function loadLongitudinalScenario(seedPatient, presetVitals) {
    handleDecodedQr(
      JSON.stringify({
        hidn: seedPatient.abha_id,
        hid: seedPatient.abha_address,
        name: seedPatient.name,
        gender: seedPatient.gender,
        dob: seedPatient.dob,
        mobile: seedPatient.mobile,
      })
    );
    setVitals((prev) => ({ ...prev, ...presetVitals }));
    setShowPresets(false);
  }

  const storedPatient = patient.abha_id ? findPatientByAbha(patient.abha_id) : null;
  const effectivePatientForDeltas = ocrHistoryEntry
    ? {
        ...(storedPatient || patient),
        history: [...(storedPatient?.history || []), ocrHistoryEntry],
      }
    : storedPatient;
  const liveDeltas = computePatientDeltas(
    effectivePatientForDeltas,
    vitals,
    vitals.days_overdue_refill
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setIsSubmitting(true);

    const normalizedSymptomNote = await translateWithBhashiniIfNeeded(
      vitals.symptoms_text,
      lang
    );

    const effectiveId =
      patient.abha_id.trim() || `TMP-${Math.floor(100000 + Math.random() * 900000)}`;
    const normalizedPatient = {
      ...patient,
      abha_id: effectiveId,
      name: patient.name.trim() || 'Walk-In Villager',
      age: Number(patient.age) || 45,
      mobile: patient.mobile.trim() || '9845000000',
      village: patient.village.trim() || 'Holebenavalli',
      ...(ocrHistoryEntry
        ? { history: [...(storedPatient?.history || []), ocrHistoryEntry] }
        : {}),
    };

    setIntakeError('');
    const vitalErrors = validateVitals({
      age: Number(patient.age),
      systolic_bp: Number(vitals.systolic_bp),
      diastolic_bp: Number(vitals.diastolic_bp),
      random_glucose: Number(vitals.random_glucose),
      spo2: Number(vitals.spo2),
      symptom_severity_score: Number(vitals.symptom_severity_score),
      missed_doses_7d: Number(vitals.missed_doses_7d),
      days_overdue_refill: Number(vitals.days_overdue_refill),
    });
    if (vitalErrors.length > 0) {
      setIntakeError(vitalErrors.join(' '));
      setIsSubmitting(false);
      return;
    }

    const savedPatient = upsertPatient(normalizedPatient);
    const patientWithOcr = ocrHistoryEntry
      ? { ...savedPatient, history: [...(savedPatient.history || []), ocrHistoryEntry] }
      : savedPatient;
    const deltas = computePatientDeltas(patientWithOcr, vitals, vitals.days_overdue_refill);

    const triage = await runOfflineTriage({
      age: savedPatient.age,
      gender: savedPatient.gender,
      systolic_bp: Number(vitals.systolic_bp),
      diastolic_bp: Number(vitals.diastolic_bp),
      random_glucose: Number(vitals.random_glucose),
      spo2: Number(vitals.spo2),
      symptom_severity_score: Number(vitals.symptom_severity_score),
      bp_sys_delta: deltas.bp_sys_delta,
      glucose_delta: deltas.glucose_delta,
      days_since_last_visit: deltas.days_since_last_visit,
      missed_doses_7d: Number(vitals.missed_doses_7d),
      days_overdue_refill: Number(deltas.days_overdue_refill),
    });

    const visitRecord = {
      visit_uuid: `visit-${Date.now()}`,
      abha_id: savedPatient.abha_id,
      patient_name: savedPatient.name,
      age: Number(savedPatient.age),
      gender: savedPatient.gender,
      mobile: savedPatient.mobile,
      village: savedPatient.village,
      visit_date: new Date().toISOString().split('T')[0],
      systolic_bp: Number(vitals.systolic_bp),
      diastolic_bp: Number(vitals.diastolic_bp),
      random_glucose: Number(vitals.random_glucose),
      spo2: Number(vitals.spo2),
      symptom_severity_score: Number(vitals.symptom_severity_score),
      symptoms_text: normalizedSymptomNote,
      source_language: lang,
      missed_doses_7d: Number(vitals.missed_doses_7d),
      days_overdue_refill: Number(deltas.days_overdue_refill),
      bp_sys_delta: deltas.bp_sys_delta,
      glucose_delta: deltas.glucose_delta,
      history: patientWithOcr.history || [],
      risk_score: triage.risk_score,
      risk_level: triage.risk_level,
      shap_drivers: triage.shap_drivers,
      prescription_text: '',
      doctor_signed_off: false,
    };

    const updatedVisits = saveVisitOffline(visitRecord);
    setRegistryCount(getAllPatients().length);
    setLastTriageResult({ ...visitRecord, engine_used: triage.engine_used });
    onVisitSaved(updatedVisits);
    setIsSubmitting(false);
  }

  const seededPatients = getAllPatients().slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-start sm:items-center gap-2">
              <QrCode className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5 sm:mt-0" />
              <span>{t.step1Title}</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="h-9 px-3 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap">
              <Database className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
              {registryCount} {t.patientsUnit}
            </span>

            <button
              type="button"
              onClick={() => setShowPresets((v) => !v)}
              className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
              {t.testScenarios}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 mb-4">
          <button
            type="button"
            onClick={async () => {
              if (scannerOpen) {
                await stopScanner();
                setScannerOpen(false);
              } else {
                setScannerOpen(true);
              }
            }}
            className="w-full sm:w-auto h-11 px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E66000] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
          >
            <QrCode className="w-4 h-4 shrink-0" />
            {scannerOpen ? t.closeQrBtn : t.scanQrBtn}
          </button>

          <button
            type="button"
            onClick={() => setOcrOpen(true)}
            className="w-full sm:w-auto h-11 px-4 rounded-xl bg-white hover:bg-orange-50/60 text-slate-800 border border-slate-200 hover:border-[#FF6B00]/50 text-xs font-medium inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#FF6B00] shrink-0" />
            {t.scanSlipBtn}
          </button>

          <button
            type="button"
            onClick={startWalkInRegistration}
            className="w-full sm:w-auto h-11 px-4 rounded-xl bg-white hover:bg-orange-50/60 text-slate-800 border border-slate-200 hover:border-[#FF6B00]/50 text-xs font-medium inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#FF6B00] shrink-0" />
            {t.walkInBtn}
          </button>

          <button
            type="button"
            onClick={simulateNewRandomAbha}
            className="w-full sm:w-auto h-11 px-4 rounded-xl bg-white hover:bg-orange-50/60 text-slate-800 border border-slate-200 hover:border-[#FF6B00]/50 text-xs font-medium inline-flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Shuffle className="w-4 h-4 text-[#FF6B00] shrink-0" />
            {t.randomAbhaBtn}
          </button>
        </div>

        {showPresets && (
          <div className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500">
              Demo Edge-Case Patients (7):
            </span>
            {[
              {
                label: '1. Acute HTN Crisis (Swaroop, 62y)',
                cls: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
                patient: { abha_id: '91-1001-2001-3001', abha_address: 'swaroop@abdm', name: 'Swaroop', gender: 'M', dob: '1964-04-12', mobile: '9845011001', history: [{ visit_date: '2026-10-18', systolic_bp: 152, random_glucose: 210 }, { visit_date: '2026-11-15', systolic_bp: 168, random_glucose: 235 }] },
                vitals: { systolic_bp: 188, diastolic_bp: 112, random_glucose: 265, spo2: 95, symptom_severity_score: 2, symptoms_text: 'Dizziness, headache', missed_doses_7d: 5, days_overdue_refill: 15 },
              },
              {
                label: '2. Silent Drift (Shishir, 58y)',
                cls: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
                patient: { abha_id: '91-1002-2002-3002', abha_address: 'shishir@abdm', name: 'Shishir', gender: 'M', dob: '1968-07-20', mobile: '9845011002', history: [{ visit_date: '2026-10-18', systolic_bp: 128, random_glucose: 142 }, { visit_date: '2026-11-15', systolic_bp: 136, random_glucose: 160 }] },
                vitals: { systolic_bp: 152, diastolic_bp: 94, random_glucose: 194, spo2: 98, symptom_severity_score: 0, symptoms_text: 'Asymptomatic — silent drift', missed_doses_7d: 4, days_overdue_refill: 8 },
              },
              {
                label: '3. Hypoglycemia <70 (Pannaga, 54y)',
                cls: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
                patient: { abha_id: '91-1003-2003-3003', abha_address: 'pannaga@abdm', name: 'Pannaga', gender: 'F', dob: '1972-02-14', mobile: '9845011003', history: [{ visit_date: '2026-11-15', systolic_bp: 118, random_glucose: 112 }] },
                vitals: { systolic_bp: 112, diastolic_bp: 72, random_glucose: 52, spo2: 97, symptom_severity_score: 3, symptoms_text: 'Sweating, tremors, confusion', missed_doses_7d: 1, days_overdue_refill: 0 },
              },
              {
                label: '4. Critical Hypoxia <=90% (Chinmai, 65y)',
                cls: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
                patient: { abha_id: '91-1004-2004-3004', abha_address: 'chinmai@abdm', name: 'Chinmai', gender: 'F', dob: '1961-11-05', mobile: '9845011004', history: [{ visit_date: '2026-11-15', systolic_bp: 132, random_glucose: 138 }] },
                vitals: { systolic_bp: 138, diastolic_bp: 86, random_glucose: 145, spo2: 86, symptom_severity_score: 3, symptoms_text: 'Breathlessness on exertion', missed_doses_7d: 2, days_overdue_refill: 3 },
              },
              {
                label: '5. Hypotensive Shock <90 (Ashwin, 48y)',
                cls: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
                patient: { abha_id: '91-1005-2005-3005', abha_address: 'ashwin@abdm', name: 'Ashwin', gender: 'M', dob: '1978-09-18', mobile: '9845011005', history: [{ visit_date: '2026-11-15', systolic_bp: 116, random_glucose: 104 }] },
                vitals: { systolic_bp: 82, diastolic_bp: 54, random_glucose: 108, spo2: 95, symptom_severity_score: 3, symptoms_text: 'Fainting episode, cold extremities', missed_doses_7d: 0, days_overdue_refill: 0 },
              },
              {
                label: '6. Moderate Gap (Dheemanth, 45y)',
                cls: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100',
                patient: { abha_id: '91-1006-2006-3006', abha_address: 'dheemanth@abdm', name: 'Dheemanth', gender: 'M', dob: '1981-05-09', mobile: '9845011006', history: [{ visit_date: '2026-11-15', systolic_bp: 136, random_glucose: 148 }] },
                vitals: { systolic_bp: 148, diastolic_bp: 92, random_glucose: 168, spo2: 98, symptom_severity_score: 1, symptoms_text: 'Mild fatigue, skipped evening dose', missed_doses_7d: 3, days_overdue_refill: 5 },
              },
              {
                label: '7. Routine Baseline (Abhiram, 34y)',
                cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
                patient: { abha_id: '91-1007-2007-3007', abha_address: 'abhiram@abdm', name: 'Abhiram', gender: 'M', dob: '1992-01-22', mobile: '9845011007' },
                vitals: { systolic_bp: 118, diastolic_bp: 76, random_glucose: 102, spo2: 99, symptom_severity_score: 0, symptoms_text: 'Routine checkup — no complaints', missed_doses_7d: 0, days_overdue_refill: 0 },
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => loadLongitudinalScenario(item.patient, item.vitals)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${item.cls}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {scannerOpen && (
          <div className="mb-4 rounded-xl border border-slate-800 bg-slate-950 text-white overflow-hidden shadow-lg">
            <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 border-b border-slate-800">
              <div className="flex items-center gap-2 text-xs font-semibold text-teal-300">
                <Camera className="w-4 h-4" />
                <span>ABHA QR Live Scanner</span>
              </div>
              <div className="flex items-center gap-2">
                {cameras.length > 1 && (
                  <select
                    value={activeCameraId}
                    onChange={(e) => setActiveCameraId(e.target.value)}
                    className="bg-slate-800 text-slate-200 text-[11px] rounded-lg px-2 py-1 border border-slate-700 focus:outline-none"
                  >
                    {cameras.map((cam, idx) => (
                      <option key={cam.id} value={cam.id}>
                        {cam.label || `Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await stopScanner();
                    setScannerOpen(false);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                  aria-label="Close scanner"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <style>{`
              @keyframes qrScanSweep {
                0% { transform: translateY(0px); }
                100% { transform: translateY(196px); }
              }
              @keyframes qrRingDraw {
                0% { stroke-dashoffset: 251; }
                100% { stroke-dashoffset: 0; }
              }
              @keyframes qrCheckDraw {
                0% { stroke-dashoffset: 48; }
                100% { stroke-dashoffset: 0; }
              }
              .qr-sweep-bar {
                animation: qrScanSweep 1.8s ease-in-out infinite alternate;
              }
              .qr-ring-anim {
                stroke-dasharray: 251;
                animation: qrRingDraw 0.45s ease-out forwards;
              }
              .qr-check-anim {
                stroke-dasharray: 48;
                animation: qrCheckDraw 0.45s ease-out forwards;
              }
            `}</style>

            <div className="relative p-4 flex flex-col items-center justify-center min-h-[260px]">
              {scanStage !== 'scanning' ? (
                <div className="py-6 flex flex-col items-center justify-center gap-3">
                  {scanStage === 'verifying' ? (
                    <>
                      <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                        <circle cx="48" cy="48" r="40" fill="none" stroke="#1E293B" strokeWidth="6" />
                        <circle
                          cx="48"
                          cy="48"
                          r="40"
                          fill="none"
                          stroke="#10B981"
                          strokeWidth="6"
                          strokeLinecap="round"
                          className="qr-ring-anim"
                        />
                      </svg>
                      <p className="text-xs font-bold text-emerald-400">
                        Decoding ABHA Health ID...
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="w-24 h-24 flex items-center justify-center scale-100 transition-transform duration-300">
                        <svg className="w-24 h-24" viewBox="0 0 68 68">
                          <circle
                            cx="34"
                            cy="34"
                            r="30"
                            fill="#064E3B"
                            stroke="#10B981"
                            strokeWidth="4"
                          />
                          <path
                            d="M20 34 L30 44 L48 24"
                            fill="none"
                            stroke="#10B981"
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="qr-check-anim"
                          />
                        </svg>
                      </div>
                      <p className="text-xs font-bold text-emerald-400">
                        ABHA Verified · Auto-Filling Patient Details
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div className="relative w-full max-w-[300px]">
                  <div id="abha-qr-reader" className="w-full rounded-xl overflow-hidden bg-black" />
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="relative w-56 h-56">
                      <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#FF6B00] rounded-tl-2xl" />
                      <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#FF6B00] rounded-tr-2xl" />
                      <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#FF6B00] rounded-bl-2xl" />
                      <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#FF6B00] rounded-br-2xl" />
                      <div className="qr-sweep-bar h-6 w-full bg-gradient-to-b from-[#FF6B00]/10 via-[#FF6B00]/45 to-[#FF6B00]/10 border-b-2 border-[#FF6B00]" />
                    </div>
                  </div>
                </div>
              )}

              {cameraStarting && !cameraError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 text-xs text-slate-300 gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-teal-400" />
                  <span>Starting camera...</span>
                </div>
              )}

              {cameraError && (
                <div className="mt-3 w-full max-w-sm rounded-xl bg-rose-950/60 border border-rose-500/40 p-3 text-center space-y-2.5">
                  <p className="text-xs text-rose-200">{cameraError}</p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCameraError('');
                        setScannerOpen(false);
                        setTimeout(() => setScannerOpen(true), 50);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Retry Camera
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 w-full max-w-[300px] text-[11px] text-slate-400">
                <span>Align ABHA QR inside frame</span>
                <label className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold inline-flex items-center gap-1 cursor-pointer transition">
                  <Camera className="w-3.5 h-3.5" />
                  Snap QR Photo
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleQrFileUpload}
                    className="hidden"
                  />
                </label>
                <label className="cursor-pointer text-teal-300 hover:text-teal-200 font-semibold flex items-center gap-1">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload QR Image</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleQrFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {scanBanner && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium flex items-center gap-2">
            <UserCheck className="w-4 h-4 shrink-0" />
            {scanBanner}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.abhaLabel}
            </label>
            <input
              type="text"
              placeholder="e.g. 91-4829-1034-5521"
              value={patient.abha_id}
              onChange={(e) => setPatient({ ...patient, abha_id: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs bg-slate-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t.nameLabel}</label>
            <input
              type="text"
              required
              placeholder="Enter full name"
              value={patient.name}
              onChange={(e) => setPatient({ ...patient, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.mobileLabel}
            </label>
            <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden focus-within:border-teal-600">
              <span className="px-3 py-2 bg-slate-100 text-slate-700 font-semibold text-xs border-r border-slate-300 select-none">
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit mobile"
                value={String(patient.mobile || '').replace(/^\+?91/, '').replace(/\D/g, '').slice(0, 10)}
                onChange={(e) =>
                  setPatient({
                    ...patient,
                    mobile: e.target.value.replace(/\D/g, '').slice(0, 10),
                  })
                }
                className="w-full px-3 py-2 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t.ageLabel}</label>
            <input
              type="number"
              required
              min="1"
              max="115"
              placeholder="e.g. 56"
              value={patient.age}
              onChange={(e) => setPatient({ ...patient, age: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.genderLabel}
            </label>
            <CustomSelect
              ariaLabel={t.genderLabel}
              value={patient.gender}
              onChange={(val) => setPatient({ ...patient, gender: val })}
              options={[
                { value: 'M', label: t.male, dotClass: 'bg-slate-400' },
                { value: 'F', label: t.female, dotClass: 'bg-[#FF6B00]' },
              ]}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.villageLabel}
            </label>
            <input
              type="text"
              value={patient.village}
              onChange={(e) => setPatient({ ...patient, village: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
        </div>

        {liveDeltas.hasHistory && liveDeltas.lastVisit && (
          <div className="mt-4 p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Prior Record ({liveDeltas.lastVisit.visit_date}):</strong> BP{' '}
              {liveDeltas.lastVisit.systolic_bp}/{liveDeltas.lastVisit.diastolic_bp} mmHg • Glucose{' '}
              {liveDeltas.lastVisit.random_glucose} mg/dL • Rx: {liveDeltas.lastVisit.prescription}
            </span>
            {vitals.systolic_bp && vitals.random_glucose && (
              <span className="font-semibold">
                Live Delta: BP{' '}
                {liveDeltas.bp_sys_delta >= 0
                  ? `+${liveDeltas.bp_sys_delta}`
                  : liveDeltas.bp_sys_delta}{' '}
                | Sugar{' '}
                {liveDeltas.glucose_delta >= 0
                  ? `+${liveDeltas.glucose_delta}`
                  : liveDeltas.glucose_delta}
              </span>
            )}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4"
      >
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          {t.step2Title}
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.sysBpLabel}
            </label>
            <input
              type="number"
              required
              placeholder="e.g. 148"
              value={vitals.systolic_bp}
              onChange={(e) => setVitals({ ...vitals, systolic_bp: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.diaBpLabel}
            </label>
            <input
              type="number"
              required
              placeholder="e.g. 92"
              value={vitals.diastolic_bp}
              onChange={(e) => setVitals({ ...vitals, diastolic_bp: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.sugarLabel}
            </label>
            <input
              type="number"
              required
              placeholder="e.g. 210"
              value={vitals.random_glucose}
              onChange={(e) => setVitals({ ...vitals, random_glucose: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t.spo2Label}</label>
            <input
              type="number"
              required
              value={vitals.spo2}
              onChange={(e) => setVitals({ ...vitals, spo2: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-semibold"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1">
              {t.missedDosesLabel}
            </label>
            <input
              type="number"
              min="0"
              max="7"
              value={vitals.missed_doses_7d}
              onChange={(e) => setVitals({ ...vitals, missed_doses_7d: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.overdueRefillLabel}
            </label>
            <input
              type="number"
              min="0"
              value={vitals.days_overdue_refill}
              onChange={(e) =>
                setVitals({ ...vitals, days_overdue_refill: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.symptomSeverityLabel}
            </label>
            <CustomSelect
              ariaLabel={t.symptomSeverityLabel}
              value={Number(vitals.symptom_severity_score)}
              onChange={(val) =>
                setVitals({ ...vitals, symptom_severity_score: Number(val) })
              }
              options={[
                {
                  value: 0,
                  label: t.sev0,
                  dotClass: 'bg-slate-400',
                  hoverClass: 'text-slate-700 hover:bg-[#FFF7ED]',
                },
                {
                  value: 1,
                  label: t.sev1,
                  dotClass: 'bg-amber-400',
                  hoverClass: 'text-slate-700 hover:bg-amber-50/70',
                },
                {
                  value: 2,
                  label: t.sev2,
                  dotClass: 'bg-[#FF6B00]',
                  hoverClass: 'text-slate-700 hover:bg-[#FFF7ED]',
                },
                {
                  value: 3,
                  label: t.sev3,
                  dotClass: 'bg-rose-500',
                  hoverClass: 'text-slate-700 hover:bg-rose-50/70',
                  badge: 'Urgent',
                },
              ]}
            />
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <label className="block text-xs font-semibold text-slate-600">
              {t.ashaNotesLabel}
            </label>
            <button
              type="button"
              onClick={startIndicVoiceNote}
              disabled={isTranscribing}
              className={`min-h-8 py-1.5 px-3 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 border whitespace-nowrap shrink-0 transition ${
                isListening
                  ? 'bg-rose-50 text-rose-700 border-rose-300'
                  : isTranscribing
                  ? 'bg-amber-50 text-amber-700 border-amber-300 cursor-wait'
                  : 'border-[#FF6B00]/30 bg-orange-50/70 text-[#FF6B00] hover:bg-orange-100/70 cursor-pointer'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-3.5 h-3.5" /> Recording... Click to Stop
                </>
              ) : isTranscribing ? (
                <>
                  <Mic className="w-3.5 h-3.5 animate-pulse" /> Transcribing (Whisper Medium)...
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5" /> Voice Input (Auto Indic + EN)
                </>
              )}
            </button>
          </div>
          {voiceError && (
            <p className="mb-1.5 text-xs text-rose-700 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200">
              {voiceError}
            </p>
          )}
          <input
            type="text"
            value={vitals.symptoms_text}
            onChange={(e) => setVitals({ ...vitals, symptoms_text: e.target.value })}
            placeholder="Describe or dictate patient complaints..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#FF6B00] focus:ring-4 focus:ring-[#FF6B00]/10 outline-none"
          />
          {voiceMeta && (
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {voiceMeta.regional && (
                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-950">
                  <span className="font-bold uppercase text-[10px] text-amber-700 block">
                    Detected ({voiceMeta.lang.toUpperCase()})
                  </span>
                  {voiceMeta.regional}
                </div>
              )}
              <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-950">
                <span className="font-bold uppercase text-[10px] text-emerald-700 block">
                  English Translation
                </span>
                {voiceMeta.english}
              </div>
            </div>
          )}
        </div>

        {intakeError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold">
            {intakeError}
          </div>
        )}

        <div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-11 mt-5 rounded-md bg-[#FF6B00] hover:bg-[#E66000] disabled:opacity-70 text-white font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? t.submittingBtn : t.submitBtn}
          </button>
        </div>
      </form>

      {lastTriageResult && (
        <div
          className={`rounded-xl border p-5 shadow-sm ${
            lastTriageResult.risk_level === 'HIGH'
              ? 'bg-rose-50 border-rose-200'
              : lastTriageResult.risk_level === 'MODERATE'
              ? 'bg-amber-50 border-amber-200'
              : 'bg-emerald-50 border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              {lastTriageResult.engine_used} • Added to Dr. Ravi&apos;s Queue
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-white shadow-xs">
              Risk Score: {(lastTriageResult.risk_score * 100).toFixed(1)}% (
              {lastTriageResult.risk_level})
            </span>
          </div>

          <p className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-1.5">
            {lastTriageResult.risk_level === 'ROUTINE' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600" />
            )}
            Top SHAP Reason Codes for {lastTriageResult.patient_name}:
          </p>

          <ul className="space-y-1.5 text-xs text-slate-800">
            {lastTriageResult.shap_drivers.length > 0 ? (
              lastTriageResult.shap_drivers.map((d, i) => (
                <li key={i} className="bg-white/80 px-3 py-1.5 rounded-lg flex justify-between">
                  <span>{d.label}</span>
                  <span className="font-mono font-bold text-rose-700">
                    +{(d.impact * 100).toFixed(0)}%
                  </span>
                </li>
              ))
            ) : (
              <li className="bg-white/80 px-3 py-1.5 rounded-lg">
                All vitals and adherence within stable baseline
              </li>
            )}
          </ul>
        </div>
      )}

      <PrescriptionOcrModal
        isOpen={ocrOpen}
        onClose={() => setOcrOpen(false)}
        onApplyHistory={handleOcrHistoryImported}
      />
    </div>
  );
}
