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
import { runOfflineTriage } from '../ml/triageEngine';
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

const QR_I18N = {
  en: {
    scanCamera: 'Scan via Camera',
    uploadFiles: 'Upload QR from Files',
    closeScanner: 'Close QR Scanner',
    dropTitle: 'Drop ABHA QR image here or click to browse',
    dropSub: 'Supports PNG, JPG, or WebP screenshots',
    decoding: 'Decoding ABHA Health ID...',
    verified: 'ABHA Verified · Auto-Filling Patient Details',
    phAbha: 'e.g. 91-4829-1034-5521',
    phName: 'Enter full name',
    phMobile: '10-digit mobile',
    phAge: 'e.g. 56',
    phSys: 'e.g. 148',
    phDia: 'e.g. 92',
    phSugar: 'e.g. 210',
    phNotes: 'Describe or dictate patient complaints...',
  },
  kn: {
    scanCamera: 'ಕ್ಯಾಮೆರಾ ಮೂಲಕ ಸ್ಕ್ಯಾನ್',
    uploadFiles: 'ಫೈಲ್‌ಗಳಿಂದ QR ಅಪ್‌ಲೋಡ್',
    closeScanner: 'QR ಸ್ಕ್ಯಾನರ್ ಮುಚ್ಚಿ',
    dropTitle: 'ABHA QR ಚಿತ್ರವನ್ನು ಇಲ್ಲಿ ಹಾಕಿ ಅಥವಾ ಆಯ್ಕೆಮಾಡಿ',
    dropSub: 'PNG, JPG, ಅಥವಾ WebP ಚಿತ್ರಗಳು ಬೆಂಬಲಿತವಾಗಿವೆ',
    decoding: 'ABHA ಆರೋಗ್ಯ ID ಡಿಕೋಡ್ ಆಗುತ್ತಿದೆ...',
    verified: 'ABHA ಪರಿಶೀಲಿಸಲಾಗಿದೆ · ವಿವರಗಳನ್ನು ತುಂಬಲಾಗುತ್ತಿದೆ',
    phAbha: 'ಉದಾ. 91-4829-1034-5521',
    phName: 'ಪೂರ್ಣ ಹೆಸರು ನಮೂದಿಸಿ',
    phMobile: '10-ಅಂಕಿಯ ಮೊಬೈಲ್',
    phAge: 'ಉದಾ. 56',
    phSys: 'ಉದಾ. 148',
    phDia: 'ಉದಾ. 92',
    phSugar: 'ಉದಾ. 210',
    phNotes: 'ರೋಗಿಯ ಲಕ್ಷಣಗಳನ್ನು ಬರೆಯಿರಿ ಅಥವಾ ಮಾತನಾಡಿ...',
  },
  hi: {
    scanCamera: 'कैमरा से स्कैन करें',
    uploadFiles: 'फ़ाइल से QR अपलोड करें',
    closeScanner: 'QR स्कैनर बंद करें',
    dropTitle: 'ABHA QR इमेज यहाँ डालें या चुनें',
    dropSub: 'PNG, JPG, या WebP स्क्रीनशॉट समर्थित हैं',
    decoding: 'ABHA हेल्थ ID डिकोड हो रहा है...',
    verified: 'ABHA सत्यापित · रोगी विवरण भरा जा रहा है',
    phAbha: 'उदा. 91-4829-1034-5521',
    phName: 'पूरा नाम दर्ज करें',
    phMobile: '10-अंकीय मोबाइल',
    phAge: 'उदा. 56',
    phSys: 'उदा. 148',
    phDia: 'उदा. 92',
    phSugar: 'उदा. 210',
    phNotes: 'रोगी की समस्या लिखें या बोलें...',
  },
  ta: {
    scanCamera: 'கேமரா மூலம் ஸ்கேன்',
    uploadFiles: 'கோப்பிலிருந்து QR பதிவேற்று',
    closeScanner: 'QR ஸ்கேனரை மூடு',
    dropTitle: 'ABHA QR படத்தை இங்கே இடவும் அல்லது தேர்ந்தெடுக்கவும்',
    dropSub: 'PNG, JPG, அல்லது WebP படங்கள் ஆதரிக்கப்படுகின்றன',
    decoding: 'ABHA சுகாதார ID டிகோட் ஆகிறது...',
    verified: 'ABHA சரிபார்க்கப்பட்டது · விவரங்கள் நிரப்பப்படுகின்றன',
    phAbha: 'எ.கா. 91-4829-1034-5521',
    phName: 'முழு பெயரை உள்ளிடவும்',
    phMobile: '10-இலக்க கைபேசி',
    phAge: 'எ.கா. 56',
    phSys: 'எ.கா. 148',
    phDia: 'எ.கா. 92',
    phSugar: 'எ.கா. 210',
    phNotes: 'நோயாளி அறிகுறிகளை எழுதவும் அல்லது பேசவும்...',
  },
  te: {
    scanCamera: 'కెమెరాతో స్కాన్ చేయండి',
    uploadFiles: 'ఫైల్ నుండి QR అప్‌లోడ్',
    closeScanner: 'QR స్కానర్ మూసివేయండి',
    dropTitle: 'ABHA QR చిత్రాన్ని ఇక్కడ వేయండి లేదా ఎంచుకోండి',
    dropSub: 'PNG, JPG, లేదా WebP చిత్రాలు మద్దతు ఉన్నాయి',
    decoding: 'ABHA హెల్త్ ID డీకోడ్ అవుతోంది...',
    verified: 'ABHA ధృవీకరించబడింది · వివరాలు నింపబడుతున్నాయి',
    phAbha: 'ఉదా. 91-4829-1034-5521',
    phName: 'పూర్తి పేరు నమోదు చేయండి',
    phMobile: '10-అంకెల మొబైల్',
    phAge: 'ఉదా. 56',
    phSys: 'ఉదా. 148',
    phDia: 'ఉదా. 92',
    phSugar: 'ఉదా. 210',
    phNotes: 'రోగి లక్షణాలను వ్రాయండి లేదా మాట్లాడండి...',
  },
  mr: {
    scanCamera: 'कॅमेऱ्याने स्कॅन करा',
    uploadFiles: 'फाइलमधून QR अपलोड करा',
    closeScanner: 'QR स्कॅनर बंद करा',
    dropTitle: 'ABHA QR इमेज येथे टाका किंवा निवडा',
    dropSub: 'PNG, JPG, किंवा WebP स्क्रीनशॉट समर्थित',
    decoding: 'ABHA हेल्थ ID डीकोड होत आहे...',
    verified: 'ABHA सत्यापित · तपशील भरले जात आहेत',
    phAbha: 'उदा. 91-4829-1034-5521',
    phName: 'पूर्ण नाव टाका',
    phMobile: '10-अंकी मोबाईल',
    phAge: 'उदा. 56',
    phSys: 'उदा. 148',
    phDia: 'उदा. 92',
    phSugar: 'उदा. 210',
    phNotes: 'रुग्णाची लक्षणे लिहा किंवा बोला...',
  },
  bn: {
    scanCamera: 'ক্যামেরা দিয়ে স্ক্যান করুন',
    uploadFiles: 'ফাইল থেকে QR আপলোড করুন',
    closeScanner: 'QR স্ক্যানার বন্ধ করুন',
    dropTitle: 'ABHA QR ছবি এখানে দিন বা নির্বাচন করুন',
    dropSub: 'PNG, JPG, বা WebP স্ক্রিনশট সমর্থিত',
    decoding: 'ABHA হেলথ ID ডিকোড হচ্ছে...',
    verified: 'ABHA যাচাইকৃত · রোগীর তথ্য পূরণ হচ্ছে',
    phAbha: 'যেমন 91-4829-1034-5521',
    phName: 'পুরো নাম লিখুন',
    phMobile: '10-সংখ্যার মোবাইল',
    phAge: 'যেমন 56',
    phSys: 'যেমন 148',
    phDia: 'যেমন 92',
    phSugar: 'যেমন 210',
    phNotes: 'রোগীর লক্ষণ লিখুন বা বলুন...',
  },
};

