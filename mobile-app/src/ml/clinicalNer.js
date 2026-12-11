const DRUG_LEXICON = [
  { pattern: /\b(amlodipine)\b/i, canonical: 'Tab Amlodipine', class: 'Antihypertensive (CCB)' },
  { pattern: /\b(telmisartan)\b/i, canonical: 'Tab Telmisartan', class: 'Antihypertensive (ARB)' },
  { pattern: /\b(losartan)\b/i, canonical: 'Tab Losartan', class: 'Antihypertensive (ARB)' },
  { pattern: /\b(enalapril)\b/i, canonical: 'Tab Enalapril', class: 'Antihypertensive (ACEi)' },
  { pattern: /\b(metformin)\b/i, canonical: 'Tab Metformin', class: 'Antidiabetic (Biguanide)' },
  { pattern: /\b(glimepiride)\b/i, canonical: 'Tab Glimepiride', class: 'Antidiabetic (Sulfonylurea)' },
  { pattern: /\b(atorvastatin)\b/i, canonical: 'Tab Atorvastatin', class: 'Lipid-Lowering Statin' },
  { pattern: /\b(aspirin|ecosprin)\b/i, canonical: 'Tab Aspirin', class: 'Antiplatelet' },
  { pattern: /\b(paracetamol)\b/i, canonical: 'Tab Paracetamol', class: 'Analgesic / Antipyretic' },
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