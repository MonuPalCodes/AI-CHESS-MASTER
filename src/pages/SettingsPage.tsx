import React, { useRef, useState } from 'react';
import {
  Cpu,
  Download,
  Moon,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { CoachingLevel, CoachingMode, LearningProfile, UserPreferences } from '../types/chess';
import { ENGINE_PRESETS, type EngineStatus } from '../engine/stockfishEngine';

interface SettingsPageProps {
  profile: LearningProfile;
  preferences: UserPreferences;
  engineStatus: EngineStatus;
  engineError: string | null;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onUpdatePlayerName: (name: string) => Promise<void>;
  onRetryEngine: () => void;
  onExportBackup: () => Promise<void>;
  onImportBackup: (jsonText: string) => Promise<boolean>;
  onResetAll: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  profile,
  preferences,
  engineStatus,
  engineError,
  onUpdatePreferences,
  onUpdatePlayerName,
  onRetryEngine,
  onExportBackup,
  onImportBackup,
  onResetAll,
}) => {
  const [nameInput, setNameInput] = useState(profile.playerName);
  const [confirmReset, setConfirmReset] = useState(false);
  const [versionMsg, setVersionMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    await onImportBackup(text);
    e.target.value = '';
  };

  const handleCheckUpdates = async () => {
    setVersionMsg('Checking for updates...');
    try {
      const res = await fetch('./version.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('Could not reach version manifest.');
      const data = (await res.json()) as { version?: string; releaseDate?: string };
      if (data.version && data.version !== '1.0.0') {
        setVersionMsg(`New version v${data.version} available! Reload to update.`);
      } else {
        setVersionMsg(`You are up to date (v${data.version || '1.0.0'}).`);
      }
    } catch {
      setVersionMsg('Offline mode active — running cached v1.0.0.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="card-premium p-6">
        <span className="badge-pill bg-gold-500/15 text-gold-400">
          <Settings className="h-3.5 w-3.5" />
          Personalization, Engine & Local Privacy
        </span>
        <h1 className="mt-2 font-display text-2xl font-bold">Settings</h1>
      </div>

      {/* Profile & Appearance */}
      <section className="card-premium space-y-5 p-6">
        <h2 className="font-display text-lg font-bold">Profile & Appearance</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Player Name
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-800"
              />
              <button
                type="button"
                onClick={() => onUpdatePlayerName(nameInput)}
                className="btn-gold py-2 text-xs"
              >
                Save
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Interface Theme
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onUpdatePreferences({ theme: 'dark' })}
                className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  preferences.theme === 'dark'
                    ? 'border-gold-400 bg-gold-500/15 text-gold-300'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <Moon className="mr-1.5 inline h-4 w-4" />
                Premium Dark Navy
              </button>
              <button
                type="button"
                onClick={() => onUpdatePreferences({ theme: 'light' })}
                className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold ${
                  preferences.theme === 'light'
                    ? 'border-gold-400 bg-gold-500/15 text-gold-600'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
              >
                <Sun className="mr-1.5 inline h-4 w-4" />
                Crisp Light
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Chessboard Theme
            </label>
            <select
              value={preferences.boardTheme}
              onChange={(e) =>
                onUpdatePreferences({ boardTheme: e.target.value as UserPreferences['boardTheme'] })
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-navy-800"
            >
              <option value="classic-emerald">Classic Emerald</option>
              <option value="royal-navy">Royal Navy</option>
              <option value="warm-walnut">Warm Walnut</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">
              AI Coach Level
            </label>
            <select
              value={preferences.coachingLevel}
              onChange={(e) => onUpdatePreferences({ coachingLevel: e.target.value as CoachingLevel })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-navy-800"
            >
              <option value="beginner">Beginner (Kid-Friendly Simple)</option>
              <option value="intermediate">Intermediate (Tactical)</option>
              <option value="advanced">Advanced (Positional & Engine)</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500 dark:text-slate-400">
              Default Play Mode
            </label>
            <select
              value={preferences.defaultCoachingMode}
              onChange={(e) => onUpdatePreferences({ defaultCoachingMode: e.target.value as CoachingMode })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-navy-800"
            >
              <option value="guide">A. Guide Me (Hints)</option>
              <option value="learn">B. Learn Mode (Explain Every Move)</option>
              <option value="challenge">C. Challenge Mode (Post-Game Review)</option>
            </select>
          </div>
        </div>

        {/* Toggles */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: 'soundEnabled' as const, label: 'Sound Effects' },
            { key: 'showCoordinates' as const, label: 'Board Coordinates' },
            { key: 'showLegalMoves' as const, label: 'Legal Move Dots' },
            { key: 'notificationsEnabled' as const, label: 'Daily Goal Reminders' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 p-3 text-xs font-medium dark:border-slate-800"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={preferences[item.key]}
                onChange={(e) => onUpdatePreferences({ [item.key]: e.target.checked })}
                className="h-4 w-4 accent-gold-500"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Stockfish WebAssembly Engine */}
      <section className="card-premium space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-emerald-400" />
            <h2 className="font-display text-lg font-bold">Stockfish 19 WebAssembly Engine</h2>
          </div>
          <span
            className={`badge-pill ${
              engineStatus === 'ready'
                ? 'bg-emerald-500/15 text-emerald-400'
                : engineStatus === 'error'
                  ? 'bg-rose-500/15 text-rose-400'
                  : 'bg-gold-500/15 text-gold-400'
            }`}
          >
            Status: {engineStatus.toUpperCase()}
          </span>
        </div>

        {engineError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
            <span>{engineError}</span>
            <button type="button" onClick={onRetryEngine} className="btn-secondary py-1 text-xs">
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Engine
            </button>
          </div>
        )}

        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="font-semibold">Engine Playing Strength: Level {preferences.engineStrength} / 20</span>
            <span className="text-slate-400">
              {preferences.engineStrength <= 5
                ? 'Beginner (~800–1000)'
                : preferences.engineStrength <= 12
                  ? 'Intermediate (~1400–1700)'
                  : 'Advanced (~2200+)'}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={20}
            value={preferences.engineStrength}
            onChange={(e) => onUpdatePreferences({ engineStrength: Number(e.target.value) })}
            className="w-full accent-gold-500"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {ENGINE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onUpdatePreferences({ engineStrength: p.skillLevel + 1 })}
                className="btn-secondary py-1 text-xs"
              >
                {p.label} ({p.approxElo})
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Local Data Privacy, Export & Import */}
      <section className="card-premium space-y-4 p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          <h2 className="font-display text-lg font-bold">Personal Data & Privacy (100% Local)</h2>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          All your games, learning progress, adaptive weaknesses, and preferences stay strictly on your device in
          IndexedDB and LocalStorage. Nothing is uploaded to external servers.
        </p>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={onExportBackup} className="btn-gold text-xs">
            <Download className="h-4 w-4" />
            Export Learning Data (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary text-xs"
          >
            <Upload className="h-4 w-4" />
            Import / Restore Backup (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileImport}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="btn-secondary border-rose-500/30 text-xs text-rose-400 hover:bg-rose-500/10"
            >
              <Trash2 className="h-4 w-4" />
              Reset Local Data
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs">
              <span className="text-rose-300">Erase all local progress?</span>
              <button
                type="button"
                onClick={async () => {
                  await onResetAll();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-slate-400 hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Version, Updates & Open-Source Licenses */}
      <section className="card-premium space-y-3 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold">App Version & Open-Source Notices</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              AI Chess Master v1.0.0 • PWA Offline-Ready • Stockfish Engine licensed under GNU GPL v3.0.
            </p>
          </div>
          <button type="button" onClick={handleCheckUpdates} className="btn-secondary text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Check for Updates
          </button>
        </div>
        {versionMsg && <p className="text-xs text-emerald-400">{versionMsg}</p>}
      </section>
    </div>
  );
};
