import { INDIC_LANGUAGES, TRANSLATIONS } from './i18n/translations';
import React, { useEffect, useState } from 'react';
import {
  Wifi,
  WifiOff,
  RefreshCw,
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
  const [airplaneMode, setAirplaneMode] = useState(true);
  const [visits, setVisits] = useState([]);
  const [syncMessage, setSyncMessage] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    setVisits(getAllVisits());
  }, []);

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
    <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 dark:text-zinc-100 pb-12 transition-colors duration-300">
      {/* Top Status & Airplane Mode Header */}
      <header className="bg-zinc-950 text-white sticky top-0 z-20 shadow-md border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FF7B1C] to-[#FF6B00] flex items-center justify-center font-extrabold text-sm text-white shadow-sm">
              S
            </span>
            <div>
              <h1 className="text-base font-extrabold tracking-tight">SwasthyaSetu AI</h1>
              <p className="text-[11px] text-zinc-400">{t.appSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <DayNightThemeToggle isDark={isDark} onToggle={() => setIsDark((p) => !p)} />
            {/* Airplane Mode Simulator */}
            <select
              aria-label="Indic Language Selector"
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="h-8 px-2.5 rounded-full border border-zinc-700 bg-zinc-900 text-xs font-bold text-white cursor-pointer"
            >
              {INDIC_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setAirplaneMode((prev) => !prev)}
              className={`h-8 px-3 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                airplaneMode
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
              }`}
            >
              {airplaneMode ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              {airplaneMode ? 'Offline' : 'Online'}
            </button>

            {/* Delta Sync Trigger */}
            <button
              type="button"
              onClick={handleDeltaSync}
              disabled={isSyncing}
              className="h-8 px-3 rounded-full bg-gradient-to-br from-[#FF7B1C] to-[#FF6B00] hover:opacity-95 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              Sync ({unsyncedVisits.length})
            </button>

            <button
              type="button"
              onClick={handleReset}
              title="Reset Demo Patients"
              className="h-8 w-8 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title={`Signed in as ${authSession.userName} (${authSession.userId}) — Switch Role`}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 border border-zinc-700 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">{authSession.userName}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-5">
        {syncMessage && (
          <div className="px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-medium">
            {syncMessage}
          </div>
        )}

        {/* Role-Filtered Closed-Loop Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-zinc-200/80 p-1.5 rounded-2xl">
          {authSession.allowedTabs.includes('intake') && (
            <button
              type="button"
              onClick={() => setActiveTab('intake')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                activeTab === 'intake' ? 'bg-white text-zinc-900 shadow-xs ring-1 ring-[#FF6B00]/30' : 'text-zinc-600'
              }`}
            >
              <ClipboardPlus className="w-4 h-4 text-[#FF6B00]" />
              {t.tab1}
            </button>
          )}

          {authSession.allowedTabs.includes('doctor') && (
            <button
              type="button"
              onClick={() => setActiveTab('doctor')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                activeTab === 'doctor' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Stethoscope className="w-4 h-4 text-indigo-600" />
              {t.tab2} ({visits.length})
            </button>
          )}

          {authSession.allowedTabs.includes('asha') && (
            <button
              type="button"
              onClick={() => setActiveTab('asha')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                activeTab === 'asha' ? 'bg-white text-zinc-900 shadow-xs ring-1 ring-[#FF6B00]/30' : 'text-zinc-600'
              }`}
            >
              <Home className="w-4 h-4 text-[#FF6B00]" />
              {t.tab3}
            </button>
          )}

          {authSession.allowedTabs.includes('privacy') && (
            <button
              type="button"
              onClick={() => setActiveTab('privacy')}
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                activeTab === 'privacy' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Shield className="w-4 h-4 text-rose-600" />
              {t.tab4}
            </button>
          )}
        </div>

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