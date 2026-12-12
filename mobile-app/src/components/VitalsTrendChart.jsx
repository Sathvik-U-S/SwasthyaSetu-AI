import React from 'react';
import { TrendingUp, Flag } from 'lucide-react';

const HISTORY_I18N = {
  en: { title: 'Visit History', visits: 'Visits', visit: 'Visit', risk: 'Risk', today: 'Today' },
  kn: { title: 'ಭೇಟಿ ಇತಿಹಾಸ', visits: 'ಭೇಟಿಗಳು', visit: 'ಭೇಟಿ', risk: 'ಅಪಾಯ', today: 'ಇಂದು' },
  hi: { title: 'विज़िट इतिहास', visits: 'विज़िट', visit: 'विज़िट', risk: 'जोखिम', today: 'आज' },
  ta: { title: 'வருகை வரலாறு', visits: 'வருகைகள்', visit: 'வருகை', risk: 'ஆபத்து', today: 'இன்று' },
  te: { title: 'సందర్శన చరిత్ర', visits: 'సందర్శనలు', visit: 'సందర్శన', risk: 'ప్రమాదం', today: 'ఈరోజు' },
  mr: { title: 'भेट इतिहास', visits: 'भेटी', visit: 'भेट', risk: 'जोखीम', today: 'आज' },
  bn: { title: 'ভিজিটের ইতিহাস', visits: 'ভিজিট', visit: 'ভিজিট', risk: 'ঝুঁকি', today: 'আজ' },
};

export default function VitalsTrendChart({ history = [], currentVisit, lang = 'en' }) {
  const ht = HISTORY_I18N[lang] || HISTORY_I18N.en;
  const priorPoints = (Array.isArray(history) ? history : []).map((h) => ({
    date: h.visit_date || 'Prior',
    bpSys: Number(h.systolic_bp) || 120,
    bpDia: Number(h.diastolic_bp) || 80,
    sugar: Number(h.random_glucose ?? h.random_blood_glucose) || 110,
    spo2: Number(h.spo2) || 98,
    riskScore: h.risk_score !== undefined ? Math.round(Number(h.risk_score) * 100) : null,
    riskLevel: h.risk_level || null,
  }));

  const isFirstVisit = priorPoints.length === 0;

  const points = [
    ...priorPoints,
    ...(currentVisit
      ? [
          {
            date: ht.today,
            bpSys: Number(currentVisit.systolic_bp) || 120,
            bpDia: Number(currentVisit.diastolic_bp) || 80,
            sugar: Number(currentVisit.random_glucose ?? currentVisit.random_blood_glucose) || 110,
            spo2: Number(currentVisit.spo2) || 98,
            riskScore: currentVisit.risk_score !== undefined ? Math.round(Number(currentVisit.risk_score) * 100) : null,
            riskLevel: currentVisit.risk_level || null,
          },
        ]
      : []),
  ];

  if (points.length === 0) return null;

  const width = 420;
  const height = 135;
  const padX = 36;
  const padY = 20;

  const minVal = 70;
  const maxVal = Math.max(280, ...points.map((p) => Math.max(p.bp, p.sugar) + 15));

  const getX = (idx) =>
    padX + (idx * (width - padX * 2)) / Math.max(1, points.length - 1);
  const getY = (val) =>
    height - padY - ((val - minVal) / (maxVal - minVal)) * (height - padY * 2);

  const bpPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.bp).toFixed(1)}`)
    .join(' ');
  const sugarPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.sugar).toFixed(1)}`)
    .join(' ');

  return (
    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 my-2">
      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
        <span className="flex items-center gap-1">
          <TrendingUp className="w-3.5 h-3.5 text-[#F26A0F]" />
          {ht.title} ({points.length} {ht.visits})
        </span>
        {currentVisit?.risk_score !== undefined && (
          <span className="text-[#F26A0F]">
            {ht.risk}: {Math.round(Number(currentVisit.risk_score) * 100)}%
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        {points.map((pt, idx) => (
          <div
            key={`${pt.date}-${idx}`}
            className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-[11px]"
          >
            <span className="font-bold text-slate-800">
              {ht.visit} {idx + 1} <span className="font-normal text-slate-500">({pt.date})</span>
            </span>
            <span className="text-slate-700">
              BP <strong>{pt.bpSys}/{pt.bpDia}</strong> mmHg • Sugar <strong>{pt.sugar}</strong> mg/dL • SpO2 <strong>{pt.spo2}%</strong>
              {pt.riskScore !== null && (
                <span className="ml-2 font-bold text-[#F26A0F]">
                  • {pt.riskScore}% {pt.riskLevel || ''}
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
