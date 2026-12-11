import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import DayNightThemeToggle from './DayNightThemeToggle';
import LanguageDropdown from './LanguageDropdown';
import { INDIC_LANGUAGES } from '../i18n/translations';

const LOGIN_I18N = {
  en: {
    portal: 'Offline-First Portal',
    tagline: 'Pocket clinical memory for rural care.',
    signIn: 'Sign In',
    unlocking: 'Unlocking Vault...',
    filled: 'Credentials Filled',
    ashaTitle: 'ASHA Worker',
    ashaSub: 'Intake & Follow-Up',
    ashaId: 'ASHA Worker ID',
    docTitle: 'Camp Doctor',
    docSub: 'Triage & Voice Rx',
    docId: 'Camp Doctor ID',
    pinLabel: '4-Digit Offline PIN',
    demoPrefix: 'Demo access',
  },
  kn: {
    portal: 'ಆಫ್‌ಲೈನ್ ಪೋರ್ಟಲ್',
    tagline: 'ಗ್ರಾಮೀಣ ಆರೈಕೆಗಾಗಿ ಕ್ಲಿನಿಕಲ್ ಮೆಮೊರಿ.',
    signIn: 'ಸೈನ್ ಇನ್',
    unlocking: 'ವಾಲ್ಟ್ ತೆರೆಯುತ್ತಿದೆ...',
    filled: 'ವಿವರಗಳು ತುಂಬಿವೆ',
    ashaTitle: 'ಆಶಾ ಕಾರ್ಯಕರ್ತೆ',
    ashaSub: 'ನೋಂದಣಿ & ಆರೈಕೆ',
    ashaId: 'ಆಶಾ ಕಾರ್ಯಕರ್ತೆ ID',
    docTitle: 'ಶಿಬಿರ ವೈದ್ಯರು',
    docSub: 'ತಪಾಸಣೆ & ಧ್ವನಿ Rx',
    docId: 'ವೈದ್ಯರ ID',
    pinLabel: '4-ಅಂಕಿಯ ಆಫ್‌ಲೈನ್ ಪಿನ್',
    demoPrefix: 'ಡೆಮೋ ಪ್ರವೇಶ',
  },
  hi: {
    portal: 'ऑफ़लाइन पोर्टल',
    tagline: 'ग्रामीण स्वास्थ्य के लिए क्लिनिकल मेमोरी।',
    signIn: 'साइन इन',
    unlocking: 'वॉल्ट खुल रहा है...',
    filled: 'विवरण भर दिए गए',
    ashaTitle: 'आशा कार्यकर्ता',
    ashaSub: 'जांच और फॉलो-अप',
    ashaId: 'आशा कार्यकर्ता ID',
    docTitle: 'कैम्प डॉक्टर',
    docSub: 'ट्राइएज और वॉइस Rx',
    docId: 'डॉक्टर ID',
    pinLabel: '4-अंकीय ऑफ़लाइन पिन',
    demoPrefix: 'डेमो एक्सेस',
  },
  ta: {
    portal: 'ஆஃப்லைன் போர்டல்',
    tagline: 'கிராமப்புற பராமரிப்புக்கான மருத்துவ நினைவகம்.',
    signIn: 'உள்நுழைக',
    unlocking: 'வால்ட் திறக்கிறது...',
    filled: 'விவரங்கள் நிரப்பப்பட்டன',
    ashaTitle: 'ஆஷா பணியாளர்',
    ashaSub: 'பதிவு & பின்தொடர்தல்',
    ashaId: 'ஆஷா பணியாளர் ID',
    docTitle: 'முகாம் மருத்துவர்',
    docSub: 'பரிசோதனை & குரல் Rx',
    docId: 'மருத்துவர் ID',
    pinLabel: '4-இலக்க ஆஃப்லைன் PIN',
    demoPrefix: 'டெமோ அணுகல்',
  },
  te: {
    portal: 'ఆఫ్‌లైన్ పోర్టల్',
    tagline: 'గ్రామీణ సంరక్షణ కోసం క్లినికల్ మెమరీ.',
    signIn: 'సైన్ ఇన్',
    unlocking: 'వాట్ తెరుస్తోంది...',
    filled: 'వివరాలు నింపబడ్డాయి',
    ashaTitle: 'ఆశా కార్యకర్త',
    ashaSub: 'నమోదు & ఫాలో-అప్',
    ashaId: 'ఆశా కార్యకర్త ID',
    docTitle: 'క్యాంప్ డాక్టర్',
    docSub: 'ట్రయేజ్ & వాయిస్ Rx',
    docId: 'డాక్టర్ ID',
    pinLabel: '4-అంకెల ఆఫ్‌లైన్ PIN',
    demoPrefix: 'డెమో యాక్సెస్',
  },
  mr: {
    portal: 'ऑफलाइन पोर्टल',
    tagline: 'ग्रामीण सेवेसाठी क्लिनिकल मेमरी.',
    signIn: 'साइन इन',
    unlocking: 'व्हॉल्ट उघडत आहे...',
    filled: 'तपशील भरले',
    ashaTitle: 'आशा कार्यकर्त्या',
    ashaSub: 'नोंदणी आणि पाठपुरावा',
    ashaId: 'आशा कार्यकर्त्या ID',
    docTitle: 'शिबिर डॉक्टर',
    docSub: 'तपासणी आणि व्हॉइस Rx',
    docId: 'डॉक्टर ID',
    pinLabel: '4-अंकी ऑफलाइन पिन',
    demoPrefix: 'डेमो प्रवेश',
  },
  bn: {
    portal: 'অফলাইন পোর্টাল',
    tagline: 'গ্রামীণ পরিচর্যার জন্য ক্লিনিক্যাল মেমোরি।',
    signIn: 'সাইন ইন',
    unlocking: 'ভল্ট খুলছে...',
    filled: 'তথ্য পূরণ হয়েছে',
    ashaTitle: 'আশা কর্মী',
    ashaSub: 'নিবন্ধন ও ফলো-আপ',
    ashaId: 'আশা কর্মী ID',
    docTitle: 'ক্যাম্প ডাক্তার',
    docSub: 'ট্রায়েজ ও ভয়েস Rx',
    docId: 'ডাক্তার ID',
    pinLabel: '৪-সংখ্যার অফলাইন পিন',
    demoPrefix: 'ডেমো অ্যাক্সেস',
  },
};

