import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Home,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  PhoneCall,
  MessageCircle,
  Ambulance,
  Building2,
  Copy,
  Share2,
  ShieldAlert,
  Wifi,
  WifiOff,
  Activity,
  Sparkles,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Trash2,
} from 'lucide-react';
import { getAllPatients, getAllVisits } from '../db/localStore';
import IvrReminderModal from './IvrReminderModal';

const ASHA_LOCAL_STATE_KEY = 'ss_asha_local_state_v1';
const PHC_CONTACT_KEY = 'ss_phc_contact_v1';
const DEFAULT_PHC = {
  name: 'PHC Holebenavalli',
  phone: '+918182245108',
};

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Due Today' },
  { id: 'stabilizing', label: 'Stabilizing' },
  { id: 'urgent', label: 'PHC Urgent' },
];

const ASHA_I18N = {
  en: {
    title: 'ASHA Day-3 Home Check-In & Recovery',
    sub: "Kavitha's post-camp queue for patients signed off by Dr. Ravi",
    all: 'All High-Risk',
    pending: 'Pending Day-3 Visit',
    stabilizing: 'Stabilizing',
    urgent: 'Urgent PHC Referral',
    whatsapp: '1-Tap WhatsApp ASHA Alert',
    ivr: 'Send Regional IVR / SMS',
    markStable: 'Mark Stabilizing',
    markUrgent: 'Trigger Urgent PHC Referral',
    backToList: 'Back to Patient List',
  },
  kn: {
    title: 'ಆಶಾ 3ನೇ ದಿನದ ಮನೆ ತಪಾಸಣೆ ಮತ್ತು ಆರೈಕೆ',
    sub: 'ಡಾ. ರವಿ ಅನುಮೋದಿಸಿದ ರೋಗಿಗಳ ಮನೆ ಭೇಟಿ ಪಟ್ಟಿ',
    all: 'ಎಲ್ಲಾ ಹೆಚ್ಚಿನ ಅಪಾಯ',
    pending: '3ನೇ ದಿನದ ಭೇಟಿ ಬಾಕಿ',
    stabilizing: 'ಸ್ಥಿರಗೊಳ್ಳುತ್ತಿದೆ',
    urgent: 'ತುರ್ತು PHC ರೆಫರಲ್',
    whatsapp: '1-ಟ್ಯಾಪ್ WhatsApp ಆಶಾ ಎಚ್ಚರಿಕೆ',
    ivr: 'ಪ್ರಾದೇಶಿಕ IVR / SMS ಕಳುಹಿಸಿ',
    markStable: 'ಸ್ಥಿರಗೊಳ್ಳುತ್ತಿದೆ ಎಂದು ಗುರುತಿಸಿ',
    markUrgent: 'ತುರ್ತು PHC ರೆಫರಲ್ ಕಳುಹಿಸಿ',
    backToList: 'ರೋಗಿಗಳ ಪಟ್ಟಿಗೆ ಹಿಂತಿರುಗಿ',
  },
  hi: {
    title: 'आशा तीसरे दिन का होम चेक-इन और रिकवरी',
    sub: 'डॉ. रवि द्वारा अनुमोदित उच्च-जोखिम रोगियों की सूची',
    all: 'सभी उच्च-जोखिम',
    pending: 'तीसरे दिन की जांच बाकी',
    stabilizing: 'सुधार हो रहा है',
    urgent: 'तत्काल PHC रेफरल',
    whatsapp: '1-टैप WhatsApp आशा अलर्ट',
    ivr: 'क्षेत्रीय IVR / SMS भेजें',
    markStable: 'सुधार चिह्नित करें',
    markUrgent: 'तत्काल PHC रेफरल भेजें',
    backToList: 'रोगी सूची पर वापस जाएं',
  },
  ta: {
    title: 'ஆஷா 3-ஆம் நாள் வீட்டுப் பரிசோதனை',
    sub: 'டாக்டர் ரவி ஒப்புதல் அளித்த உயர்-ஆபத்து நோயாளிகள்',
    all: 'அனைத்து உயர்-ஆபத்து',
    pending: '3-ஆம் நாள் வருகை நிலுவை',
    stabilizing: 'சீரடைகிறது',
    urgent: 'அவசர PHC பரிந்துரை',
    whatsapp: '1-தட்டு WhatsApp ஆஷா எச்சரிக்கை',
    ivr: 'பிராந்திய IVR / SMS அனுப்பு',
    markStable: 'சீரடைகிறது என குறி',
    markUrgent: 'அவசர PHC பரிந்துரை செய்',
    backToList: 'நோயாளர் பட்டியலுக்குத் திரும்பு',
  },
  te: {
    title: 'ఆశా 3వ రోజు ఇంటి తనిఖీ & రికవరీ',
    sub: 'డా. రవి ఆమోదించిన అధిక-ప్రమాద రోగుల జాబితా',
    all: 'అన్ని అధిక-ప్రమాదం',
    pending: '3వ రోజు సందర్శన పెండింగ్',
    stabilizing: 'స్థిరపడుతోంది',
    urgent: 'అత్యవసర PHC రిఫరల్',
    whatsapp: '1-ట్యాప్ WhatsApp ఆశా అలర్ట్',
    ivr: 'ప్రాంతీయ IVR / SMS పంపండి',
    markStable: 'స్థిరపడుతోంది అని గుర్తించండి',
    markUrgent: 'అత్యవసర PHC రిఫరల్ పంపండి',
    backToList: 'రోగుల జాబితాకు తిరిగి వెళ్ళండి',
  },
  mr: {
    title: 'आशा तिसऱ्या दिवसाची घरगुती तपासणी',
    sub: 'डॉ. रवी यांनी मंजूर केलेल्या उच्च-जोखीम रुग्णांची यादी',
    all: 'सर्व उच्च-जोखीम',
    pending: 'तिसऱ्या दिवसाची भेट बाकी',
    stabilizing: 'स्थिर होत आहे',
    urgent: 'तातडीचे PHC संदर्भ',
    whatsapp: '1-टॅप WhatsApp आशा अलर्ट',
    ivr: 'प्रादेशिक IVR / SMS पाठवा',
    markStable: 'स्थिर होत आहे चिन्हांकित करा',
    markUrgent: 'तातडीचे PHC संदर्भ पाठवा',
    backToList: 'रुग्ण यादीकडे परत जा',
  },
  bn: {
    title: 'আশা তৃতীয় দিনের হোম চেক-ইন ও রিকভারি',
    sub: 'ডাঃ রবি অনুমোদিত উচ্চ-ঝুঁকিপূর্ণ রোগীদের তালিকা',
    all: 'সকল উচ্চ-ঝুঁকি',
    pending: 'তৃতীয় দিনের ভিজিট বাকি',
    stabilizing: 'স্থিতিশীল হচ্ছে',
    urgent: 'জরুরি PHC রেফারেল',
    whatsapp: '1-ট্যাপ WhatsApp আশা সতর্কতা',
    ivr: 'আঞ্চলিক IVR / SMS পাঠান',
    markStable: 'স্থিতিশীল চিহ্নিত করুন',
    markUrgent: 'জরুরি PHC রেফারেল পাঠান',
    backToList: 'রোগীর তালিকায় ফিরে যান',
  },
};

