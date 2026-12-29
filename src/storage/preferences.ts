import type { UserPreferences } from '../types/chess';

const PREFS_KEY = 'ai_chess_master_prefs_v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  boardTheme: 'classic-emerald',
  coachingLevel: 'beginner',
  defaultCoachingMode: 'learn',
  engineStrength: 4,
  soundEnabled: true,
  showCoordinates: true,
  showLegalMoves: true,
  dailyGoalXp: 100,
  notificationsEnabled: false,
};

export function loadPreferences(): UserPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return { ...DEFAULT_PREFERENCES, ...parsed };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(prefs: UserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyThemeToDocument(theme: 'dark' | 'light'): void {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;
  if (theme === 'dark') {
    html.classList.add('dark');
  } else {
    html.classList.remove('dark');
  }
}