const ROLE_CONFIGS = {
  asha: {
    id: 'asha',
    title: 'ASHA Worker',
    subtitle: 'Intake & Follow-Up',
    icon: UserCheck,
    idPlaceholder: 'ASHA-KA-104',
    secretPlaceholder: '1234',
    demoId: 'ASHA-KA-104',
    demoSecret: '1234',
    userName: 'Kavitha (ASHA)',
    allowedTabs: ['intake', 'asha'],
    defaultTab: 'intake',
  },
  doctor: {
    id: 'doctor',
    title: 'Camp Doctor',
    subtitle: 'Triage & Voice Rx',
    icon: Stethoscope,
    idPlaceholder: 'DOC-KA-201',
    secretPlaceholder: '5678',
    demoId: 'DOC-KA-201',
    demoSecret: '5678',
    userName: 'Dr. Ravi Kumar',
    allowedTabs: ['doctor'],
    defaultTab: 'doctor',
  },
};

export default function RoleLoginGate({ onLogin, isDark = false, onToggleTheme }) {
  const [selectedRole, setSelectedRole] = useState('asha');
  const [userId, setUserId] = useState('');
  const [secret, setSecret] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [lang, setLang] = useState('en');
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [demoFilled, setDemoFilled] = useState(false);
  const [error, setError] = useState('');
  const [serverUrl, setServerUrl] = useState(() => localStorage.getItem('ss_api_base') || '');
  const [serverStatus, setServerStatus] = useState('');

  const cfg = ROLE_CONFIGS[selectedRole];
  const copy = LOGIN_I18N[lang] || LOGIN_I18N.en;

  const handleRoleSelect = (roleKey) => {
    setSelectedRole(roleKey);
    setUserId('');
    setSecret('');
    setError('');
    setDemoFilled(false);
  };

  const handleDemoFill = () => {
    setUserId(cfg.demoId);
    setSecret(cfg.demoSecret);
    setError('');
    setDemoFilled(true);
    setTimeout(() => setDemoFilled(false), 1200);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanId = userId.trim().toUpperCase();
    const cleanSecret = secret.trim();

    const validAsha =
      selectedRole === 'asha' && cleanId === 'ASHA-KA-104' && cleanSecret === '1234';
    const validDoctor =
      selectedRole === 'doctor' &&
      ((cleanId === 'DOC-KA-201' && cleanSecret === '5678') ||
        (cleanId === 'HPR-KA-88421' && cleanSecret === 'ravi2026'));

    if (!validAsha && !validDoctor) {
      setError(`Invalid credentials for ${cfg.title}. Use Demo access below to auto-fill.`);
      return;
    }

    setIsUnlocking(true);
    setTimeout(() => {
      onLogin({
        role: cfg.id,
        userName: cfg.userName,
        userId: cleanId,
        allowedTabs: cfg.allowedTabs,
        defaultTab: cfg.defaultTab,
      });
    }, 350);
  };

  return (
    <div
      className={`min-h-screen w-full flex items-center justify-center p-4 transition-colors duration-200 ${
        isDark ? 'bg-slate-950 text-slate-100' : 'text-slate-900'
      }`}
      style={
        isDark
          ? undefined
          : { background: 'radial-gradient(circle at top, #FFF3E8 0%, #F8FAFC 65%)' }
      }
    >
      <div className="w-full max-w-md rounded-xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        {/* 4px Tangerine Top Accent Bar */}
        <div className="h-1 w-full bg-[#FF6B00]" />

        <div className="p-6 sm:p-7 space-y-5">
          {/* Top Row: Portal Badge + Language + Day/Night Toggle */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFF7ED] dark:bg-[#FF6B00]/15 border border-[#FF6B00]/35 text-[#FF6B00] text-[11px] font-semibold whitespace-nowrap">
              <Lock className="w-3 h-3 shrink-0" />
              {copy.portal}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <LanguageDropdown
                value={lang}
                onChange={setLang}
                ariaLabel="Login Language Selector"
              />
              {onToggleTheme && (
                <DayNightThemeToggle isDark={isDark} onToggle={onToggleTheme} className="w-12 h-6" />
              )}
            </div>
          </div>

          {/* Brand Header */}
          <div className="text-center pt-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Swasthya<span className="text-[#FF6B00]">Setu</span> AI
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{copy.tagline}</p>
          </div>

          {/* Role Selection Cards */}
          <div className="grid grid-cols-2 gap-3">
            {Object.values(ROLE_CONFIGS).map((role) => {
              const Icon = role.icon;
              const active = selectedRole === role.id;
              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => handleRoleSelect(role.id)}
                  className={`relative p-4 rounded-xl border text-left transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F26A0F] ${
                    active
                      ? 'bg-[#FFF4EC] dark:bg-[#F26A0F]/15 border-[#F26A0F] ring-1 ring-[#F26A0F]'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {active && (
                    <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-[#F26A0F] text-white flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                  <Icon
                    className={`w-5 h-5 mb-2 ${
                      active ? 'text-[#F26A0F]' : 'text-slate-400'
                    }`}
                  />
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {role.id === 'asha' ? copy.ashaTitle : copy.docTitle}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {role.id === 'asha' ? copy.ashaSub : copy.docSub}
                  </div>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-worker-id"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {selectedRole === 'asha' ? copy.ashaId : copy.docId}
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-worker-id"
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder={cfg.idPlaceholder}
                  className="w-full h-12 pl-10 pr-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#F26A0F] focus:ring-2 focus:ring-[#F26A0F]/20"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-pin"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                {copy.pinLabel}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-pin"
                  type={showPin ? 'text' : 'password'}
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder={cfg.secretPlaceholder}
                  className="w-full h-12 pl-10 pr-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#F26A0F] focus:ring-2 focus:ring-[#F26A0F]/20"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPin((p) => !p)}
                  aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2.5 font-medium"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isUnlocking}
              className="w-full h-12 rounded-lg bg-[#F26A0F] hover:bg-[#D95B08] active:scale-[0.99] disabled:opacity-70 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition-all duration-150 cursor-pointer"
            >
              {isUnlocking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {copy.unlocking}
                </>
              ) : (
                <>
                  {copy.signIn}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Subtle Demo Access Box */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/70 px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap truncate">
              {copy.demoPrefix}: <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{cfg.demoId}</span>
            </span>
            <button
              type="button"
              onClick={handleDemoFill}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#F26A0F] text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition cursor-pointer"
            >
              {demoFilled ? (
                <>
                  <Check className="w-3.5 h-3.5 text-green-600" />
                  {copy.filled}
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5 text-[#F26A0F]" />
                  {cfg.userName}
                </>
              )}
            </button>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 sm:hidden">
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Backend Server URL (Cloudflare / LAN)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={serverUrl}
                onChange={(e) => {
                  const v = e.target.value.trim().replace(/\/+$/, '');
                  setServerUrl(e.target.value);
                  setServerStatus('');
                  if (v) localStorage.setItem('ss_api_base', v);
                  else localStorage.removeItem('ss_api_base');
                }}
                placeholder="https://your-tunnel.trycloudflare.com"
                className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#F26A0F]"
              />
              <button
                type="button"
                onClick={async () => {
                  const u = serverUrl.trim().replace(/\/+$/, '');
                  if (!u) return setServerStatus('Enter URL first');
                  setServerStatus('Testing...');
                  try {
                    const r = await fetch(`${u}/api/health`);
                    setServerStatus(r.ok ? 'Connected' : `Error ${r.status}`);
                  } catch {
                    setServerStatus('Unreachable');
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#F26A0F] text-white text-xs font-semibold shrink-0"
              >
                Test
              </button>
            </div>
            {serverStatus && (
              <p className={`mt-1 text-[11px] font-semibold ${serverStatus === 'Connected' ? 'text-emerald-600' : 'text-rose-600'}`}>
                {serverStatus}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
