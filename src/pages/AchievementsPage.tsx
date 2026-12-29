import React from 'react';
import { Award, CheckCircle2, Flame, Lock, Puzzle, Shield, Trophy } from 'lucide-react';
import type { LearningProfile } from '../types/chess';
import { ACHIEVEMENTS_CATALOG, calculateLevelFromXp } from '../learning/adaptiveEngine';
import { LESSONS } from '../learning/curriculum';

interface AchievementsPageProps {
  profile: LearningProfile;
}

export const AchievementsPage: React.FC<AchievementsPageProps> = ({ profile }) => {
  const levelInfo = calculateLevelFromXp(profile.xp);
  const unlockedCount = Object.keys(profile.achievementsUnlocked).length;

  return (
    <div className="space-y-6">
      <div className="card-premium flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="badge-pill bg-gold-500/15 text-gold-400">
            <Trophy className="h-3.5 w-3.5" />
            Milestones & Personal Records
          </span>
          <h1 className="mt-2 font-display text-2xl font-bold">Achievements & Badges</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Earn meaningful badges by mastering lessons, solving tactical puzzles, and improving your accuracy.
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-bold text-gold-400">
            {unlockedCount} / {ACHIEVEMENTS_CATALOG.length}
          </p>
          <p className="text-xs text-slate-500">Achievements Unlocked</p>
        </div>
      </div>

      {/* Personal Records */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card-premium p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Award className="h-4 w-4 text-gold-400" />
            <span>Current Rank</span>
          </div>
          <p className="mt-1.5 font-display text-lg font-bold">
            Lv.{levelInfo.level} {levelInfo.title}
          </p>
        </div>

        <div className="card-premium p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Flame className="h-4 w-4 text-amber-400" />
            <span>Longest Streak</span>
          </div>
          <p className="mt-1.5 font-display text-lg font-bold">{profile.longestStreak} Days</p>
        </div>

        <div className="card-premium p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Puzzle className="h-4 w-4 text-emerald-400" />
            <span>Puzzle Rating</span>
          </div>
          <p className="mt-1.5 font-display text-lg font-bold">{profile.puzzleRating}</p>
        </div>

        <div className="card-premium p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Shield className="h-4 w-4 text-sky-400" />
            <span>Academy Mastery</span>
          </div>
          <p className="mt-1.5 font-display text-lg font-bold">
            {Object.keys(profile.completedLessons).length} / {LESSONS.length}
          </p>
        </div>
      </section>

      {/* Achievements Grid */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ACHIEVEMENTS_CATALOG.map((ach) => {
          const unlockedAt = profile.achievementsUnlocked[ach.id];
          const isUnlocked = Boolean(unlockedAt);

          return (
            <div
              key={ach.id}
              className={`card-premium p-5 ${
                isUnlocked ? 'border-gold-500/40' : 'opacity-70'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="badge-pill bg-gold-500/15 text-gold-400">+{ach.xpReward} XP</span>
                {isUnlocked ? (
                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Unlocked
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs text-slate-500">
                    <Lock className="h-3.5 w-3.5" />
                    Locked
                  </span>
                )}
              </div>

              <h3 className="mt-3 font-display text-lg font-bold">{ach.title}</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{ach.description}</p>

              {isUnlocked && unlockedAt && (
                <p className="mt-3 text-[11px] text-slate-400">
                  Earned on {new Date(unlockedAt).toLocaleDateString()}
                </p>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};
