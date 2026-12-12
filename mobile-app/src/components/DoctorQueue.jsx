import VitalsTrendChart from './VitalsTrendChart';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Stethoscope,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  AlertTriangle,
  BarChart2,
  Mic,
  MicOff,
  BookOpen,
  FileText,
  MapPin,
  Search,
  CheckCircle2,
  Clock,
  Activity,
  Droplets,
  HeartPulse,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  UserCheck,
  Filter,
  X,
} from 'lucide-react';
import { saveVisitOffline } from '../db/localStore';
import {
  extractClinicalEntities,
  getIcmrGuidelineAdvice,
  checkPrescriptionGuardrails,
} from '../ml/clinicalNer';

const ENTITY_COLORS = {
  DRUG: 'bg-[#FFF7ED] text-[#FF6B00] border-[#FF6B00]/30',
  DOSAGE: 'bg-[#FFF7ED] text-indigo-800 border-[#FF6B00]/30',
  FREQUENCY: 'bg-purple-50 text-purple-800 border-purple-200',
  DURATION: 'bg-[#FFF7ED] text-[#FF6B00] border-[#FF6B00]/30',
  FOLLOWUP: 'bg-[#FFF7ED] text-[#FF6B00] border-[#FF6B00]/30',
};

const RISK_STYLES = {
  HIGH: {
    badge: 'bg-[#FFF7ED] text-[#FF6B00] border-[#FF6B00]/30',
    accent: 'border-l-[#FF6B00]',
    dot: 'bg-[#FFF7ED]0',
    softBg: 'bg-[#FFF7ED]',
  },
  MODERATE: {
    badge: 'bg-[#FFF7ED] text-[#FF6B00] border-[#FF6B00]/30',
    accent: 'border-l-[#FF6B00]',
    dot: 'bg-[#FFF7ED]0',
    softBg: 'bg-[#FFF7ED]',
  },
  LOW: {
    badge: 'bg-[#FFF7ED] text-[#FF6B00] border-[#FF6B00]/30',
    accent: 'border-l-[#FF6B00]',
    dot: 'bg-[#FFF7ED]0',
    softBg: 'bg-[#FFF7ED]',
  },
};

function getRiskStyle(level) {
  const key = (level || '').toUpperCase();
  return RISK_STYLES[key] || RISK_STYLES.LOW;
}

