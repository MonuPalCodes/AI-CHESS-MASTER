import React from 'react';
import { AlertTriangle, Award, CheckCircle2, Compass, Lightbulb, ShieldAlert, Sparkles } from 'lucide-react';
import type { MoveExplanation } from '../types/chess';
import { CLASSIFICATION_STYLES } from '../coach/coachEngine';

interface MoveCoachPanelProps {
  explanation: MoveExplanation | null;
  analyzing?: boolean;
}

export const MoveCoachPanel: React.FC<MoveCoachPanelProps> = ({ explanation, analyzing = false }) => {
  if (analyzing) {
    return (
      <div className="card-premium p-4">
        <div className="flex items-center gap-2 text-gold-400">
          <Sparkles className="h-4 w-4 animate-pulse" />
          <span className="text-sm font-semibold">AI Chess Coach is analyzing your move...</span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Checking engine evaluation, tactical threats, and the best learning takeaway.
        </p>
      </div>
    );
  }

  if (!explanation) {
    return (
      <div className="card-premium p-4">
        <div className="flex items-center gap-2 text-gold-400">
          <Sparkles className="h-4 w-4" />
          <span className="text-sm font-semibold">Personal AI Chess Coach Ready</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Make a move on the board! After every move, I will explain what happened, whether it was strong or risky,
          what threats were created or missed, and the exact lesson to take away.
        </p>
      </div>
    );
  }

  const style = CLASSIFICATION_STYLES[explanation.classification];

  return (
    <div className={`card-premium border p-4 ${style.borderColor}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className={`badge-pill ${style.badgeBg} ${style.badgeText}`}>
            <span>{style.symbol}</span>
            <span>{explanation.classification}</span>
          </span>
          <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
            {explanation.moveNumber}. {explanation.san}
          </span>
        </div>
        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
          CP Loss: {explanation.centipawnLoss}
        </span>
      </div>

      <div className="mt-3 space-y-2.5 text-xs leading-relaxed">
        <div className="flex items-start gap-2">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">1. What happened: </span>
            <span className="text-slate-600 dark:text-slate-300">{explanation.whatHappened}</span>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <Award className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
          <div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">2. Verdict: </span>
            <span className="text-slate-600 dark:text-slate-300">{explanation.verdict}</span>
          </div>
        </div>

        <div className="rounded-xl bg-slate-100/90 p-2.5 dark:bg-navy-800/90">
          <span className="font-semibold text-slate-900 dark:text-gold-300">3. Why: </span>
          <span className="text-slate-700 dark:text-slate-200">{explanation.why}</span>
        </div>

        <div className="flex items-start gap-2">
          <Compass className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
          <div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">4. Threat created: </span>
            <span className="text-slate-600 dark:text-slate-300">{explanation.threatCreated}</span>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">5. Threat missed: </span>
            <span className="text-slate-600 dark:text-slate-300">{explanation.threatMissed}</span>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <span className="font-semibold text-slate-900 dark:text-slate-100">6. Better alternative: </span>
            <span className="text-slate-600 dark:text-slate-300">{explanation.betterAlternative}</span>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2.5">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <span className="font-semibold text-emerald-700 dark:text-emerald-300">7. Lesson to learn: </span>
            <span className="text-slate-700 dark:text-emerald-100">{explanation.lessonToLearn}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
