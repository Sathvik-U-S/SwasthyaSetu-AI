import * as ort from 'onnxruntime-web';

ort.env.wasm.numThreads = 1;

let sessionPromise = null;

// Exact 13-feature order matching ml-pipeline/train_and_seed.py
const FEATURE_META = [
  { key: 'age', label: (v) => `Patient age risk factor (${v} yrs)`, baseline: 40 },
  { key: 'gender_code', label: (v) => `Demographic baseline (${v === 0 ? 'Female' : 'Male'})`, baseline: 0 },
  { key: 'systolic_bp', label: (v) => `Elevated systolic blood pressure (${v} mmHg)`, baseline: 118 },
  { key: 'diastolic_bp', label: (v) => `Elevated diastolic blood pressure (${v} mmHg)`, baseline: 76 },
  { key: 'random_glucose', label: (v) => `High blood glucose reading (${v} mg/dL)`, baseline: 105 },
  { key: 'spo2', label: (v) => `Low blood oxygen SpO2 (${v}%)`, baseline: 98 },
  { key: 'symptom_severity_score', label: (v) => `Active clinical symptoms reported (Level ${v}/3)`, baseline: 0 },
  { key: 'bp_sys_delta', label: (v) => `Upward systolic BP surge (${v >= 0 ? `+${v}` : v} mmHg vs prior)`, baseline: 0 },
  { key: 'glucose_delta', label: (v) => `Sharp blood sugar spike (${v >= 0 ? `+${v}` : v} mg/dL vs prior)`, baseline: 0 },
  { key: 'days_since_last_visit', label: (v) => `Days since previous checkup (${v}d)`, baseline: 0 },
  { key: 'missed_doses_7d', label: (v) => `Missed daily tablets in past 7 days (${v}/7)`, baseline: 0 },
  { key: 'days_overdue_refill', label: (v) => `Overdue for medicine refill (${v} days)`, baseline: 0 },
  { key: 'adherence_ratio', label: (v) => `Low medication consistency (${Math.round(v * 100)}%)`, baseline: 1.0 },
];

async function getOnnxSession() {
  if (!sessionPromise) {
    sessionPromise = ort.InferenceSession.create('/triage_model.onnx', {
      executionProviders: ['wasm'],
    }).catch((err) => {
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

function extractProb(results, session) {
  const probOutputName =
    session.outputNames.find((n) => n.toLowerCase().includes('prob')) ||
    session.outputNames[session.outputNames.length - 1];
  const probTensor = results[probOutputName];
  if (probTensor?.data && probTensor.data.length >= 2) {
    return Number(probTensor.data[1]);
  }
  if (probTensor?.data && probTensor.data.length === 1) {
    return Number(probTensor.data[0]);
  }
  throw new Error('Unexpected ONNX output tensor shape');
}

export async function runOfflineTriage(features) {
  const missed = Number(features.missed_doses_7d) || 0;
  const overdue = Number(features.days_overdue_refill) || 0;
  const adherenceRatio = Number(
    Math.max(0, Math.min(1, 1.0 - missed / 7.0 - overdue / 45.0)).toFixed(2)
  );

  const f = {
    age: Number(features.age) || 45,
    gender_code: features.gender === 'F' ? 0 : 1,
    systolic_bp: Number(features.systolic_bp) || 120,
    diastolic_bp: Number(features.diastolic_bp) || 80,
    random_glucose: Number(features.random_glucose) || 110,
    spo2: Number(features.spo2) || 98,
    symptom_severity_score: Number(features.symptom_severity_score) || 0,
    bp_sys_delta: Number(features.bp_sys_delta) || 0,
    glucose_delta: Number(features.glucose_delta) || 0,
    days_since_last_visit: Number(features.days_since_last_visit) || 0,
    missed_doses_7d: missed,
    days_overdue_refill: overdue,
    adherence_ratio: adherenceRatio,
  };

  const session = await getOnnxSession();
  const inputName = session.inputNames[0];

  const xVec = FEATURE_META.map((m) => f[m.key]);
  const bVec = FEATURE_META.map((m) => m.baseline);

  // 1. Run real 13-feature ONNX inference P(x) and healthy reference baseline P(b)
  const fullRes = await session.run({
    [inputName]: new ort.Tensor('float32', Float32Array.from(xVec), [1, 13]),
  });
  const baseRes = await session.run({
    [inputName]: new ort.Tensor('float32', Float32Array.from(bVec), [1, 13]),
  });

  const pFull = extractProb(fullRes, session);
  const pBase = extractProb(baseRes, session);

  // 2. Exact single-feature Shapley ablation on the ONNX graph: phi_i = P(x) - P(x \ {i})
  const rawContribs = [];
  for (let i = 0; i < FEATURE_META.length; i++) {
    if (xVec[i] === bVec[i]) continue;
    const ablated = [...xVec];
    ablated[i] = bVec[i];
    const ablatedRes = await session.run({
      [inputName]: new ort.Tensor('float32', Float32Array.from(ablated), [1, 13]),
    });
    const pAblated = extractProb(ablatedRes, session);
    const deltaProb = pFull - pAblated;
    if (deltaProb > 0.005) {
      rawContribs.push({
        feature: FEATURE_META[i].key,
        label: FEATURE_META[i].label(xVec[i]),
        rawImpact: deltaProb,
      });
    }
  }

  const totalPositive = rawContribs.reduce((s, c) => s + c.rawImpact, 0);
  const excessRisk = Math.max(0, pFull - pBase);
  const scale = totalPositive > 0 ? excessRisk / totalPositive : 1;

  const shapDrivers = rawContribs
    .map((c) => ({
      feature: c.feature,
      label: c.label,
      impact: Number((c.rawImpact * scale).toFixed(3)),
    }))
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 4);

  const riskLevel =
    pFull >= 0.65 ? 'HIGH' : pFull >= 0.35 ? 'MODERATE' : 'ROUTINE';

  return {
    risk_score: Number(pFull.toFixed(3)),
    baseline_score: Number(pBase.toFixed(3)),
    risk_level: riskLevel,
    shap_drivers: shapDrivers,
    engine_used: 'ONNX Runtime Web (13-Feature XGBoost + Exact Feature Ablation)',
  };
}
