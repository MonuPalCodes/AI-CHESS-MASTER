import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, CheckCircle2, Sparkles } from 'lucide-react';
import type { LearningProfile, PuzzleAttempt, SavedGame } from '../types/chess';
import {
  buildProgressSeries,
  buildSkillRadarData,
  computePerformanceSummary,
  generateWeeklyImprovementReport,
} from '../analytics/analyticsService';

interface ProgressPageProps {
  profile: LearningProfile;
  games: SavedGame[];
  puzzleAttempts: PuzzleAttempt[];
}

export const ProgressPage: React.FC<ProgressPageProps> = ({ profile, games, puzzleAttempts }) => {
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const summary = useMemo(
    () => computePerformanceSummary(profile, games, puzzleAttempts),
    [profile, games, puzzleAttempts]
  );
  const radarData = useMemo(() => buildSkillRadarData(profile), [profile]);
  const chartData = useMemo(
    () => buildProgressSeries(games, puzzleAttempts, timeframe),
    [games, puzzleAttempts, timeframe]
  );
  const weeklyReport = useMemo(
    () => generateWeeklyImprovementReport(profile, games, puzzleAttempts),
    [profile, games, puzzleAttempts]
  );

  return (
    <div className="space-y-6">
      <div className="card-premium p-6">
        <span className="badge-pill bg-gold-500/15 text-gold-400">
          <BarChart3 className="h-3.5 w-3.5" />
          Real Performance Analytics
        </span>
        <h1 className="mt-2 font-display text-2xl font-bold">My Chess Progress & Analytics</h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Every metric below is calculated directly from your real games, puzzles, and Academy lessons stored locally.
        </p>
      </div>

      {/* Comprehensive Metrics Grid */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          { label: 'Total Games', val: String(summary.totalGames), sub: `${summary.wins}W / ${summary.losses}L / ${summary.draws}D` },
          { label: 'Win Percentage', val: `${summary.winPercentage}%`, sub: 'Completed games' },
          { label: 'Average Accuracy', val: summary.totalGames > 0 ? `${summary.averageAccuracy}%` : '—', sub: `ACPL: ${summary.averageAcpl}` },
          { label: 'Blunders / Game', val: String(summary.blundersPerGame), sub: `Mistakes/game: ${summary.mistakesPerGame}` },
          { label: 'Puzzle Success', val: `${summary.puzzleSuccessRate}%`, sub: `${summary.puzzleSolved}/${summary.puzzleTotal} solved` },
          { label: 'Skill Rating', val: String(summary.skillRating), sub: `Puzzle Elo: ${profile.puzzleRating}` },
          { label: 'Learning Streak', val: `${summary.streakDays} days`, sub: `Best: ${profile.longestStreak}d` },
          { label: 'Lessons Mastered', val: String(Object.keys(profile.completedLessons).length), sub: `Phase ${profile.currentPhase}/7` },
          { label: 'Total XP', val: String(profile.xp), sub: `Level ${profile.level}` },
          { label: 'Survival Best', val: String(profile.bestSurvivalStreak), sub: 'Max puzzle streak' },
        ].map((card) => (
          <div key={card.label} className="card-premium p-4">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{card.label}</p>
            <p className="mt-1.5 font-display text-xl font-bold">{card.val}</p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{card.sub}</p>
          </div>
        ))}
      </section>

      {/* Charts Row: Progress Chart + 6-Axis Skill Radar */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="card-premium p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold">Accuracy & Puzzle Activity</h2>
              <p className="text-xs text-slate-500">Track improvement over daily, weekly, and monthly windows.</p>
            </div>
            <div className="flex rounded-xl border border-slate-300 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-navy-800">
              {(['daily', 'weekly', 'monthly'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${
                    timeframe === tf ? 'bg-gold-500 text-navy-950' : 'text-slate-500 dark:text-slate-300'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="accGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="pzGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F5C451" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#F5C451" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="label" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area type="monotone" dataKey="accuracy" name="Avg Accuracy %" stroke="#10B981" fill="url(#accGrad)" />
                <Area type="monotone" dataKey="puzzlesSolved" name="Puzzles Solved" stroke="#F5C451" fill="url(#pzGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6-Axis Skill Radar */}
        <div className="card-premium p-5 lg:col-span-5">
          <h2 className="font-display text-lg font-bold">6-Axis Skill Radar</h2>
          <p className="mb-3 text-xs text-slate-500">
            Opening, Tactics, Strategy, Calculation, Endgame, and Defence.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="skill" stroke="#CBD5E1" fontSize={11} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#64748B" fontSize={10} />
                <Radar
                  name="Skill Score"
                  dataKey="score"
                  stroke="#F5C451"
                  fill="#F5C451"
                  fillOpacity={0.35}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1120',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Weekly Improvement Report */}
      <section className="card-premium p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-gold-400" />
            <h2 className="font-display text-lg font-bold">
              Weekly Improvement Report ({weeklyReport.periodLabel})
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Strongest: <strong className="text-emerald-400">{weeklyReport.strongestSkill}</strong> • Weakest:{' '}
            <strong className="text-rose-400">{weeklyReport.weakestSkill}</strong>
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <div className="card-elevated p-3">
            <p className="text-[11px] text-slate-400">Games This Week</p>
            <p className="font-display text-lg font-bold">{weeklyReport.gamesPlayed}</p>
          </div>
          <div className="card-elevated p-3">
            <p className="text-[11px] text-slate-400">Puzzles Solved</p>
            <p className="font-display text-lg font-bold">{weeklyReport.puzzlesSolved}</p>
          </div>
          <div className="card-elevated p-3">
            <p className="text-[11px] text-slate-400">Lessons Completed</p>
            <p className="font-display text-lg font-bold">{weeklyReport.lessonsCompleted}</p>
          </div>
          <div className="card-elevated p-3">
            <p className="text-[11px] text-slate-400">Weekly Accuracy</p>
            <p className="font-display text-lg font-bold">
              {weeklyReport.gamesPlayed > 0 ? `${weeklyReport.avgAccuracy}%` : '—'}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Personalized Recommendations (From Your Recorded Data)
          </p>
          {weeklyReport.recommendations.map((rec, i) => (
            <div key={i} className="flex items-start gap-2.5 rounded-xl bg-slate-100 p-3 text-xs dark:bg-navy-800/80">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span className="text-slate-700 dark:text-slate-200">{rec}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