function loadLocalAshaState() {
  try {
    const raw = localStorage.getItem(ASHA_LOCAL_STATE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalAshaState(stateMap) {
  try {
    localStorage.setItem(ASHA_LOCAL_STATE_KEY, JSON.stringify(stateMap));
  } catch {
    // Ignore storage quota errors
  }
}

function loadPhcContact() {
  try {
    const raw = localStorage.getItem(PHC_CONTACT_KEY);
    return raw ? { ...DEFAULT_PHC, ...JSON.parse(raw) } : DEFAULT_PHC;
  } catch {
    return DEFAULT_PHC;
  }
}

function savePhcContact(phc) {
  try {
    localStorage.setItem(PHC_CONTACT_KEY, JSON.stringify(phc));
  } catch {
    // Ignore storage quota errors
  }
}

function parseBpPair(bpStr) {
  if (!bpStr || typeof bpStr !== 'string') return { sys: null, dia: null };
  const [sysRaw, diaRaw] = bpStr.split('/');
  const sys = Number(sysRaw);
  const dia = Number(diaRaw);
  return {
    sys: Number.isFinite(sys) && sys > 0 ? sys : null,
    dia: Number.isFinite(dia) && dia > 0 ? dia : null,
  };
}

function formatRiskLevel(score, explicitLevel) {
  if (explicitLevel) return explicitLevel;
  if (score >= 0.65) return 'HIGH';
  if (score >= 0.35) return 'MODERATE';
  return 'ROUTINE';
}

function buildShapDrivers(task, matchedVisit) {
  if (Array.isArray(matchedVisit?.shap_drivers) && matchedVisit.shap_drivers.length > 0) {
    return matchedVisit.shap_drivers.slice(0, 3);
  }
  if (Array.isArray(task?.shap_drivers) && task.shap_drivers.length > 0) {
    return task.shap_drivers.slice(0, 3);
  }
  const drivers = [];
  if (task?.top_driver) {
    drivers.push({
      feature: 'top_driver',
      label: task.top_driver,
      impact: Number(task.risk_score || 0.5) * 0.45,
    });
  }
  const { sys, dia } = parseBpPair(task?.camp_bp);
  if (sys && sys >= 140) {
    drivers.push({
      feature: 'systolic_bp',
      label: `Elevated blood pressure (${sys}/${dia || 90} mmHg)`,
      impact: 0.24,
    });
  }
  if (Number(task?.camp_glucose) >= 180) {
    drivers.push({
      feature: 'random_glucose',
      label: `Elevated random blood sugar (${task.camp_glucose} mg/dL)`,
      impact: 0.19,
    });
  }
  return drivers.slice(0, 3);
}

function buildWhatsAppAlertMessage(item) {
  const riskPct = `${(Number(item.risk_score || 0) * 100).toFixed(0)}% (${item.risk_level})`;
  const driversText =
    item.shap_drivers.length > 0
      ? item.shap_drivers
          .map((d, idx) => `${idx + 1}. ${d.label} (+${(Number(d.impact || 0) * 100).toFixed(0)}%)`)
          .join('\n')
      : `1. ${item.top_driver || 'Elevated chronic deterioration risk'}`;

  return [
    '[SwasthyaSetu AI - ASHA Day-3 Home Alert]',
    `Patient: ${item.patient_name} (${item.age}y/${item.gender})`,
    `Village: ${item.village}`,
    `ABHA ID: ${item.abha_id}`,
    `Latest Vitals: BP ${item.latest_bp} mmHg | Sugar ${item.latest_glucose} mg/dL | SpO2 ${item.spo2}%`,
    `XGBoost Risk Score: ${riskPct}`,
    `Status: ${item.status}`,
    '',
    'Top SHAP Risk Drivers:',
    driversText,
    '',
    `Doctor Rx: ${item.prescription_text || 'Continue prescribed regimen'}`,
    'Day-3 Home Check-In Instructions:',
    '- Re-check BP, blood sugar, and SpO2 at home.',
    '- Verify daily tablet intake and refill supply.',
    '- Escalate immediately to 108 / PHC if BP >= 160/100, Sugar >= 250, or danger signs appear (chest pain, breathlessness, severe dizziness).',
  ].join('\n');
}

function buildReferralSummary(item, phcContact) {
  const riskPct = `${(Number(item.risk_score || 0) * 100).toFixed(0)}% (${item.risk_level})`;
  const drivers =
    item.shap_drivers.length > 0
      ? item.shap_drivers.map((d) => d.label).join('; ')
      : item.top_driver || 'High chronic care deterioration risk';

  return [
    '[URGENT PHC / 108 REFERRAL - SwasthyaSetu AI]',
    `Patient: ${item.patient_name} (${item.age}y, ${item.gender})`,
    `Village: ${item.village} | Mobile: +91-${item.mobile}`,
    `ABHA ID: ${item.abha_id}`,
    `Latest Vitals: BP ${item.latest_bp} mmHg | Sugar ${item.latest_glucose} mg/dL | SpO2 ${item.spo2}%`,
    `Camp Baseline: BP ${item.camp_bp} mmHg | Sugar ${item.camp_glucose} mg/dL`,
    `XGBoost 30-Day Risk: ${riskPct}`,
    `Key Drivers: ${drivers}`,
    `Prescribed Rx: ${item.prescription_text || 'See camp record'}`,
    `ASHA Notes: ${item.asha_notes || 'Escalated during Day-3 home recovery check-in.'}`,
    `Receiving Facility: ${phcContact.name} (${phcContact.phone}) | Emergency: 108`,
  ].join('\n');
}

export default function AshaDashboard({ apiBase, airplaneMode, visits = [], lang = 'en' }) {
  const ashaT = ASHA_I18N[lang] || ASHA_I18N.en;
  const [backendTasks, setBackendTasks] = useState([]);
  const [backendReachable, setBackendReachable] = useState(false);
  const [loading, setLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('');
  const [filterTab, setFilterTab] = useState('all');
  const [selectedPatientId, setSelectedPatientId] = useState(null);
  const [forms, setForms] = useState({});
  const [submittingKey, setSubmittingKey] = useState(null);
  const [ivrTarget, setIvrTarget] = useState(null);
  const [localAshaState, setLocalAshaState] = useState(() => loadLocalAshaState());
  const [expandedReferralIds, setExpandedReferralIds] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const [phcContact, setPhcContact] = useState(() => loadPhcContact());
  const [editingPhc, setEditingPhc] = useState(false);
  const [ivrLastSentMap, setIvrLastSentMap] = useState({});

  const localVisits = useMemo(() => {
    const source = Array.isArray(visits) && visits.length > 0 ? visits : getAllVisits();
    return source;
  }, [visits]);

  const patientDirectory = useMemo(() => getAllPatients(), [localVisits]);

  const flushPendingOfflineCheckins = useCallback(
    async (fetchedTasks, stateSnapshot) => {
      if (airplaneMode || !apiBase) return stateSnapshot;
      let changed = false;
      const nextState = { ...stateSnapshot };

      for (const t of fetchedTasks) {
        const localOverride = nextState[t.visit_uuid] || nextState[t.task_id];
        if (!localOverride?.pendingSync || !localOverride.payload) continue;

        try {
          const res = await fetch(`${apiBase}/api/asha/tasks/${t.task_id}/checkin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(localOverride.payload),
          });
          if (res.ok) {
            const data = await res.json();
            nextState[t.visit_uuid] = {
              ...localOverride,
              status: data.updated_status || localOverride.status,
              pendingSync: false,
              syncedAt: data.updated_at || new Date().toISOString(),
            };
            changed = true;
          }
        } catch {
          // Keep queued locally for next online sync
        }
      }

      if (changed) {
        saveLocalAshaState(nextState);
        setLocalAshaState(nextState);
      }
      return nextState;
    },
    [airplaneMode, apiBase]
  );

  const fetchTasks = useCallback(async () => {
    if (airplaneMode) {
      setBackendReachable(false);
      setBannerMsg(
        'Offline Camp Mode active — showing local signed-off high-risk patients and offline recovery queue.'
      );
      return;
    }

    setLoading(true);
    setBannerMsg('');
    try {
      const res = await fetch(`${apiBase}/api/asha/tasks`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      let data = await res.json();
      setBackendReachable(true);

      const currentLocalState = loadLocalAshaState();
      const hasPending = Object.values(currentLocalState).some((entry) => entry?.pendingSync);
      if (hasPending && data.length > 0) {
        await flushPendingOfflineCheckins(data, currentLocalState);
        const refreshed = await fetch(`${apiBase}/api/asha/tasks`);
        if (refreshed.ok) {
          data = await refreshed.json();
        }
      }

      setBackendTasks(data);
    } catch (err) {
      setBackendReachable(false);
      setBannerMsg(
        `Backend unreachable (${err.message}) — operating in resilient offline fallback mode.`
      );
    } finally {
      setLoading(false);
    }
  }, [airplaneMode, apiBase, flushPendingOfflineCheckins]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const mergedPatients = useMemo(() => {
    const byKey = new Map();

    // 1. Index local visits and patients for metadata enrichment (gender, spo2, top 3 SHAP drivers)
    const visitByUuid = new Map();
    const visitByAbha = new Map();
    for (const v of localVisits) {
      if (v.visit_uuid) visitByUuid.set(v.visit_uuid, v);
      if (v.abha_id) visitByAbha.set(v.abha_id, v);
    }
    const patientByAbha = new Map();
    for (const p of patientDirectory) {
      if (p.abha_id) patientByAbha.set(p.abha_id, p);
    }

    // 2. Add cloud-synced ASHA tasks first (enriched with local visit metadata)
    for (const task of backendTasks) {
      const matchedVisit =
        visitByUuid.get(task.visit_uuid) || visitByAbha.get(task.abha_id) || null;
      const matchedPatient = patientByAbha.get(task.abha_id) || null;
      const key = task.visit_uuid || task.task_id;
      const localOverride = localAshaState[key] || localAshaState[task.task_id];
      if (localOverride?.dismissed) continue;
      const useOverride =
        localOverride &&
        (localOverride.pendingSync ||
          !task.updated_at ||
          new Date(localOverride.updated_at).getTime() > new Date(task.updated_at).getTime());

      const status = useOverride ? localOverride.status : task.status;
      const followupBp = useOverride ? localOverride.followup_bp : task.followup_bp;
      const followupGlucose = useOverride
        ? localOverride.followup_glucose
        : task.followup_glucose;
      const spo2 =
        (useOverride && localOverride.followup_spo2) ||
        matchedVisit?.spo2 ||
        matchedPatient?.history?.[matchedPatient.history.length - 1]?.spo2 ||
        96;

      byKey.set(key, {
        key,
        task_id: task.task_id,
        visit_uuid: task.visit_uuid || key,
        source: localOverride?.pendingSync ? 'Pending Offline Sync' : 'Cloud Synced',
        pendingSync: Boolean(localOverride?.pendingSync),
        abha_id: task.abha_id || matchedVisit?.abha_id || 'UNLINKED',
        patient_name: task.patient_name || matchedVisit?.patient_name || 'Patient',
        age: task.age ?? matchedVisit?.age ?? 50,
        gender: matchedVisit?.gender || matchedPatient?.gender || 'U',
        village: task.village || matchedVisit?.village || 'Holebenavalli',
        mobile: task.mobile || matchedVisit?.mobile || '9845012345',
        camp_bp: task.camp_bp || `${matchedVisit?.systolic_bp || 140}/${matchedVisit?.diastolic_bp || 90}`,
        camp_glucose: task.camp_glucose ?? matchedVisit?.random_glucose ?? 180,
        latest_bp: followupBp || task.camp_bp,
        latest_glucose: followupGlucose ?? task.camp_glucose,
        spo2,
        risk_score: Number(task.risk_score ?? matchedVisit?.risk_score ?? 0.65),
        risk_level: formatRiskLevel(
          Number(task.risk_score ?? matchedVisit?.risk_score ?? 0.65),
          matchedVisit?.risk_level
        ),
        shap_drivers: buildShapDrivers(task, matchedVisit),
        top_driver: task.top_driver,
        prescription_text: task.prescription_text || matchedVisit?.prescription_text || '',
        days_overdue_refill: matchedVisit?.days_overdue_refill ?? 7,
        status: status || 'Follow-Up Due',
        followup_bp: followupBp,
        followup_glucose: followupGlucose,
        symptom_status: useOverride ? localOverride.symptom_status : task.symptom_status,
        adherence_ok: useOverride ? localOverride.adherence_ok : Boolean(task.adherence_ok),
        asha_notes: useOverride ? localOverride.asha_notes : task.asha_notes,
        updated_at: useOverride ? localOverride.updated_at : task.updated_at,
        phc_name: matchedVisit?.phc_name || phcContact.name,
        phc_phone: matchedVisit?.phc_phone || phcContact.phone,
      });
    }

    // 3. Add local signed-off high/moderate risk visits not yet present in backend tasks
    for (const v of localVisits) {
      const isEligible =
        Boolean(v.doctor_signed_off) &&
        (Number(v.risk_score) >= 0.55 || v.risk_level === 'HIGH' || v.risk_level === 'MODERATE');
      if (!isEligible) continue;
      if (byKey.has(v.visit_uuid)) continue;

      const localOverride = localAshaState[v.visit_uuid];
      const campBp = `${v.systolic_bp}/${v.diastolic_bp}`;
      byKey.set(v.visit_uuid, {
        key: v.visit_uuid,
        task_id: null,
        visit_uuid: v.visit_uuid,
        source: localOverride?.pendingSync ? 'Pending Offline Sync' : 'Local Offline Queue',
        pendingSync: Boolean(localOverride?.pendingSync),
        abha_id: v.abha_id,
        patient_name: v.patient_name,
        age: v.age,
        gender: v.gender || 'U',
        village: v.village || 'Holebenavalli',
        mobile: v.mobile || '9845012345',
        camp_bp: campBp,
        camp_glucose: v.random_glucose,
        latest_bp: localOverride?.followup_bp || campBp,
        latest_glucose: localOverride?.followup_glucose ?? v.random_glucose,
        spo2: localOverride?.followup_spo2 ?? v.spo2 ?? 97,
        risk_score: Number(v.risk_score || 0),
        risk_level: formatRiskLevel(Number(v.risk_score || 0), v.risk_level),
        shap_drivers: buildShapDrivers(
          { top_driver: v.shap_drivers?.[0]?.label, camp_bp: campBp, camp_glucose: v.random_glucose, risk_score: v.risk_score },
          v
        ),
        top_driver: v.shap_drivers?.[0]?.label || 'Elevated chronic deterioration risk',
        prescription_text: v.prescription_text || 'Review prescribed regimen',
        days_overdue_refill: v.days_overdue_refill ?? 7,
        status: localOverride?.status || 'Follow-Up Due',
        followup_bp: localOverride?.followup_bp || null,
        followup_glucose: localOverride?.followup_glucose ?? null,
        symptom_status: localOverride?.symptom_status || null,
        adherence_ok: localOverride?.adherence_ok ?? true,
        asha_notes: localOverride?.asha_notes || '',
        updated_at: localOverride?.updated_at || v.updated_at,
        phc_name: v.phc_name || phcContact.name,
        phc_phone: v.phc_phone || phcContact.phone,
      });
    }

    return Array.from(byKey.values()).sort((a, b) => b.risk_score - a.risk_score);
  }, [backendTasks, localVisits, patientDirectory, localAshaState, phcContact]);

  // Initialize editable Day-3 vitals form per patient without overwriting active edits
  useEffect(() => {
    setForms((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const item of mergedPatients) {
        if (!next[item.key]) {
          const parsedFollowup = parseBpPair(item.followup_bp);
          next[item.key] = {
            followup_bp_sys: parsedFollowup.sys ?? 134,
            followup_bp_dia: parsedFollowup.dia ?? 84,
            followup_glucose: item.followup_glucose ?? 158,
            followup_spo2: item.spo2 ?? 97,
            adherence_ok: item.adherence_ok ?? true,
            asha_notes:
              item.asha_notes || 'Re-checked vitals at home; taking prescribed tablets daily.',
          };
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [mergedPatients]);

  const unsignedHighRiskCount = useMemo(
    () =>
      localVisits.filter(
        (v) =>
          !v.doctor_signed_off &&
          (Number(v.risk_score) >= 0.55 || v.risk_level === 'HIGH' || v.risk_level === 'MODERATE')
      ).length,
    [localVisits]
  );

  const counts = useMemo(() => {
    const all = mergedPatients.length;
    const pending = mergedPatients.filter(
      (p) => p.status === 'Follow-Up Due' || p.status === 'Needs Doctor Review'
    ).length;
    const stabilizing = mergedPatients.filter((p) => p.status === 'Stabilizing').length;
    const urgent = mergedPatients.filter((p) => p.status === 'Urgent PHC Referral').length;
    const pendingSync = mergedPatients.filter((p) => p.pendingSync).length;
    return { all, pending, stabilizing, urgent, pendingSync };
  }, [mergedPatients]);

  const filteredPatients = useMemo(() => {
    if (filterTab === 'pending') {
      return mergedPatients.filter(
        (p) => p.status === 'Follow-Up Due' || p.status === 'Needs Doctor Review'
      );
    }
    if (filterTab === 'stabilizing') {
      return mergedPatients.filter((p) => p.status === 'Stabilizing');
    }
    if (filterTab === 'urgent') {
      return mergedPatients.filter((p) => p.status === 'Urgent PHC Referral');
    }
    return mergedPatients;
  }, [mergedPatients, filterTab]);

  function updateForm(key, field, value) {
    setForms((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }));
  }

  async function handleOutcomeAction(item, outcomeType) {
    const f = forms[item.key] || {};
    const sys = Number(f.followup_bp_sys) || 134;
    const dia = Number(f.followup_bp_dia) || 84;
    const glucose = f.followup_glucose !== '' && f.followup_glucose !== null ? Number(f.followup_glucose) : 158;
    const spo2 = Number(f.followup_spo2) || item.spo2 || 97;

    const isEscalation = outcomeType === 'urgent';
    const hasDangerVitals = sys >= 160 || dia >= 100 || glucose >= 250 || spo2 < 92;

    if (!isEscalation && hasDangerVitals) {
      setBannerMsg(
        `Clinical Safety Guard: ${item.patient_name}'s re-checked vitals (BP ${sys}/${dia}, Sugar ${glucose}, SpO2 ${spo2}%) remain in danger range. Lower vitals below 160/100 & 250 mg/dL or trigger Urgent PHC Referral.`
      );
      return;
    }

    const payload = {
      followup_bp_sys: sys,
      followup_bp_dia: dia,
      followup_glucose: glucose,
      symptom_status: isEscalation ? 'Worsened' : 'Improved',
      adherence_ok: isEscalation ? Boolean(f.adherence_ok) : true,
      asha_notes:
        f.asha_notes ||
        (isEscalation
          ? 'Danger signs / elevated vitals observed on Day-3 visit; urgent PHC referral initiated.'
          : 'Vitals stabilizing; taking prescribed tablets regularly.'),
    };

    const targetStatus = isEscalation ? 'Urgent PHC Referral' : 'Stabilizing';
    const nowIso = new Date().toISOString();

    setSubmittingKey(item.key);
    let syncedToServer = false;
    let resolvedStatus = targetStatus;

    if (!airplaneMode && apiBase && item.task_id) {
      try {
        const res = await fetch(`${apiBase}/api/asha/tasks/${item.task_id}/checkin`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          resolvedStatus = data.updated_status || targetStatus;
          syncedToServer = true;
        }
      } catch {
        syncedToServer = false;
      }
    }

    const nextLocalState = {
      ...loadLocalAshaState(),
      [item.key]: {
        status: resolvedStatus,
        followup_bp: `${sys}/${dia}`,
        followup_glucose: glucose,
        followup_spo2: spo2,
        symptom_status: payload.symptom_status,
        adherence_ok: payload.adherence_ok,
        asha_notes: payload.asha_notes,
        updated_at: nowIso,
        pendingSync: !syncedToServer,
        payload,
      },
    };
    saveLocalAshaState(nextLocalState);
    setLocalAshaState(nextLocalState);

    if (isEscalation) {
      setExpandedReferralIds((prev) => ({ ...prev, [item.key]: true }));
    }

    if (syncedToServer) {
      setBannerMsg(
        `Updated ${item.patient_name} to "${resolvedStatus}" on FastAPI cloud.`
      );
      await fetchTasks();
    } else {
      setBannerMsg(
        `Saved "${resolvedStatus}" for ${item.patient_name} in offline SQLite/local queue (will auto-sync when online).`
      );
    }

    setSubmittingKey(null);
  }

  async function handleRemoveFollowup(item) {
    const targetId = item.task_id || item.visit_uuid || item.key;
    const nowIso = new Date().toISOString();

    setLocalAshaState((prev) => {
      const next = {
        ...prev,
        [item.key]: { ...(prev[item.key] || {}), dismissed: true, updated_at: nowIso },
      };
      if (item.task_id) {
        next[item.task_id] = { ...(prev[item.task_id] || {}), dismissed: true, updated_at: nowIso };
      }
      saveLocalAshaState(next);
      return next;
    });

    setBackendTasks((prev) =>
      prev.filter((t) => t.task_id !== item.task_id && t.visit_uuid !== item.visit_uuid)
    );

    if (!airplaneMode && apiBase && targetId) {
      try {
        await fetch(`${apiBase}/api/asha/tasks/${encodeURIComponent(targetId)}`, {
          method: 'DELETE',
        });
        await fetchTasks();
      } catch {
        // Offline or server unreachable: keep removed locally
      }
    }
  }

  async function handleCopyOrShareReferral(item, mode = 'copy') {
    const activePhc = {
      name: item.phc_name || phcContact.name,
      phone: item.phc_phone || phcContact.phone,
    };
    const summaryText = buildReferralSummary(item, activePhc);

    if (mode === 'share' && typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `Urgent PHC Referral: ${item.patient_name}`,
          text: summaryText,
        });
        setCopiedId(item.key);
        setTimeout(() => setCopiedId(null), 2500);
        return;
      } catch {
        // Fallback to clipboard copy if user cancels or share fails
      }
    }

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedId(item.key);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      setBannerMsg('Clipboard unavailable in this browser; use WhatsApp share or dial 108 directly.');
    }
  }

  function handleSavePhc(e) {
    e.preventDefault();
    savePhcContact(phcContact);
    setEditingPhc(false);
    setBannerMsg(`Saved PHC contact: ${phcContact.name} (${phcContact.phone})`);
  }

  return (
    <div className="space-y-4">
      {/* Header & Queue Summary */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold tracking-tight text-zinc-900 flex items-center gap-2">
                <span className="p-1.5 rounded-xl bg-gradient-to-br from-[#FF7B1C] to-[#FF6B00] text-white shadow-sm">
                  <Home className="w-4 h-4 shrink-0" />
                </span>
                ASHA Follow-Up
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#FF6B00]/10 border border-[#FF6B00]/30 text-[#CC5500] text-xs font-bold tabular-nums whitespace-nowrap">
                {counts.all} High-Risk · {airplaneMode ? 'Offline Ready' : backendReachable ? 'Cloud Synced' : 'Offline Ready'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Sync / Offline Status Badge */}
            <span
              className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-1.5 ${
                airplaneMode
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : backendReachable
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-slate-100 border-slate-300 text-slate-800'
              }`}
            >
              {airplaneMode || !backendReachable ? (
                <WifiOff className="w-3.5 h-3.5" />
              ) : (
                <Wifi className="w-3.5 h-3.5" />
              )}
              {airplaneMode
                ? 'Offline Mode (Local Queue)'
                : backendReachable
                ? 'Cloud Synced'
                : 'Offline Fallback'}
              {counts.pendingSync > 0 ? ` • ${counts.pendingSync} Queued` : ''}
            </span>

            <button
              type="button"
              onClick={fetchTasks}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-br from-[#FF7B1C] to-[#FF6B00] hover:opacity-95 active:scale-95 transition text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              {counts.pendingSync > 0 && !airplaneMode ? 'Sync & Refresh' : 'Refresh Queue'}
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100">
          {FILTER_TABS.map((tab) => {
            const tabCount = counts[tab.id];
            const active = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? tab.id === 'urgent'
                      ? 'bg-rose-700 text-white border-rose-700'
                      : 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{ashaT[tab.id] || tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[11px] ${
                    active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {tabCount}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setEditingPhc((prev) => !prev)}
            className="ml-auto px-2.5 py-1.5 rounded-xl border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
          >
            <Edit3 className="w-3 h-3" />
            PHC: {phcContact.phone}
          </button>
        </div>

        {editingPhc && (
          <form
            onSubmit={handleSavePhc}
            className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-end gap-2.5 text-xs"
          >
            <div className="flex-1 min-w-[160px]">
              <label className="block font-bold text-slate-700 mb-1">Nearest PHC Name</label>
              <input
                type="text"
                value={phcContact.name}
                onChange={(e) => setPhcContact((p) => ({ ...p, name: e.target.value }))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                required
              />
            </div>
            <div className="flex-1 min-w-[150px]">
              <label className="block font-bold text-slate-700 mb-1">PHC Phone (+91...)</label>
              <input
                type="tel"
                value={phcContact.phone}
                onChange={(e) => setPhcContact((p) => ({ ...p, phone: e.target.value }))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono font-semibold"
                required
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white font-bold"
            >
              Save PHC Contact
            </button>
          </form>
        )}
      </div>

      {bannerMsg && (
        <div className="px-3.5 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 text-xs font-medium">
          {bannerMsg}
        </div>
      )}

      {/* Empty State */}
      {filteredPatients.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-2">
          <Clock className="w-9 h-9 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900">
            {counts.all === 0
              ? 'No High-Risk Follow-Up Patients Queued Yet'
              : `No Patients in "${FILTER_TABS.find((t) => t.id === filterTab)?.label}"`}
          </h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            {counts.all === 0
              ? 'Once a High/Moderate-risk patient is triaged in Kavitha Intake and signed off by Dr. Ravi, they appear here immediately (both offline and after cloud sync).'
              : 'Select another filter tab above to view other high-risk follow-up patients.'}
          </p>
          {counts.all === 0 && unsignedHighRiskCount > 0 && (
            <p className="text-xs font-semibold text-indigo-700">
              Note: {unsignedHighRiskCount} high-risk camp visit(s) are currently awaiting Dr. Ravi&apos;s HITL sign-off.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Compact Patient Queue List */}
          <div className={`lg:col-span-4 space-y-2.5 ${selectedPatientId ? 'hidden lg:block' : 'block'}`}>
            {filteredPatients.map((p) => {
              const activeKey = selectedPatientId || filteredPatients[0]?.key;
              const isSelected = p.key === activeKey;
              const initials = (p.patient_name || 'PT')
                .split(' ')
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setSelectedPatientId(p.key)}
                  className={`w-full text-left rounded-lg p-3.5 border transition-all cursor-pointer flex items-center justify-between gap-3 shadow-xs ${
                    isSelected
                      ? 'border-l-4 border-l-[#FF6B00] bg-[#FFF7ED]/40 border-[#FF6B00]/40'
                      : 'bg-white border-slate-200 hover:border-[#FF6B00]'
                  }`}
                >
                  <span className="w-10 h-10 rounded-md bg-[#FFF7ED] border border-[#FED7AA] text-[#C2410C] font-bold text-xs flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-bold text-slate-900 truncate">{p.patient_name}</p>
                      <span className="text-xs text-slate-500 shrink-0">
                        {p.age}y {p.gender}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5 truncate">
                      {p.village} · BP {p.latest_bp} · Sugar {p.latest_glucose}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                          p.risk_level === 'HIGH'
                            ? 'bg-[#FF6B00] text-white'
                            : 'bg-slate-800 text-white'
                        }`}
                      >
                        {(p.risk_score * 100).toFixed(0)}% {p.risk_level}
                      </span>
                      <span className="bg-[#FFF7ED] border border-[#FED7AA] text-[#C2410C] text-[11px] font-semibold px-2 py-0.5 rounded truncate">
                        {p.status}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>

          {/* Right: Single-Patient Detail View */}
          <div className={`lg:col-span-8 space-y-3 ${selectedPatientId ? 'block' : 'hidden lg:block'}`}>
            {selectedPatientId && (
              <button
                type="button"
                onClick={() => setSelectedPatientId(null)}
                className="lg:hidden h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#FF6B00] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                {ashaT.backToList}
              </button>
            )}
            {[filteredPatients.find((p) => p.key === (selectedPatientId || filteredPatients[0]?.key))].filter(Boolean).map((item) => {
          const f = forms[item.key] || {};
          const isUrgent = item.status === 'Urgent PHC Referral';
          const isStable = item.status === 'Stabilizing';
          const isHighDanger = isUrgent || item.risk_score >= 0.8;
          const showReferralCard = isHighDanger || Boolean(expandedReferralIds[item.key]);

          const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
            buildWhatsAppAlertMessage(item)
          )}`;

          const statusBadge = isUrgent
            ? 'bg-rose-100 text-rose-900 border-rose-400'
            : isStable
            ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
            : 'bg-amber-100 text-amber-900 border-amber-400';

          const riskBadge =
            item.risk_level === 'HIGH'
              ? 'bg-rose-700 text-white'
              : 'bg-amber-600 text-white';

          const activePhc = {
            name: item.phc_name || phcContact.name,
            phone: item.phc_phone || phcContact.phone,
          };

          const lastIvrLog = ivrLastSentMap[item.key];

          return (
            <div
              key={item.key}
              className={`bg-white rounded-xl border p-4 sm:p-5 shadow-sm space-y-4 ${
                isUrgent ? 'border-rose-400 ring-2 ring-rose-100' : 'border-slate-200'
              }`}
            >
              {/* Patient Identity Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {item.patient_name} ({item.age}y, {item.gender})
                    </h3>
                    <span className="text-xs font-semibold text-slate-600">
                      {item.village}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFollowup(item)}
                      className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer"
                      title="Delete from ASHA Follow-Up"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
                    <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono font-semibold text-slate-800">
                      ABHA: {item.abha_id}
                    </span>
                    <span className="font-mono text-slate-600">+91-{item.mobile}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                      item.pendingSync
                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {item.source}
                  </span>
                  <span className={`px-3 py-1 rounded-full border text-xs font-bold ${statusBadge}`}>
                    {item.status}
                  </span>
                </div>
              </div>

              {/* High-Contrast Latest Vitals + XGBoost Risk Score */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Latest BP</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {item.latest_bp} <span className="text-[11px] font-semibold text-slate-500">mmHg</span>
                  </p>
                  {item.followup_bp && item.followup_bp !== item.camp_bp && (
                    <p className="text-[10px] text-slate-500">Camp: {item.camp_bp}</p>
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">Blood Sugar</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {item.latest_glucose}{' '}
                    <span className="text-[11px] font-semibold text-slate-500">mg/dL</span>
                  </p>
                  {item.followup_glucose && item.followup_glucose !== item.camp_glucose && (
                    <p className="text-[10px] text-slate-500">Camp: {item.camp_glucose}</p>
                  )}
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <p className="text-[11px] font-bold text-slate-500 uppercase">SpO2</p>
                  <p className="text-sm font-extrabold text-slate-900 mt-0.5">{item.spo2}%</p>
                  <p className="text-[10px] text-slate-500">Pulse Oximetry</p>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-2.5 flex flex-col justify-between">
                  <p className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                    <Activity className="w-3 h-3 text-[#FF6B00]" />
                    XGBoost Risk
                  </p>
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    <span className="text-base font-extrabold text-slate-900">
                      {(item.risk_score * 100).toFixed(0)}%
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${riskBadge}`}>
                      {item.risk_level}
                    </span>
                  </div>
                </div>
              </div>

              {/* Top 3 SHAP Reason Drivers */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
                    Top 3 SHAP Reason Drivers
                  </p>
                  <span className="text-[11px] font-semibold text-slate-700">
                    Rx: {item.prescription_text}
                  </span>
                </div>
                {item.shap_drivers.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {item.shap_drivers.slice(0, 3).map((driver, idx) => (
                      <div
                        key={`${item.key}-shap-${idx}`}
                        className="bg-white rounded-lg border border-indigo-100 px-2.5 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-1 font-bold text-indigo-900">
                          <span>#{idx + 1}</span>
                          <span className="font-mono text-[11px]">
                            +{(Number(driver.impact || 0) * 100).toFixed(0)}%
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-800 mt-0.5 leading-snug">
                          {driver.label}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-600">
                    Primary driver: {item.top_driver || 'Elevated chronic deterioration risk'}
                  </p>
                )}
              </div>

              {/* 1-Tap WhatsApp Alert, Exotel IVR Modal & Emergency Referral Card Toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-10 px-3.5 rounded-xl bg-white hover:bg-orange-50/60 text-slate-800 border border-slate-200 hover:border-[#FF6B00] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition"
                >
                  <MessageCircle className="w-4 h-4 text-[#FF6B00] shrink-0" />
                  {ashaT.whatsapp}
                </a>

                <button
                  type="button"
                  onClick={() => setIvrTarget(item)}
                  className="h-10 px-3.5 rounded-xl bg-white hover:bg-orange-50/60 text-slate-800 border border-slate-200 hover:border-[#FF6B00] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer"
                >
                  <PhoneCall className="w-4 h-4 text-[#FF6B00] shrink-0" />
                  {ashaT.ivr}
                </button>

                {!isHighDanger && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedReferralIds((prev) => ({
                        ...prev,
                        [item.key]: !prev[item.key],
                      }))
                    }
                    className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <ShieldAlert className="w-4 h-4" />
                    {showReferralCard ? 'Hide 108 / PHC Card' : '108 / PHC Referral Card'}
                  </button>
                )}

                {lastIvrLog && (
                  <span className="text-[11px] font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-1 rounded-full">
                    {lastIvrLog.status} ({lastIvrLog.language})
                  </span>
                )}
              </div>

              {/* Recorded Check-In Banner */}
              {item.followup_bp && (
                <div
                  className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    isUrgent
                      ? 'bg-rose-50 border-rose-300 text-rose-950'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-bold">
                    {isUrgent ? (
                      <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                    )}
                    Day-3 Vitals Logged: BP {item.followup_bp} mmHg
                    {item.followup_glucose ? ` | Sugar ${item.followup_glucose} mg/dL` : ''} |{' '}
                    {item.symptom_status || item.status}
                  </span>
                  {item.asha_notes && <span className="text-slate-700">{item.asha_notes}</span>}
                </div>
              )}

              {/* Day-3 Home Check-In Vitals + Two Outcome Controls */}
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    Day-3 Recovery Check-In &amp; Vitals Update
                  </p>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(f.adherence_ok)}
                      onChange={(e) => updateForm(item.key, 'adherence_ok', e.target.checked)}
                      className="rounded border-slate-400"
                    />
                    Taking tablets daily
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Home Sys BP</label>
                    <input
                      type="number"
                      value={f.followup_bp_sys ?? 134}
                      onChange={(e) => updateForm(item.key, 'followup_bp_sys', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Home Dia BP</label>
                    <input
                      type="number"
                      value={f.followup_bp_dia ?? 84}
                      onChange={(e) => updateForm(item.key, 'followup_bp_dia', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Home Sugar</label>
                    <input
                      type="number"
                      value={f.followup_glucose ?? 158}
                      onChange={(e) => updateForm(item.key, 'followup_glucose', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Home SpO2 (%)</label>
                    <input
                      type="number"
                      value={f.followup_spo2 ?? 97}
                      onChange={(e) => updateForm(item.key, 'followup_spo2', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-bold text-slate-900"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  value={f.asha_notes ?? ''}
                  onChange={(e) => updateForm(item.key, 'asha_notes', e.target.value)}
                  placeholder="ASHA home observation notes (tablet adherence, symptoms)..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                />

                {/* Two Clear Day-3 Outcome Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={submittingKey === item.key}
                    onClick={() => handleOutcomeAction(item, 'stabilizing')}
                    className="h-10 px-4 rounded-xl bg-white hover:bg-orange-50/60 disabled:opacity-60 text-slate-800 border border-slate-300 hover:border-[#FF6B00] text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#FF6B00] shrink-0" />
                    {submittingKey === item.key ? 'Saving...' : 'Stabilizing'}
                  </button>

                  <button
                    type="button"
                    disabled={submittingKey === item.key}
                    onClick={() => handleOutcomeAction(item, 'urgent')}
                    className="h-10 px-4 rounded-xl bg-[#FF6B00] hover:bg-[#E66000] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap transition cursor-pointer"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    {submittingKey === item.key ? 'Escalating...' : 'PHC Urgent'}
                  </button>
                </div>
              </div>

              {/* 1-Tap 108 / PHC Emergency Referral Card */}
              {showReferralCard && (
                <div
                  className={`rounded-xl border-2 p-4 space-y-3 ${
                    isUrgent
                      ? 'bg-rose-950 text-white border-rose-500 shadow-md'
                      : 'bg-rose-50 text-rose-950 border-rose-400'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldAlert
                        className={`w-5 h-5 shrink-0 ${
                          isUrgent ? 'text-rose-300' : 'text-rose-700'
                        }`}
                      />
                      <div>
                        <h4 className="text-sm font-extrabold tracking-tight">
                          Emergency Escalation
                        </h4>
                        <p
                          className={`text-[11px] ${
                            isUrgent ? 'text-rose-200' : 'text-rose-800'
                          }`}
                        >
                          Danger signs detected · Immediate referral
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isUrgent
                          ? 'bg-rose-600 text-white'
                          : 'bg-rose-200 text-rose-900'
                      }`}
                    >
                      {activePhc.name}
                    </span>
                  </div>

                  <div
                    className={`rounded-xl p-3 text-xs space-y-1 ${
                      isUrgent
                        ? 'bg-rose-900/70 border border-rose-700 text-rose-50'
                        : 'bg-white border border-rose-200 text-slate-800'
                    }`}
                  >
                    <p>
                      <strong>Patient:</strong> {item.patient_name} ({item.age}y/{item.gender}) |{' '}
                      <strong>ABHA:</strong> {item.abha_id}
                    </p>
                    <p>
                      <strong>Vitals:</strong> BP {item.latest_bp} mmHg | Sugar{' '}
                      {item.latest_glucose} mg/dL | SpO2 {item.spo2}% |{' '}
                      <strong>Risk:</strong> {(item.risk_score * 100).toFixed(0)}%
                    </p>
                    <p>
                      <strong>Top Driver:</strong>{' '}
                      {item.shap_drivers[0]?.label || item.top_driver}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <a
                      href="tel:108"
                      className="h-10 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 whitespace-nowrap transition"
                    >
                      <Ambulance className="w-4 h-4 shrink-0" />
                      Call 108
                    </a>

                    <a
                      href={`tel:${activePhc.phone}`}
                      className={`h-10 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 border whitespace-nowrap transition ${
                        isUrgent
                          ? 'bg-white text-rose-950 border-white hover:bg-rose-100'
                          : 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                      }`}
                    >
                      <Building2 className="w-4 h-4 shrink-0" />
                      Call PHC
                    </a>

                    <button
                      type="button"
                      onClick={() => handleCopyOrShareReferral(item, 'share')}
                      className={`h-10 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border whitespace-nowrap transition cursor-pointer ${
                        isUrgent
                          ? 'bg-rose-900 hover:bg-rose-800 text-white border-rose-400'
                          : 'bg-white hover:bg-rose-100 text-rose-950 border-rose-300'
                      }`}
                    >
                      {copiedId === item.key ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          Copied
                        </>
                      ) : (
                        <>
                          {typeof navigator !== 'undefined' && navigator.share ? (
                            <Share2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <Copy className="w-4 h-4 shrink-0" />
                          )}
                          Copy Summary
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
          </div>
        </div>
      )}

      <IvrReminderModal
        isOpen={Boolean(ivrTarget)}
        onClose={() => setIvrTarget(null)}
        patient={ivrTarget}
        apiBase={apiBase}
        airplaneMode={airplaneMode}
        defaultLang={lang === 'en' ? 'kn' : lang}
        onReminderLogged={(logEntry) => {
          if (ivrTarget?.key) {
            setIvrLastSentMap((prev) => ({
              ...prev,
              [ivrTarget.key]: logEntry,
            }));
          }
        }}
      />
    </div>
  );
}
