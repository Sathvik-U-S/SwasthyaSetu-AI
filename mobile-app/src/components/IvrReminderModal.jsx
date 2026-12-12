import React, { useEffect, useState } from 'react';
import {
  PhoneCall,
  Volume2,
  Square,
  MessageSquare,
  CheckCircle2,
  X,
  Send,
  Clock,
  WifiOff,
  Globe,
} from 'lucide-react';
import { INDIC_LANGUAGES } from '../i18n/translations';

const IVR_LOG_STORAGE_KEY = 'ss_asha_ivr_logs_v1';

function loadIvrLogs() {
  try {
    const raw = localStorage.getItem(IVR_LOG_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveIvrLogs(logs) {
  try {
    localStorage.setItem(IVR_LOG_STORAGE_KEY, JSON.stringify(logs.slice(0, 30)));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function buildLocalizedScripts(langCode, { patientName, overdueDays, village, rxText }) {
  const name = patientName || 'Patient';
  const days = overdueDays ?? 3;
  const loc = village || 'Holebenavalli';
  const rx = rxText ? ` (${rxText})` : '';

  const scripts = {
    en: {
      voice: `Namaskara ${name}. This is a SwasthyaSetu health call from PHC ${loc}. Please take your prescribed BP and diabetes tablets regularly${rx}. Your Day-3 ASHA home check-in with Kavitha is scheduled. Refill status: ${days} day(s). Press 1 to confirm medicine adherence, or Press 2 to request an ASHA home visit.`,
      sms: `SwasthyaSetu PHC ${loc}: Dear ${name}, please continue your BP/sugar tablets daily${rx}. ASHA Kavitha will visit for your Day-3 home check-in. Reply 1=Taking daily, 2=Need home visit.`,
    },
    kn: {
      voice: `ನಮಸ್ಕಾರ ${name}. ಇದು ${loc} ಪ್ರಾಥಮಿಕ ಆರೋಗ್ಯ ಕೇಂದ್ರದ ಸ್ವಾಸ್ಥ್ಯಸೇತು ಆರೋಗ್ಯ ಕರೆ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಬಿಪಿ ಮತ್ತು ಸಕ್ಕರೆ ಮಾತ್ರೆಗಳನ್ನು ಪ್ರತಿದಿನ ತಪ್ಪದೇ ತೆಗೆದುಕೊಳ್ಳಿ${rx}. ಆಶಾ ಕಾರ್ಯಕರ್ತೆ ಕವಿತಾ ಅವರ 3ನೇ ದಿನದ ಮನೆ ಭೇಟಿ ನಿಗದಿಯಾಗಿದೆ. ಮಾತ್ರೆ ದೃಢೀಕರಿಸಲು 1 ಒತ್ತಿರಿ, ಮನೆ ಭೇಟಿಗಾಗಿ 2 ಒತ್ತಿರಿ.`,
      sms: `ಸ್ವಾಸ್ಥ್ಯಸೇತು PHC ${loc}: ${name} ಅವರೇ, ನಿಮ್ಮ ಬಿಪಿ/ಸಕ್ಕರೆ ಮಾತ್ರೆಗಳನ್ನು ಪ್ರತಿದಿನ ತಪ್ಪದೇ ಸೇವಿಸಿ. 3ನೇ ದಿನದ ಆಶಾ ಕವಿತಾ ಮನೆ ತಪಾಸಣೆಗೆ ಸಿದ್ಧರಾಗಿರಿ. 1=ಸೇವಿಸುತ್ತಿದ್ದೇನೆ, 2=ಮನೆ ಭೇಟಿ ಬೇಕು.`,
    },
    hi: {
      voice: `नमस्कार ${name}। यह प्राथमिक स्वास्थ्य केंद्र ${loc} से स्वास्थ्यसेतु की ओर से कॉल है। कृपया अपनी बीपी और शुगर की गोलियां नियमित रूप से लें${rx}। आशा कार्यकर्ता कविता के साथ आपका तीसरे दिन का होम चेक-इन निर्धारित है। पुष्टि के लिए 1 दबाएं, आशा विजिट के लिए 2 दबाएं।`,
      sms: `स्वास्थ्यसेतु PHC ${loc}: ${name} जी, कृपया अपनी बीपी/शुगर की दवा रोजाना लें। आशा कविता तीसरे दिन घर पर जांच के लिए आएंगी। 1=दवा ले रहे हैं, 2=होम विजिट चाहिए।`,
    },
    ta: {
      voice: `வணக்கம் ${name}. இது ${loc} ஆரம்ப சுகாதார நிலையத்தின் ஸ்வாஸ்த்யசேது அழைப்பு. உங்கள் ரத்த அழுத்தம் மற்றும் சர்க்கரை மாத்திரைகளை தினமும் தவறாமல் எடுத்துக்கொள்ளுங்கள்${rx}. ஆஷா பணியாளர் கவிதாவின் 3-ஆம் நாள் வீட்டு பரிசோதனை திட்டமிடப்பட்டுள்ளது. உறுதிப்படுத்த 1 அழுத்தவும், வீட்டு வருகைக்கு 2 அழுத்தவும்.`,
      sms: `ஸ்வாஸ்த்யசேது PHC ${loc}: ${name}, உங்கள் BP/சர்க்கரை மாத்திரைகளை தினமும் எடுத்துக்கொள்ளவும். 3-ஆம் நாள் ஆஷா கவிதா வீட்டுப் பரிசோதனை நடைபெறும். 1=தவறாமல் எடுக்கிறேன், 2=வீட்டு வருகை தேவை.`,
    },
    te: {
      voice: `నమస్కారం ${name}. ఇది ${loc} ప్రాథమిక ఆరోగ్య కేంద్రం నుండి స్వస్థ్యసేతు ఆరోగ్య కాల్. దయచేసి మీ బీపీ మరియు షుగర్ మాత్రలను రోజూ క్రమం తప్పకుండా వేసుకోండి${rx}. ఆశా కార్యకర్త కవితతో మీ 3వ రోజు ఇంటి తనిఖీ నిర్ణయించబడింది. నిర్ధారించడానికి 1 నొక్కండి, ఇంటి సందర్శన కోసం 2 నొక్కండి.`,
      sms: `స్వస్థ్యసేతు PHC ${loc}: ${name} గారు, దయచేసి మీ బీపీ/షుగర్ మాత్రలు రోజూ వేసుకోండి. 3వ రోజు ఆశా కవిత ఇంటి పరీక్ష ఉంటుంది. 1=వేసుకుంటున్నాను, 2=ఇంటి సందర్శన కావాలి.`,
    },
    mr: {
      voice: `नमस्कार ${name}. हा प्राथमिक आरोग्य केंद्र ${loc} कडून स्वास्थ्यसेतूचा आरोग्य कॉल आहे. कृपया तुमच्या बीपी आणि साखरेच्या गोळ्या नियमितपणे घ्या${rx}. आशा कार्यकर्त्या कविता यांच्यासोबत तुमची तिसऱ्या दिवसाची घरगुती तपासणी ठरलेली आहे. पुष्टीसाठी 1 दाबा, घरभेटीसाठी 2 दाबा.`,
      sms: `स्वास्थ्यसेतू PHC ${loc}: ${name}, कृपया बीपी/साखरेच्या गोळ्या रोज वेळेवर घ्या. आशा कविता तिसऱ्या दिवशी घरगुती तपासणीसाठी येतील. 1=औषध सुरू आहे, 2=घरभेट हवी आहे.`,
    },
    bn: {
      voice: `নমস্কার ${name}। এটি ${loc} প্রাথমিক স্বাস্থ্যকেন্দ্র থেকে স্বাস্থ্যসেতুর স্বাস্থ্য কল। অনুগ্রহ করে আপনার বিপি এবং সুগারের ওষুধ নিয়মিত খান${rx}। আশা কর্মী কবিতার সাথে আপনার তৃতীয় দিনের হোম চেক-ইন নির্ধারিত রয়েছে। নিশ্চিত করতে ১ চাপুন, হোম ভিজিটের জন্য ২ চাপুন।`,
      sms: `স্বাস্থ্যসেতু PHC ${loc}: ${name}, অনুগ্রহ করে প্রতিদিন আপনার বিপি/সুগারের ওষুধ খান। তৃতীয় দিনে আশা কবিতা বাড়িতে এসে স্বাস্থ্য পরীক্ষা করবেন। ১=নিয়মিত খাচ্ছি, ২=হোম ভিজিট প্রয়োজন।`,
    },
  };

  return scripts[langCode] || scripts.en;
}

export default function IvrReminderModal({
  isOpen,
  onClose,
  patient,
  patientName,
  mobile,
  overdueDays,
  apiBase,
  airplaneMode = false,
  defaultLang = 'kn',
  onReminderLogged,
}) {
  const resolvedName = patient?.patient_name || patient?.name || patientName || 'Villager';
  const resolvedMobile = patient?.mobile || mobile || '9845012345';
  const resolvedAbha = patient?.abha_id || '';
  const resolvedVillage = patient?.village || 'Holebenavalli';
  const resolvedOverdue = patient?.days_overdue_refill ?? overdueDays ?? 3;
  const resolvedRx = patient?.prescription_text || '';
  const resolvedTaskId = patient?.task_id || patient?.visit_uuid || '';

  const [selectedLang, setSelectedLang] = useState(defaultLang || 'en');
  const [isPlaying, setIsPlaying] = useState(false);
  const [dtmfChoice, setDtmfChoice] = useState('');
  const [isDispatching, setIsDispatching] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState(null);
  const [deliveryLogs, setDeliveryLogs] = useState(() => loadIvrLogs());

  useEffect(() => {
    if (isOpen) {
      setSelectedLang(defaultLang || 'kn');
      setDtmfChoice('');
      setDeliveryStatus(null);
      setIsPlaying(false);
      setDeliveryLogs(loadIvrLogs());
    } else if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isOpen, defaultLang, resolvedTaskId]);

  if (!isOpen) return null;

  const activeLangObj =
    INDIC_LANGUAGES.find((l) => l.code === selectedLang) || INDIC_LANGUAGES[0];
  const scripts = buildLocalizedScripts(selectedLang, {
    patientName: resolvedName,
    overdueDays: resolvedOverdue,
    village: resolvedVillage,
    rxText: resolvedRx,
  });

  function playVoiceCall() {
    if (!('speechSynthesis' in window)) {
      setIsPlaying(true);
      setTimeout(() => setIsPlaying(false), 3000);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(scripts.voice);
    utterance.lang = activeLangObj.speechLocale;
    utterance.rate = 0.94;
    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);
    window.speechSynthesis.speak(utterance);
  }

  function stopVoiceCall() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  }

  async function handleDispatchReminder() {
    setIsDispatching(true);
    const timestamp = new Date().toISOString();
    let channelNote = 'Offline Queue / Demo Simulation';

    if (!airplaneMode && apiBase) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(`${apiBase}/api/ivr/remind`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            task_id: resolvedTaskId,
            abha_id: resolvedAbha,
            patient_name: resolvedName,
            mobile: resolvedMobile,
            village: resolvedVillage,
            language: selectedLang,
            voice_prompt: scripts.voice,
            sms_text: scripts.sms,
            overdue_days: resolvedOverdue,
            dtmf_choice: dtmfChoice || null,
          }),
        });
        clearTimeout(timeoutId);
        if (res.ok) {
          const data = await res.json().catch(() => ({}));
          channelNote = data.gateway || 'Exotel Backend API';
        } else {
          channelNote = 'Exotel Sandbox Simulation (API Key / Endpoint Fallback)';
        }
      } catch {
        channelNote = 'Exotel Sandbox Simulation (Backend Offline Fallback)';
      }
    }

    const logEntry = {
      id: `ivr-${Date.now()}`,
      taskId: resolvedTaskId,
      abhaId: resolvedAbha,
      patientName: resolvedName,
      mobile: resolvedMobile,
      language: activeLangObj.nativeLabel,
      langCode: selectedLang,
      status: 'Queued for SMS + IVR Call',
      channel: channelNote,
      dtmfChoice: dtmfChoice || 'Pending patient DTMF',
      timestamp,
    };

    const updatedLogs = [logEntry, ...loadIvrLogs()].slice(0, 30);
    saveIvrLogs(updatedLogs);
    setDeliveryLogs(updatedLogs);
    setDeliveryStatus(logEntry);
    setIsDispatching(false);

    if (onReminderLogged) {
      onReminderLogged(logEntry);
    }
  }

  function handleClose() {
    stopVoiceCall();
    onClose();
  }

  const patientLogs = deliveryLogs
    .filter((l) => l.patientName === resolvedName || (resolvedTaskId && l.taskId === resolvedTaskId))
    .slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ivr-modal-title"
    >
      <div className="bg-white rounded-t-2xl sm:rounded-xl border border-slate-200 max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 id="ivr-modal-title" className="text-base font-extrabold text-zinc-900 flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-gradient-to-br from-[#FF7B1C] to-[#FF6B00] text-white shadow-sm">
                <PhoneCall className="w-4 h-4 shrink-0" />
              </span>
              Voice &amp; SMS Reminder
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close IVR Modal"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Recipient & Schedule Preview */}
        <div className="rounded-md bg-white border border-slate-200 p-3.5 space-y-2 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-slate-900">{resolvedName}</p>
              <p className="text-xs text-slate-600 font-mono">
                +91-{resolvedMobile} {resolvedAbha ? `| ABHA: ${resolvedAbha}` : ''}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-[#FFF7ED] border border-[#FED7AA] text-[#C2410C] text-[11px] font-bold">
              Day-3 Check-In &amp; Refill ({resolvedOverdue}d)
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
            <label htmlFor="ivr-lang-select" className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-[#FF6B00]" />
              Language:
            </label>
            <select
              id="ivr-lang-select"
              value={selectedLang}
              onChange={(e) => {
                stopVoiceCall();
                setSelectedLang(e.target.value);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-900"
            >
              {INDIC_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel} ({l.code.toUpperCase()})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Voice IVR Prompt Preview */}
        <div className="p-3.5 rounded-md bg-[#FFF7ED] border border-[#FED7AA] text-slate-900 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#FF6B00] font-bold">
              IVR Voice Prompt ({activeLangObj.nativeLabel})
            </span>
            <span className="font-mono text-[11px] text-slate-500">{activeLangObj.speechLocale}</span>
          </div>
          <p className="text-xs text-slate-800 leading-relaxed">&ldquo;{scripts.voice}&rdquo;</p>

          <div className="pt-1 flex flex-wrap items-center gap-2">
            {!isPlaying ? (
              <button
                type="button"
                onClick={playVoiceCall}
                className="px-3.5 py-2 rounded-md bg-[#FF6B00] hover:bg-[#E66000] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Play Voice Preview
              </button>
            ) : (
              <button
                type="button"
                onClick={stopVoiceCall}
                className="px-3.5 py-2 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                Stop Audio
              </button>
            )}
          </div>
        </div>

        {/* Regional SMS Script Preview */}
        <div className="p-3.5 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-900 space-y-1.5">
          <div className="font-bold flex items-center justify-between gap-2 text-slate-900">
            <span className="flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-[#FF6B00]" />
              Message Preview ({activeLangObj.nativeLabel})
            </span>
            <span className="text-[11px] font-mono text-slate-500">160+ chars Unicode</span>
          </div>
          <p className="leading-relaxed bg-white rounded-md p-2.5 border border-slate-200 text-slate-800">
            {scripts.sms}
          </p>
        </div>

        {/* DTMF Simulation */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-700">
            Patient Keypad (DTMF) Response Simulation:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setDtmfChoice('Pressed 1: Confirmed medicine adherence & refill')}
              className={`py-2 px-3 rounded-xl border font-semibold text-left transition ${
                dtmfChoice.includes('Pressed 1')
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                  : 'border-slate-300 hover:bg-emerald-50 text-slate-800'
              }`}
            >
              Press 1: Confirm Adherence
            </button>
            <button
              type="button"
              onClick={() => setDtmfChoice('Pressed 2: Requested ASHA Kavitha home visit')}
              className={`py-2 px-3 rounded-xl border font-semibold text-left transition ${
                dtmfChoice.includes('Pressed 2')
                  ? 'bg-amber-50 border-amber-400 text-amber-900'
                  : 'border-slate-300 hover:bg-amber-50 text-slate-800'
              }`}
            >
              Press 2: Request Home Visit
            </button>
          </div>
        </div>

        {/* Dispatch CTA */}
        <div className="pt-1 space-y-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDispatchReminder}
              disabled={isDispatching}
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-br from-[#FF7B1C] to-[#FF6B00] hover:opacity-95 active:scale-[0.98] disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md transition whitespace-nowrap cursor-pointer"
            >
              {airplaneMode ? <WifiOff className="w-4 h-4" /> : <Send className="w-4 h-4" />}
              {isDispatching ? 'Sending...' : 'Send Reminder'}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {deliveryStatus && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs space-y-1">
              <div className="font-bold flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {deliveryStatus.status}
                </span>
                <span className="font-mono text-[11px] text-emerald-700">
                  {new Date(deliveryStatus.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-[11px] text-emerald-800">
                Channel: <strong>{deliveryStatus.channel}</strong> | Language:{' '}
                <strong>{deliveryStatus.language}</strong>
              </p>
            </div>
          )}
        </div>

        {/* Delivery Log */}
        {patientLogs.length > 0 && (
          <div className="border-t border-slate-100 pt-3 space-y-2">
            <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              Recent Reminder Delivery Log
            </p>
            <div className="space-y-1.5">
              {patientLogs.map((log) => (
                <div
                  key={log.id}
                  className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] flex flex-wrap items-center justify-between gap-1.5"
                >
                  <span className="font-semibold text-slate-800">
                    {log.status} ({log.language})
                  </span>
                  <span className="text-slate-500 font-mono">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                  <span className="w-full text-slate-600">
                    {log.channel} | {log.dtmfChoice}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