const DOC_I18N = {
  en: {
    totalQueue: 'Total Queue',
    highRisk: 'High Risk',
    pendingReview: 'Pending Review',
    hitlVerified: 'HITL Verified',
    allTiers: 'All Tiers',
    bp: 'Blood Pressure',
    sugar: 'Random Sugar',
    refillOverdue: 'Medicine Gap',
    signedOff: 'Signed Off (HITL Verified)',
    searchPh: 'Search name, ABHA ID, village...',
    rank: 'Rank',
    daysUnit: 'days',
    queueTitle: 'Dr. Ravi — Patient Queue',
    clinicalSuggestions: "Clinical Suggestions (Doctor's Decision):",
    topRiskFactors: 'Top Risk Factors',
    voiceRxTitle: 'Voice Dictation & Structured Rx Parser',
    dictateBtn: 'Dictate Rx',
    demoClipBtn: 'Demo Voice Clip',
    signIssueBtn: 'Sign & Issue Rx (Dr. Ravi)',
  },
  kn: {
    totalQueue: 'ಒಟ್ಟು ಸರದಿ',
    highRisk: 'ಹೆಚ್ಚಿನ ಅಪಾಯ',
    pendingReview: 'ಪರಿಶೀಲನೆ ಬಾಕಿ',
    hitlVerified: 'HITL ದೃಢೀಕರಿಸಿದ',
    allTiers: 'ಎಲ್ಲಾ ಹಂತಗಳು',
    bp: 'ರಕ್ತದೊತ್ತಡ',
    sugar: 'ರಕ್ತದ ಸಕ್ಕರೆ',
    refillOverdue: 'ಮಾತ್ರೆ ಬಾಕಿ',
    signedOff: 'ಅನುಮೋದಿಸಲಾಗಿದೆ (HITL)',
    searchPh: 'ಹೆಸರು, ABHA ID, ಗ್ರಾಮ ಹುಡುಕಿ...',
    rank: 'ಶ್ರೇಣಿ',
    daysUnit: 'ದಿನಗಳು',
    queueTitle: 'ಡಾ. ರವಿ — ರೋಗಿಗಳ ಸರದಿ',
    clinicalSuggestions: 'ವೈದ್ಯಕೀಯ ಸಲಹೆಗಳು (ವೈದ್ಯರ ನಿರ್ಧಾರ):',
    topRiskFactors: 'ಪ್ರಮುಖ ಅಪಾಯದ ಅಂಶಗಳು',
    voiceRxTitle: 'ಧ್ವನಿ ಔಷಧಿ ಚೀಟಿ (Rx ಪಾರ್ಸರ್)',
    dictateBtn: 'ಧ್ವನಿ Rx',
    demoClipBtn: 'ಡೆಮೊ ಧ್ವನಿ',
    signIssueBtn: 'ಅನುಮೋದಿಸಿ ಮತ್ತು Rx ನೀಡಿ (ಡಾ. ರವಿ)',
  },
  hi: {
    totalQueue: 'कुल कतार',
    highRisk: 'उच्च जोखिम',
    pendingReview: 'समीक्षा बाकी',
    hitlVerified: 'HITL सत्यापित',
    allTiers: 'सभी स्तर',
    bp: 'रक्तचाप (BP)',
    sugar: 'रक्त शर्करा',
    refillOverdue: 'दवा बकाया',
    signedOff: 'हस्ताक्षरित (HITL सत्यापित)',
    searchPh: 'नाम, ABHA ID, गाँव खोजें...',
    rank: 'रैंक',
    daysUnit: 'दिन',
    queueTitle: 'डॉ. रवि — रोगी कतार',
    clinicalSuggestions: 'चिकित्सा सुझाव (डॉक्टर का निर्णय):',
    topRiskFactors: 'प्रमुख जोखिम कारक',
    voiceRxTitle: 'वॉइस डिक्टेशन और Rx पार्सर',
    dictateBtn: 'बोलें Rx',
    demoClipBtn: 'डेमो क्लिप',
    signIssueBtn: 'हस्ताक्षर करें और Rx दें (डॉ. रवि)',
  },
  ta: {
    totalQueue: 'மொத்த வரிசை',
    highRisk: 'உயர் ஆபத்து',
    pendingReview: 'நிலுவையில்',
    hitlVerified: 'HITL சரிபார்க்கப்பட்டது',
    allTiers: 'அனைத்து நிலைகள்',
    bp: 'இரத்த அழுத்தம்',
    sugar: 'இரத்த சர்க்கரை',
    refillOverdue: 'மருந்து தாமதம்',
    signedOff: 'கையொப்பமிடப்பட்டது',
    searchPh: 'பெயர், ABHA ID, கிராமம் தேடு...',
    rank: 'தரவரிசை',
    daysUnit: 'நாட்கள்',
  },
  te: {
    totalQueue: 'మొత్తం క్యూ',
    highRisk: 'అధిక ప్రమాదం',
    pendingReview: 'సమీక్ష పెండింగ్',
    hitlVerified: 'HITL ధృవీకరించబడింది',
    allTiers: 'అన్ని స్థాయిలు',
    bp: 'రక్తపోటు (BP)',
    sugar: 'బ్లడ్ షుగర్',
    refillOverdue: 'మందులు ఆలస్యం',
    signedOff: 'సంతకం చేయబడింది',
    searchPh: 'పేరు, ABHA ID, గ్రామం వెతకండి...',
    rank: 'ర్యాంక్',
    daysUnit: 'రోజులు',
    queueTitle: 'డా. రవి — రోగుల క్యూ',
    clinicalSuggestions: 'వైద్య సూచనలు (డాక్టర్ నిర్ణయం):',
    topRiskFactors: 'ప్రధాన ప్రమాద కారకాలు',
    voiceRxTitle: 'వాయిస్ Rx & పార్సర్',
    dictateBtn: 'వాయిస్ Rx',
    demoClipBtn: 'డెమో క్లిప్',
    signIssueBtn: 'సంతకం & Rx ఇవ్వండి (డా. రవి)',
  },
  mr: {
    totalQueue: 'एकूण रांग',
    highRisk: 'उच्च जोखीम',
    pendingReview: 'पुनरावलोकन बाकी',
    hitlVerified: 'HITL सत्यापित',
    allTiers: 'सर्व स्तर',
    bp: 'रक्तदाब (BP)',
    sugar: 'रक्तातील साखर',
    refillOverdue: 'औषध थकीत',
    signedOff: 'स्वाक्षरीकृत (HITL)',
    searchPh: 'नाव, ABHA ID, गाव शोधा...',
    rank: 'रँक',
    daysUnit: 'दिवस',
  },
  bn: {
    totalQueue: 'মোট সারি',
    highRisk: 'উচ্চ ঝুঁকি',
    pendingReview: 'পর্যালোচনা বাকি',
    hitlVerified: 'HITL যাচাইকৃত',
    allTiers: 'সকল স্তর',
    bp: 'রক্তচাপ (BP)',
    sugar: 'রক্তে শর্করা',
    refillOverdue: 'ওষুধ বকেয়া',
    signedOff: 'স্বাক্ষরিত (HITL)',
    searchPh: 'নাম, ABHA ID, গ্রাম খুঁজুন...',
    rank: 'র‍্যাঙ্ক',
    daysUnit: 'দিন',
    queueTitle: 'ডাঃ রবি — রোগীর সারি',
    clinicalSuggestions: 'চিকিৎসা পরামর্শ (ডাক্তারের সিদ্ধান্ত):',
    topRiskFactors: 'প্রধান ঝুঁকির কারণ',
    voiceRxTitle: 'ভয়েস Rx ও পার্সার',
    dictateBtn: 'ভয়েস Rx',
    demoClipBtn: 'ডেমো ক্লিপ',
    signIssueBtn: 'স্বাক্ষর ও Rx দিন (ডাঃ রবি)',
  },
};

