import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import DayNightThemeToggle from './DayNightThemeToggle';
import { INDIC_LANGUAGES } from '../i18n/translations';

const LOGIN_I18N = {
  en: {
    portal: 'Offline-First Portal',
    tagline: 'Pocket clinical memory for rural care.',
    signIn: 'Sign In',
    unlocking: 'Unlocking SQLCipher Vault...',
    filled: 'Credentials Filled',
    vault: 'AES-256 Encrypted Local Vault · Ready Without Internet',
    ashaTitle: 'ASHA Worker',
    ashaSub: 'Intake & Follow-Up',
    ashaId: 'ASHA Worker ID',
    docTitle: 'Camp Doctor',
    docSub: 'Triage & Voice Rx',
    docId: 'Camp Doctor ID',
    pinLabel: '4-Digit Offline PIN',
    demoPrefix: 'Demo Fill',
  },
  kn: {
    portal: 'ಆಫ್‌ಲೈನ್ ಪೋರ್ಟಲ್',
    tagline: 'ಗ್ರಾಮೀಣ ಆರೈಕೆಗಾಗಿ ಕ್ಲಿನಿಕಲ್ ಮೆಮೊರಿ.',
    signIn: 'ಸೈನ್ ಇನ್',
    unlocking: 'SQLCipher ವಾಲ್ಟ್ ತೆರೆಯುತ್ತಿದೆ...',
    filled: 'ವಿವರಗಳು ತುಂಬಿವೆ',
    vault: 'AES-256 ಎನ್‌ಕ್ರಿಪ್ಟೆಡ್ ವಾಲ್ಟ್ · ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆ ಸಿದ್ಧ',
    ashaTitle: 'ಆಶಾ ಕಾರ್ಯಕರ್ತೆ',
    ashaSub: 'ನೋಂದಣಿ & ಆರೈಕೆ',
    ashaId: 'ಆಶಾ ಕಾರ್ಯಕರ್ತೆ ID',
    docTitle: 'ಶಿಬಿರ ವೈದ್ಯರು',
    docSub: 'ತಪಾಸಣೆ & ಧ್ವನಿ Rx',
    docId: 'ವೈದ್ಯರ ID',
    pinLabel: '4-ಅಂಕಿಯ ಆಫ್‌ಲೈನ್ ಪಿನ್',
    demoPrefix: 'ಮಾದರಿ ವಿವರ',
  },
  hi: {
    portal: 'ऑफ़लाइन पोर्टल',
    tagline: 'ग्रामीण स्वास्थ्य के लिए क्लिनिकल मेमोरी।',
    signIn: 'साइन इन',
    unlocking: 'SQLCipher वॉल्ट खुल रहा है...',
    filled: 'विवरण भर दिए गए',
    vault: 'AES-256 एन्क्रिप्टेड वॉल्ट · बिना इंटरनेट तैयार',
    ashaTitle: 'आशा कार्यकर्ता',
    ashaSub: 'जांच और फॉलो-अप',
    ashaId: 'आशा कार्यकर्ता ID',
    docTitle: 'कैम्प डॉक्टर',
    docSub: 'ट्राइएज और वॉइस Rx',
    docId: 'डॉक्टर ID',
    pinLabel: '4-अंकीय ऑफ़लाइन पिन',
    demoPrefix: 'डेमो विवरण',
  },
  ta: {
    portal: 'ஆஃப்லைன் போர்டல்',
    tagline: 'கிராமப்புற பராமரிப்புக்கான மருத்துவ நினைவகம்.',
    signIn: 'உள்நுழைக',
    unlocking: 'SQLCipher வால்ட் திறக்கிறது...',
    filled: 'விவரங்கள் நிரப்பப்பட்டன',
    vault: 'AES-256 என்க்ரிப்ட் வால்ட் · இணையம் இன்றி தயார்',
    ashaTitle: 'ஆஷா பணியாளர்',
    ashaSub: 'பதிவு & பின்தொடர்தல்',
    ashaId: 'ஆஷா பணியாளர் ID',
    docTitle: 'முகாம் மருத்துவர்',
    docSub: 'பரிசோதனை & குரல் Rx',
    docId: 'மருத்துவர் ID',
    pinLabel: '4-இலக்க ஆஃப்லைன் PIN',
    demoPrefix: 'மாதிரி நிரப்பு',
  },
  te: {
    portal: 'ఆఫ్‌లైన్ పోర్టల్',
    tagline: 'గ్రామీణ సంరక్షణ కోసం క్లినికల్ మెమరీ.',
    signIn: 'సైన్ ఇన్',
    unlocking: 'SQLCipher వాల్ట్ తెరుస్తోంది...',
    filled: 'వివరాలు నింపబడ్డాయి',
    vault: 'AES-256 ఎన్క్రిప్టెడ్ వాల్ట్ · ఇంటర్నెట్ లేకుండా సిద్ధం',
    ashaTitle: 'ఆశా కార్యకర్త',
    ashaSub: 'నమోదు & ఫాలో-అప్',
    ashaId: 'ఆశా కార్యకర్త ID',
    docTitle: 'క్యాంప్ డాక్టర్',
    docSub: 'ట్రయేజ్ & వాయిస్ Rx',
    docId: 'డాక్టర్ ID',
    pinLabel: '4-అంకెల ఆఫ్‌లైన్ PIN',
    demoPrefix: 'డెమో ఫిల్',
  },
  mr: {
    portal: 'ऑफलाइन पोर्टल',
    tagline: 'ग्रामीण सेवेसाठी क्लिनिकल मेमरी.',
    signIn: 'साइन इन',
    unlocking: 'SQLCipher व्हॉल्ट उघडत आहे...',
    filled: 'तपशील भरले',
    vault: 'AES-256 एन्क्रिप्टेड व्हॉल्ट · इंटरनेटशिवाय तयार',
    ashaTitle: 'आशा कार्यकर्त्या',
    ashaSub: 'नोंदणी आणि पाठपुरावा',
    ashaId: 'आशा कार्यकर्त्या ID',
    docTitle: 'शिबिर डॉक्टर',
    docSub: 'तपासणी आणि व्हॉइस Rx',
    docId: 'डॉक्टर ID',
    pinLabel: '4-अंकी ऑफलाइन पिन',
    demoPrefix: 'डेमो भरा',
  },
  bn: {
    portal: 'অফলাইন পোর্টাল',
    tagline: 'গ্রামীণ পরিচর্যার জন্য ক্লিনিক্যাল মেমোরি।',
    signIn: 'সাইন ইন',
    unlocking: 'SQLCipher ভল্ট খুলছে...',
    filled: 'তথ্য পূরণ হয়েছে',
    vault: 'AES-256 এনক্রিপ্টেড ভল্ট · ইন্টারনেট ছাড়া প্রস্তুত',
    ashaTitle: 'আশা কর্মী',
    ashaSub: 'নিবন্ধন ও ফলো-আপ',
    ashaId: 'আশা কর্মী ID',
    docTitle: 'ক্যাম্প ডাক্তার',
    docSub: 'ট্রায়েজ ও ভয়েস Rx',
    docId: 'ডাক্তার ID',
    pinLabel: '৪-সংখ্যার অফলাইন পিন',
    demoPrefix: 'ডেমো পূরণ',
  },
};

