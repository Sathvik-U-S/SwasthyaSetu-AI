import React from 'react';
import { TrendingUp, Flag } from 'lucide-react';

export default function VitalsTrendChart({ history = [], currentVisit }) {
  const priorPoints = (Array.isArray(history) ? history : []).map((h) => ({
    date: h.visit_date || 'Prior',
    bp: Number(h.systolic_bp) || 120,
    sugar: Number(h.random_glucose ?? h.random_blood_glucose) || 110,
  }));

  const isFirstVisit = priorPoints.length === 0;

  const points = [
    ...priorPoints,
    ...(currentVisit
      ? [
          {
            date: isFirstVisit ? 'Today (Visit 1 Baseline)' : 'Today',
            bp: Number(currentVisit.systolic_bp) || 120,
            sugar: Number(currentVisit.random_glucose ?? currentVisit.random_blood_glucose) || 110,
          },
        ]
      : []),
  ];

  // First-time diagnosis: show Initial Baseline card with no false progression slope
  if (points.length === 1) {
    const p = points[0];
    return (
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 my-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-700">
          <span className="flex items-center gap-1.5 text-teal-700">
            <Flag className="w-3.5 h-3.5" />
            Visit 1 — Initial Clinical Baseline Established
          </span>
          <span className="px-2 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 text-[10px]">
            No Prior History (Delta = N/A)
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 pt-0.5">
          <span>
            Baseline Systolic BP: <strong className="text-slate-900">{p.bp} mmHg</strong>{' '}
            <span className="text-[11px] text-slate-500">(ICMR target &lt;140)</span>
          </span>
          <span>
            Baseline Random Sugar: <strong className="text-slate-900">{p.sugar} mg/dL</strong>{' '}
            <span className="text-[11px] text-slate-500">(ICMR target &lt;200)</span>
          </span>
        </div>
        <p className="text-[11px] text-slate-500">
          Future camp visits or scanned PHC slips will plot disease progression against this Visit 1 baseline.
        </p>
      </div>
    );
  }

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
          <TrendingUp className="w-3.5 h-3.5 text-teal-600" />
          Longitudinal Clinical Trajectory ({points.length} Visits)
        </span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-rose-600">
            <span className="w-2 h-2 rounded-full bg-rose-600" /> Systolic BP
          </span>
          <span className="flex items-center gap-1 text-indigo-600">
            <span className="w-2 h-2 rounded-full bg-indigo-600" /> Random Sugar
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-32 overflow-visible">
        <line
          x1={padX}
          y1={getY(140)}
          x2={width - padX}
          y2={getY(140)}
          stroke="#fda4af"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        <text x={4} y={getY(140) + 3} fontSize="9" fill="#e11d48">
          140 BP
        </text>

        <path d={bpPath} fill="none" stroke="#e11d48" strokeWidth="2.5" strokeLinecap="round" />
        <path
          d={sugarPath}
          fill="none"
          stroke="#4f46e5"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {points.map((p, i) => {
          const x = getX(i);
          const yBp = getY(p.bp);
          const ySugar = getY(p.sugar);
          return (
            <g key={i}>
              <circle cx={x} cy={yBp} r="4" fill="#e11d48" />
              <text
                x={x}
                y={yBp - 7}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="bold"
                fill="#be123c"
              >
                {p.bp}
              </text>

              <circle cx={x} cy={ySugar} r="4" fill="#4f46e5" />
              <text
                x={x}
                y={ySugar + 13}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="bold"
                fill="#3730a3"
              >
                {p.sugar}
              </text>

              <text x={x} y={height - 3} textAnchor="middle" fontSize="9" fill="#64748b">
                {p.date}
              </text>
            </g>
          );
        })}
      </svg>
      {currentVisit?.risk_score !== undefined && (
        <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-600">
          <span>
            BP Trend: <strong>{points[0].bp}</strong> → <strong>{points[points.length - 1].bp}</strong> mmHg
            {' • '}
            Sugar: <strong>{points[0].sugar}</strong> → <strong>{points[points.length - 1].sugar}</strong> mg/dL
          </span>
          <span className="font-bold text-[#F26A0F]">
            Risk: {Math.round(Number(currentVisit.risk_score) * 100)}%
          </span>
        </div>
      )}
    </div>
  );
}
