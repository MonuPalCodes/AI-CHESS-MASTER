import React, { useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { Brain, CheckCircle2, GraduationCap, RefreshCw, ShieldAlert, Sparkles } from 'lucide-react';
import type {
  CoachingLevel,
  LearningProfile,
  PieceType,
  SpacedRepetitionItem,
  UserPreferences,
  WeaknessTag,
} from '../types/chess';
import { getDueSpacedRepetitionItems, WEAKNESS_DRILLS } from '../learning/adaptiveEngine';
import { ChessBoard } from '../components/ChessBoard';
import { playChessSound } from '../utils/sound';

interface CoachPageProps {
  profile: LearningProfile;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onRecordSpacedRepetition: (itemId: string, passed: boolean) => Promise<void>;
  onStartLesson: (lessonId: string) => void;
  onStartLearnMode: () => void;
}

const LEVEL_EXAMPLES: Record<CoachingLevel, { label: string; sample: string }> = {
  beginner: {
    label: 'Beginner (Simple & Encouraging)',
    sample:
      '"You moved your Pawn forward. Great! This helps you control the center of the board so your team has more room to move."',
  },
  intermediate: {
    label: 'Intermediate (Tactical & Positional)',
    sample:
      '"This move improves central control and opens development opportunities for your Kingside Bishop and Queen."',
  },
  advanced: {
    label: 'Advanced (Engine & Candidate Moves)',
    sample:
      '"Evaluation holds at +0.35 (0 cp loss). Reinforces central tension and prepares rapid kingside castling while restricting Black’s d5 break."',
  },
};

export const CoachPage: React.FC<CoachPageProps> = ({
  profile,
  preferences,
  onUpdatePreferences,
  onRecordSpacedRepetition,
  onStartLesson,
  onStartLearnMode,
}) => {
  const dueItems = useMemo(() => getDueSpacedRepetitionItems(profile), [profile]);
  const [activeDrill, setActiveDrill] = useState<SpacedRepetitionItem | null>(dueItems[0] || null);
  const [drillFen, setDrillFen] = useState<string>(dueItems[0]?.fen || WEAKNESS_DRILLS.queen_safety.fen);
  const [drillStatus, setDrillStatus] = useState<'idle' | 'passed' | 'failed'>('idle');

  const recordedWeaknesses = useMemo(() => {
    return (Object.entries(profile.weaknessCounts) as [WeaknessTag, number][])
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);
  }, [profile.weaknessCounts]);

  const selectDrill = (item: SpacedRepetitionItem) => {
    setActiveDrill(item);
    setDrillFen(item.fen);
    setDrillStatus('idle');
  };

  const handleDrillMove = async (from: Square, to: Square, promotion?: PieceType) => {
    const targetUci = activeDrill ? activeDrill.solutionUci : WEAKNESS_DRILLS.queen_safety.solutionUci;
    const uci = `${from}${to}${promotion || ''}`;
    const chess = new Chess(drillFen);
    const mv = chess.move({ from, to, promotion: promotion || 'q' });
    if (!mv) return false;

    const correct = uci === targetUci || `${from}${to}` === targetUci.slice(0, 4);
    if (correct) {
      setDrillFen(chess.fen());
      setDrillStatus('passed');
      playChessSound('success', preferences.soundEnabled);
      if (activeDrill) {
        await onRecordSpacedRepetition(activeDrill.id, true);
      }
      return true;
    } else {
      setDrillStatus('failed');
      playChessSound('error', preferences.soundEnabled);
      if (activeDrill) {
        await onRecordSpacedRepetition(activeDrill.id, false);
      }
      return false;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="card-premium flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="max-w-2xl">
          <span className="badge-pill bg-emerald-500/15 text-emerald-400">
            <Brain className="h-3.5 w-3.5" />
            Adaptive Local Coaching Intelligence
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold">Your Personal AI Chess Coach</h1>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Your coach adapts recommendations, spaced-repetition drills, and explanations using your real local
            performance history stored in IndexedDB — completely private and offline, without cloud APIs or fake model
            retraining claims.
          </p>
        </div>
        <button type="button" onClick={onStartLearnMode} className="btn-gold">
          <Sparkles className="h-4 w-4" />
          Start Live Coaching Game
        </button>
      </div>

      {/* Teaching Style Switcher */}
      <div className="card-premium p-5">
        <h2 className="font-display text-lg font-bold">Coaching Explanation Style</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Choose how your AI Chess Coach speaks to you during games and analysis.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {(['beginner', 'intermediate', 'advanced'] as CoachingLevel[]).map((lvl) => {
            const active = preferences.coachingLevel === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onUpdatePreferences({ coachingLevel: lvl })}
                className={`rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-gold-400 bg-gold-500/10'
                    : 'border-slate-200 hover:border-slate-400 dark:border-slate-800 dark:hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{LEVEL_EXAMPLES[lvl].label}</span>
                  {active && <CheckCircle2 className="h-4 w-4 text-gold-400" />}
                </div>
                <p className="mt-2 text-xs italic leading-relaxed text-slate-600 dark:text-slate-300">
                  {LEVEL_EXAMPLES[lvl].sample}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Detected Weaknesses + Spaced Repetition Drill */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Detected Weaknesses */}
        <div className="card-premium space-y-4 p-5 lg:col-span-5">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-rose-400" />
            <h2 className="font-display text-lg font-bold">Detected Mistake Patterns</h2>
          </div>

          {recordedWeaknesses.length === 0 ? (
            <div className="rounded-xl bg-slate-100 p-4 text-xs text-slate-600 dark:bg-navy-800 dark:text-slate-300">
              No recurring weaknesses recorded yet! Play a game in Learn Mode so your AI Coach can detect patterns
              (such as Queen Safety, Hanging Pieces, or King Safety) and generate personalized spaced-repetition drills.
            </div>
          ) : (
            <div className="space-y-2.5">
              {recordedWeaknesses.map(([tag, count]) => {
                const drill = WEAKNESS_DRILLS[tag];
                return (
                  <div
                    key={tag}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-navy-800/70"
                  >
                    <div>
                      <p className="text-sm font-semibold capitalize">{tag.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Observed {count} time{count === 1 ? '' : 's'} in your games
                      </p>
                    </div>
                    {drill && (
                      <button
                        type="button"
                        onClick={() => onStartLesson(drill.recommendedLessonId)}
                        className="btn-secondary py-1.5 text-xs"
                      >
                        <GraduationCap className="h-3.5 w-3.5 text-gold-400" />
                        Study Lesson
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Spaced Repetition Queue List */}
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Spaced Repetition Queue ({dueItems.length} Due Now)
            </h3>
            {profile.spacedRepetitionQueue.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                Try the warm-up drill on the right, or finish a game to auto-populate personalized review cards!
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {profile.spacedRepetitionQueue.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectDrill(item)}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs transition ${
                      activeDrill?.id === item.id
                        ? 'border-emerald-400 bg-emerald-500/10'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="text-[11px] text-slate-500">
                        Interval: {item.intervalDays}d • Mastery reps: {item.repetitions}
                      </p>
                    </div>
                    <span className="badge-pill bg-gold-500/15 text-gold-400">Practice</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Interactive Adaptive Drill Board */}
        <div className="card-premium p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-gold-400">
                Interactive Spaced Repetition Drill
              </span>
              <h2 className="font-display text-lg font-bold">
                {activeDrill ? activeDrill.title : WEAKNESS_DRILLS.queen_safety.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setDrillFen(activeDrill ? activeDrill.fen : WEAKNESS_DRILLS.queen_safety.fen);
                setDrillStatus('idle');
              }}
              className="btn-secondary py-1.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>

          <ChessBoard
            fen={drillFen}
            boardTheme={preferences.boardTheme}
            interactive={drillStatus !== 'passed'}
            onMove={handleDrillMove}
            sizeClassName="w-full max-w-[440px]"
          />

          <div className="mt-4">
            {drillStatus === 'passed' ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
                <p className="font-bold text-emerald-300">Correct! Pattern Reinforced!</p>
                <p className="mt-1">
                  {activeDrill ? activeDrill.explanation : WEAKNESS_DRILLS.queen_safety.explanation}
                </p>
              </div>
            ) : drillStatus === 'failed' ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-200">
                Not the best tactical response — try again! Focus on piece safety and active captures.
              </div>
            ) : (
              <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                Find the strongest move on the board to strengthen this chess pattern.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
