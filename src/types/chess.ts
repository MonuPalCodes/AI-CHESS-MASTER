export type NavSection =
  | 'dashboard'
  | 'play'
  | 'learn'
  | 'coach'
  | 'puzzles'
  | 'daily'
  | 'analysis'
  | 'progress'
  | 'achievements'
  | 'settings';

export type PieceColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export type CoachingLevel = 'beginner' | 'intermediate' | 'advanced';
export type CoachingMode = 'guide' | 'learn' | 'challenge';

export type MoveClassification =
  | 'Brilliant'
  | 'Best'
  | 'Excellent'
  | 'Good'
  | 'Inaccuracy'
  | 'Mistake'
  | 'Blunder';

export type GameMode =
  | 'learn_ai'
  | 'play_ai'
  | 'practice_piece'
  | 'tactical_puzzle'
  | 'opening_practice'
  | 'endgame_practice'
  | 'survival'
  | 'analyse_game'
  | 'free_play';

export type SkillDomain =
  | 'opening'
  | 'tactics'
  | 'strategy'
  | 'calculation'
  | 'endgame'
  | 'defence';

export type WeaknessTag =
  | 'queen_safety'
  | 'hanging_pieces'
  | 'king_safety'
  | 'back_rank'
  | 'opening_development'
  | 'center_control'
  | 'missed_tactics'
  | 'endgame_technique'
  | 'blunder_prevention';

export interface EngineEvaluation {
  /** Centipawns from White's perspective (+ means White better, - means Black better) */
  cp: number;
  /** Mate in N moves from White's perspective (+ White mates, - Black mates), null if no forced mate */
  mate: number | null;
  bestMoveUci: string;
  pv: string[];
  depth: number;
  source: 'stockfish-wasm' | 'local-evaluator';
}

export interface MoveExplanation {
  moveNumber: number;
  san: string;
  uci: string;
  color: PieceColor;
  fenBefore: string;
  fenAfter: string;
  classification: MoveClassification;
  evalBeforeCp: number;
  evalAfterCp: number;
  centipawnLoss: number;
  bestMoveUci: string;
  bestMoveSan: string;
  /** 1. What happened? */
  whatHappened: string;
  /** 2. Was the move good or bad? */
  verdict: string;
  /** 3. Why was it good or bad? */
  why: string;
  /** 4. What threat did I create? */
  threatCreated: string;
  /** 5. What threat did I miss? */
  threatMissed: string;
  /** 6. What was the better alternative? */
  betterAlternative: string;
  /** 7. What lesson should I learn? */
  lessonToLearn: string;
  detectedWeaknesses: WeaknessTag[];
}

export interface SavedGame {
  id: string;
  date: string; // ISO string
  mode: GameMode;
  coachingMode: CoachingMode;
  playerColor: PieceColor;
  opponentStrength: number; // 1-20
  result: 'win' | 'loss' | 'draw' | 'aborted';
  termination: string;
  pgn: string;
  finalFen: string;
  moveCount: number;
  accuracy: number; // 0-100
  acpl: number; // Average Centipawn Loss
  blunders: number;
  mistakes: number;
  inaccuracies: number;
  brilliantMoves: number;
  bestMoves: number;
  moveAnalyses: MoveExplanation[];
}

export interface SpacedRepetitionItem {
  id: string;
  topicId: string;
  weaknessTag: WeaknessTag;
  title: string;
  fen: string;
  solutionUci: string;
  explanation: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewAt: string; // ISO date
  lastResult?: 'pass' | 'fail';
}

export interface LessonQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonExercise {
  prompt: string;
  fen: string;
  validMovesUci: string[];
  hint: string;
  successMessage: string;
  highlightSquares?: string[];
}

export interface Lesson {
  id: string;
  phase: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  phaseTitle: string;
  order: number;
  title: string;
  subtitle: string;
  skillDomain: SkillDomain;
  weaknessTags: WeaknessTag[];
  xpReward: number;
  estimatedMinutes: number;
  kidFriendlySummary: string;
  explanation: string[];
  demoFen: string;
  demoHighlightSquares?: string[];
  demoArrow?: { from: string; to: string; color?: string };
  exercise: LessonExercise;
  quiz: LessonQuizQuestion;
}

export type PuzzleTheme =
  | 'mate_in_1'
  | 'mate_in_2'
  | 'mate_in_3'
  | 'best_move'
  | 'knight_fork'
  | 'pin'
  | 'skewer'
  | 'tactical_defence'
  | 'winning_material'
  | 'endgame';

export interface ChessPuzzle {
  id: string;
  title: string;
  theme: PuzzleTheme;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  rating: number;
  fen: string;
  /** Sequence of UCI moves: [playerMove1, opponentReply1, playerMove2, ...] */
  solutionUci: string[];
  hint: string;
  explanation: string;
  xpReward: number;
}

export interface PuzzleAttempt {
  id: string;
  puzzleId: string;
  theme: PuzzleTheme;
  solved: boolean;
  hintsUsed: number;
  ratingBefore: number;
  ratingAfter: number;
  timestamp: string;
}

export interface DailyMission {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  description: string;
  type: 'puzzles' | 'lesson' | 'game' | 'accuracy';
  target: number;
  progress: number;
  xpReward: number;
  completed: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  xpReward: number;
  unlockedAt?: string;
  category: 'learning' | 'puzzles' | 'games' | 'mastery' | 'streak';
}

export interface LearningProfile {
  playerName: string;
  xp: number;
  level: number;
  currentPhase: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  streakDays: number;
  longestStreak: number;
  lastActiveDate: string; // YYYY-MM-DD
  puzzleRating: number;
  skills: Record<SkillDomain, number>; // 0-100
  weaknessCounts: Record<WeaknessTag, number>;
  completedLessons: Record<
    string,
    {
      completedAt: string;
      masteryScore: number; // 0-100
      attempts: number;
    }
  >;
  spacedRepetitionQueue: SpacedRepetitionItem[];
  achievementsUnlocked: Record<string, string>; // id -> ISO date
  dailyMissions: DailyMission[];
  weeklyPuzzlesSolved: number;
  weeklyLessonsCompleted: number;
  weeklyGamesPlayed: number;
  bestSurvivalStreak: number;
}

export interface UserPreferences {
  theme: 'dark' | 'light';
  boardTheme: 'classic-emerald' | 'royal-navy' | 'warm-walnut';
  coachingLevel: CoachingLevel;
  defaultCoachingMode: CoachingMode;
  engineStrength: number; // 1 (Beginner ~800) to 20 (Strong ~2400+)
  soundEnabled: boolean;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  dailyGoalXp: number;
  notificationsEnabled: boolean;
}

export interface BoardArrow {
  from: string;
  to: string;
  color?: string;
}

export interface FullBackupData {
  appVersion: string;
  exportedAt: string;
  profile: LearningProfile;
  preferences: UserPreferences;
  games: SavedGame[];
  puzzleAttempts: PuzzleAttempt[];
}
