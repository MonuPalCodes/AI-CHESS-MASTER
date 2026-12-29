import React, { useMemo } from 'react';
import { Calendar, CheckCircle2, Flame, Puzzle, Swords, Target, Trophy } from 'lucide-react';
import type { LearningProfile, NavSection } from '../types/chess';
import { PUZZLE_BANK, PUZZLE_THEME_LABELS } from '../puzzles/puzzleBank';

interface DailyChallengesPageProps {
  profile: LearningProfile;
  onNavigate: (section: NavSection) => void;
}

export const DailyChallengesPage: React.FC<DailyChallengesPageProps> = ({ profile, onNavigate }) => {
  const dailyPuzzle = useMemo(() => {
    const dayNum = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    return PUZZLE_BANK[dayNum % PUZZLE_BANK.length];
  }, []);

  const weeklyChallenges = [
    {
      title: 'Weekly Tactics Master',
      desc: 'Solve 15 puzzles this week',
      progress: profile.weeklyPuzzlesSolved,
      target: 15,
      reward: '+150 XP',
    },
    {
      title: 'Academy Dedicated',
      desc: 'Complete 3 lessons this week',
      progress: profile.weeklyLessonsCompleted,
      target: 3,
      reward: '+120 XP',
    },
    {
      title: 'Arena Competitor',
      desc: 'Play & analyze 3 full games this week',
      progress: profile.weeklyGamesPlayed,
      target: 3,
      reward: '+150 XP',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="card-premium flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="badge-pill bg-gold-500/15 text-gold-400">
            <Calendar className="h-3.5 w-3.5" />
            Daily & Weekly Training Goals
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold">Daily Challenges & Missions</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Steady daily practice builds lasting chess intuition. Complete missions to earn XP and keep your streak alive!
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
          <Flame className="h-7 w-7 text-amber-400" />
          <div>
            <p className="font-display text-xl font-bold text-amber-300">{profile.streakDays} Day Streak</p>
            <p className="text-[11px] text-amber-200/80">Longest: {profile.longestStreak} days</p>
          </div>
        </div>
      </div>

      {/* Daily Missions */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold">Today’s Missions</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {profile.dailyMissions.map((m) => {
            const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
            return (
              <div key={m.id} className="card-premium flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="badge-pill bg-emerald-500/15 text-emerald-400">+{m.xpReward} XP</span>
                    {m.completed && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
                  </div>
                  <h3 className="mt-2.5 font-display text-base font-bold">{m.title}</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{m.description}</p>
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-xs text-slate-500">
                    <span>
                      {m.progress} / {m.target}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
                    <div
                      className={`h-full rounded-full transition-all ${m.completed ? 'bg-emerald-500' : 'bg-gold-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {!m.completed && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(m.type === 'puzzles' ? 'puzzles' : m.type === 'lesson' ? 'learn' : 'play')
                      }
                      className="btn-secondary mt-3 w-full py-1.5 text-xs"
                    >
                      Go Complete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Daily Puzzle + Survival */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card-premium flex flex-col justify-between p-5">
          <div>
            <span className="badge-pill bg-gold-500/15 text-gold-400">
              <Puzzle className="h-3.5 w-3.5" />
              Featured Daily Puzzle
            </span>
            <h3 className="mt-2 font-display text-xl font-bold">{dailyPuzzle.title}</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Theme: {PUZZLE_THEME_LABELS[dailyPuzzle.theme]} • Rating {dailyPuzzle.rating} • +{dailyPuzzle.xpReward} XP
            </p>
          </div>
          <button type="button" onClick={() => onNavigate('puzzles')} className="btn-gold mt-4 w-fit text-xs">
            Solve Today’s Puzzle
          </button>
        </div>

        <div className="card-premium flex flex-col justify-between p-5">
          <div>
            <span className="badge-pill bg-rose-500/15 text-rose-400">
              <Swords className="h-3.5 w-3.5" />
              Survival Challenge
            </span>
            <h3 className="mt-2 font-display text-xl font-bold">3-Life Tactical Gauntlet</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Personal Best Streak: <span className="font-bold text-gold-400">{profile.bestSurvivalStreak}</span>.
              Climb from beginner tactics to master combinations!
            </p>
          </div>
          <button type="button" onClick={() => onNavigate('puzzles')} className="btn-emerald mt-4 w-fit text-xs">
            Launch Survival Mode
          </button>
        </div>
      </section>

      {/* Weekly Challenges */}
      <section className="card-premium p-5">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-gold-400" />
          <h2 className="font-display text-lg font-bold">Weekly Challenges</h2>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {weeklyChallenges.map((wc) => {
            const pct = Math.min(100, Math.round((wc.progress / wc.target) * 100));
            return (
              <div key={wc.title} className="card-elevated p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold">{wc.title}</span>
                  <span className="font-semibold text-gold-400">{wc.reward}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{wc.desc}</p>
                <div className="mt-3 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-navy-900">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="font-mono text-xs text-slate-400">
                    {wc.progress}/{wc.target}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
