import React, { useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  Lock,
  Sparkles,
} from 'lucide-react';
import type { LearningProfile, Lesson, PieceType, SkillDomain, UserPreferences } from '../types/chess';
import { isLessonUnlocked, LESSONS, PHASE_META } from '../learning/curriculum';
import { ChessBoard } from '../components/ChessBoard';
import { playChessSound } from '../utils/sound';

interface LearnChessPageProps {
  profile: LearningProfile;
  preferences: UserPreferences;
  initialLessonId?: string | null;
  onClearInitialLesson?: () => void;
  onCompleteLesson: (lessonId: string, masteryScore: number, xpReward: number, domain: SkillDomain) => Promise<void>;
}

export const LearnChessPage: React.FC<LearnChessPageProps> = ({
  profile,
  preferences,
  initialLessonId,
  onClearInitialLesson,
  onCompleteLesson,
}) => {
  const [selectedPhase, setSelectedPhase] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7 | 'all'>('all');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(initialLessonId || null);

  // Interactive lesson state
  const [step, setStep] = useState<'learn' | 'exercise' | 'quiz' | 'done'>('learn');
  const [exerciseFen, setExerciseFen] = useState<string>('');
  const [exerciseFeedback, setExerciseFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [showExerciseHint, setShowExerciseHint] = useState(false);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [mistakesCount, setMistakesCount] = useState(0);

  const activeLesson: Lesson | null = useMemo(
    () => LESSONS.find((l) => l.id === activeLessonId) || null,
    [activeLessonId]
  );

  const openLesson = (lesson: Lesson) => {
    setActiveLessonId(lesson.id);
    setStep('learn');
    setExerciseFen(lesson.exercise.fen);
    setExerciseFeedback(null);
    setShowExerciseHint(false);
    setQuizChoice(null);
    setQuizSubmitted(false);
    setMistakesCount(0);
    if (onClearInitialLesson) onClearInitialLesson();
  };

  // Initialize exerciseFen if opened directly via initialLessonId
  React.useEffect(() => {
    if (initialLessonId) {
      const target = LESSONS.find((l) => l.id === initialLessonId);
      if (target) openLesson(target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialLessonId]);

  const handleExerciseMove = (from: Square, to: Square, promotion?: PieceType) => {
    if (!activeLesson) return false;
    const uci = `${from}${to}${promotion || ''}`;
    const chess = new Chess(exerciseFen || activeLesson.exercise.fen);
    const legal = chess.move({ from, to, promotion: promotion || 'q' });
    if (!legal) return false;

    const valid =
      activeLesson.exercise.validMovesUci.includes(uci) ||
      activeLesson.exercise.validMovesUci.includes(`${from}${to}`);

    if (valid) {
      setExerciseFen(chess.fen());
      setExerciseFeedback({ ok: true, msg: activeLesson.exercise.successMessage });
      playChessSound('success', preferences.soundEnabled);
      return true;
    } else {
      setMistakesCount((c) => c + 1);
      setExerciseFeedback({
        ok: false,
        msg: 'Good try! That move is legal, but not the goal of this exercise. Try again or tap Hint!',
      });
      playChessSound('error', preferences.soundEnabled);
      return false;
    }
  };

  const handleQuizSubmit = async () => {
    if (!activeLesson || quizChoice === null) return;
    setQuizSubmitted(true);
    const correct = quizChoice === activeLesson.quiz.correctIndex;
    if (correct) {
      playChessSound('success', preferences.soundEnabled);
      const masteryScore = Math.max(70, 100 - mistakesCount * 10);
      await onCompleteLesson(activeLesson.id, masteryScore, activeLesson.xpReward, activeLesson.skillDomain);
      setStep('done');
    } else {
      setMistakesCount((c) => c + 1);
      playChessSound('error', preferences.soundEnabled);
    }
  };

  if (activeLesson) {
    const nextLesson = LESSONS.find((l) => l.order === activeLesson.order + 1);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveLessonId(null)}
            className="btn-secondary text-xs"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Academy Curriculum
          </button>

          <div className="flex items-center gap-2">
            {(['learn', 'exercise', 'quiz'] as const).map((s, idx) => (
              <span
                key={s}
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                  step === s
                    ? 'bg-gold-500 text-navy-950'
                    : step === 'done'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-slate-200 text-slate-500 dark:bg-navy-800 dark:text-slate-400'
                }`}
              >
                {idx + 1}. {s}
              </span>
            ))}
          </div>
        </div>

        <div className="card-premium p-6">
          <span className="badge-pill bg-gold-500/15 text-gold-500 dark:text-gold-300">
            Phase {activeLesson.phase} • {activeLesson.phaseTitle}
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold">{activeLesson.title}</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{activeLesson.subtitle}</p>

          {step === 'learn' && (
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-6">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-500">
                    Super Simple Explanation
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-emerald-100">
                    {activeLesson.kidFriendlySummary}
                  </p>
                </div>

                <ul className="space-y-2.5">
                  {activeLesson.explanation.map((line, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2.5 rounded-xl bg-slate-100/80 p-3 text-sm dark:bg-navy-800/70"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-500/20 text-xs font-bold text-gold-500">
                        {i + 1}
                      </span>
                      <span className="text-slate-700 dark:text-slate-200">{line}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => {
                    setExerciseFen(activeLesson.exercise.fen);
                    setExerciseFeedback(null);
                    setStep('exercise');
                  }}
                  className="btn-gold w-full py-3"
                >
                  <span>Try Interactive Practice</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="lg:col-span-6">
                <p className="mb-2 text-center text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Visual Board Demonstration
                </p>
                <ChessBoard
                  fen={activeLesson.demoFen}
                  boardTheme={preferences.boardTheme}
                  interactive={false}
                  highlightSquares={activeLesson.demoHighlightSquares}
                  arrows={activeLesson.demoArrow ? [activeLesson.demoArrow] : []}
                  sizeClassName="w-full max-w-[440px]"
                />
              </div>
            </div>
          )}

          {step === 'exercise' && (
            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-2xl border border-gold-500/30 bg-gold-500/10 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-gold-500">Your Turn on the Board</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-gold-100">
                    {activeLesson.exercise.prompt}
                  </p>
                </div>

                {showExerciseHint && (
                  <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-200">
                    <span className="font-semibold">Hint: </span>
                    {activeLesson.exercise.hint}
                  </div>
                )}

                {exerciseFeedback && (
                  <div
                    className={`rounded-xl border p-3.5 text-sm font-medium ${
                      exerciseFeedback.ok
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                    }`}
                  >
                    {exerciseFeedback.msg}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowExerciseHint(true)}
                    className="btn-secondary text-xs"
                  >
                    <Lightbulb className="h-4 w-4 text-gold-400" />
                    Show Hint
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExerciseFen(activeLesson.exercise.fen);
                      setExerciseFeedback(null);
                    }}
                    className="btn-secondary text-xs"
                  >
                    Reset Position
                  </button>
                </div>

                {exerciseFeedback?.ok && (
                  <button
                    type="button"
                    onClick={() => setStep('quiz')}
                    className="btn-emerald w-full py-3"
                  >
                    <span>Continue to Mastery Check</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="lg:col-span-7">
                <ChessBoard
                  fen={exerciseFen || activeLesson.exercise.fen}
                  boardTheme={preferences.boardTheme}
                  interactive={!exerciseFeedback?.ok}
                  highlightSquares={showExerciseHint ? activeLesson.exercise.highlightSquares : []}
                  onMove={handleExerciseMove}
                  sizeClassName="w-full max-w-[460px]"
                />
              </div>
            </div>
          )}

          {step === 'quiz' && (
            <div className="mx-auto mt-6 max-w-2xl space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-navy-800/80">
                <p className="text-xs font-semibold uppercase tracking-wider text-gold-400">Mastery Quiz</p>
                <h2 className="mt-2 text-lg font-bold">{activeLesson.quiz.question}</h2>

                <div className="mt-4 space-y-2.5">
                  {activeLesson.quiz.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setQuizChoice(idx);
                        setQuizSubmitted(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left text-sm transition ${
                        quizChoice === idx
                          ? 'border-gold-400 bg-gold-500/15 font-semibold'
                          : 'border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-500'
                      }`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{opt}</span>
                    </button>
                  ))}
                </div>

                {quizSubmitted && quizChoice !== activeLesson.quiz.correctIndex && (
                  <p className="mt-3 rounded-xl bg-rose-500/15 p-3 text-xs text-rose-300">
                    Not quite — give it another thought! {activeLesson.quiz.explanation}
                  </p>
                )}

                <button
                  type="button"
                  disabled={quizChoice === null}
                  onClick={handleQuizSubmit}
                  className="btn-gold mt-5 w-full py-3"
                >
                  Submit Answer & Complete Lesson
                </button>
              </div>
            </div>
          )}

          {step === 'done' && (
            <div className="mx-auto mt-6 max-w-lg rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center">
              <Award className="mx-auto h-12 w-12 text-gold-400" />
              <h2 className="mt-3 font-display text-2xl font-bold text-white">Lesson Mastered!</h2>
              <p className="mt-2 text-sm text-emerald-100">{activeLesson.quiz.explanation}</p>
              <p className="mt-3 font-semibold text-gold-300">+{activeLesson.xpReward} XP Awarded</p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={() => setActiveLessonId(null)} className="btn-secondary">
                  All Lessons
                </button>
                {nextLesson && (
                  <button type="button" onClick={() => openLesson(nextLesson)} className="btn-gold">
                    <span>Next: {nextLesson.title}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Curriculum Overview
  const completedCount = Object.keys(profile.completedLessons).length;
  const visibleLessons =
    selectedPhase === 'all' ? LESSONS : LESSONS.filter((l) => l.phase === selectedPhase);

  return (
    <div className="space-y-6">
      <div className="card-premium flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="badge-pill bg-gold-500/15 text-gold-500 dark:text-gold-300">
            <BookOpen className="h-3.5 w-3.5" />
            7-Phase Progressive Academy
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold">Complete Chess Learning Academy</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            From absolute beginner (kid-friendly basics) to master-level prophylaxis and combinations.
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-bold text-emerald-400">
            {completedCount} / {LESSONS.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Lessons Mastered</p>
        </div>
      </div>

      {/* Phase Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedPhase('all')}
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            selectedPhase === 'all'
              ? 'bg-gold-500 text-navy-950'
              : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-navy-800 dark:text-slate-300'
          }`}
        >
          All 7 Phases
        </button>
        {([1, 2, 3, 4, 5, 6, 7] as const).map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setSelectedPhase(p)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              selectedPhase === p
                ? 'bg-gold-500 text-navy-950'
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-navy-800 dark:text-slate-300'
            }`}
          >
            Phase {p}: {PHASE_META[p].title}
          </button>
        ))}
      </div>

      {/* Lesson Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visibleLessons.map((lesson) => {
          const unlocked = isLessonUnlocked(lesson, profile);
          const completion = profile.completedLessons[lesson.id];
          const isAdaptiveTarget = lesson.weaknessTags.some((t) => (profile.weaknessCounts[t] || 0) >= 2);

          return (
            <div
              key={lesson.id}
              className={`card-premium flex flex-col justify-between p-5 ${
                !unlocked ? 'opacity-65' : 'hover:border-gold-500/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gold-500 dark:text-gold-300">
                    Phase {lesson.phase} • Lesson {lesson.order}
                  </span>
                  {completion ? (
                    <span className="badge-pill bg-emerald-500/15 text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {completion.masteryScore}%
                    </span>
                  ) : !unlocked ? (
                    <span className="badge-pill bg-slate-700/40 text-slate-400">
                      <Lock className="h-3 w-3" />
                      Locked
                    </span>
                  ) : isAdaptiveTarget ? (
                    <span className="badge-pill bg-rose-500/20 text-rose-300">
                      <Sparkles className="h-3 w-3" />
                      Coach Pick
                    </span>
                  ) : null}
                </div>

                <h3 className="mt-2 font-display text-lg font-bold">{lesson.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {lesson.kidFriendlySummary}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
                <span className="text-xs font-medium text-emerald-500">
                  +{lesson.xpReward} XP • {lesson.estimatedMinutes}m
                </span>
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => openLesson(lesson)}
                  className={unlocked ? 'btn-gold py-1.5 text-xs' : 'btn-secondary py-1.5 text-xs opacity-50'}
                >
                  {completion ? 'Review' : unlocked ? 'Start Lesson' : 'Complete Prev'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
