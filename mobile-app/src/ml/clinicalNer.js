const DRUG_LEXICON = [
  { pattern: /\b(amlodipine)\b/i, canonical: 'Tab Amlodipine', class: 'Antihypertensive (CCB)' },
  { pattern: /\b(telmisartan)\b/i, canonical: 'Tab Telmisartan', class: 'Antihypertensive (ARB)' },
  { pattern: /\b(losartan)\b/i, canonical: 'Tab Losartan', class: 'Antihypertensive (ARB)' },
  { pattern: /\b(enalapril)\b/i, canonical: 'Tab Enalapril', class: 'Antihypertensive (ACEi)' },
  { pattern: /\b(metformin)\b/i, canonical: 'Tab Metformin', class: 'Antidiabetic (Biguanide)' },
  { pattern: /\b(glimepiride)\b/i, canonical: 'Tab Glimepiride', class: 'Antidiabetic (Sulfonylurea)' },
  { pattern: /\b(gliclazide|glipizide|glibenclamide)\b/i, canonical: 'Tab Sulfonylurea', class: 'Antidiabetic (Sulfonylurea)' },
  { pattern: /\b(insulin|glargine|novorapid|mixtard|actrapid)\b/i, canonical: 'Inj Insulin', class: 'Antidiabetic (Insulin)' },
  { pattern: /\b(atorvastatin)\b/i, canonical: 'Tab Atorvastatin', class: 'Lipid-Lowering Statin' },
  { pattern: /\b(aspirin|ecosprin)\b/i, canonical: 'Tab Aspirin', class: 'Antiplatelet' },
  { pattern: /\b(paracetamol)\b/i, canonical: 'Tab Paracetamol', class: 'Analgesic / Antipyretic' },
  { pattern: /\b(ibuprofen|diclofenac|naproxen|aceclofenac|ketorolac|nimesulide)\b/i, canonical: 'NSAID Analgesic', class: 'Analgesic (NSAID)' },
  { pattern: /\b(atenolol|metoprolol|propranolol|bisoprolol|carvedilol)\b/i, canonical: 'Beta-Blocker', class: 'Antihypertensive (Beta-Blocker)' },
];

export function extractClinicalEntities(transcript) {
  if (!transcript || !transcript.trim()) {
    return { entities: [], structuredRx: '' };
  }

  const entities = [];
  const clauses = transcript.split(/\b(?:and|plus|,|;)\b/i);
  const rxParts = [];

  for (const clause of clauses) {
    const cleanClause = clause.trim();
    if (!cleanClause) continue;

    let matchedDrug = null;
    for (const d of DRUG_LEXICON) {
      const m = cleanClause.match(d.pattern);
      if (m) {
        matchedDrug = d.canonical;
        entities.push({ type: 'DRUG', text: d.canonical, meta: d.class });
        break;
      }
    }

    const doseMatch = cleanClause.match(/\b(\d+(?:\.\d+)?\s*(?:mg|mcg|ml|g))\b/i);
    if (doseMatch) {
      entities.push({ type: 'DOSAGE', text: doseMatch[1].replace(/\s+/g, '') });
    }

    let freqCode = '';
    const freqMatch = cleanClause.match(
      /\b(once daily|twice daily|thrice daily|at night|before food|after food|OD|BD|TDS|HS)\b/i
    );
    if (freqMatch) {
      const rawFreq = freqMatch[1].toLowerCase();
      if (rawFreq.includes('once') || rawFreq === 'od') freqCode = 'OD';
      else if (rawFreq.includes('twice') || rawFreq === 'bd') freqCode = 'BD';
      else if (rawFreq.includes('thrice') || rawFreq === 'tds') freqCode = 'TDS';
      else if (rawFreq.includes('night') || rawFreq === 'hs') freqCode = 'HS';
      else freqCode = freqMatch[1];
      entities.push({ type: 'FREQUENCY', text: freqCode });
    }

    if (matchedDrug) {
      const doseStr = doseMatch ? ` ${doseMatch[1].replace(/\s+/g, '')}` : '';
      const freqStr = freqCode ? ` ${freqCode}` : '';
      rxParts.push(`${matchedDrug}${doseStr}${freqStr}`);
    }
  }

  const durationMatch = transcript.match(/\b(?:for\s+)?(\d+\s*(?:days?|weeks?|months?))\b/i);
  if (durationMatch) {
    entities.push({ type: 'DURATION', text: durationMatch[1] });
  }

  const followupMatch = transcript.match(
    /\b((?:asha|home|bp|sugar|phc)?\s*(?:follow[- ]?up|check(?:up)?|visit|review)\s*(?:in\s*\d+\s*days?)?)\b/i
  );
  if (followupMatch && followupMatch[1].trim().length > 5) {
    entities.push({ type: 'FOLLOWUP', text: followupMatch[1].trim() });
  }

  // Deduplicate identical entities
  const uniqueEntities = entities.filter(
    (item, index, self) =>
      index === self.findIndex((e) => e.type === item.type && e.text.toLowerCase() === item.text.toLowerCase())
  );

  let structuredRx = rxParts.join(' + ');
  if (structuredRx && durationMatch) {
    structuredRx += ` (${durationMatch[1]})`;
  }
  if (structuredRx && followupMatch && followupMatch[1].trim().length > 5) {
    structuredRx += `; ${followupMatch[1].trim()}`;
  }

  return {
    entities: uniqueEntities,
    structuredRx: structuredRx || transcript.trim(),
  };
}

