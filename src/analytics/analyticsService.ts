import type { LearningProfile, PuzzleAttempt, SavedGame, SkillDomain } from '../types/chess';
import { getSkillExtremes, getTopWeakness } from '../learning/adaptiveEngine';

export interface PerformanceSummary {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winPercentage: number;
  averageAccuracy: number;
  averageAcpl: number;
  blundersPerGame: number;
  mistakesPerGame: number;
  puzzleTotal: number;
  puzzleSolved: number;
  puzzleSuccessRate: number;
  skillRating: number;
  streakDays: number;
}

export interface ProgressPoint {
  label: string;
  accuracy: number;
  games: number;
  puzzlesSolved: number;
  blunders: number;
}

export interface SkillRadarPoint {
  skill: string;
  domain: SkillDomain;
  score: number;
  fullMark: 100;
}

export interface WeeklyReport {
  periodLabel: string;
  gamesPlayed: number;
  puzzlesSolved: number;
  lessonsCompleted: number;
  avgAccuracy: number;
  strongestSkill: string;
  weakestSkill: string;
  recommendations: string[];
}

const DOMAIN_LABELS: Record<SkillDomain, string> = {
  opening: 'Opening',
  tactics: 'Tactics',
  strategy: 'Strategy',
  calculation: 'Calculation',
  endgame: 'Endgame',
  defence: 'Defence',
};

export function computePerformanceSummary(
  profile: LearningProfile,
  games: SavedGame[],
  puzzleAttempts: PuzzleAttempt[]
): PerformanceSummary {
  const finished = games.filter((g) => g.result !== 'aborted');
  const totalGames = finished.length;
  const wins = finished.filter((g) => g.result === 'win').length;
  const losses = finished.filter((g) => g.result === 'loss').length;
  const draws = finished.filter((g) => g.result === 'draw').length;
  const winPercentage = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

  const averageAccuracy =
    totalGames > 0
      ? Math.round(finished.reduce((sum, g) => sum + g.accuracy, 0) / totalGames)
      : 0;

  const averageAcpl =
    totalGames > 0
      ? Math.round(finished.reduce((sum, g) => sum + g.acpl, 0) / totalGames)
      : 0;

  const blundersPerGame =
    totalGames > 0
      ? Number((finished.reduce((sum, g) => sum + g.blunders, 0) / totalGames).toFixed(1))
      : 0;

  const mistakesPerGame =
    totalGames > 0
      ? Number((finished.reduce((sum, g) => sum + g.mistakes, 0) / totalGames).toFixed(1))
      : 0;

  const puzzleTotal = puzzleAttempts.length;
  const puzzleSolved = puzzleAttempts.filter((p) => p.solved).length;
  const puzzleSuccessRate = puzzleTotal > 0 ? Math.round((puzzleSolved / puzzleTotal) * 100) : 0;

  const skillValues = Object.values(profile.skills);
  const avgSkill = skillValues.reduce((a, b) => a + b, 0) / Math.max(1, skillValues.length);
  const skillRating = Math.round(500 + avgSkill * 15);

  return {
    totalGames,
    wins,
    losses,
    draws,
    winPercentage,
    averageAccuracy,
    averageAcpl,
    blundersPerGame,
    mistakesPerGame,
    puzzleTotal,
    puzzleSolved,
    puzzleSuccessRate,
    skillRating,
    streakDays: profile.streakDays,
  };
}

export function buildSkillRadarData(profile: LearningProfile): SkillRadarPoint[] {
  return (Object.keys(DOMAIN_LABELS) as SkillDomain[]).map((domain) => ({
    skill: DOMAIN_LABELS[domain],
    domain,
    score: profile.skills[domain] ?? 30,
    fullMark: 100,
  }));
}