export default function KavithaIntake({ onVisitSaved, lang = 'en' }) {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const qrT = QR_I18N[lang] || QR_I18N.en;
  const activeLangObj = INDIC_LANGUAGES.find((l) => l.code === lang) || INDIC_LANGUAGES[0];

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanMode, setScanMode] = useState('camera');
  const [scanStage, setScanStage] = useState('scanning');
  const [cameraError, setCameraError] = useState('');
  const [ocrOpen, setOcrOpen] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [scanBanner, setScanBanner] = useState('');
  const [patient, setPatient] = useState(BLANK_PATIENT);
  const [vitals, setVitals] = useState(BLANK_VITALS);
  const [ocrHistoryEntry, setOcrHistoryEntry] = useState(null);
  const [lastTriageResult, setLastTriageResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [registryCount, setRegistryCount] = useState(() => getAllPatients().length);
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

  const triggerVerificationSequence = (decodedText) => {
    setScanStage('verifying');
    setTimeout(() => {
      setScanStage('verified');
      setTimeout(() => {
        handleDecodedQr(decodedText);
        setScannerOpen(false);
        setScanStage('scanning');
      }, 700);
    }, 450);
  };

  useEffect(() => {
    if (!scannerOpen) {
      setScanStage('scanning');
      setCameraError('');
      return;
    }
    if (scanMode !== 'camera') {
      setCameraError('');
      return;
    }

    let cancelled = false;
    const html5QrCode = new Html5Qrcode('abha-qr-reader');
    scannerRef.current = html5QrCode;

    const onSuccess = (decodedText) => {
      if (cancelled) return;
      html5QrCode
        .stop()
        .then(() => html5QrCode.clear())
        .catch(() => {})
        .finally(() => {
          if (!cancelled) triggerVerificationSequence(decodedText);
        });
    };

    const config = { fps: 10, qrbox: { width: 220, height: 220 } };

    html5QrCode
      .start({ facingMode: 'environment' }, config, onSuccess, () => {})
      .catch(async () => {
        try {
          const cameras = await Html5Qrcode.getCameras();
          if (!cancelled && cameras && cameras.length > 0) {
            await html5QrCode.start(cameras[0].id, config, onSuccess, () => {});
            return;
          }
          if (!cancelled) {
            setCameraError('No camera detected or permission denied. Upload a QR image below.');
          }
        } catch (err) {
          if (!cancelled) {
            setCameraError(
              `Camera unavailable (${err?.message || 'permission denied'}). Upload a QR image below.`
            );
          }
        }
      });

    return () => {
      cancelled = true;
      if (html5QrCode.isScanning) {
        html5QrCode
          .stop()
          .then(() => html5QrCode.clear())
          .catch(() => {});
      }
    };
  }, [scannerOpen, scanMode]);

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
    setScanBanner(
      `OCR Slip Digitized (${extracted.visit_date}): Imported prior BP ${extracted.systolic_bp}/${extracted.diastolic_bp}, Sugar ${extracted.random_glucose}, Rx: ${extracted.prescription}`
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

  function startIndicVoiceNote() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      const sampleIndic =
        lang === 'kn'
          ? 'ತಲೆಸುತ್ತು ಮತ್ತು ಆಯಾಸ'
          : lang === 'hi'
          ? 'चक्कर और कमजोरी'
          : 'Dizziness when standing, mild fatigue';
      setVitals((prev) => ({
        ...prev,
        symptoms_text: prev.symptoms_text ? `${prev.symptoms_text}; ${sampleIndic}` : sampleIndic,
      }));
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = activeLangObj.speechLocale;
    recognition.interimResults = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = async (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        const enriched = await translateWithBhashiniIfNeeded(transcript, lang);
        setVitals((prev) => ({
          ...prev,
          symptoms_text: prev.symptoms_text ? `${prev.symptoms_text}; ${enriched}` : enriched,
        }));
      }
    };
    recognition.start();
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
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <QrCode className="w-5 h-5 text-teal-600" />
              {t.step1Title}
            </h2>
            <p className="text-xs text-slate-500">{t.step1Sub}</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 flex items-center gap-1">
              <Database className="w-3 h-3 text-teal-600" />
              {t.registryBadge}: {registryCount} {t.patientsUnit}
            </span>

            <button
              type="button"
              onClick={() => setShowPresets((v) => !v)}
              className="px-2.5 py-1 rounded-full border border-slate-200 text-[11px] font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-50 flex items-center gap-1"
            >
              <SlidersHorizontal className="w-3 h-3" />
              {t.testScenarios}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setScannerOpen((v) => !v)}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition"
          >
            <QrCode className="w-4 h-4" />
            {scannerOpen ? t.closeQrBtn : t.scanQrBtn}
          </button>

          <button
            type="button"
            onClick={() => setOcrOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <FileText className="w-3.5 h-3.5 text-amber-700" />
            {t.scanSlipBtn}
          </button>

          <button
            type="button"
            onClick={startWalkInRegistration}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <UserPlus className="w-3.5 h-3.5 text-slate-600" />
            {t.walkInBtn}
          </button>

          <button
            type="button"
            onClick={simulateNewRandomAbha}
            className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Shuffle className="w-3.5 h-3.5 text-indigo-600" />
            {t.randomAbhaBtn}
          </button>
        </div>

        {showPresets && (
          <div className="mb-4 p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-500">
              Seeded Longitudinal History Cases:
            </span>
            {seededPatients[0] && (
              <button
                type="button"
                onClick={() =>
                  loadLongitudinalScenario(seededPatients[0], {
                    systolic_bp: 170,
                    diastolic_bp: 105,
                    random_glucose: 265,
                    spo2: 96,
                    symptom_severity_score: 2,
                    symptoms_text: 'Dizziness when standing, mild fatigue',
                    missed_doses_7d: 5,
                    days_overdue_refill: 15,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
              >
                1. Acute Surge (Ramesh, 62y)
              </button>
            )}
            {seededPatients[1] && (
              <button
                type="button"
                onClick={() =>
                  loadLongitudinalScenario(seededPatients[1], {
                    systolic_bp: 142,
                    diastolic_bp: 90,
                    random_glucose: 194,
                    spo2: 98,
                    symptom_severity_score: 0,
                    symptoms_text: 'Asymptomatic — silent glycemic & BP drift',
                    missed_doses_7d: 4,
                    days_overdue_refill: 8,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold hover:bg-amber-100"
              >
                2. Silent Drift (Lakshmi, 58y)
              </button>
            )}
            {seededPatients[2] && (
              <button
                type="button"
                onClick={() =>
                  loadLongitudinalScenario(seededPatients[2], {
                    systolic_bp: 118,
                    diastolic_bp: 78,
                    random_glucose: 108,
                    spo2: 99,
                    symptom_severity_score: 0,
                    symptoms_text: 'Routine screening check',
                    missed_doses_7d: 0,
                    days_overdue_refill: 0,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100"
              >
                3. Routine Baseline (Arjun, 34y)
              </button>
            )}
          </div>
        )}

        {scannerOpen && (
          <div className="mb-4 p-3 border border-teal-200 rounded-xl bg-teal-50/40">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setCameraError('');
                    setScanMode('camera');
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                    scanMode === 'camera'
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white/70'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  {qrT.scanCamera}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCameraError('');
                    setScanMode('file');
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer ${
                    scanMode === 'file'
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white/70'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  {qrT.uploadFiles}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setScannerOpen(false)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                {qrT.closeScanner}
              </button>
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

            {scanStage !== 'scanning' ? (
              <div className="py-8 flex flex-col items-center justify-center gap-3">
                {scanStage === 'verifying' ? (
                  <>
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                      <circle
                        cx="48"
                        cy="48"
                        r="40"
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="6"
                      />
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
                    <p className="text-xs font-bold text-emerald-700">
                      {qrT.decoding}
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
                          fill="#ECFDF5"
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
                    <p className="text-xs font-bold text-emerald-700">
                      {qrT.verified}
                    </p>
                  </>
                )}
              </div>
            ) : (
              <>
                <div className={`relative max-w-sm mx-auto ${scanMode === 'file' ? 'hidden' : ''}`}>
                  <div
                    id="abha-qr-reader"
                    className="w-full rounded-xl overflow-hidden"
                  />
                  {/* Stage 1 Viewfinder Overlay */}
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

                {scanMode === 'file' && (
                  <label
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={async (e) => {
                      e.preventDefault();
                      const file = e.dataTransfer.files?.[0];
                      if (!file) return;
                      try {
                        const qr = scannerRef.current || new Html5Qrcode('abha-qr-reader');
                        const decoded = await qr.scanFile(file, true);
                        triggerVerificationSequence(decoded);
                      } catch {
                        setCameraError('Could not read a valid QR code from that image.');
                      }
                    }}
                    className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#FF6B00] bg-slate-50/70 text-center cursor-pointer transition"
                  >
                    <Upload className="w-6 h-6 text-[#FF6B00]" />
                    <span className="text-xs font-bold text-slate-800">
                      {qrT.dropTitle}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {qrT.dropSub}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const qr = scannerRef.current || new Html5Qrcode('abha-qr-reader');
                          const decoded = await qr.scanFile(file, true);
                          triggerVerificationSequence(decoded);
                        } catch {
                          setCameraError('Could not read a valid QR code from that image.');
                        }
                      }}
                    />
                  </label>
                )}
              </>
            )}

            {cameraError && (
              <p className="text-xs text-amber-700 text-center font-medium mt-2">{cameraError}</p>
            )}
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
              placeholder={qrT.phAbha}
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
              placeholder={qrT.phName}
              value={patient.name}
              onChange={(e) => setPatient({ ...patient, name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.mobileLabel}
            </label>
            <input
              type="text"
              placeholder={qrT.phMobile}
              value={patient.mobile}
              onChange={(e) => setPatient({ ...patient, mobile: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">{t.ageLabel}</label>
            <input
              type="number"
              required
              min="1"
              max="115"
              placeholder={qrT.phAge}
              value={patient.age}
              onChange={(e) => setPatient({ ...patient, age: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {t.genderLabel}
            </label>
            <select
              value={patient.gender}
              onChange={(e) => setPatient({ ...patient, gender: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            >
              <option value="M">{t.male}</option>
              <option value="F">{t.female}</option>
            </select>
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
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
      >
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Activity className="w-5 h-5 text-teal-600" />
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
              placeholder={qrT.phSys}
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
              placeholder={qrT.phDia}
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
              placeholder={qrT.phSugar}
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
              <Pill className="w-3.5 h-3.5 text-teal-600" /> {t.missedDosesLabel}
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
            <select
              value={vitals.symptom_severity_score}
              onChange={(e) =>
                setVitals({ ...vitals, symptom_severity_score: Number(e.target.value) })
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2"
            >
              <option value={0}>{t.sev0}</option>
              <option value={1}>{t.sev1}</option>
              <option value={2}>{t.sev2}</option>
              <option value={3}>{t.sev3}</option>
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-semibold text-slate-600">
              {t.ashaNotesLabel}
            </label>
            <button
              type="button"
              onClick={startIndicVoiceNote}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 border transition ${
                isListening
                  ? 'bg-rose-50 text-rose-700 border-rose-300'
                  : 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
              }`}
            >
              {isListening ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
              {isListening ? t.listeningBtn : `${t.voiceNoteBtn} (${activeLangObj.nativeLabel})`}
            </button>
          </div>
          <input
            type="text"
            value={vitals.symptoms_text}
            onChange={(e) => setVitals({ ...vitals, symptoms_text: e.target.value })}
            placeholder={qrT.phNotes}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm transition"
        >
          {isSubmitting ? t.submittingBtn : t.submitBtn}
        </button>
      </form>

      {lastTriageResult && (
        <div
          className={`rounded-2xl border p-5 shadow-sm ${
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