export function getIcmrGuidelineAdvice(visit) {
  const tips = [];
  if (visit.systolic_bp >= 160 || visit.diastolic_bp >= 100) {
    tips.push({
      tag: 'ICMR Hypertension Stage-2',
      guidance:
        'Start/titrate dual-drug therapy (CCB + ARB/ACEi), restrict dietary sodium (<5g/day), and schedule mandatory ASHA home BP re-check within 72 hours.',
    });
  } else if (visit.systolic_bp >= 140 || visit.diastolic_bp >= 90) {
    tips.push({
      tag: 'ICMR Hypertension Stage-1',
      guidance:
        'Initiate monotherapy (Amlodipine 5mg or Telmisartan 40mg OD), reinforce daily adherence, and review in 2–4 weeks.',
    });
  }

  if (visit.random_glucose >= 200) {
    tips.push({
      tag: 'ICMR T2DM Uncontrolled',
      guidance:
        'Titrate Metformin / add Sulfonylurea if symptomatic; check for ketonuria or foot ulcers and ensure 30-day tablet supply before camp departure.',
    });
  } else if (visit.random_glucose >= 140) {
    tips.push({
      tag: 'ICMR Glycemic Drift Alert',
      guidance:
        'Counsel on post-meal glycemic control, verify missed tablet barriers with ASHA worker, and re-screen fasting/random glucose.',
    });
  }

  if (tips.length === 0) {
    tips.push({
      tag: 'ICMR Preventive Protocol',
      guidance:
        'Vitals within target range. Continue current maintenance regimen and schedule routine 30-day village camp screening.',
    });
  }

  return tips;
}

function hasRenalRiskFlag(visit) {
  if (!visit) return false;
  if (visit.renal_risk || visit.has_renal_risk) return true;

  const renalRegex = /\b(renal|kidney|ckd|creatinine|nephro(?:pathy)?)\b/i;
  const shapMatch =
    Array.isArray(visit.shap_drivers) &&
    visit.shap_drivers.some((d) => renalRegex.test(d?.label || ''));
  if (shapMatch) return true;

  const historyMatch =
    Array.isArray(visit.history) &&
    visit.history.some((h) =>
      renalRegex.test(`${h?.diagnosis || ''} ${h?.notes || ''} ${h?.prescription || ''}`)
    );
  return historyMatch;
}

/**
 * Offline client-side clinical drug guardrail (zero network calls).
 * Parses prescription text against the patient's recorded vitals & history
 * and returns contraindication/caution alerts before HITL sign-off.
 */
export function checkPrescriptionGuardrails(rxText, visit) {
  if (!rxText || !rxText.trim() || !visit) return [];

  const alerts = [];
  const sbp = Number(visit.systolic_bp);
  const dbp = Number(visit.diastolic_bp);
  const glucose = Number(visit.random_glucose ?? visit.random_blood_glucose);
  const spo2 = Number(visit.spo2);
  const renalRisk = hasRenalRiskFlag(visit);

  const nsaidMatch = rxText.match(
    /\b(ibuprofen|diclofenac|naproxen|aceclofenac|ketorolac|piroxicam|indomethacin|mefenamic|nimesulide|etoricoxib|nsaid)s?\b/i
  );
  if (nsaidMatch && (sbp >= 140 || dbp >= 90 || renalRisk)) {
    const drugName = nsaidMatch[1].charAt(0).toUpperCase() + nsaidMatch[1].slice(1).toLowerCase();
    const reasons = [];
    if (sbp >= 140 || dbp >= 90) reasons.push(`elevated BP (${sbp}/${dbp} mmHg)`);
    if (renalRisk) reasons.push('renal risk flagged');
    alerts.push({
      id: 'nsaid-htn-renal',
      severity: 'CRITICAL',
      drug: drugName,
      title: `Contraindicated: ${drugName} (NSAID)`,
      message: `Avoid ${drugName} with ${reasons.join(' & ')}. NSAIDs worsen hypertension and risk acute kidney injury — prefer Paracetamol.`,
    });
  }

  const hypoAgentMatch = rxText.match(
    /\b(glimepiride|gliclazide|glipizide|glibenclamide|glyburide|sulfonylurea|insulin|glargine|novorapid|mixtard|actrapid)s?\b/i
  );
  if (hypoAgentMatch && !Number.isNaN(glucose) && glucose > 0 && glucose < 90) {
    const drugName =
      hypoAgentMatch[1].charAt(0).toUpperCase() + hypoAgentMatch[1].slice(1).toLowerCase();
    alerts.push({
      id: 'hypoglycemia-risk',
      severity: 'CRITICAL',
      drug: drugName,
      title: `Hypoglycemia Alert: ${drugName}`,
      message: `Recorded random glucose is ${glucose} mg/dL (< 90 mg/dL). Hold/reduce ${drugName} to prevent severe hypoglycemia.`,
    });
  }

  if (/\b(metformin)\b/i.test(rxText) && renalRisk) {
    alerts.push({
      id: 'metformin-renal',
      severity: 'WARNING',
      drug: 'Metformin',
      title: 'Renal Caution: Metformin',
      message:
        'Renal risk flagged in patient history/drivers. Verify eGFR/serum creatinine before continuing Metformin.',
    });
  }

  const betaBlockerMatch = rxText.match(
    /\b(propranolol|atenolol|metoprolol|bisoprolol|carvedilol|nebivolol)\b/i
  );
  if (betaBlockerMatch && !Number.isNaN(spo2) && spo2 > 0 && spo2 < 92) {
    const drugName =
      betaBlockerMatch[1].charAt(0).toUpperCase() + betaBlockerMatch[1].slice(1).toLowerCase();
    alerts.push({
      id: 'betablocker-spo2',
      severity: 'WARNING',
      drug: drugName,
      title: `Respiratory Caution: ${drugName}`,
      message: `SpO2 is ${spo2}% (< 92%). Use ${drugName} cautiously due to bronchospasm risk.`,
    });
  }

  return alerts;
}