import VitalsTrendChart from './VitalsTrendChart';
import React, { useRef, useState } from 'react';
import {
  Stethoscope,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Mic,
  MicOff,
  BookOpen,
  Wand2,
} from 'lucide-react';
import { saveVisitOffline } from '../db/localStore';
import { extractClinicalEntities, getIcmrGuidelineAdvice } from '../ml/clinicalNer';

const ENTITY_COLORS = {
  DRUG: 'bg-teal-100 text-teal-900 border-teal-300',
  DOSAGE: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  FREQUENCY: 'bg-purple-100 text-purple-900 border-purple-300',
  DURATION: 'bg-amber-100 text-amber-900 border-amber-300',
  FOLLOWUP: 'bg-rose-100 text-rose-900 border-rose-300',
};

const DOC_I18N = {
  en: {
    title: "Dr. Ravi's AI-Ranked Triage Console",
    sub: 'SHAP explainable triage + offline Voice-to-Prescription NER + ICMR protocols',
    checkedIn: 'Checked In',
    emptyTitle: 'No Patients in Camp Queue Yet',
    icmrGuide: 'ICMR Guide',
    shapTitle: 'SHAP Explainable Reason Codes (Why AI Ranked Here)',
    voiceRx: 'Voice-to-Prescription & Clinical NER',
    dictateRx: 'Dictate Rx',
    stopMic: 'Stop Mic',
    demoClip: 'Demo Voice Clip',
    signOff: 'Approve & Sign Off',
  },
  kn: {
    title: 'ಡಾ. ರವಿ ಅವರ AI ಟ್ರಯಾಜ್ ಕನ್ಸೋಲ್',
    sub: 'SHAP ವಿಶ್ಲೇಷಣೆ + ಆಫ್‌ಲೈನ್ ಧ್ವನಿ-Rx NER + ICMR ಮಾರ್ಗಸೂಚಿ',
    checkedIn: 'ದಾಖಲಾದವರು',
    emptyTitle: 'ಶಿಬಿರದ ಸರದಿಯಲ್ಲಿ ಇನ್ನೂ ರೋಗಿಗಳಿಲ್ಲ',
    icmrGuide: 'ICMR ಮಾರ್ಗಸೂಚಿ',
    shapTitle: 'SHAP ಕಾರಣ ಸಂಕೇತಗಳು (AI ಶ್ರೇಣೀಕರಣ)',
    voiceRx: 'ಧ್ವನಿ-ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಮತ್ತು ಕ್ಲಿನಿಕಲ್ NER',
    dictateRx: 'Rx ಹೇಳಿ',
    stopMic: 'ಮೈಕ್ ನಿಲ್ಲಿಸಿ',
    demoClip: 'ಡೆಮೋ ಧ್ವನಿ',
    signOff: 'ಅನುಮೋದಿಸಿ & ಸಹಿ ಮಾಡಿ',
  },
  hi: {
    title: 'डॉ. रवि का AI-रैंक्ड ट्राइएज कंसोल',
    sub: 'SHAP व्याख्या + ऑफ़लाइन वॉइस-टू-प्रिस्क्रिप्शन NER + ICMR प्रोटोकॉल',
    checkedIn: 'चेक-इन',
    emptyTitle: 'कैम्प कतार में अभी कोई रोगी नहीं है',
    icmrGuide: 'ICMR गाइड',
    shapTitle: 'SHAP कारण कोड (AI रैंकिंग)',
    voiceRx: 'वॉइस-टू-प्रिस्क्रिप्शन और क्लिनिकल NER',
    dictateRx: 'Rx बोलें',
    stopMic: 'माइक बंद करें',
    demoClip: 'डेमो वॉइस क्लिप',
    signOff: 'स्वीकृत और साइन ऑफ',
  },
  ta: {
    title: 'டாக்டர் ரவியின் AI பரிசோதனை கன்சோல்',
    sub: 'SHAP விளக்கம் + ஆஃப்லைன் குரல்-மருந்து NER + ICMR வழிகாட்டி',
    checkedIn: 'பதிவு செய்யப்பட்டது',
    emptyTitle: 'முகாம் வரிசையில் இன்னும் நோயாளிகள் இல்லை',
    icmrGuide: 'ICMR வழிகாட்டி',
    shapTitle: 'SHAP காரணக் குறியீடுகள்',
    voiceRx: 'குரல்-மருந்து & மருத்துவ NER',
    dictateRx: 'Rx பேசு',
    stopMic: 'மைக் நிறுத்து',
    demoClip: 'மாதிரி குரல்',
    signOff: 'ஒப்புதல் & கையொப்பம்',
  },
  te: {
    title: 'డా. రవి AI-ర్యాంక్డ్ ట్రయేజ్ కన్సోల్',
    sub: 'SHAP వివరణ + ఆఫ్‌లైన్ వాయిస్-టు-Rx NER + ICMR ప్రోటోకాల్స్',
    checkedIn: 'చెక్-ఇన్',
    emptyTitle: 'క్యాంప్ క్యూలో ఇంకా రోగులు లేరు',
    icmrGuide: 'ICMR గైడ్',
    shapTitle: 'SHAP కారణ కోడ్‌లు',
    voiceRx: 'వాయిస్-టు-Rx & క్లినికల్ NER',
    dictateRx: 'Rx చెప్పండి',
    stopMic: 'మైక్ ఆపండి',
    demoClip: 'డెమో వాయిస్',
    signOff: 'ఆమోదించు & సైన్ ఆఫ్',
  },
  mr: {
    title: 'डॉ. रवी यांचे AI ट्रायएज कन्सोल',
    sub: 'SHAP विश्लेषण + ऑफलाइन व्हॉइस-टू-Rx NER + ICMR मार्गदर्शक',
    checkedIn: 'चेक-इन',
    emptyTitle: 'शिबिर रांगेत अद्याप कोणताही रुग्ण नाही',
    icmrGuide: 'ICMR मार्गदर्शक',
    shapTitle: 'SHAP कारण कोड',
    voiceRx: 'व्हॉइस-टू-Rx आणि क्लिनिकल NER',
    dictateRx: 'Rx बोला',
    stopMic: 'माइक बंद करा',
    demoClip: 'डेमो व्हॉइस',
    signOff: 'मंजूर आणि साइन ऑफ',
  },
  bn: {
    title: 'ডাঃ রবির AI ট্রায়েজ কনসোল',
    sub: 'SHAP ব্যাখ্যা + অফলাইন ভয়েস-টু-Rx NER + ICMR প্রোটোকল',
    checkedIn: 'চেক-ইন',
    emptyTitle: 'ক্যাম্পের সারিতে এখনো কোনো রোগী নেই',
    icmrGuide: 'ICMR গাইড',
    shapTitle: 'SHAP কারণ কোড',
    voiceRx: 'ভয়েস-টু-Rx ও ক্লিনিক্যাল NER',
    dictateRx: 'Rx বলুন',
    stopMic: 'মাইক বন্ধ করুন',
    demoClip: 'ডেমো ভয়েস',
    signOff: 'অনুমোদন ও সাইন অফ',
  },
};

