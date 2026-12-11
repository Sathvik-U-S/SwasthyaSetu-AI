import { INDIC_LANGUAGES, TRANSLATIONS } from './i18n/translations';
import React, { useEffect, useState } from 'react';
import {
  Activity,
  Globe,
  RotateCcw,
  ClipboardPlus,
  Stethoscope,
  Home,
  Shield,
  LogOut,
} from 'lucide-react';
import { getAllVisits, markVisitsSynced, resetDemoDatabase } from './db/localStore';
import KavithaIntake from './components/KavithaIntake';
import DoctorQueue from './components/DoctorQueue';
import AshaDashboard from './components/AshaDashboard';
import PrivacyInspector from './components/PrivacyInspector';
import RoleLoginGate from './components/RoleLoginGate';
import DayNightThemeToggle from './components/DayNightThemeToggle';

const AUTH_SESSION_KEY = 'ss_auth_session_v1';

const API_BASE =
  import.meta.env.VITE_API_BASE ||
  localStorage.getItem('ss_api_base') ||
  (window.Capacitor?.isNativePlatform?.()
    ? 'http://192.168.176.1:8000'
    : `http://${window.location.hostname}:8000`);

export default function App() {
  const [lang, setLang] = useState('en');
  const [isDark, setIsDark] = useState(() => localStorage.getItem('ss_theme_dark_v1') === 'true');
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;
  const [authSession, setAuthSession] = useState(() => {
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [activeTab, setActiveTab] = useState(() => authSession?.defaultTab || 'intake');
  const [airplaneMode, setAirplaneMode] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [visits, setVisits] = useState([]);
  const [syncMessage, setSyncMessage] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    setVisits(getAllVisits());
  }, []);

  useEffect(() => {
    const goOnline = () => setAirplaneMode(false);
    const goOffline = () => setAirplaneMode(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    if (!airplaneMode && visits.some((v) => !v.synced) && !isSyncing) {
      handleDeltaSync();
    }
  }, [airplaneMode, visits]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem('ss_theme_dark_v1', String(isDark));
  }, [isDark]);

  const handleLogin = (session) => {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    setAuthSession(session);
    setActiveTab(session.defaultTab);
  };

  const handleLogout = () => {
    localStorage.removeItem(AUTH_SESSION_KEY);
    setAuthSession(null);
  };

  if (!authSession) {
    return (
      <RoleLoginGate
        onLogin={handleLogin}
        isDark={isDark}
        onToggleTheme={() => setIsDark((p) => !p)}
      />
    );
  }

  const unsyncedVisits = visits.filter((v) => !v.synced);

  async function handleDeltaSync() {
    if (airplaneMode) {
      setSyncMessage('Airplane Mode is ON — records remain safely queued in local SQLite.');
      return;
    }
    if (unsyncedVisits.length === 0) {
      setSyncMessage('All local visits are already synced with FastAPI cloud.');
      return;
    }

    setIsSyncing(true);
    try {
      const res = await fetch(`${API_BASE}/api/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          device_id: 'camp-android-01',
          visits: unsyncedVisits,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const updated = markVisitsSynced(unsyncedVisits.map((v) => v.visit_uuid));
      setVisits(updated);
      setSyncMessage(
        `Synced ${data.merged} visit(s) via CRDT • Presidio PII masked • ${data.new_asha_tasks} ASHA follow-up task(s) created!`
      );
    } catch (err) {
      setSyncMessage(`Sync deferred (server unreachable): ${err.message}`);
    } finally {
      setIsSyncing(false);
    }
  }

  function handleReset() {
    resetDemoDatabase();
    setVisits(getAllVisits());
    setSyncMessage('Demo database reset to initial ABHA seed records.');
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-16 transition-colors duration-200">
      {/* Clean Sticky Header */}
      <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4">
        <div className="max-w-5xl mx-auto h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#F26A0F] flex items-center justify-center text-white shadow-xs shrink-0">
              <Activity className="w-5 h-5" />
            </span>
            <h1 className="text-sm sm:text-base font-bold tracking-tight truncate">
              SwasthyaSetu AI
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold">
              <Globe className="w-3.5 h-3.5 text-[#F26A0F] shrink-0" />
              <select
                aria-label="Indic Language Selector"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="bg-transparent focus:outline-none cursor-pointer text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                {INDIC_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-white dark:bg-slate-900">
                    {l.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <DayNightThemeToggle isDark={isDark} onToggle={() => setIsDark((p) => !p)} />

            <button
              type="button"
              onClick={handleReset}
              title="Reset Demo Data"
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title={`Signed in as ${authSession.userName} — Switch Role`}
              className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#F26A0F]" />
              <span className="hidden sm:inline">{authSession.userName}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {syncMessage && (
          <div className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 text-xs font-medium">
            {syncMessage}
          </div>
        )}

        {/* Single-Line Scrollable Underline Tabs */}
        <nav
          aria-label="Primary sections"
          className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 overflow-x-auto"
        >
          {authSession.allowedTabs.includes('intake') && (
            <button
              type="button"
              title={t.tab1}
              onClick={() => setActiveTab('intake')}
              className={`h-11 px-4 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap border-b-2 transition cursor-pointer shrink-0 ${
                activeTab === 'intake'
                  ? 'border-[#F26A0F] text-[#F26A0F]'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <ClipboardPlus className="w-4 h-4 shrink-0" />
              <span>1. Check-In &amp; Vitals</span>
            </button>
          )}

          {authSession.allowedTabs.includes('doctor') && (
            <button
              type="button"
              title={t.tab2}
              onClick={() => setActiveTab('doctor')}
              className={`h-11 px-4 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap border-b-2 transition cursor-pointer shrink-0 ${
                activeTab === 'doctor'
                  ? 'border-[#F26A0F] text-[#F26A0F]'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Stethoscope className="w-4 h-4 shrink-0" />
              <span>{t.tab2} ({visits.length})</span>
            </button>
          )}

          {authSession.allowedTabs.includes('asha') && (
            <button
              type="button"
              title={t.tab3}
              onClick={() => setActiveTab('asha')}
              className={`h-11 px-4 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap border-b-2 transition cursor-pointer shrink-0 ${
                activeTab === 'asha'
                  ? 'border-[#F26A0F] text-[#F26A0F]'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>2. ASHA Follow-Up</span>
            </button>
          )}

          {authSession.allowedTabs.includes('privacy') && (
            <button
              type="button"
              title={t.tab4}
              onClick={() => setActiveTab('privacy')}
              className={`h-11 px-4 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap border-b-2 transition cursor-pointer shrink-0 ${
                activeTab === 'privacy'
                  ? 'border-[#F26A0F] text-[#F26A0F]'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Shield className="w-4 h-4 shrink-0" />
              <span>{t.tab4}</span>
            </button>
          )}
        </nav>

        {activeTab === 'intake' && (
          <KavithaIntake lang={lang} onVisitSaved={(updated) => setVisits(updated)} />
        )}
        {activeTab === 'doctor' && (
          <DoctorQueue
            visits={visits}
            lang={lang}
            onVisitsUpdated={(updated) => setVisits(updated)}
          />
        )}
        {activeTab === 'asha' && (
          <AshaDashboard
            apiBase={API_BASE}
            airplaneMode={airplaneMode}
            visits={visits}
            lang={lang}
          />
        )}
        {activeTab === 'privacy' && (
          <PrivacyInspector apiBase={API_BASE} airplaneMode={airplaneMode} />
        )}
      </main>
    </div>
  );
}