export default function DoctorQueue({ visits, onVisitsUpdated, lang = 'en' }) {
  const docT = { ...DOC_I18N.en, ...(DOC_I18N[lang] || {}) };
  const [rxDrafts, setRxDrafts] = useState({});
  const [transcripts, setTranscripts] = useState({});
  const [recordingId, setRecordingId] = useState(null);
  const [transcribingId, setTranscribingId] = useState(null);
  const [voiceError, setVoiceError] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const [openGuidelineId, setOpenGuidelineId] = useState(null);
  const [selectedVisitId, setSelectedVisitId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [villageFilter, setVillageFilter] = useState('');
  const [showClusters, setShowClusters] = useState(true);
  const recognitionRef = useRef(null);

  const stats = useMemo(() => {
    let high = 0;
    let moderate = 0;
    let low = 0;
    let signedOff = 0;
    for (const v of visits) {
      const risk = (v.risk_level || v.riskTier || '').toUpperCase();
      if (risk === 'HIGH') high += 1;
      else if (risk === 'MODERATE') moderate += 1;
      else low += 1;
      if (v.doctor_signed_off) signedOff += 1;
    }
    return {
      total: visits.length,
      high,
      moderate,
      low,
      signedOff,
      pending: visits.length - signedOff,
    };
  }, [visits]);

  const highRiskVillageClusters = useMemo(() => {
    const byVillage = new Map();
    for (const v of visits) {
      const villageName = (v.village || '').trim() || 'Unassigned Village';
      const patientKey = v.abha_id || v.visit_uuid;
      if (!byVillage.has(villageName)) {
        byVillage.set(villageName, {
          village: villageName,
          patientKeys: new Set(),
          highRiskKeys: new Set(),
        });
      }
      const entry = byVillage.get(villageName);
      entry.patientKeys.add(patientKey);
      const risk = (v.risk_level || v.riskTier || '').toUpperCase();
      if (risk === 'HIGH') {
        entry.highRiskKeys.add(patientKey);
      }
    }
    return Array.from(byVillage.values())
      .map((item) => ({
        village: item.village,
        totalCount: item.patientKeys.size,
        highCount: item.highRiskKeys.size,
      }))
      .filter((c) => c.highCount >= 2)
      .sort((a, b) => b.highCount - a.highCount);
  }, [visits]);

  const filteredVisits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...visits]
      .sort((a, b) => (Number(b.risk_score) || 0) - (Number(a.risk_score) || 0))
      .map((v, idx) => ({ visit: v, rank: idx + 1 }))
      .filter(({ visit: v }) => {
        const risk = (v.risk_level || v.riskTier || '').toUpperCase();
        if (riskFilter !== 'ALL' && risk !== riskFilter) return false;
        if (statusFilter === 'PENDING' && v.doctor_signed_off) return false;
        if (statusFilter === 'SIGNED' && !v.doctor_signed_off) return false;
        if (villageFilter && ((v.village || '').trim() || 'Unassigned Village') !== villageFilter) {
          return false;
        }
        if (q) {
          const hay = `${v.patient_name || ''} ${v.abha_id || ''} ${v.village || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [visits, searchQuery, riskFilter, statusFilter, villageFilter]);

  useEffect(() => {
    if (filteredVisits.length === 0) {
      setSelectedVisitId(null);
      return;
    }
    const stillVisible = filteredVisits.some(({ visit }) => visit.visit_uuid === selectedVisitId);
    if (!stillVisible) {
      setSelectedVisitId(filteredVisits[0].visit.visit_uuid);
    }
  }, [filteredVisits, selectedVisitId]);

  const selectedEntry = useMemo(
    () => filteredVisits.find(({ visit }) => visit.visit_uuid === selectedVisitId) || filteredVisits[0] || null,
    [filteredVisits, selectedVisitId]
  );

  const selectedIndexInFiltered = useMemo(() => {
    if (!selectedEntry) return -1;
    return filteredVisits.findIndex(({ visit }) => visit.visit_uuid === selectedEntry.visit.visit_uuid);
  }, [filteredVisits, selectedEntry]);

  function applyDictationText(visitUuid, spokenText) {
    setTranscripts((prev) => ({ ...prev, [visitUuid]: spokenText }));
    const { structuredRx } = extractClinicalEntities(spokenText);
    setRxDrafts((prev) => ({ ...prev, [visitUuid]: structuredRx }));
  }

  async function toggleVoiceDictation(visit) {
    if (recordingId === visit.visit_uuid && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingId(null);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Microphone not supported. Use Demo Voice Clip or type Rx below.');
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
        setTranscribingId(visit.visit_uuid);
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const fd = new FormData();
        fd.append('audio', blob, 'doctor_rx.webm');
        fd.append('language_hint', 'auto');
        const apiBase =
          import.meta.env.VITE_API_BASE ||
          localStorage.getItem('ss_api_base') ||
          (window.Capacitor?.isNativePlatform?.()
            ? 'http://10.91.97.97:8000'
            : `http://${window.location.hostname}:8000`);
        try {
          const res = await fetch(`${apiBase}/api/voice/indic-transcribe`, { method: 'POST', body: fd });
          const data = await res.json();
          const text = (data.english_translation || data.bilingual_text || '').trim();
          if (text) {
            applyDictationText(visit.visit_uuid, text);
          } else {
            setVoiceError(data.error || 'No speech detected. Use Demo Voice Clip or type Rx below.');
          }
        } catch {
          setVoiceError('Could not reach backend Whisper ASR. Use Demo Voice Clip or type Rx below.');
        } finally {
          setTranscribingId(null);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingId(visit.visit_uuid);
    } catch {
      setRecordingId(null);
      setVoiceError('Microphone permission denied. Use Demo Voice Clip or type Rx below.');
    }
  }

  function handleSignOff(visit, advanceNext = false) {
    const prescription =
      rxDrafts[visit.visit_uuid] ??
      visit.prescription_text ??
      'Tab Metformin 500mg BD + Tab Amlodipine 5mg OD (30 days); ASHA 3-day BP check';

    const updated = saveVisitOffline({
      ...visit,
      prescription_text: prescription,
      doctor_signed_off: true,
    });
    onVisitsUpdated(updated);

    if (advanceNext && filteredVisits.length > 1) {
      const nextPending = filteredVisits.find(
        ({ visit: candidate }) =>
          candidate.visit_uuid !== visit.visit_uuid && !candidate.doctor_signed_off
      );
      if (nextPending) {
        setSelectedVisitId(nextPending.visit.visit_uuid);
      }
    }
  }

  function goToAdjacent(offset) {
    if (selectedIndexInFiltered < 0) return;
    const nextIdx = selectedIndexInFiltered + offset;
    if (nextIdx >= 0 && nextIdx < filteredVisits.length) {
      setSelectedVisitId(filteredVisits[nextIdx].visit.visit_uuid);
    }
  }

  if (visits.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center shadow-xs">
        <div className="w-12 h-12 rounded-xl bg-[#FFF7ED] text-[#FF6B00] flex items-center justify-center mx-auto mb-3">
          <Stethoscope className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">No Patients in Camp Queue Yet</h3>
        <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">
          Switch to <strong>Kavitha (ABHA Intake)</strong>, scan Ramesh or Lakshmi&apos;s ABHA QR card, and submit vitals to populate the AI-ranked triage console.
        </p>
      </div>
    );
  }

  const v = selectedEntry?.visit;
  const vRank = selectedEntry?.rank;
  const vStyle = v ? getRiskStyle(v.risk_level || v.riskTier) : null;
  const activeTranscript = v ? transcripts[v.visit_uuid] || '' : '';
  const currentRx = v
    ? rxDrafts[v.visit_uuid] ??
      v.prescription_text ??
      'Tab Metformin 500mg BD + Tab Amlodipine 5mg OD (30 days); ASHA 3-day BP check'
    : '';
  const { entities } = v ? extractClinicalEntities(activeTranscript || currentRx) : { entities: [] };
  const guardrailAlerts = v ? checkPrescriptionGuardrails(currentRx, v) : [];
  const guidelines = v ? getIcmrGuidelineAdvice(v) : [];
  const priorHistory = v
    ? (() => {
        const embedded = (Array.isArray(v.history) ? v.history : []).filter(
          (h) => !h.visit_uuid || h.visit_uuid !== v.visit_uuid
        );
        if (embedded.length > 0) return embedded;
        return visits
          .filter(
            (other) =>
              other.abha_id &&
              other.abha_id === v.abha_id &&
              other.visit_uuid !== v.visit_uuid &&
              (other.visit_date || '') <= (v.visit_date || '')
          )
          .sort((a, b) => (a.visit_date || '').localeCompare(b.visit_date || ''));
      })()
    : [];
  const hasCriticalGuardrail = guardrailAlerts.some((a) => a.severity === 'CRITICAL');

  return (
    <div className="space-y-4">
      {/* Console Header & Clinical KPI Strip */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center shadow-xs shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                {docT.queueTitle || 'Dr. Ravi — Patient Queue'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              {stats.signedOff}/{stats.total} Signed Off
            </span>
          </div>
        </div>

        {/* Interactive KPI Filter Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setRiskFilter('ALL');
              setStatusFilter('ALL');
            }}
            className={`text-left p-3 rounded-xl border transition ${
              riskFilter === 'ALL' && statusFilter === 'ALL'
                ? 'bg-[#FF6B00] text-white border-slate-900 shadow-xs'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
                {docT.totalQueue}
              </span>
              <UserCheck className="w-4 h-4 opacity-75" />
            </div>
            <p className="text-xl font-bold mt-1">{stats.total}</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setRiskFilter(riskFilter === 'HIGH' ? 'ALL' : 'HIGH');
              setStatusFilter('ALL');
            }}
            className={`text-left p-3 rounded-xl border transition ${
              riskFilter === 'HIGH'
                ? 'bg-[#F26A0F] text-white border-[#F26A0F] shadow-xs'
                : 'bg-[#FFF7ED] hover:bg-[#FFF7ED]/70 text-rose-950 border-[#FF6B00]/30'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide opacity-85">
                {docT.highRisk}
              </span>
              <AlertCircle className="w-4 h-4 opacity-80" />
            </div>
            <p className="text-xl font-bold mt-1">{stats.high}</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter(statusFilter === 'PENDING' ? 'ALL' : 'PENDING');
              setRiskFilter('ALL');
            }}
            className={`text-left p-3 rounded-xl border transition ${
              statusFilter === 'PENDING'
                ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                : 'bg-[#FFF7ED] hover:bg-[#FFF7ED]/70 text-amber-950 border-[#FF6B00]/30'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide opacity-85">
                {docT.pendingReview}
              </span>
              <Clock className="w-4 h-4 opacity-80" />
            </div>
            <p className="text-xl font-bold mt-1">{stats.pending}</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setStatusFilter(statusFilter === 'SIGNED' ? 'ALL' : 'SIGNED');
              setRiskFilter('ALL');
            }}
            className={`text-left p-3 rounded-xl border transition ${
              statusFilter === 'SIGNED'
                ? 'bg-[#FF6B00] text-white border-emerald-600 shadow-xs'
                : 'bg-[#FFF7ED] hover:bg-[#FFF7ED]/70 text-emerald-950 border-[#FF6B00]/30'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wide opacity-85">
                {docT.hitlVerified}
              </span>
              <CheckCircle2 className="w-4 h-4 opacity-80" />
            </div>
            <p className="text-xl font-bold mt-1">{stats.signedOff}</p>
          </button>
        </div>
      </div>

      {/* Collapsible Village High-Risk Cluster Alert */}
      {false && highRiskVillageClusters.length > 0 && (
        <div className="bg-[#FFF7ED] border border-[#FF6B00]/30 rounded-xl p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowClusters((prev) => !prev)}
              className="flex items-center gap-2 text-left"
            >
              <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0" />
              <span className="text-xs font-bold uppercase tracking-wide text-[#FF6B00]">
                Village Alert ({highRiskVillageClusters.length})
              </span>
              {showClusters ? (
                <ChevronUp className="w-4 h-4 text-[#FF6B00]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#FF6B00]" />
              )}
            </button>

            {villageFilter && (
              <button
                type="button"
                onClick={() => setVillageFilter('')}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-semibold"
              >
                Filtering: {villageFilter}
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {showClusters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {highRiskVillageClusters.map((cluster) => {
                const isSelectedVillage = villageFilter === cluster.village;
                return (
                  <button
                    key={cluster.village}
                    type="button"
                    onClick={() =>
                      setVillageFilter(isSelectedVillage ? '' : cluster.village)
                    }
                    className={`text-left rounded-xl border px-3 py-2 flex items-center justify-between transition ${
                      isSelectedVillage
                        ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                        : 'bg-white hover:bg-[#FFF7ED] text-slate-900 border-[#FF6B00]/30'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-xs font-bold truncate">{cluster.village}</p>
                      <p
                        className={`text-[11px] truncate ${
                          isSelectedVillage ? 'text-rose-100' : 'text-slate-500'
                        }`}
                      >
                        Click to filter ASHA outreach
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isSelectedVillage
                            ? 'bg-white text-[#FF6B00]'
                            : 'bg-rose-600 text-white'
                        }`}
                      >
                        {cluster.highCount} HIGH
                      </span>
                      <p
                        className={`text-[10px] mt-0.5 ${
                          isSelectedVillage ? 'text-rose-100' : 'text-slate-500'
                        }`}
                      >
                        of {cluster.totalCount} total
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Master-Detail Clinical Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT PANE: Searchable, Filterable AI-Ranked Queue */}
        <aside className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col lg:sticky lg:top-20">
          <div className="p-3 border-b border-slate-200 bg-slate-50/80 space-y-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, ABHA ID, village..."
                className="w-full pl-8 pr-8 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-indigo-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Filter className="w-3 h-3 text-slate-400 mr-0.5" />
              {['ALL', 'HIGH', 'MODERATE', 'ROUTINE'].map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setRiskFilter(tier)}
                  className={`px-2 py-0.5 rounded-lg text-[11px] font-bold transition ${
                    riskFilter === tier
                      ? 'bg-[#FF6B00] text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {tier === 'ALL' ? docT.allTiers : tier}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-slate-100 max-h-[340px] lg:max-h-[calc(100vh-260px)] overflow-y-auto">
            {filteredVisits.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No patients match the current filters.
              </div>
            ) : (
              filteredVisits.map(({ visit: item, rank }) => {
                const isSelected = v && item.visit_uuid === v.visit_uuid;
                const style = getRiskStyle(item.risk_level || item.riskTier);
                return (
                  <button
                    key={item.visit_uuid}
                    type="button"
                    onClick={() => setSelectedVisitId(item.visit_uuid)}
                    className={`w-full text-left p-3.5 border-l-4 transition flex flex-col gap-1.5 ${
                      style.accent
                    } ${
                      isSelected
                        ? 'bg-[#FFF7ED]/70 ring-1 ring-inset ring-indigo-200'
                        : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#FF6B00] text-white shrink-0">
                            #{rank}
                          </span>
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {item.patient_name}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {item.age}y {item.gender} • {item.village || 'Unassigned'}
                        </p>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-bold shrink-0 ${style.badge}`}
                      >
                        {(item.risk_score * 100).toFixed(0)}% {item.risk_level}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-600 font-medium">
                        BP <strong>{item.systolic_bp}/{item.diastolic_bp}</strong> • Sugar{' '}
                        <strong>{item.random_glucose}</strong>
                      </span>
                      {item.doctor_signed_off ? (
                        <span className="inline-flex items-center gap-1 text-[#FF6B00] font-semibold shrink-0">
                          <ShieldCheck className="w-3.5 h-3.5" /> Signed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#FF6B00] font-semibold shrink-0">
                          <Clock className="w-3 h-3" /> Pending
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT PANE: Focused Patient Clinical Workspace */}
        <section className="lg:col-span-8">
          {!v ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
              Select a patient from the queue to inspect SHAP drivers, vitals trajectory, and prescribe.
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-5">
              {/* Patient Header Bar */}
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#FF6B00] text-white">
                      Rank #{vRank}
                    </span>
                    <h3 className="text-lg font-bold text-slate-900">
                      {v.patient_name}{' '}
                      <span className="text-sm font-medium text-slate-500">
                        ({v.age}y, {v.gender})
                      </span>
                    </h3>
                    <span className={`px-2.5 py-0.5 rounded-full border text-xs font-bold ${vStyle.badge}`}>
                      {(v.risk_score * 100).toFixed(1)}% {v.risk_level}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-500">
                    <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                      ABHA: {v.abha_id}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {v.village || 'Unassigned Village'}
                    </span>
                  </div>
                </div>

                {/* Quick Queue Navigation & ICMR Toggle */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenGuidelineId(openGuidelineId === v.visit_uuid ? null : v.visit_uuid)
                    }
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                      openGuidelineId === v.visit_uuid
                        ? 'bg-[#FF6B00] text-white border-teal-600'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    ICMR Guide
                  </button>

                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                    <button
                      type="button"
                      onClick={() => goToAdjacent(-1)}
                      disabled={selectedIndexInFiltered <= 0}
                      title="Previous Patient"
                      className="p-1.5 rounded-lg text-slate-600 hover:bg-white disabled:opacity-35 disabled:hover:bg-transparent"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-2 text-[11px] font-semibold text-slate-600">
                      {selectedIndexInFiltered + 1}/{filteredVisits.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => goToAdjacent(1)}
                      disabled={selectedIndexInFiltered >= filteredVisits.length - 1}
                      title="Next Patient"
                      className="p-1.5 rounded-lg text-slate-600 hover:bg-white disabled:opacity-35 disabled:hover:bg-transparent"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Structured Vitals Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>{docT.bp}</span>
                    <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                  </div>
                  <p className="text-base font-bold text-slate-900 mt-1">
                    {v.systolic_bp}/{v.diastolic_bp}{' '}
                    <span className="text-[11px] font-normal text-slate-500">mmHg</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {v.history && v.history.length > 0
                      ? `Delta: ${v.bp_sys_delta >= 0 ? `+${v.bp_sys_delta}` : v.bp_sys_delta}`
                      : ''}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>{docT.sugar}</span>
                    <Droplets className="w-3.5 h-3.5 text-indigo-500" />
                  </div>
                  <p className="text-base font-bold text-slate-900 mt-1">
                    {v.random_glucose}{' '}
                    <span className="text-[11px] font-normal text-slate-500">mg/dL</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {v.history && v.history.length > 0
                      ? `Delta: ${v.glucose_delta >= 0 ? `+${v.glucose_delta}` : v.glucose_delta}`
                      : ''}
                  </p>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    v.spo2 < 94
                      ? 'bg-[#FFF7ED] border-[#FF6B00]/30'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>SpO2</span>
                    <Activity className="w-3.5 h-3.5 text-[#FF6B00]" />
                  </div>
                  <p
                    className={`text-base font-bold mt-1 ${
                      v.spo2 < 94 ? 'text-[#FF6B00]' : 'text-slate-900'
                    }`}
                  >
                    {v.spo2}%
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {v.spo2 < 95 ? 'Low SpO2 Watch' : ''}
                  </p>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    v.days_overdue_refill >= 7
                      ? 'bg-[#FFF7ED] border-[#FF6B00]/30'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span>{docT.refillOverdue}</span>
                    <CalendarClock className="w-3.5 h-3.5 text-[#FF6B00]" />
                  </div>
                  <p className="text-base font-bold text-slate-900 mt-1">
                    {v.days_overdue_refill}{' '}
                    <span className="text-[11px] font-normal text-slate-500">days</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {''}
                  </p>
                </div>
              </div>

              {/* Offline ICMR Guideline Drawer */}
              {openGuidelineId === v.visit_uuid && (
                <div className="bg-[#FFF7ED] border border-[#FF6B00]/30 rounded-xl p-3.5 space-y-2 text-xs">
                  <p className="font-bold text-[#FF6B00]">
                    {docT.clinicalSuggestions}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {guidelines.map((g, i) => (
                      <div key={i} className="bg-white/95 p-2.5 rounded-lg border border-teal-100">
                        <span className="font-bold text-[#FF6B00]">{g.tag}: </span>
                        <span className="text-slate-700">{g.guidance}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* SHAP Explainability + Longitudinal Trajectory */}
              <div className="grid grid-cols-1 gap-4">
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <p className="text-xs font-bold text-slate-800 mb-2.5 flex items-center gap-1.5">
                    <BarChart2 className="w-3.5 h-3.5 text-[#FF6B00]" />
                    {docT.topRiskFactors}
                  </p>
                  {v.shap_drivers && v.shap_drivers.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5">
                      {v.shap_drivers.map((driver, i) => (
                        <div key={i} className="text-xs">
                          <div className="flex justify-between mb-1">
                            <span className="text-slate-800 font-medium">{driver.label}</span>
                            <span className="font-mono font-bold text-[#FF6B00]">
                              +{(driver.impact * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#FF6B00] rounded-full"
                              style={{ width: `${Math.min(100, driver.impact * 160)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      No elevated clinical risk drivers detected.
                    </p>
                  )}
                </div>

                <VitalsTrendChart history={priorHistory} currentVisit={v} lang={lang} />
              </div>

              {/* Offline Voice-to-Prescription & Clinical NER */}
              <div className="bg-[#FFF7ED] rounded-xl p-4 border border-[#FF6B00]/20 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#FF6B00]" />
                    {docT.voiceRxTitle}
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleVoiceDictation(v)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                        recordingId === v.visit_uuid
                          ? 'bg-rose-600 text-white animate-pulse'
                          : 'bg-[#FF6B00] text-white hover:bg-[#E66000]'
                      }`}
                    >
                      {recordingId === v.visit_uuid ? (
                        <>
                          <MicOff className="w-3.5 h-3.5" /> Recording... Click to Stop
                        </>
                      ) : transcribingId === v.visit_uuid ? (
                        <>
                          <Mic className="w-3.5 h-3.5 animate-pulse" /> Transcribing (~3-4s)...
                        </>
                      ) : (
                        <>
                          <Mic className="w-3.5 h-3.5" /> {docT.dictateBtn}
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const demoText =
                          'Start Tablet Amlodipine 5 mg once daily and Tablet Metformin 500 mg twice daily for 30 days, ASHA home BP check in 3 days';
                        if (transcripts[v.visit_uuid] === demoText) {
                          setTranscripts((prev) => ({ ...prev, [v.visit_uuid]: '' }));
                          setRxDrafts((prev) => ({ ...prev, [v.visit_uuid]: '' }));
                        } else {
                          applyDictationText(v.visit_uuid, demoText);
                        }
                      }}
                      className="px-3 py-1.5 rounded-md bg-white border border-[#FF6B00]/30 text-[#FF6B00] text-xs font-semibold hover:bg-orange-50 cursor-pointer"
                    >
                      {docT.demoClipBtn}
                    </button>
                  </div>
                </div>

                {voiceError && (
                  <p className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-xl border border-rose-200">
                    {voiceError}
                  </p>
                )}

                {activeTranscript && (
                  <p className="text-xs italic text-slate-600 bg-white px-3 py-2 rounded-xl border border-slate-200">
                    &ldquo;{activeTranscript}&rdquo;
                  </p>
                )}

                {entities.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {entities.map((ent, idxEnt) => (
                      <span
                        key={idxEnt}
                        className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${
                          ENTITY_COLORS[ent.type] || 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        <span className="opacity-70 mr-1">{ent.type}:</span>
                        {ent.text}
                      </span>
                    ))}
                  </div>
                )}

                {guardrailAlerts.length > 0 && (
                  <div className="space-y-1.5">
                    {guardrailAlerts.map((alert) => {
                      const isCritical = alert.severity === 'CRITICAL';
                      return (
                        <div
                          key={alert.id}
                          role="alert"
                          className={`rounded-xl border px-3 py-2.5 text-xs flex items-start gap-2 ${
                            isCritical
                              ? 'bg-[#FFF7ED] border-[#FF6B00]/30 text-[#FF6B00]'
                              : 'bg-[#FFF7ED] border-[#FF6B00]/30 text-[#FF6B00]'
                          }`}
                        >
                          <ShieldAlert
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              isCritical ? 'text-[#FF6B00]' : 'text-[#FF6B00]'
                            }`}
                          />
                          <div>
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase mb-1 ${
                                isCritical
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-600 text-white'
                              }`}
                            >
                              {alert.severity} GUARDRAIL
                            </span>
                            <div>
                              <span className="font-bold">{alert.title}: </span>
                              <span>{alert.message}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Offline Drug Interaction Guard */}
                {(v.systolic_bp || 0) > 140 && /ibuprofen|diclofenac/i.test(currentRx) && (
                  <div className="flex items-start gap-2 rounded-xl border border-[#FF6B00]/30 bg-[#FFF7ED] px-3 py-2 text-xs text-[#FF6B00]">
                    <AlertTriangle className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                    <span>
                      <strong>NSAID Caution:</strong> May elevate BP &amp; blunt Amlodipine efficacy
                    </span>
                  </div>
                )}

                {/* Final Verified Prescription Input + HITL Sign-Off */}
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={currentRx}
                    onChange={(e) => setRxDrafts({ ...rxDrafts, [v.visit_uuid]: e.target.value })}
                    className={`flex-1 rounded-xl border bg-white px-3.5 py-2.5 text-xs font-medium ${
                      hasCriticalGuardrail
                        ? 'border-[#FF6B00]/30 ring-1 ring-rose-300'
                        : 'border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-indigo-500'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => handleSignOff(v, true)}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shrink-0 ${
                      v.doctor_signed_off
                        ? 'bg-[#FF6B00] hover:bg-[#E66000] text-white'
                        : 'bg-[#FF6B00] hover:bg-[#E66000] text-white shadow-xs'
                    }`}
                  >
                    {v.doctor_signed_off ? (
                      <>
                        <ShieldCheck className="w-4 h-4" /> {docT.signedOff}
                      </>
                    ) : (
                      <>
                        <AlertCircle className="w-4 h-4" /> {docT.signIssueBtn || 'Sign & Issue Rx (Dr. Ravi)'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}