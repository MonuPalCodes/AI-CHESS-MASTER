import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Brain,
  Calendar,
  Crown,
  FileSearch,
  LayoutDashboard,
  Menu,
  Moon,
  Puzzle,
  RefreshCw,
  Settings,
  Sun,
  Swords,
  X,
} from 'lucide-react';
import type { GameMode, NavSection } from './types/chess';
import { useAppState } from './hooks/useAppState';
import { DashboardPage } from './pages/DashboardPage';
import { PlayChessPage } from './pages/PlayChessPage';
import { LearnChessPage } from './pages/LearnChessPage';
import { CoachPage } from './pages/CoachPage';
import { PuzzlesPage } from './pages/PuzzlesPage';
import { DailyChallengesPage } from './pages/DailyChallengesPage';
import { GameAnalysisPage } from './pages/GameAnalysisPage';
import { ProgressPage } from './pages/ProgressPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { SettingsPage } from './pages/SettingsPage';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'play', label: 'Play Chess', icon: Swords },
  { id: 'learn', label: 'Learn Chess', icon: BookOpen },
  { id: 'coach', label: 'AI Chess Coach', icon: Brain },
  { id: 'puzzles', label: 'Chess Puzzles', icon: Puzzle },
  { id: 'daily', label: 'Daily Challenges', icon: Calendar },
  { id: 'analysis', label: 'Game Analysis', icon: FileSearch },
  { id: 'progress', label: 'My Progress', icon: BarChart3 },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const App: React.FC = () => {
  const state = useAppState();
  const [section, setSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingLessonId, setPendingLessonId] = useState<string | null>(null);
  const [playInitialMode, setPlayInitialMode] = useState<GameMode>('learn_ai');
  const [analysisGameId, setAnalysisGameId] = useState<string | null>(null);

  const navigate = (next: NavSection) => {
    setSection(next);
    setMobileMenuOpen(false);
  };

  const handleStartLesson = (lessonId: string) => {
    setPendingLessonId(lessonId);
    navigate('learn');
  };

  const handleStartGameMode = (mode: GameMode) => {
    setPlayInitialMode(mode);
    navigate('play');
  };

  const handleOpenAnalysis = (gameId: string) => {
    setAnalysisGameId(gameId);
    navigate('analysis');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-navy-950 dark:text-slate-100">
      {/* PWA Update Available Banner */}
      {state.updateAvailable && (
        <div className="flex items-center justify-center gap-3 bg-gradient-to-r from-gold-500 to-emerald-500 px-4 py-2 text-xs font-semibold text-navy-950">
          <span>A new version of AI Chess Master is ready!</span>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1 rounded-lg bg-navy-950 px-2.5 py-1 text-white"
          >
            <RefreshCw className="h-3 w-3" />
            Update Now
          </button>
        </div>
      )}

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-navy-900/90 lg:hidden">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-2"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 text-navy-950 shadow-gold">
            <Crown className="h-5 w-5" />
          </div>
          <div className="text-left">
            <p className="font-display text-sm font-bold leading-tight">AI CHESS MASTER</p>
            <p className="text-[10px] text-slate-500 dark:text-gold-300/80">Personal AI Chess Academy</p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Toggle Theme"
            onClick={() =>
              state.updatePreferences({ theme: state.preferences.theme === 'dark' ? 'light' : 'dark' })
            }
            className="rounded-xl border border-slate-200 p-2 dark:border-slate-700"
          >
            {state.preferences.theme === 'dark' ? <Sun className="h-4 w-4 text-gold-400" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            aria-label="Open Navigation"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-xl border border-slate-200 p-2 dark:border-slate-700"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Desktop Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white/95 p-4 dark:border-slate-800/80 dark:bg-navy-900/95 lg:flex">
          <div className="space-y-6 overflow-y-auto">
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-gold-300 via-gold-400 to-gold-600 text-navy-950 shadow-gold">
                <Crown className="h-6 w-6" />
              </div>
              <div>
                <p className="font-display text-sm font-extrabold tracking-wide">AI CHESS MASTER</p>
                <p className="text-[11px] text-slate-500 dark:text-gold-300/80">Learn Every Move.</p>
              </div>
            </button>

            <nav className="space-y-1" aria-label="Main Navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? 'bg-gradient-to-r from-gold-500/20 to-emerald-500/10 text-gold-600 ring-1 ring-gold-500/30 dark:text-gold-300'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-navy-800 dark:hover:text-white'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? 'text-gold-400' : ''}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
            <div className="flex items-center justify-between px-2 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Stockfish Engine</span>
              <span
                className={`font-semibold ${
                  state.engineStatus === 'ready'
                    ? 'text-emerald-400'
                    : state.engineStatus === 'error'
                      ? 'text-amber-400'
                      : 'text-slate-400'
                }`}
              >
                {state.engineStatus === 'ready'
                  ? 'WASM Ready'
                  : state.engineStatus === 'loading'
                    ? 'Loading...'
                    : 'Local Mode'}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                state.updatePreferences({ theme: state.preferences.theme === 'dark' ? 'light' : 'dark' })
              }
              className="btn-secondary w-full justify-between text-xs"
            >
              <span>{state.preferences.theme === 'dark' ? 'Dark Navy Theme' : 'Light Theme'}</span>
              {state.preferences.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-gold-400" />
              ) : (
                <Moon className="h-4 w-4 text-navy-800" />
              )}
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 bg-navy-950/70 backdrop-blur-sm lg:hidden" onClick={() => setMobileMenuOpen(false)}>
            <div
              className="h-full w-72 bg-white p-4 shadow-2xl dark:bg-navy-900"
              onClick={(e) => e.stopPropagation()}
            >
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        active
                          ? 'bg-gold-500/20 text-gold-500 dark:text-gold-300'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {state.loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              Loading your personal AI Chess Academy...
            </div>
          ) : (
            <>
              {section === 'dashboard' && (
                <DashboardPage
                  profile={state.profile}
                  games={state.games}
                  puzzleAttempts={state.puzzleAttempts}
                  onNavigate={navigate}
                  onStartLesson={handleStartLesson}
                  onStartGameMode={handleStartGameMode}
                />
              )}

              {section === 'play' && (
                <PlayChessPage
                  initialMode={playInitialMode}
                  preferences={state.preferences}
                  engineStatus={state.engineStatus}
                  engineError={state.engineError}
                  onRetryEngine={state.retryEngine}
                  onUpdatePreferences={state.updatePreferences}
                  onSaveGame={state.recordCompletedGame}
                  onOpenAnalysis={handleOpenAnalysis}
                />
              )}

              {section === 'learn' && (
                <LearnChessPage
                  profile={state.profile}
                  preferences={state.preferences}
                  initialLessonId={pendingLessonId}
                  onClearInitialLesson={() => setPendingLessonId(null)}
                  onCompleteLesson={state.completeLesson}
                />
              )}

              {section === 'coach' && (
                <CoachPage
                  profile={state.profile}
                  preferences={state.preferences}
                  onUpdatePreferences={state.updatePreferences}
                  onRecordSpacedRepetition={state.recordSpacedRepetition}
                  onStartLesson={handleStartLesson}
                  onStartLearnMode={() => handleStartGameMode('learn_ai')}
                />
              )}

              {section === 'puzzles' && (
                <PuzzlesPage
                  profile={state.profile}
                  preferences={state.preferences}
                  puzzleAttempts={state.puzzleAttempts}
                  onRecordPuzzleResult={state.recordPuzzleResult}
                />
              )}

              {section === 'daily' && (
                <DailyChallengesPage profile={state.profile} onNavigate={navigate} />
              )}

              {section === 'analysis' && (
                <GameAnalysisPage
                  games={state.games}
                  preferences={state.preferences}
                  selectedGameId={analysisGameId}
                  onSaveAnalyzedGame={state.recordCompletedGame}
                />
              )}

              {section === 'progress' && (
                <ProgressPage
                  profile={state.profile}
                  games={state.games}
                  puzzleAttempts={state.puzzleAttempts}
                />
              )}

              {section === 'achievements' && <AchievementsPage profile={state.profile} />}

              {section === 'settings' && (
                <SettingsPage
                  profile={state.profile}
                  preferences={state.preferences}
                  engineStatus={state.engineStatus}
                  engineError={state.engineError}
                  onUpdatePreferences={state.updatePreferences}
                  onUpdatePlayerName={state.updatePlayerName}
                  onRetryEngine={state.retryEngine}
                  onExportBackup={state.handleExportBackup}
                  onImportBackup={state.handleImportBackup}
                  onResetAll={state.handleResetAll}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Toast Notification Stack */}
      {state.toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
          {state.toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-2xl border px-4 py-3 text-xs shadow-2xl backdrop-blur-md ${
                t.tone === 'gold'
                  ? 'border-gold-400/50 bg-navy-900/95 text-gold-200'
                  : t.tone === 'error'
                    ? 'border-rose-500/50 bg-navy-900/95 text-rose-200'
                    : 'border-emerald-500/50 bg-navy-900/95 text-emerald-200'
              }`}
            >
              <p className="font-bold">{t.title}</p>
              <p className="mt-0.5 opacity-90">{t.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default App;
