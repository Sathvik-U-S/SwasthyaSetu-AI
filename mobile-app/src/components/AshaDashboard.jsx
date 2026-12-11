import React, { useEffect, useState } from 'react';
import {
  Home,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  PhoneCall,
  Activity,
  Droplets,
  FileText,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import IvrReminderModal from './IvrReminderModal';

export default function AshaDashboard({ apiBase, airplaneMode }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [forms, setForms] = useState({});
  const [submittingId, setSubmittingId] = useState(null);
  const [ivrTarget, setIvrTarget] = useState(null);

  async function fetchTasks() {
    if (airplaneMode) {
      setErrorMsg('Switch Airplane Mode OFF (Network Online) to fetch synced ASHA home-visit tasks.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`${apiBase}/api/asha/tasks`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setTasks(data);

      const initialForms = {};
      for (const t of data) {
        initialForms[t.task_id] = {
          followup_bp_sys: 134,
          followup_bp_dia: 84,
          followup_glucose: 162,
          symptom_status: 'Improved',
          adherence_ok: true,
          asha_notes: 'Taking prescribed tablets daily; dizziness resolved.',
        };
      }
      setForms((prev) => ({ ...initialForms, ...prev }));
    } catch (err) {
      setErrorMsg(`Could not reach FastAPI server (${err.message}). Make sure Uvicorn is running on port 8000.`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!airplaneMode) {
      fetchTasks();
    }
  }, [airplaneMode]);

  async function handleCheckInSubmit(e, taskId) {
    e.preventDefault();
    if (airplaneMode) {
      setErrorMsg('Turn off Airplane Mode to submit home recovery check-in to cloud.');
      return;
    }
    setSubmittingId(taskId);
    try {
      const payload = forms[taskId];
      const res = await fetch(`${apiBase}/api/asha/tasks/${taskId}/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          followup_bp_sys: Number(payload.followup_bp_sys),
          followup_bp_dia: Number(payload.followup_bp_dia),
          followup_glucose: payload.followup_glucose ? Number(payload.followup_glucose) : null,
          symptom_status: payload.symptom_status,
          adherence_ok: Boolean(payload.adherence_ok),
          asha_notes: payload.asha_notes,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await fetchTasks();
    } catch (err) {
      setErrorMsg(`Check-in failed: ${err.message}`);
    } finally {
      setSubmittingId(null);
    }
  }

  function updateForm(taskId, field, value) {
    setForms((prev) => ({
      ...prev,
      [taskId]: {
        ...prev[taskId],
        [field]: value,
      },
    }));
  }

  const totalTasks = tasks.length;
  const urgentCount = tasks.filter((t) => t.status === 'Urgent PHC Referral').length;
  const stabilizingCount = tasks.filter((t) => t.status === 'Stabilizing').length;
  const pendingCount = totalTasks - urgentCount - stabilizingCount;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0">
            <Home className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Kavitha&apos;s ASHA 3-Day Home Recovery Dashboard
            </h2>
            <p className="text-xs text-slate-500">
              Closed-loop post-camp home follow-ups, Exotel IVR reminders &amp; automated PHC escalation
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchTasks}
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-2 transition shadow-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh ASHA Queue
        </button>
      </div>

      {/* KPI Summary Strip */}
      {totalTasks > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 shadow-xs">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Total Assigned</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{totalTasks}</p>
          </div>
          <div className="bg-amber-50/70 rounded-xl border border-amber-200 px-4 py-3">
            <p className="text-[11px] font-semibold text-amber-700 uppercase tracking-wide">Pending Visit</p>
            <p className="text-2xl font-bold text-amber-900 mt-0.5">{pendingCount}</p>
          </div>
          <div className="bg-emerald-50/70 rounded-xl border border-emerald-200 px-4 py-3">
            <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wide">Stabilizing</p>
            <p className="text-2xl font-bold text-emerald-900 mt-0.5">{stabilizingCount}</p>
          </div>
          <div className="bg-rose-50/70 rounded-xl border border-rose-200 px-4 py-3">
            <p className="text-[11px] font-semibold text-rose-700 uppercase tracking-wide">Urgent PHC Referral</p>
            <p className="text-2xl font-bold text-rose-900 mt-0.5">{urgentCount}</p>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {tasks.length === 0 && !errorMsg ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
          <Clock className="w-9 h-9 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">No Synced ASHA Follow-Up Tasks Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            After Dr. Ravi signs off a high-risk patient, turn <strong>Airplane Mode OFF</strong> and click <strong>Sync</strong> in the top bar—their 3-day home recovery card will appear here automatically.
          </p>
        </div>
      ) : (
        tasks.map((task) => {
          const f = forms[task.task_id] || {};
          const isUrgent = task.status === 'Urgent PHC Referral';
          const isStable = task.status === 'Stabilizing';

          const statusBadge = isUrgent
            ? 'bg-rose-100 text-rose-800 border-rose-300'
            : isStable
            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
            : 'bg-amber-100 text-amber-800 border-amber-300';

          const cardAccent = isUrgent
            ? 'border-l-rose-500'
            : isStable
            ? 'border-l-emerald-500'
            : 'border-l-amber-500';

          return (
            <div
              key={task.task_id}
              className={`bg-white rounded-2xl border border-slate-200 border-l-4 ${cardAccent} p-5 shadow-xs space-y-4`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2 flex-1 min-w-[240px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">
                      {task.patient_name} ({task.age}y)
                    </h3>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      {task.village}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                      <PhoneCall className="w-3 h-3 text-teal-600" />
                      {task.mobile}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setIvrTarget({
                          patientName: task.patient_name,
                          mobile: task.mobile,
                          overdueDays: task.days_overdue_refill || 15,
                        })
                      }
                      className="px-2.5 py-0.5 rounded-full bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 font-semibold text-[11px] flex items-center gap-1 transition"
                    >
                      <PhoneCall className="w-3 h-3" />
                      Test Exotel IVR Call
                    </button>
                  </div>

                  {/* Camp Baseline & Clinical Flag Strip */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                      <Activity className="w-3.5 h-3.5 text-rose-500" />
                      Camp BP: <strong>{task.camp_bp}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                      <Droplets className="w-3.5 h-3.5 text-amber-500" />
                      Sugar: <strong>{task.camp_glucose} mg/dL</strong>
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800">
                      <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
                      {task.top_driver} ({(task.risk_score * 100).toFixed(0)}% risk)
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 flex items-start gap-1.5 bg-slate-50/70 rounded-lg px-2.5 py-1.5 border border-slate-100">
                    <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Doctor Rx:</strong> {task.prescription_text}
                    </span>
                  </p>
                </div>

                <span className={`px-3 py-1 rounded-full border text-xs font-bold shrink-0 ${statusBadge}`}>
                  {task.status}
                </span>
              </div>

              {task.followup_bp && (
                <div
                  className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                    isUrgent
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <span className="flex items-center gap-1.5 font-semibold">
                    {isUrgent ? (
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    )}
                    3-Day Home Vitals Recorded: BP {task.followup_bp} mmHg
                    {task.followup_glucose ? ` • Sugar ${task.followup_glucose} mg/dL` : ''} • Symptoms:{' '}
                    {task.symptom_status}
                  </span>
                  <span className="italic">{task.asha_notes}</span>
                </div>
              )}

              <form
                onSubmit={(e) => handleCheckInSubmit(e, task.task_id)}
                className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-3"
              >
                <p className="text-xs font-bold text-slate-800">Log 3-Day Home Visit Check-In:</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Home Sys BP</label>
                    <input
                      type="number"
                      required
                      value={f.followup_bp_sys ?? 134}
                      onChange={(e) => updateForm(task.task_id, 'followup_bp_sys', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Home Dia BP</label>
                    <input
                      type="number"
                      required
                      value={f.followup_bp_dia ?? 84}
                      onChange={(e) => updateForm(task.task_id, 'followup_bp_dia', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Home Sugar</label>
                    <input
                      type="number"
                      value={f.followup_glucose ?? 162}
                      onChange={(e) => updateForm(task.task_id, 'followup_glucose', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Symptom Trajectory</label>
                    <select
                      value={f.symptom_status ?? 'Improved'}
                      onChange={(e) => updateForm(task.task_id, 'symptom_status', e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
                    >
                      <option value="Improved">Improved</option>
                      <option value="No Change">No Change</option>
                      <option value="Worsened">Worsened (Danger Signs)</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 text-xs">
                  <label className="flex items-center gap-1.5 font-semibold text-slate-700 shrink-0">
                    <input
                      type="checkbox"
                      checked={Boolean(f.adherence_ok)}
                      onChange={(e) => updateForm(task.task_id, 'adherence_ok', e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    Taking tablets regularly
                  </label>
                  <input
                    type="text"
                    value={f.asha_notes ?? ''}
                    onChange={(e) => updateForm(task.task_id, 'asha_notes', e.target.value)}
                    placeholder="ASHA home observation notes..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                  />
                  <button
                    type="submit"
                    disabled={submittingId === task.task_id}
                    className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold shrink-0"
                  >
                    {submittingId === task.task_id ? 'Updating...' : 'Submit Home Check-In'}
                  </button>
                </div>
              </form>
            </div>
          );
        })
      )}

      <IvrReminderModal
        isOpen={Boolean(ivrTarget)}
        onClose={() => setIvrTarget(null)}
        patientName={ivrTarget?.patientName || ''}
        mobile={ivrTarget?.mobile || ''}
        overdueDays={ivrTarget?.overdueDays || 15}
      />
    </div>
  );
}
