import seedPatients from '../assets/seed_patients.json';

const PATIENTS_KEY = 'ss_patients_v1';
const VISITS_KEY = 'ss_visits_v1';

export function initLocalStore() {
  if (!localStorage.getItem(PATIENTS_KEY)) {
    localStorage.setItem(PATIENTS_KEY, JSON.stringify(seedPatients));
  }
  if (!localStorage.getItem(VISITS_KEY)) {
    localStorage.setItem(VISITS_KEY, JSON.stringify([]));
  }
}

export function getAllPatients() {
  initLocalStore();
  return JSON.parse(localStorage.getItem(PATIENTS_KEY) || '[]');
}

export function findPatientByAbha(abhaId) {
  const patients = getAllPatients();
  return patients.find((p) => p.abha_id === abhaId) || null;
}

export function upsertPatient(patientObj) {
  const patients = getAllPatients();
  const idx = patients.findIndex((p) => p.abha_id === patientObj.abha_id);
  if (idx >= 0) {
    patients[idx] = { ...patients[idx], ...patientObj };
  } else {
    patients.push({ history: [], ...patientObj });
  }
  localStorage.setItem(PATIENTS_KEY, JSON.stringify(patients));
  return patientObj;
}

export function computePatientDeltas(patient, currentVitals = {}, manualOverdueDays = null) {
  const history = Array.isArray(patient?.history) ? patient.history : [];
  if (history.length === 0) {
    return {
      hasHistory: false,
      isFirstVisit: true,
      lastVisit: null,
      bp_sys_delta: 0,
      glucose_delta: 0,
      days_since_last_visit: 0,
      days_overdue_refill: manualOverdueDays !== null ? Number(manualOverdueDays) || 0 : 0,
    };
  }

  const lastVisit = history[history.length - 1];
  const curBp = Number(currentVitals.systolic_bp);
  const curSugar = Number(currentVitals.random_glucose);

  const bpDelta = !Number.isNaN(curBp) && curBp > 0
    ? curBp - Number(lastVisit.systolic_bp || curBp)
    : 0;
  const glucoseDelta = !Number.isNaN(curSugar) && curSugar > 0
    ? curSugar - Number(lastVisit.random_glucose || curSugar)
    : 0;

  let daysSince = 30;
  if (lastVisit.visit_date) {
    const diffMs = Date.now() - new Date(lastVisit.visit_date).getTime();
    if (!Number.isNaN(diffMs) && diffMs > 0) {
      daysSince = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
    }
  }

  const autoOverdue = Math.max(0, daysSince - 30);
  return {
    hasHistory: true,
    isFirstVisit: false,
    lastVisit,
    bp_sys_delta: bpDelta,
    glucose_delta: glucoseDelta,
    days_since_last_visit: daysSince,
    days_overdue_refill:
      manualOverdueDays !== null ? Number(manualOverdueDays) || 0 : autoOverdue,
  };
}

export function getAllVisits() {
  initLocalStore();
  const visits = JSON.parse(localStorage.getItem(VISITS_KEY) || '[]');
  return visits.sort((a, b) => b.risk_score - a.risk_score);
}

export function saveVisitOffline(visitRecord) {
  // Persist visit into patient's longitudinal history so subsequent visits compute real deltas
  try {
    const rawPatients = localStorage.getItem('swasthyasetu_patients_v1');
    if (rawPatients) {
      const patients = JSON.parse(rawPatients);
      const target = patients.find((p) => p.abha_id === visitRecord.abha_id);
      if (target) {
        target.history = Array.isArray(target.history) ? target.history : [];
        target.history.push({
          visit_date: visitRecord.visit_date,
          systolic_bp: visitRecord.systolic_bp,
          diastolic_bp: visitRecord.diastolic_bp,
          random_glucose: visitRecord.random_glucose,
          prescription: visitRecord.prescription_text || 'Camp screening recorded',
        });
        localStorage.setItem('swasthyasetu_patients_v1', JSON.stringify(patients));
      }
    }
  } catch (e) {
    console.warn('History append skipped:', e);
  }

  const visits = getAllVisits();
  const existingIdx = visits.findIndex((v) => v.visit_uuid === visitRecord.visit_uuid);
  const nowIso = new Date().toISOString();

  if (existingIdx >= 0) {
    const nextVersion = (visits[existingIdx].version || 1) + 1;
    visits[existingIdx] = {
      ...visits[existingIdx],
      ...visitRecord,
      version: nextVersion,
      updated_at: nowIso,
      synced: false,
    };
  } else {
    visits.push({
      ...visitRecord,
      version: 1,
      updated_at: nowIso,
      synced: false,
    });
  }

  localStorage.setItem(VISITS_KEY, JSON.stringify(visits));

  // Append to patient's local longitudinal history
  const patient = findPatientByAbha(visitRecord.abha_id);
  if (patient) {
    const history = patient.history || [];
    const hIdx = history.findIndex((h) => h.visit_uuid === visitRecord.visit_uuid);
    const entry = {
      visit_uuid: visitRecord.visit_uuid,
      visit_date: visitRecord.visit_date,
      systolic_bp: visitRecord.systolic_bp,
      diastolic_bp: visitRecord.diastolic_bp,
      random_glucose: visitRecord.random_glucose,
      spo2: visitRecord.spo2,
      prescription: visitRecord.prescription_text || 'Under evaluation',
      supply_days: 30,
    };
    if (hIdx >= 0) history[hIdx] = entry;
    else history.push(entry);
    upsertPatient({ ...patient, history });
  }

  return getAllVisits();
}

export function markVisitsSynced(visitUuids) {
  const idSet = new Set(visitUuids);
  const visits = getAllVisits().map((v) =>
    idSet.has(v.visit_uuid) ? { ...v, synced: true } : v
  );
  localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
  return visits;
}

export function resetDemoDatabase() {
  localStorage.removeItem(PATIENTS_KEY);
  localStorage.removeItem(VISITS_KEY);
  initLocalStore();
}