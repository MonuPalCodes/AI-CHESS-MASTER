import type {
  Achievement,
  DailyMission,
  LearningProfile,
  MoveExplanation,
  SavedGame,
  SkillDomain,
  SpacedRepetitionItem,
  WeaknessTag,
} from '../types/chess';

export const ACHIEVEMENTS_CATALOG: Achievement[] = [
  {
    id: 'first_lesson',
    title: 'First Step on the Board',
    description: 'Complete your very first Academy lesson.',
    icon: 'GraduationCap',
    xpReward: 50,
    category: 'learning',
  },
  {
    id: 'piece_master',
    title: 'Piece Master',
    description: 'Complete 5 lessons in the Academy.',
    icon: 'Crown',
    xpReward: 150,
    category: 'learning',
  },
  {
    id: 'first_game',
    title: 'Into the Arena',
    description: 'Finish your first complete chess game against AI.',
    icon: 'Swords',
    xpReward: 60,
    category: 'games',
  },
  {
    id: 'first_win',
    title: 'Triumphant Start',
    description: 'Win a game against the AI Coach or Engine.',
    icon: 'Trophy',
    xpReward: 100,
    category: 'games',
  },
  {
    id: 'sharp_shooter',
    title: 'Sharp Shooter',
    description: 'Achieve 80%+ move accuracy in a completed game.',
    icon: 'Target',
    xpReward: 120,
    category: 'mastery',
  },
  {
    id: 'puzzle_solver_5',
    title: 'Tactical Spark',
    description: 'Solve 5 chess puzzles correctly.',
    icon: 'Puzzle',
    xpReward: 75,
    category: 'puzzles',
  },
  {
    id: 'puzzle_solver_15',
    title: 'Tactics Hunter',
    description: 'Solve 15 chess puzzles correctly.',
    icon: 'Zap',
    xpReward: 180,
    category: 'puzzles',
  },
  {
    id: 'streak_3',
    title: 'Consistent Learner',
    description: 'Maintain a 3-day learning streak.',
    icon: 'Flame',
    xpReward: 90,
    category: 'streak',
  },
  {
    id: 'survival_5',
    title: 'Survival Specialist',
    description: 'Reach a streak of 5 in Survival Challenge.',
    icon: 'Shield',
    xpReward: 130,
    category: 'mastery',
  },
];

export const WEAKNESS_DRILLS: Record<
  WeaknessTag,
  { title: string; fen: string; solutionUci: string; explanation: string; recommendedLessonId: string }
> = {
  queen_safety: {
    title: 'Queen Safety Drill: Rescue the Trapped Queen',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/3PP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 4',
    solutionUci: 'd4e5',
    explanation: 'Keep your Queen safe and do not bring her out prematurely before developing minor pieces and capturing central pawns.',
    recommendedLessonId: 'p4-king-queen-safety',
  },
  hanging_pieces: {
    title: 'Defend Loose Pieces',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
    solutionUci: 'f1b5',
    explanation: 'Develop with tempo while keeping every piece defended. Always check if any of your pieces are undefended.',
    recommendedLessonId: 'p4-opening-principles',
  },
  king_safety: {
    title: 'Castle Early to Protect Your King',
    fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    solutionUci: 'e1g1',
    explanation: 'Castling kingside immediately tucks your King behind three pawns and activates your Rook.',
    recommendedLessonId: 'p3-castling',
  },
  back_rank: {
    title: 'Back-Rank Awareness',
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    solutionUci: 'd1d8',
    explanation: 'Always watch for back-rank checkmates when a King is trapped behind its own pawns!',
    recommendedLessonId: 'p3-checkmate-stalemate',
  },
  opening_development: {
    title: 'Develop Knights Before Bishops',
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    solutionUci: 'g1f3',
    explanation: 'Nf3 develops a piece toward the center and immediately attacks Black’s e5 pawn.',
    recommendedLessonId: 'p4-opening-principles',
  },
  center_control: {
    title: 'Claim the Center on Move 1',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    solutionUci: 'e2e4',
    explanation: '1.e4 claims central space and opens lines for both your Queen and King-side Bishop.',
    recommendedLessonId: 'p4-center-control',
  },
  missed_tactics: {
    title: 'Spot the Royal Knight Fork',
    fen: 'r3k3/ppp5/8/3N4/8/8/PPP5/4K3 w q - 0 1',
    solutionUci: 'd5c7',
    explanation: 'Nc7+ forks the Black King on e8 and Rook on a8 at the same time!',
    recommendedLessonId: 'p5-fork',
  },
  endgame_technique: {
    title: 'King & Queen Checkmate Pattern',
    fen: '7k/5Q2/6K1/8/8/8/8/8 w - - 0 1',
    solutionUci: 'f7g7',
    explanation: 'Supported by your King on g6, Qg7# delivers an instant checkmate.',
    recommendedLessonId: 'p5-basic-endgames',
  },
  blunder_prevention: {
    title: 'Checks, Captures & Threats Check',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
    solutionUci: 'g8f6',
    explanation: 'Develop safely and verify that no opponent piece can capture yours for free.',
    recommendedLessonId: 'p4-basic-tactics',
  },
};

