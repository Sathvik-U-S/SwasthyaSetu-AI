import React, { useState } from 'react';
import { ShieldCheck, Stethoscope, UserCheck, KeyRound, Lock, ArrowRight } from 'lucide-react';

const ROLE_CONFIGS = {
  asha: {
    id: 'asha',
    title: 'ASHA Worker',
    subtitle: 'Camp Intake & 3-Day Home Recovery',
    icon: UserCheck,
    color: 'emerald',
    idLabel: 'ASHA Worker ID',
    idPlaceholder: 'ASHA-KA-104',
    secretLabel: '4-Digit Offline PIN',
    secretPlaceholder: '1234',
    demoId: 'ASHA-KA-104',
    demoSecret: '1234',
    userName: 'Kavitha (ASHA)',
    allowedTabs: ['intake', 'asha'],
    defaultTab: 'intake',
  },
  doctor: {
    id: 'doctor',
    title: 'PHC / Camp Doctor',
    subtitle: 'AI Risk Queue, Voice-to-Rx & HITL Sign-Off',
    icon: Stethoscope,
    color: 'blue',
    idLabel: 'HPR / NMC Registration ID',
    idPlaceholder: 'HPR-KA-88421',
    secretLabel: 'Clinician Passcode',
    secretPlaceholder: 'ravi2026',
    demoId: 'HPR-KA-88421',
    demoSecret: 'ravi2026',
    userName: 'Dr. Ravi Kumar',
    allowedTabs: ['doctor'],
    defaultTab: 'doctor',
  },
  auditor: {
    id: 'auditor',
    title: 'ABDM / Privacy Auditor',
    subtitle: 'Presidio PII Masking & HL7 FHIR R4 Inspector',
    icon: ShieldCheck,
    color: 'purple',
    idLabel: 'Auditor Agency ID',
    idPlaceholder: 'ABDM-COMP-01',
    secretLabel: 'Audit Access Passkey',
    secretPlaceholder: 'ABDM-AUDIT-2026',
    demoId: 'ABDM-COMP-01',
    demoSecret: 'ABDM-AUDIT-2026',
    userName: 'ABDM Auditor',
    allowedTabs: ['privacy'],
    defaultTab: 'privacy',
  },
};

export default function RoleLoginGate({ onLogin }) {
  const [selectedRole, setSelectedRole] = useState('asha');
  const [userId, setUserId] = useState('');
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');

  const cfg = ROLE_CONFIGS[selectedRole];

  const handleRoleSelect = (roleKey) => {
    setSelectedRole(roleKey);
    setUserId('');
    setSecret('');
    setError('');
  };

  const handleDemoFill = () => {
    setUserId(cfg.demoId);
    setSecret(cfg.demoSecret);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (userId.trim().toUpperCase() !== cfg.demoId || secret.trim() !== cfg.demoSecret) {
      setError(`Invalid credentials for ${cfg.title}. Use Demo Fill or check ID/passcode.`);
      return;
    }
    onLogin({
      role: cfg.id,
      userName: cfg.userName,
      userId: cfg.demoId,
      allowedTabs: cfg.allowedTabs,
      defaultTab: cfg.defaultTab,
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-6">
        <div className="text-center space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            <Lock className="w-3.5 h-3.5" />
            Offline-First Role-Based Portal
          </div>
          <h1 className="text-2xl font-bold tracking-tight">SwasthyaSetu AI</h1>
          <p className="text-sm text-slate-400">Select your role and sign in with your role-specific credential</p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-3 gap-3">
          {Object.values(ROLE_CONFIGS).map((role) => {
            const Icon = role.icon;
            const active = selectedRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => handleRoleSelect(role.id)}
                className={`p-3 rounded-xl border text-left transition ${
                  active
                    ? 'bg-slate-800 border-emerald-500 ring-1 ring-emerald-500/40'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <Icon className={`w-5 h-5 mb-2 ${active ? 'text-emerald-400' : 'text-slate-400'}`} />
                <div className="text-sm font-semibold">{role.title}</div>
                <div className="text-[11px] text-slate-400 leading-tight mt-0.5">{role.subtitle}</div>
              </button>
            );
          })}
        </div>

        {/* Credential Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">{cfg.idLabel}</label>
            <input
              type="text"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder={cfg.idPlaceholder}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">{cfg.secretLabel}</label>
            <input
              type="password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder={cfg.secretPlaceholder}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-emerald-500"
              required
            />
          </div>

          {error && (
            <div className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleDemoFill}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
              Demo Fill ({cfg.userName})
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-semibold text-white transition"
            >
              Sign In
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