export function buildProgressSeries(
  games: SavedGame[],
  puzzleAttempts: PuzzleAttempt[],
  timeframe: 'daily' | 'weekly' | 'monthly'
): ProgressPoint[] {
  const now = new Date();
  const buckets: { key: string; label: string; startMs: number; endMs: number }[] = [];

  if (timeframe === 'daily') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      buckets.push({
        key: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        startMs: d.getTime(),
        endMs: next.getTime(),
      });
    }
  } else if (timeframe === 'weekly') {
    for (let i = 3; i >= 0; i--) {
      const end = new Date(now);
      end.setHours(23, 59, 59, 999);
      end.setDate(end.getDate() - i * 7);
      const start = new Date(end);
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      buckets.push({
        key: `W-${i}`,
        label: i === 0 ? 'This Week' : `${i}w ago`,
        startMs: start.getTime(),
        endMs: end.getTime(),
      });
    }
  } else {
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth() + 1}`,
        label: d.toLocaleDateString(undefined, { month: 'short' }),
        startMs: d.getTime(),
        endMs: next.getTime(),
      });
    }
  }

  return buckets.map((b) => {
    const bucketGames = games.filter((g) => {
      const ts = new Date(g.date).getTime();
      return ts >= b.startMs && ts < b.endMs;
    });
    const bucketPuzzles = puzzleAttempts.filter((p) => {
      const ts = new Date(p.timestamp).getTime();
      return ts >= b.startMs && ts < b.endMs && p.solved;
    });
    const accuracy =
      bucketGames.length > 0
        ? Math.round(bucketGames.reduce((s, g) => s + g.accuracy, 0) / bucketGames.length)
        : 0;
    const blunders = bucketGames.reduce((s, g) => s + g.blunders, 0);

    return {
      label: b.label,
      accuracy,
      games: bucketGames.length,
      puzzlesSolved: bucketPuzzles.length,
      blunders,
    };
  });
}

export function generateWeeklyImprovementReport(
  profile: LearningProfile,
  games: SavedGame[],
  puzzleAttempts: PuzzleAttempt[]
): WeeklyReport {
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentGames = games.filter((g) => new Date(g.date).getTime() >= weekAgo);
  const recentPuzzles = puzzleAttempts.filter((p) => new Date(p.timestamp).getTime() >= weekAgo && p.solved);
  const recentLessons = Object.values(profile.completedLessons).filter(
    (l) => new Date(l.completedAt).getTime() >= weekAgo
  );

  const avgAccuracy =
    recentGames.length > 0
      ? Math.round(recentGames.reduce((s, g) => s + g.accuracy, 0) / recentGames.length)
      : 0;

  const { strongest, weakest } = getSkillExtremes(profile.skills);
  const topWeakness = getTopWeakness(profile);
  const recommendations: string[] = [];

  if (recentGames.length === 0) {
    recommendations.push(
      'Play at least 2 games in Learn Mode this week so the AI Coach can measure your real accuracy and detect patterns.'
    );
  } else {
    const avgBlunders = recentGames.reduce((s, g) => s + g.blunders, 0) / recentGames.length;
    if (avgBlunders >= 2) {
      recommendations.push(
        `You averaged ${avgBlunders.toFixed(1)} blunders per game this week. Pause 3 seconds before every move to run the Checks-Captures-Threats safety scan.`
      );
    } else if (avgAccuracy >= 75) {
      recommendations.push(
        `Strong ${avgAccuracy}% average accuracy this week! Consider raising the AI engine strength by +2 levels for sharper training.`
      );
    }
  }

  if (topWeakness === 'queen_safety') {
    recommendations.push(
      'Detected recurring Queen safety mistakes. Complete the King & Queen Safety lesson and review your due Spaced Repetition drill.'
    );
  } else if (topWeakness === 'hanging_pieces') {
    recommendations.push(
      'Several undefended pieces were left en prise. Practice checking if every piece is guarded before releasing your move.'
    );
  } else if (topWeakness) {
    recommendations.push(
      `Focus area detected: ${topWeakness.replace(/_/g, ' ')}. Practice targeted exercises in the Learning Academy.`
    );
  }

  recommendations.push(
    `Your weakest radar domain is ${DOMAIN_LABELS[weakest.domain]} (${weakest.score}/100). Dedicate 10 minutes to ${DOMAIN_LABELS[weakest.domain]} lessons or puzzles.`
  );

  if (recentPuzzles.length < 5) {
    recommendations.push('Solve 5 puzzles in the Puzzle Arena to sharpen pattern recognition and boost your tactical rating.');
  }

  return {
    periodLabel: 'Last 7 Days',
    gamesPlayed: recentGames.length,
    puzzlesSolved: recentPuzzles.length,
    lessonsCompleted: recentLessons.length,
    avgAccuracy,
    strongestSkill: DOMAIN_LABELS[strongest.domain],
    weakestSkill: DOMAIN_LABELS[weakest.domain],
    recommendations,
  };
}