const ROLE_CONFIGS = {
  asha: {
    id: 'asha',
    title: 'ASHA Worker',
    subtitle: 'Intake & Follow-Up',
    icon: UserCheck,
    idLabel: 'ASHA Worker ID',
    idPlaceholder: 'ASHA-KA-104',
    secretLabel: '4-Digit Offline PIN',
    secretPlaceholder: '1234',
    demoId: 'ASHA-KA-104',
    demoSecret: '1234',
    demoButtonLabel: 'Demo Fill: Kavitha (ASHA)',
    userName: 'Kavitha (ASHA)',
    allowedTabs: ['intake', 'asha'],
    defaultTab: 'intake',
  },
  doctor: {
    id: 'doctor',
    title: 'Camp Doctor',
    subtitle: 'Triage & Voice Rx',
    icon: Stethoscope,
    idLabel: 'Camp Doctor ID',
    idPlaceholder: 'DOC-KA-201',
    secretLabel: '4-Digit Offline PIN',
    secretPlaceholder: '5678',
    demoId: 'DOC-KA-201',
    demoSecret: '5678',
    demoButtonLabel: 'Demo Fill: Dr. Ravi (Doctor)',
    userName: 'Dr. Ravi Kumar',
    allowedTabs: ['doctor'],
    defaultTab: 'doctor',
  },
};