export default function DoctorQueue({ visits, onVisitsUpdated, lang = 'en' }) {
  const docT = DOC_I18N[lang] || DOC_I18N.en;
  const [rxDrafts, setRxDrafts] = useState({});
  const [transcripts, setTranscripts] = useState({});
  const [recordingId, setRecordingId] = useState(null);
  const [openGuidelineId, setOpenGuidelineId] = useState(null);
  const recognitionRef = useRef(null);

  function applyDictationText(visitUuid, spokenText) {
    setTranscripts((prev) => ({ ...prev, [visitUuid]: spokenText }));
    const { structuredRx } = extractClinicalEntities(spokenText);
    setRxDrafts((prev) => ({ ...prev, [visitUuid]: structuredRx }));
  }

  function toggleVoiceDictation(visit) {
    if (recordingId === visit.visit_uuid) {
      recognitionRef.current?.stop();
      setRecordingId(null);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      // Fallback sample dictation if browser doesn't expose Web Speech API
      const fallbackSpeech =
        visit.random_glucose >= 200
          ? 'Start Tablet Amlodipine 5 mg once daily and Tablet Metformin 500 mg twice daily for 30 days, ASHA home BP check in 3 days'
          : 'Continue Tablet Telmisartan 40 mg once daily for 30 days, ASHA follow-up visit in 3 days';
      applyDictationText(visit.visit_uuid, fallbackSpeech);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const text = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ');
      applyDictationText(visit.visit_uuid, text);
    };

    recognition.onerror = () => setRecordingId(null);
    recognition.onend = () => setRecordingId(null);

    recognitionRef.current = recognition;
    setRecordingId(visit.visit_uuid);
    recognition.start();
  }

  function handleSignOff(visit) {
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
  }

  if (visits.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <Stethoscope className="w-10 h-10 text-slate-400 mx-auto mb-2" />
        <h3 className="text-base font-bold text-slate-800">{docT.emptyTitle}</h3>
        <p className="text-xs text-slate-500 mt-1">
          Switch to <strong>Kavitha (ABHA Intake)</strong>, scan Ramesh or Lakshmi&apos;s ABHA QR card, and submit vitals to populate the AI-ranked queue.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{docT.title}</h2>
          <p className="text-xs text-slate-500">
            {docT.sub}
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-200 text-slate-800">
          {visits.length} {docT.checkedIn}
        </span>
      </div>

      {visits.map((v, idx) => {
        const isHigh = v.risk_level === 'HIGH';
        const isMod = v.risk_level === 'MODERATE';
        const badgeStyle = isHigh
          ? 'bg-rose-100 text-rose-800 border-rose-300'
          : isMod
          ? 'bg-amber-100 text-amber-800 border-amber-300'
          : 'bg-emerald-100 text-emerald-800 border-emerald-300';

        const activeTranscript = transcripts[v.visit_uuid] || '';
        const { entities } = extractClinicalEntities(
          activeTranscript || rxDrafts[v.visit_uuid] || v.prescription_text || ''
        );
        const guidelines = getIcmrGuidelineAdvice(v);

        return (
          <div
            key={v.visit_uuid}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
          >
            {/* Header Row */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white">
                    #{idx + 1}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    {v.patient_name} ({v.age}y, {v.gender})
                  </h3>
                  <span className="text-xs font-mono text-slate-500">{v.abha_id}</span>
                </div>
                <p className="text-xs text-slate-600 mt-1">
                  BP: <strong>{v.systolic_bp}/{v.diastolic_bp}</strong> ({(v.history && v.history.length > 0) ? (v.bp_sys_delta >= 0 ? `+${v.bp_sys_delta}` : v.bp_sys_delta) : 'Baseline'}) • Sugar:{' '}
                  <strong>{v.random_glucose} mg/dL</strong> ({(v.history && v.history.length > 0) ? (v.glucose_delta >= 0 ? `+${v.glucose_delta}` : v.glucose_delta) : 'Baseline'}) • SpO2:{' '}
                  <strong>{v.spo2}%</strong> • Overdue Refill: <strong>{v.days_overdue_refill}d</strong>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setOpenGuidelineId(openGuidelineId === v.visit_uuid ? null : v.visit_uuid)
                  }
                  className="px-2.5 py-1 rounded-full border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-1"
                >
                  <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                  {docT.icmrGuide}
                </button>
                <span className={`px-3 py-1 rounded-full border text-xs font-bold ${badgeStyle}`}>
                  {(v.risk_score * 100).toFixed(1)}% {v.risk_level}
                </span>
              </div>
            </div>

            {/* Offline ICMR Guideline Drawer */}
            {openGuidelineId === v.visit_uuid && (
              <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-3 space-y-2 text-xs">
                <p className="font-bold text-teal-900">Offline ICMR / MoHFW Clinical Reference:</p>
                {guidelines.map((g, i) => (
                  <div key={i} className="bg-white/90 p-2 rounded-lg border border-teal-100">
                    <span className="font-bold text-teal-800">{g.tag}: </span>
                    <span className="text-slate-700">{g.guidance}</span>
                  </div>
                ))}
              </div>
            )}

            {/* SHAP Explainability Box */}
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200">
              <p className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                {docT.shapTitle}
              </p>
              {v.shap_drivers && v.shap_drivers.length > 0 ? (
                <div className="space-y-2">
                  {v.shap_drivers.map((driver, i) => (
                    <div key={i} className="text-xs">
                      <div className="flex justify-between mb-0.5">
                        <span className="text-slate-800 font-medium">{driver.label}</span>
                        <span className="font-mono font-bold text-indigo-700">
                          +{(driver.impact * 100).toFixed(0)}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{ width: `${Math.min(100, driver.impact * 160)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No elevated clinical risk drivers detected.</p>
              )}
            </div>

            {/* Offline Voice-to-Prescription & Clinical NER */}
            <div className="bg-indigo-50/50 rounded-xl p-3.5 border border-indigo-100 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-indigo-600" />
                  {docT.voiceRx}
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleVoiceDictation(v)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                      recordingId === v.visit_uuid
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {recordingId === v.visit_uuid ? (
                      <>
                        <MicOff className="w-3.5 h-3.5" /> {docT.stopMic}
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" /> {docT.dictateRx}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      applyDictationText(
                        v.visit_uuid,
                        'Start Tablet Amlodipine 5 mg once daily and Tablet Metformin 500 mg twice daily for 30 days, ASHA home BP check in 3 days'
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-800 text-[11px] font-semibold hover:bg-indigo-100"
                  >
                    {docT.demoClip}
                  </button>
                </div>
              </div>

              {activeTranscript && (
                <p className="text-[11px] italic text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                  &ldquo;{activeTranscript}&rdquo;
                </p>
              )}

              {/* Extracted NER Entity Badges */}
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

              {/* Final Verified Prescription Input + HITL Sign-Off */}
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  value={
                    rxDrafts[v.visit_uuid] ??
                    v.prescription_text ??
                    'Tab Metformin 500mg BD + Tab Amlodipine 5mg OD (30 days); ASHA 3-day BP check'
                  }
                  onChange={(e) => setRxDrafts({ ...rxDrafts, [v.visit_uuid]: e.target.value })}
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
                />
                <button
                  type="button"
                  onClick={() => handleSignOff(v)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    v.doctor_signed_off
                      ? 'bg-emerald-600 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  {v.doctor_signed_off ? (
                    <>
                      <ShieldCheck className="w-4 h-4" /> Signed Off (HITL Verified)
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4" /> Approve &amp; Sign Off
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}