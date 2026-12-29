import React from 'react';
import { explainEvaluationSimply, formatEvaluationLabel } from '../engine/stockfishEngine';

interface EvalBarProps {
  cp: number;
  mate: number | null;
  source?: 'stockfish-wasm' | 'local-evaluator';
  compact?: boolean;
}

export const EvalBar: React.FC<EvalBarProps> = ({ cp, mate, source, compact = false }) => {
  // Map centipawns (-800..+800) to White fill percentage (5%..95%)
  const clamped = mate !== null ? (mate > 0 ? 800 : -800) : Math.max(-800, Math.min(800, cp));
  const whitePercent = Math.round(((clamped + 800) / 1600) * 90 + 5);
  const label = formatEvaluationLabel(cp, mate);
  const simpleText = explainEvaluationSimply(cp, mate);

  return (
    <div className="card-elevated p-3">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Position Evaluation
        </span>
        <div className="flex items-center gap-2">
          {source && (
            <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-navy-900 dark:text-slate-400">
              {source === 'stockfish-wasm' ? 'Stockfish WASM' : 'Local Evaluator'}
            </span>
          )}
          <span
            className={`font-mono text-sm font-bold ${
              cp > 40 ? 'text-emerald-500' : cp < -40 ? 'text-rose-400' : 'text-gold-400'
            }`}
          >
            {label}
          </span>
        </div>
      </div>

      {/* Horizontal Advantage Gauge */}
      <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-700">
        <div
          className="h-full bg-gradient-to-r from-slate-100 to-white transition-all duration-500 ease-out"
          style={{ width: `${whitePercent}%` }}
        />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-gold-500/80" />
      </div>

      {!compact && <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">{simpleText}</p>}
    </div>
  );
};