export function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function generateDailyMissions(dateKey: string): DailyMission[] {
  return [
    {
      id: `mission-puzzles-${dateKey}`,
      date: dateKey,
      title: 'Tactical Warm-Up',
      description: 'Solve 3 chess puzzles in the Puzzle Arena.',
      type: 'puzzles',
      target: 3,
      progress: 0,
      xpReward: 50,
      completed: false,
    },
    {
      id: `mission-lesson-${dateKey}`,
      date: dateKey,
      title: 'Academy Scholar',
      description: 'Complete 1 lesson in the Chess Learning Academy.',
      type: 'lesson',
      target: 1,
      progress: 0,
      xpReward: 60,
      completed: false,
    },
    {
      id: `mission-game-${dateKey}`,
      date: dateKey,
      title: 'Practical Sparring',
      description: 'Play and finish 1 game against AI with Coach analysis.',
      type: 'game',
      target: 1,
      progress: 0,
      xpReward: 75,
      completed: false,
    },
  ];
}

export function calculateLevelFromXp(xp: number): { level: number; currentLevelXp: number; nextLevelXp: number; title: string } {
  const level = Math.max(1, Math.floor(Math.sqrt(xp / 80)) + 1);
  const currentThreshold = Math.pow(level - 1, 2) * 80;
  const nextThreshold = Math.pow(level, 2) * 80;
  const titles = [
    'Chess Explorer',
    'Pawn Apprentice',
    'Board Tactician',
    'Club Challenger',
    'Strategy Student',
    'Positional Thinker',
    'Candidate Master',
    'Academy Grandmaster',
  ];
  const title = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 2))];
  return {
    level,
    currentLevelXp: xp - currentThreshold,
    nextLevelXp: nextThreshold - currentThreshold,
    title,
  };
}

export function createDefaultProfile(): LearningProfile {
  const today = getTodayKey();
  return {
    playerName: 'Chess Scholar',
    xp: 0,
    level: 1,
    currentPhase: 1,
    streakDays: 1,
    longestStreak: 1,
    lastActiveDate: today,
    puzzleRating: 800,
    skills: {
      opening: 35,
      tactics: 35,
      strategy: 30,
      calculation: 30,
      endgame: 30,
      defence: 35,
    },
    weaknessCounts: {
      queen_safety: 0,
      hanging_pieces: 0,
      king_safety: 0,
      back_rank: 0,
      opening_development: 0,
      center_control: 0,
      missed_tactics: 0,
      endgame_technique: 0,
      blunder_prevention: 0,
    },
    completedLessons: {},
    spacedRepetitionQueue: [],
    achievementsUnlocked: {},
    dailyMissions: generateDailyMissions(today),
    weeklyPuzzlesSolved: 0,
    weeklyLessonsCompleted: 0,
    weeklyGamesPlayed: 0,
    bestSurvivalStreak: 0,
  };
}