export default function RoleLoginGate({ onLogin, isDark = true, onToggleTheme }) {
  const [selectedRole, setSelectedRole] = useState('asha');
  const [userId, setUserId] = useState('');
  const [secret, setSecret] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [lang, setLang] = useState('en');
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [demoFilled, setDemoFilled] = useState(false);
  const [error, setError] = useState('');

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
      setError(`Invalid credentials for ${cfg.title}. Use Demo Fill or check ID/PIN.`);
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
    }, 400);
  };

  return (
    <div
      className={`min-h-screen w-full flex items-center justify-center p-4 transition-colors duration-300 ${
        isDark ? 'bg-[#0B0F26] text-slate-100' : 'text-slate-900'
      }`}
      style={
        isDark
          ? undefined
          : { background: 'radial-gradient(circle at top, #FFF3E8 0%, #F8FAFC 65%)' }
      }
    >
      {/* Centered Login Card */}
      <div className="w-full flex items-center justify-center">
        <div
          className={`w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border transition-colors duration-300 ${
            isDark ? 'bg-[#141937] border-[#252C52]' : 'bg-white border-slate-200/90'
          }`}
        >
          {/* 4px Tangerine Top Accent Bar */}
          <div className="h-1 w-full bg-[#FF6B00]" />

          <div className="p-6 sm:p-7 space-y-5">
            {/* Top Row: Badge + Language Pill + Day/Night Toggle */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF6B00]/12 border border-[#FF6B00]/35 text-[#FF6B00] text-xs font-semibold whitespace-nowrap">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                {copy.portal}
              </div>

              <div className="flex items-center gap-2">
                <div
                  className={`inline-flex items-center gap-1 h-9 px-2.5 rounded-full border text-xs font-bold ${
                    isDark
                      ? 'bg-[#101530] border-[#252C52] text-slate-200'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                  <select
                    aria-label="Login Language Selector"
                    value={lang}
                    onChange={(e) => setLang(e.target.value)}
                    className="bg-transparent focus:outline-none cursor-pointer text-xs font-bold"
                  >
                    {INDIC_LANGUAGES.map((l) => (
                      <option
                        key={l.code}
                        value={l.code}
                        className={isDark ? 'bg-[#141937] text-white' : 'bg-white text-slate-900'}
                      >
                        {l.code.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                {onToggleTheme && (
                  <DayNightThemeToggle isDark={isDark} onToggle={onToggleTheme} className="w-20 h-9" />
                )}
              </div>
            </div>

            {/* Brand Header with Concentric Pulse Halo */}
            <div className="text-center space-y-2 pt-1">
              <div className="relative w-11 h-11 mx-auto flex items-center justify-center">
                <span className="absolute inset-0 rounded-2xl bg-[#FF6B00]/25 animate-ping" />
                <div className="relative w-11 h-11 rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center shadow-md shadow-[#FF6B00]/25">
                  <Activity className="w-6 h-6" />
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Swasthya<span className="text-[#FF6B00]">Setu</span> AI
                </h1>
                <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
                  {copy.tagline}
                </p>
              </div>
            </div>

            {/* 2-Role Selector Cards */}
            <div className="grid grid-cols-2 gap-3">
              {Object.values(ROLE_CONFIGS).map((role) => {
                const Icon = role.icon;
                const active = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => handleRoleSelect(role.id)}
                    className={`relative p-3.5 rounded-xl border text-center transition-all duration-200 cursor-pointer ${
                      active
                        ? isDark
                          ? 'bg-[#1C234B] border-[#FF6B00] ring-2 ring-[#FF6B00]/25'
                          : 'bg-[#FFF7ED] border-[#FF6B00] ring-2 ring-[#FF6B00]/20'
                        : isDark
                        ? 'bg-[#101530] border-[#252C52] hover:border-[#3A447A]'
                        : 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[#FF6B00] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                    <Icon
                      className={`w-5 h-5 mx-auto mb-1.5 transition-colors ${
                        active ? 'text-[#FF6B00]' : 'text-slate-400'
                      }`}
                    />
                    <div className="text-sm font-bold leading-tight">
                      {role.id === 'asha' ? copy.ashaTitle : copy.docTitle}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 leading-tight ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {role.id === 'asha' ? copy.ashaSub : copy.docSub}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Credential Form */}
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label
                  className={`block text-xs font-semibold mb-1.5 ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {selectedRole === 'asha' ? copy.ashaId : copy.docId}
                </label>
                <div className="relative">
                  <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder={cfg.idPlaceholder}
                    className={`w-full h-12 pl-10 pr-3.5 rounded-xl border text-sm transition focus:outline-none focus:border-[#FF6B00] focus:ring-4 focus:ring-[#FF6B00]/10 ${
                      isDark
                        ? 'bg-[#0B0F26] border-[#252C52] text-white'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  className={`block text-xs font-semibold mb-1.5 ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  {copy.pinLabel}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                    placeholder={cfg.secretPlaceholder}
                    className={`w-full h-12 pl-10 pr-10 rounded-xl border text-sm transition focus:outline-none focus:border-[#FF6B00] focus:ring-4 focus:ring-[#FF6B00]/10 ${
                      isDark
                        ? 'bg-[#0B0F26] border-[#252C52] text-white'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((p) => !p)}
                    aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2 font-medium">
                  {error}
                </div>
              )}

              {/* Stacked Action Buttons */}
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={isUnlocking}
                  className="w-full h-12 rounded-xl bg-[#FF6B00] hover:bg-[#e86000] hover:-translate-y-0.5 active:scale-[0.98] disabled:opacity-80 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-md shadow-[#FF6B00]/20 transition-all whitespace-nowrap cursor-pointer"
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

                <button
                  type="button"
                  onClick={handleDemoFill}
                  className={`w-full h-10 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ${
                    demoFilled
                      ? 'bg-emerald-50 border border-emerald-300 text-emerald-800 scale-[0.99]'
                      : isDark
                      ? 'bg-[#101530] hover:bg-[#1C234B] text-slate-200 border border-[#252C52]'
                      : 'bg-slate-100 hover:bg-orange-50 text-slate-700'
                  }`}
                >
                  {demoFilled ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      {copy.filled}
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-3.5 h-3.5 text-[#FF6B00]" />
                      {copy.demoPrefix}: {cfg.userName}
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Offline Trust Footer */}
            <div
              className={`pt-3 border-t text-center text-[11px] flex items-center justify-center gap-1.5 ${
                isDark ? 'border-[#252C52] text-slate-400' : 'border-slate-100 text-slate-500'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
              <span>{copy.vault}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
