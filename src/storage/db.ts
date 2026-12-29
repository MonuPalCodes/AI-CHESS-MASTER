import type { FullBackupData, LearningProfile, PuzzleAttempt, SavedGame, UserPreferences } from '../types/chess';
import { createDefaultProfile } from '../learning/adaptiveEngine';
import { DEFAULT_PREFERENCES, loadPreferences, savePreferences } from './preferences';

const DB_NAME = 'ai_chess_master_db';
const DB_VERSION = 1;

const STORE_PROFILE = 'profile';
const STORE_GAMES = 'games';
const STORE_PUZZLES = 'puzzle_attempts';

// Clean in-memory fallback for headless/Vitest or environments where IndexedDB is disabled
let memProfile: LearningProfile | null = null;
let memGames: SavedGame[] = [];
let memPuzzles: PuzzleAttempt[] = [];

function hasIndexedDB(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROFILE)) {
        db.createObjectStore(STORE_PROFILE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_GAMES)) {
        db.createObjectStore(STORE_GAMES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PUZZLES)) {
        db.createObjectStore(STORE_PUZZLES, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadProfile(): Promise<LearningProfile> {
  if (!hasIndexedDB()) {
    if (!memProfile) memProfile = createDefaultProfile();
    return memProfile;
  }
  try {
    const db = await openDB();
    return await new Promise<LearningProfile>((resolve) => {
      const tx = db.transaction(STORE_PROFILE, 'readonly');
      const store = tx.objectStore(STORE_PROFILE);
      const req = store.get('main');
      req.onsuccess = () => {
        if (req.result && req.result.data) {
          resolve({ ...createDefaultProfile(), ...req.result.data });
        } else {
          resolve(createDefaultProfile());
        }
      };
      req.onerror = () => resolve(createDefaultProfile());
    });
  } catch {
    if (!memProfile) memProfile = createDefaultProfile();
    return memProfile;
  }
}

export async function saveProfile(profile: LearningProfile): Promise<void> {
  memProfile = profile;
  if (!hasIndexedDB()) return;
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PROFILE, 'readwrite');
      tx.objectStore(STORE_PROFILE).put({ key: 'main', data: profile });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback already updated in memory
  }
}

export async function loadGames(): Promise<SavedGame[]> {
  if (!hasIndexedDB()) return [...memGames];
  try {
    const db = await openDB();
    return await new Promise<SavedGame[]>((resolve) => {
      const tx = db.transaction(STORE_GAMES, 'readonly');
      const req = tx.objectStore(STORE_GAMES).getAll();
      req.onsuccess = () => {
        const list = (req.result as SavedGame[]) || [];
        list.sort((a, b) => b.date.localeCompare(a.date));
        resolve(list);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [...memGames];
  }
}

export async function saveGame(game: SavedGame): Promise<void> {
  memGames = [game, ...memGames.filter((g) => g.id !== game.id)];
  if (!hasIndexedDB()) return;
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GAMES, 'readwrite');
      tx.objectStore(STORE_GAMES).put(game);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback already updated
  }
}

export async function loadPuzzleAttempts(): Promise<PuzzleAttempt[]> {
  if (!hasIndexedDB()) return [...memPuzzles];
  try {
    const db = await openDB();
    return await new Promise<PuzzleAttempt[]>((resolve) => {
      const tx = db.transaction(STORE_PUZZLES, 'readonly');
      const req = tx.objectStore(STORE_PUZZLES).getAll();
      req.onsuccess = () => {
        const list = (req.result as PuzzleAttempt[]) || [];
        list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        resolve(list);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [...memPuzzles];
  }
}

export async function savePuzzleAttempt(attempt: PuzzleAttempt): Promise<void> {
  memPuzzles = [attempt, ...memPuzzles.filter((p) => p.id !== attempt.id)];
  if (!hasIndexedDB()) return;
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PUZZLES, 'readwrite');
      tx.objectStore(STORE_PUZZLES).put(attempt);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback already updated
  }
}

export async function exportAllData(): Promise<FullBackupData> {
  const [profile, games, puzzleAttempts] = await Promise.all([
    loadProfile(),
    loadGames(),
    loadPuzzleAttempts(),
  ]);
  const preferences = loadPreferences();
  return {
    appVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    profile,
    preferences,
    games,
    puzzleAttempts,
  };
}

export async function importAllData(rawJson: string): Promise<{ ok: boolean; error?: string; data?: FullBackupData }> {
  try {
    const parsed = JSON.parse(rawJson) as Partial<FullBackupData>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return { ok: false, error: 'Invalid backup file: missing learning profile data.' };
    }

    const profile: LearningProfile = { ...createDefaultProfile(), ...parsed.profile };
    const preferences: UserPreferences = { ...DEFAULT_PREFERENCES, ...(parsed.preferences || {}) };
    const games: SavedGame[] = Array.isArray(parsed.games) ? parsed.games : [];
    const puzzleAttempts: PuzzleAttempt[] = Array.isArray(parsed.puzzleAttempts) ? parsed.puzzleAttempts : [];

    await saveProfile(profile);
    savePreferences(preferences);
    for (const g of games) {
      await saveGame(g);
    }
    for (const p of puzzleAttempts) {
      await savePuzzleAttempt(p);
    }

    return {
      ok: true,
      data: {
        appVersion: parsed.appVersion || '1.0.0',
        exportedAt: parsed.exportedAt || new Date().toISOString(),
        profile,
        preferences,
        games,
        puzzleAttempts,
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to parse JSON backup.' };
  }
}

export async function resetAllLocalData(): Promise<void> {
  memProfile = createDefaultProfile();
  memGames = [];
  memPuzzles = [];
  savePreferences({ ...DEFAULT_PREFERENCES });
  if (!hasIndexedDB()) return;
  try {
    const db = await openDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction([STORE_PROFILE, STORE_GAMES, STORE_PUZZLES], 'readwrite');
      tx.objectStore(STORE_PROFILE).clear();
      tx.objectStore(STORE_GAMES).clear();
      tx.objectStore(STORE_PUZZLES).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}
