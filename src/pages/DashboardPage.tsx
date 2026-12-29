import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Flame,
  Gamepad2,
  Puzzle,
  Shield,
  Sparkles,
  Swords,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { GameMode, LearningProfile, NavSection, PuzzleAttempt, SavedGame } from '../types/chess';
import { calculateLevelFromXp, getSkillExtremes } from '../learning/adaptiveEngine';
import { getNextRecommendedLesson, LESSONS, PHASE_META } from '../learning/curriculum';
import { computePerformanceSummary } from '../analytics/analyticsService';

interface DashboardPageProps {
  profile: LearningProfile;
  games: SavedGame[];
  puzzleAttempts: PuzzleAttempt[];
  onNavigate: (section: NavSection) => void;
  onStartLesson: (lessonId: string) => void;
  onStartGameMode: (mode: GameMode) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  profile,
  games,
  puzzleAttempts,
  onNavigate,
  onStartLesson,
  onStartGameMode,
}) => {
  const levelInfo = calculateLevelFromXp(profile.xp);
  const summary = computePerformanceSummary(profile, games, puzzleAttempts);
  const { strongest, weakest } = getSkillExtremes(profile.skills);
  const recommendedLesson = getNextRecommendedLesson(profile);
  const completedLessonsCount = Object.keys(profile.completedLessons).length;
  const phaseInfo = PHASE_META[profile.currentPhase];
  const primaryMission = profile.dailyMissions[0];
  const xpPct = Math.min(100, Math.round((levelInfo.currentLevelXp / Math.max(1, levelInfo.nextLevelXp)) * 100));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="card-premium relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-xs font-semibold text-gold-500 dark:text-gold-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Phase {profile.currentPhase}: {phaseInfo.title}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Welcome back, {profile.playerName}
            </h1>
            <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Every move is a lesson. Every mistake is an opportunity to improve. You are{' '}
              <span className="font-semibold text-gold-500 dark:text-gold-300">
                Level {levelInfo.level} ({levelInfo.title})
              </span>{' '}
              with <span className="font-semibold text-emerald-500">{profile.xp} XP</span>.
            </p>

            {/* XP Progress Bar */}
            <div className="max-w-md pt-1">
              <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Level {levelInfo.level} Progress</span>
                <span>
                  {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-gold-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <button
              type="button"
              onClick={() => onStartLesson(recommendedLesson.id)}
              className="btn-gold px-6 py-3.5 text-base"
            >
              <span>CONTINUE LEARNING</span>
              <ArrowRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onStartGameMode('learn_ai')}
              className="btn-emerald px-6 py-2.5 text-sm"
            >
              <Swords className="h-4 w-4" />
              <span>Play & Learn with AI</span>
            </button>
          </div>
        </div>
      </section>

      {/* Core KPI Grid */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="card-premium p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Games Played</span>
            <Gamepad2 className="h-4 w-4 text-gold-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold">{summary.totalGames}</p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {summary.wins}W • {summary.losses}L • {summary.draws}D
          </p>
        </div>

        <div className="card-premium p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Win Rate</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold">{summary.winPercentage}%</p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">From recorded games</p>
        </div>

        <div className="card-premium p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Chess Accuracy</span>
            <Target className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold">
            {summary.totalGames > 0 ? `${summary.averageAccuracy}%` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            {summary.totalGames > 0 ? `ACPL: ${summary.averageAcpl}` : 'Play 1st game'}
          </p>
        </div>

        <div className="card-premium p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Learning Streak</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold">{profile.streakDays}d</p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">Best: {profile.longestStreak}d</p>
        </div>

        <div className="card-premium p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Strongest Skill</span>
            <Award className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-display text-lg font-bold capitalize text-emerald-500">{strongest.domain}</p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{strongest.score} / 100</p>
        </div>

        <div className="card-premium p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Weakest Skill</span>
            <Shield className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 font-display text-lg font-bold capitalize text-rose-400">{weakest.domain}</p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{weakest.score} / 100</p>
        </div>
      </section>

      {/* Recommended Lesson + Daily Mission */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card-premium flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="badge-pill bg-gold-500/15 text-gold-500 dark:text-gold-300">
                <BookOpen className="h-3.5 w-3.5" />
                Recommended Next Lesson
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {completedLessonsCount} / {LESSONS.length} Mastered
              </span>
            </div>
            <h2 className="mt-3 font-display text-xl font-bold text-slate-900 dark:text-white">
              {recommendedLesson.title}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{recommendedLesson.kidFriendlySummary}</p>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
            <span className="text-xs font-medium text-emerald-500">
              +{recommendedLesson.xpReward} XP • ~{recommendedLesson.estimatedMinutes} min
            </span>
            <button
              type="button"
              onClick={() => onStartLesson(recommendedLesson.id)}
              className="btn-gold py-2 text-sm"
            >
              Start Lesson
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="card-premium flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="badge-pill bg-emerald-500/15 text-emerald-500 dark:text-emerald-300">
                <Target className="h-3.5 w-3.5" />
                Daily Mission
              </span>
              <button
                type="button"
                onClick={() => onNavigate('daily')}
                className="text-xs font-medium text-gold-500 hover:underline dark:text-gold-300"
              >
                View All Missions
              </button>
            </div>

            {primaryMission && (
              <div className="mt-3">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {primaryMission.title}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{primaryMission.description}</p>
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      Progress: {primaryMission.progress} / {primaryMission.target}
                    </span>
                    <span className="font-semibold text-gold-400">+{primaryMission.xpReward} XP</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((primaryMission.progress / primaryMission.target) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button type="button" onClick={() => onNavigate('puzzles')} className="btn-secondary text-xs">
              <Puzzle className="h-3.5 w-3.5 text-gold-400" />
              Solve Puzzles ({summary.puzzleSolved} solved)
            </button>
            <button type="button" onClick={() => onNavigate('coach')} className="btn-secondary text-xs">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              AI Coach Drills ({profile.spacedRepetitionQueue.length})
            </button>
          </div>
        </div>
      </section>

      {/* All 9 Game Modes Quick-Launch */}
      <section className="card-premium p-5">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Training & Game Modes</h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Jump straight into any of the 9 interactive training modes.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { mode: 'learn_ai' as GameMode, title: '1. Learn with AI', desc: 'Move-by-move coaching + undo + hints' },
            { mode: 'play_ai' as GameMode, title: '2. Play against AI', desc: 'Adjustable Stockfish strength (1–20)' },
            { mode: 'practice_piece' as GameMode, title: '3. Practice a Specific Piece', desc: 'Dedicated Pawn, Knight, Bishop, Rook, Queen drills' },
            { mode: 'tactical_puzzle' as GameMode, title: '4. Tactical Puzzle Mode', desc: 'Mate in 1–3, Forks, Pins, Skewers & Defence' },
            { mode: 'opening_practice' as GameMode, title: '5. Opening Practice', desc: 'Italian Game, Sicilian, Queen’s Gambit & London' },
            { mode: 'endgame_practice' as GameMode, title: '6. Endgame Practice', desc: 'Queen Mate, Ladder Mate & Passed Pawn races' },
            { mode: 'survival' as GameMode, title: '7. Survival Challenge', desc: '3 lives — how many puzzles can you solve in a row?' },
            { mode: 'analyse_game' as GameMode, title: '8. Analyse My Game', desc: 'Review saved games or paste any PGN' },
            { mode: 'free_play' as GameMode, title: '9. Free Play', desc: 'Two-player local board with full chess rules' },
          ].map((item) => (
            <button
              key={item.mode}
              type="button"
              onClick={() => {
                if (item.mode === 'tactical_puzzle' || item.mode === 'survival') {
                  onNavigate('puzzles');
                } else if (item.mode === 'analyse_game') {
                  onNavigate('analysis');
                } else {
                  onStartGameMode(item.mode);
                }
              }}
              className="group flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-gold-500/50 hover:bg-white dark:border-slate-800 dark:bg-navy-800/60 dark:hover:bg-navy-800"
            >
              <span className="text-sm font-semibold text-slate-900 group-hover:text-gold-500 dark:text-slate-100 dark:group-hover:text-gold-300">
                {item.title}
              </span>
              <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.desc}</span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
