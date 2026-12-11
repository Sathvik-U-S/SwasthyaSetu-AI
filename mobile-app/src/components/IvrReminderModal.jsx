import React, { useState } from 'react';
import { PhoneCall, Volume2, Square, MessageSquare, CheckCircle2, X } from 'lucide-react';

export default function IvrReminderModal({ isOpen, onClose, patientName, mobile, overdueDays }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [dtmfChoice, setDtmfChoice] = useState('');

  if (!isOpen) return null;

  const ivrScriptEn = `Namaskara ${patientName}. This is an automated health reminder from SwasthyaSetu and Primary Health Centre Holebenavalli. Your blood pressure and diabetes tablets are overdue by ${overdueDays || 7} days. Press 1 to confirm medicine pickup today, or Press 2 to request ASHA worker Kavitha for a home visit.`;

  function playVoiceCall() {
    if (!('speechSynthesis' in window)) {
      setIsPlaying(true);
      setTimeout(() => setIsPlaying(false), 3000);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(ivrScriptEn);
    utterance.lang = 'en-IN';
    utterance.rate = 0.95;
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

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <PhoneCall className="w-5 h-5 text-teal-600" />
            Exotel Automated IVR &amp; SMS Dispatch
          </h3>
          <button
            type="button"
            onClick={() => {
              stopVoiceCall();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 text-white space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-teal-400 font-semibold">Outbound Regional IVR Call</span>
            <span className="font-mono text-slate-300">+91-{mobile || '9845012345'}</span>
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">&ldquo;{ivrScriptEn}&rdquo;</p>

          <div className="pt-2 flex items-center gap-2">
            {!isPlaying ? (
              <button
                type="button"
                onClick={playVoiceCall}
                className="px-3.5 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Play Automated IVR Audio
              </button>
            ) : (
              <button
                type="button"
                onClick={stopVoiceCall}
                className="px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <Square className="w-3.5 h-3.5" />
                End Call
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700">
            Simulate Patient Keypad (DTMF) Response:
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setDtmfChoice('Pressed 1: Confirmed PHC medicine refill pickup')}
              className="py-2 px-3 rounded-xl border border-slate-300 hover:bg-emerald-50 hover:border-emerald-300 font-semibold text-slate-800"
            >
              Press 1 (Confirm Pickup)
            </button>
            <button
              type="button"
              onClick={() =>
                setDtmfChoice('Pressed 2: Requested ASHA Kavitha home delivery visit')
              }
              className="py-2 px-3 rounded-xl border border-slate-300 hover:bg-amber-50 hover:border-amber-300 font-semibold text-slate-800"
            >
              Press 2 (ASHA Home Visit)
            </button>
          </div>
          {dtmfChoice && (
            <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {dtmfChoice}
            </div>
          )}
        </div>

        <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-indigo-800">
            <MessageSquare className="w-3.5 h-3.5" />
            Kannada + English SMS Fallback Dispatched:
          </div>
          <p>
            ನಮಸ್ಕಾರ {patientName}, ನಿಮ್ಮ ಬಿಪಿ/ಸಕ್ಕರೆ ಮಾತ್ರೆಗಳು {overdueDays || 7} ದಿನಗಳಿಂದ
            ಬಾಕಿ ಇವೆ. ದಯವಿಟ್ಟು ಹತ್ತಿರದ PHC ಅಥವಾ ಆಶಾ ಕಾರ್ಯಕರ್ತೆ ಕವಿತಾ ಅವರನ್ನು ಸಂಪರ್ಕಿಸಿ.
          </p>
        </div>
      </div>
    </div>
  );
}
