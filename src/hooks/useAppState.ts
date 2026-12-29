import { useCallback, useEffect, useState } from 'react';
import type {
  Achievement,
  LearningProfile,
  PuzzleAttempt,
  SavedGame,
  SkillDomain,
  UserPreferences,
} from '../types/chess';
import {
  DEFAULT_PREFERENCES,
  applyThemeToDocument,
  loadPreferences,
  savePreferences,
} from '../storage/preferences';
import {
  exportAllData,
  importAllData,
  loadGames,
  loadProfile,
  loadPuzzleAttempts,
  resetAllLocalData,
  saveGame,
  saveProfile,
  savePuzzleAttempt,
} from '../storage/db';
import {
  adaptProfileFromGame,
  addXpAndCheckAchievements,
  advanceDailyMission,
  createDefaultProfile,
  recordSpacedRepetitionResult,
  refreshDailyState,
} from '../learning/adaptiveEngine';
import { LESSONS } from '../learning/curriculum';
import { stockfishEngine, type EngineStatus } from '../engine/stockfishEngine';

export interface AppToast {
  id: number;
  title: string;
  message: string;
  tone: 'gold' | 'emerald' | 'info' | 'error';
}

export function useAppState() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<LearningProfile>(() => createDefaultProfile());
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [games, setGames] = useState<SavedGame[]>([]);
  const [puzzleAttempts, setPuzzleAttempts] = useState<PuzzleAttempt[]>([]);
  const [engineStatus, setEngineStatus] = useState<EngineStatus>('idle');
  const [engineError, setEngineError] = useState<string | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [toasts, setToasts] = useState<AppToast[]>([]);

  const pushToast = useCallback((title: string, message: string, tone: AppToast['tone'] = 'emerald') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, title, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const announceAchievements = useCallback(
    (unlocked: Achievement[]) => {
      for (const a of unlocked) {
        pushToast(`Achievement Unlocked: ${a.title}`, `+${a.xpReward} XP — ${a.description}`, 'gold');
      }
    },
    [pushToast]
  );

  // Initial load from IndexedDB + LocalStorage + Engine + PWA update listener
  useEffect(() => {
    let active = true;
    applyThemeToDocument(preferences.theme);

    (async () => {
      const [loadedProfile, loadedGames, loadedPuzzles] = await Promise.all([
        loadProfile(),
        loadGames(),
        loadPuzzleAttempts(),
      ]);
      if (!active) return;
      const refreshed = refreshDailyState(loadedProfile);
      setProfile(refreshed);
      setGames(loadedGames);
      setPuzzleAttempts(loadedPuzzles);
      await saveProfile(refreshed);
      setLoading(false);
    })();

    const unsubEngine = stockfishEngine.subscribe((status, err) => {
      if (!active) return;
      setEngineStatus(status);
      setEngineError(err);
    });
    stockfishEngine.init().catch(() => undefined);

    const onSwUpdate = () => setUpdateAvailable(true);
    window.addEventListener('ai-chess-update-available', onSwUpdate);

    return () => {
      active = false;
      unsubEngine();
      window.removeEventListener('ai-chess-update-available', onSwUpdate);
    };
  }, []);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      if (patch.theme) applyThemeToDocument(patch.theme);
      return next;
    });
  }, []);

  const updatePlayerName = useCallback(async (name: string) => {
    const trimmed = name.trim() || 'Chess Scholar';
    setProfile((prev) => {
      const next = { ...prev, playerName: trimmed };
      saveProfile(next).catch(() => undefined);
      return next;
    });
  }, []);

  const completeLesson = useCallback(
    async (lessonId: string, masteryScore: number, xpReward: number, skillDomain: SkillDomain) => {
      let nextProfile = profile;
      const prevRecord = nextProfile.completedLessons[lessonId];
      const alreadyDone = Boolean(prevRecord);

      const updatedLessons = {
        ...nextProfile.completedLessons,
        [lessonId]: {
          completedAt: new Date().toISOString(),
          masteryScore: Math.max(masteryScore, prevRecord?.masteryScore ?? 0),
          attempts: (prevRecord?.attempts ?? 0) + 1,
        },
      };

      // Compute highest unlocked phase
      let highestPhase: 1 | 2 | 3 | 4 | 5 | 6 | 7 = nextProfile.currentPhase;
      for (const lesson of LESSONS) {
        if (updatedLessons[lesson.id] && lesson.phase >= highestPhase) {
          highestPhase = Math.min(7, lesson.phase + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
        }
      }

      const nextSkills = {
        ...nextProfile.skills,
        [skillDomain]: Math.min(100, (nextProfile.skills[skillDomain] || 30) + (alreadyDone ? 1 : 4)),
      };

      nextProfile = {
        ...nextProfile,
        completedLessons: updatedLessons,
        currentPhase: highestPhase,
        skills: nextSkills,
        weeklyLessonsCompleted: nextProfile.weeklyLessonsCompleted + (alreadyDone ? 0 : 1),
      };

      const missionRes = advanceDailyMission(nextProfile, 'lesson', 1);
      const earnedXp = (alreadyDone ? Math.round(xpReward * 0.25) : xpReward) + missionRes.bonusXp;

      const { profile: finalProfile, newlyUnlocked } = addXpAndCheckAchievements(missionRes.profile, earnedXp, {
        totalPuzzlesSolved: puzzleAttempts.filter((p) => p.solved).length,
        totalGames: games.length,
      });

      setProfile(finalProfile);
      await saveProfile(finalProfile);
      pushToast('Lesson Complete!', `+${earnedXp} XP earned`, 'emerald');
      announceAchievements(newlyUnlocked);
    },
    [profile, puzzleAttempts, games.length, pushToast, announceAchievements]
  );

  const recordCompletedGame = useCallback(
    async (game: SavedGame) => {
      await saveGame(game);
      const nextGames = [game, ...games.filter((g) => g.id !== game.id)];
      setGames(nextGames);

      const adapted = adaptProfileFromGame(profile, game);
      const missionRes = advanceDailyMission(adapted, 'game', 1);
      const baseXp = game.result === 'win' ? 60 : game.result === 'draw' ? 40 : 25;
      const earnedXp = baseXp + missionRes.bonusXp;

      const { profile: finalProfile, newlyUnlocked } = addXpAndCheckAchievements(missionRes.profile, earnedXp, {
        totalPuzzlesSolved: puzzleAttempts.filter((p) => p.solved).length,
        totalGames: nextGames.length,
        wonGame: game.result === 'win',
        gameAccuracy: game.accuracy,
      });

      setProfile(finalProfile);
      await saveProfile(finalProfile);
      pushToast('Game Saved & Analyzed', `Accuracy: ${game.accuracy}% (+${earnedXp} XP)`, 'emerald');
      announceAchievements(newlyUnlocked);
    },
    [games, profile, puzzleAttempts, pushToast, announceAchievements]
  );

  const recordPuzzleResult = useCallback(
    async (attempt: PuzzleAttempt, xpReward: number, survivalStreak?: number) => {
      await savePuzzleAttempt(attempt);
      const nextAttempts = [attempt, ...puzzleAttempts];
      setPuzzleAttempts(nextAttempts);

      let nextProfile: LearningProfile = {
        ...profile,
        puzzleRating: attempt.ratingAfter,
        weeklyPuzzlesSolved: profile.weeklyPuzzlesSolved + (attempt.solved ? 1 : 0),
        bestSurvivalStreak: Math.max(profile.bestSurvivalStreak, survivalStreak ?? 0),
        skills: {
          ...profile.skills,
          tactics: Math.max(10, Math.min(100, profile.skills.tactics + (attempt.solved ? 2 : -1))),
          calculation: Math.max(10, Math.min(100, profile.skills.calculation + (attempt.solved ? 1 : 0))),
        },
      };

      let earnedXp = attempt.solved ? xpReward : 5;
      if (attempt.solved) {
        const missionRes = advanceDailyMission(nextProfile, 'puzzles', 1);
        nextProfile = missionRes.profile;
        earnedXp += missionRes.bonusXp;
      }

      const totalSolved = nextAttempts.filter((p) => p.solved).length;
      const { profile: finalProfile, newlyUnlocked } = addXpAndCheckAchievements(nextProfile, earnedXp, {
        totalPuzzlesSolved: totalSolved,
        totalGames: games.length,
      });

      setProfile(finalProfile);
      await saveProfile(finalProfile);
      if (attempt.solved) {
        pushToast('Puzzle Solved!', `+${earnedXp} XP • Puzzle Rating: ${attempt.ratingAfter}`, 'emerald');
      }
      announceAchievements(newlyUnlocked);
    },
    [puzzleAttempts, profile, games.length, pushToast, announceAchievements]
  );

  const recordSpacedRepetition = useCallback(
    async (itemId: string, passed: boolean) => {
      const updated = recordSpacedRepetitionResult(profile, itemId, passed);
      const { profile: finalProfile, newlyUnlocked } = addXpAndCheckAchievements(updated, passed ? 30 : 10, {
        totalPuzzlesSolved: puzzleAttempts.filter((p) => p.solved).length,
        totalGames: games.length,
      });
      setProfile(finalProfile);
      await saveProfile(finalProfile);
      pushToast(
        passed ? 'Drill Mastered!' : 'Scheduled for Review',
        passed ? '+30 XP — Review interval extended.' : 'We will bring this pattern back soon!',
        passed ? 'emerald' : 'info'
      );
      announceAchievements(newlyUnlocked);
    },
    [profile, puzzleAttempts, games.length, pushToast, announceAchievements]
  );

  const handleExportBackup = useCallback(async () => {
    const data = await exportAllData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-chess-master-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Backup Exported', 'Your local learning data has been saved as JSON.', 'info');
  }, [pushToast]);

  const handleImportBackup = useCallback(
    async (jsonText: string) => {
      const res = await importAllData(jsonText);
      if (!res.ok || !res.data) {
        pushToast('Import Failed', res.error || 'Could not restore backup.', 'error');
        return false;
      }
      setProfile(res.data.profile);
      setPreferences(res.data.preferences);
      applyThemeToDocument(res.data.preferences.theme);
      setGames(res.data.games);
      setPuzzleAttempts(res.data.puzzleAttempts);
      pushToast('Backup Restored', 'All progress, games, and preferences restored locally.', 'emerald');
      return true;
    },
    [pushToast]
  );

  const handleResetAll = useCallback(async () => {
    await resetAllLocalData();
    setProfile(createDefaultProfile());
    setPreferences({ ...DEFAULT_PREFERENCES });
    applyThemeToDocument(DEFAULT_PREFERENCES.theme);
    setGames([]);
    setPuzzleAttempts([]);
    pushToast('Data Reset', 'All local progress has been reset cleanly.', 'info');
  }, [pushToast]);

  const retryEngine = useCallback(async () => {
    const ok = await stockfishEngine.retry();
    if (ok) {
      pushToast('Stockfish Ready', 'Stockfish WebAssembly engine connected successfully.', 'emerald');
    } else {
      pushToast('Engine Unavailable', 'Continuing with built-in local evaluator.', 'error');
    }
  }, [pushToast]);

  return {
    loading,
    profile,
    preferences,
    games,
    puzzleAttempts,
    engineStatus,
    engineError,
    updateAvailable,
    toasts,
    updatePreferences,
    updatePlayerName,
    completeLesson,
    recordCompletedGame,
    recordPuzzleResult,
    recordSpacedRepetition,
    handleExportBackup,
    handleImportBackup,
    handleResetAll,
    retryEngine,
    pushToast,
  };
}