export function refreshDailyState(profile: LearningProfile): LearningProfile {
  const today = getTodayKey();
  let next = { ...profile };

  if (profile.lastActiveDate !== today) {
    const last = new Date(profile.lastActiveDate);
    const now = new Date(today);
    const diffDays = Math.round((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
    const newStreak = diffDays === 1 ? profile.streakDays + 1 : 1;
    next = {
      ...next,
      streakDays: newStreak,
      longestStreak: Math.max(profile.longestStreak, newStreak),
      lastActiveDate: today,
      dailyMissions: generateDailyMissions(today),
    };
  } else if (!profile.dailyMissions || profile.dailyMissions.length === 0 || profile.dailyMissions[0].date !== today) {
    next = {
      ...next,
      dailyMissions: generateDailyMissions(today),
    };
  }

  return next;
}

export function addXpAndCheckAchievements(
  profile: LearningProfile,
  xpGain: number,
  extra?: { totalPuzzlesSolved?: number; totalGames?: number; wonGame?: boolean; gameAccuracy?: number }
): { profile: LearningProfile; newlyUnlocked: Achievement[] } {
  const refreshed = refreshDailyState(profile);
  let totalXp = refreshed.xp + xpGain;
  const unlocked = { ...refreshed.achievementsUnlocked };
  const newlyUnlocked: Achievement[] = [];

  const grant = (id: string) => {
    if (unlocked[id]) return;
    const ach = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
    if (!ach) return;
    unlocked[id] = new Date().toISOString();
    totalXp += ach.xpReward;
    newlyUnlocked.push(ach);
  };

  const completedLessonCount = Object.keys(refreshed.completedLessons).length;
  if (completedLessonCount >= 1) grant('first_lesson');
  if (completedLessonCount >= 5) grant('piece_master');
  if ((extra?.totalGames ?? 0) >= 1) grant('first_game');
  if (extra?.wonGame) grant('first_win');
  if ((extra?.gameAccuracy ?? 0) >= 80) grant('sharp_shooter');
  if ((extra?.totalPuzzlesSolved ?? 0) >= 5) grant('puzzle_solver_5');
  if ((extra?.totalPuzzlesSolved ?? 0) >= 15) grant('puzzle_solver_15');
  if (refreshed.streakDays >= 3) grant('streak_3');
  if (refreshed.bestSurvivalStreak >= 5) grant('survival_5');

  const { level } = calculateLevelFromXp(totalXp);

  return {
    profile: {
      ...refreshed,
      xp: totalXp,
      level,
      achievementsUnlocked: unlocked,
    },
    newlyUnlocked,
  };
}

export function advanceDailyMission(
  profile: LearningProfile,
  type: DailyMission['type'],
  amount = 1
): { profile: LearningProfile; bonusXp: number } {
  let bonusXp = 0;
  const missions = profile.dailyMissions.map((m) => {
    if (m.type !== type || m.completed) return m;
    const progress = Math.min(m.target, m.progress + amount);
    const completed = progress >= m.target;
    if (completed && !m.completed) {
      bonusXp += m.xpReward;
    }
    return { ...m, progress, completed };
  });
  return {
    profile: { ...profile, dailyMissions: missions },
    bonusXp,
  };
}

/**
 * Adaptive Learning Engine:
 * Records real game mistakes/weaknesses (e.g. Queen safety, hanging pieces, king safety),
 * updates skill ratings transparently, and schedules spaced repetition drills.
 * Note: This adapts teaching recommendations from stored user performance data (not neural net retraining).
 */
export function adaptProfileFromGame(profile: LearningProfile, game: SavedGame): LearningProfile {
  const weaknessCounts = { ...profile.weaknessCounts };
  const queue = [...profile.spacedRepetitionQueue];

  const playerMoves: MoveExplanation[] = game.moveAnalyses.filter((m) => m.color === game.playerColor);

  for (const move of playerMoves) {
    for (const tag of move.detectedWeaknesses) {
      weaknessCounts[tag] = (weaknessCounts[tag] || 0) + 1;

      // Schedule a spaced repetition drill if not already queued for this weakness
      const existingIdx = queue.findIndex((item) => item.weaknessTag === tag);
      const drill = WEAKNESS_DRILLS[tag];
      if (existingIdx === -1 && drill) {
        queue.push({
          id: `sr-${tag}-${Date.now()}`,
          topicId: drill.recommendedLessonId,
          weaknessTag: tag,
          title: drill.title,
          fen: drill.fen,
          solutionUci: drill.solutionUci,
          explanation: drill.explanation,
          intervalDays: 1,
          easeFactor: 2.5,
          repetitions: 0,
          nextReviewAt: new Date().toISOString(),
        });
      }
    }
  }

  // Update 6 skill domains proportionally based on real game performance
  const skills = { ...profile.skills };
  const accuracyDelta = Math.round((game.accuracy - 55) / 10); // -5 to +4
  const clamp = (v: number) => Math.max(10, Math.min(100, v));

  skills.tactics = clamp(skills.tactics + accuracyDelta - Math.min(3, game.blunders));
  skills.defence = clamp(skills.defence + (game.blunders === 0 ? 3 : -Math.min(4, game.blunders * 2)));
  skills.calculation = clamp(skills.calculation + accuracyDelta);
  if (game.moveCount >= 6) {
    const openingMoves = playerMoves.slice(0, 6);
    const openingAvgLoss =
      openingMoves.reduce((s, m) => s + m.centipawnLoss, 0) / Math.max(1, openingMoves.length);
    skills.opening = clamp(skills.opening + (openingAvgLoss < 60 ? 3 : -2));
  }
  if (game.moveCount >= 25) {
    skills.endgame = clamp(skills.endgame + (game.result === 'win' ? 4 : accuracyDelta));
  }
  skills.strategy = clamp(skills.strategy + (game.mistakes <= 2 ? 2 : -1));

  return {
    ...profile,
    skills,
    weaknessCounts,
    spacedRepetitionQueue: queue,
    weeklyGamesPlayed: profile.weeklyGamesPlayed + 1,
  };
}

/**
 * SM-2 Spaced Repetition review update.
 */
export function recordSpacedRepetitionResult(
  profile: LearningProfile,
  itemId: string,
  passed: boolean
): LearningProfile {
  const queue = profile.spacedRepetitionQueue.map((item) => {
    if (item.id !== itemId) return item;
    if (passed) {
      const reps = item.repetitions + 1;
      const intervalDays = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(item.intervalDays * item.easeFactor);
      const nextDate = new Date(Date.now() + intervalDays * 24 * 60 * 60 * 1000).toISOString();
      return {
        ...item,
        repetitions: reps,
        intervalDays,
        easeFactor: Math.min(3.0, item.easeFactor + 0.1),
        nextReviewAt: nextDate,
        lastResult: 'pass' as const,
      };
    } else {
      return {
        ...item,
        repetitions: 0,
        intervalDays: 1,
        easeFactor: Math.max(1.3, item.easeFactor - 0.2),
        nextReviewAt: new Date().toISOString(),
        lastResult: 'fail' as const,
      };
    }
  });

  return { ...profile, spacedRepetitionQueue: queue };
}

export function getSkillExtremes(skills: Record<SkillDomain, number>): {
  strongest: { domain: SkillDomain; score: number };
  weakest: { domain: SkillDomain; score: number };
} {
  const entries = Object.entries(skills) as [SkillDomain, number][];
  entries.sort((a, b) => b[1] - a[1]);
  return {
    strongest: { domain: entries[0][0], score: entries[0][1] },
    weakest: { domain: entries[entries.length - 1][0], score: entries[entries.length - 1][1] },
  };
}

export function getTopWeakness(profile: LearningProfile): WeaknessTag | null {
  const entries = Object.entries(profile.weaknessCounts) as [WeaknessTag, number][];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][1] > 0 ? entries[0][0] : null;
}

export function getDueSpacedRepetitionItems(profile: LearningProfile): SpacedRepetitionItem[] {
  const now = Date.now();
  return profile.spacedRepetitionQueue.filter((item) => new Date(item.nextReviewAt).getTime() <= now);
}
