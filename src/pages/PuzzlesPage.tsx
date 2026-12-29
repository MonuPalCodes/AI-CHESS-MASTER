import React, { useMemo, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  ArrowRight,
  Flame,
  Heart,
  Lightbulb,
  Puzzle,
  RefreshCw,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type {
  ChessPuzzle,
  LearningProfile,
  PieceType,
  PuzzleAttempt,
  PuzzleTheme,
  UserPreferences,
} from '../types/chess';
import { PUZZLE_BANK, PUZZLE_THEME_LABELS } from '../puzzles/puzzleBank';
import { ChessBoard } from '../components/ChessBoard';
import { uciToMove } from '../chess/chessService';
import { playChessSound } from '../utils/sound';

interface PuzzlesPageProps {
  profile: LearningProfile;
  preferences: UserPreferences;
  puzzleAttempts: PuzzleAttempt[];
  onRecordPuzzleResult: (attempt: PuzzleAttempt, xpReward: number, survivalStreak?: number) => Promise<void>;
}

export const PuzzlesPage: React.FC<PuzzlesPageProps> = ({
  profile,
  preferences,
  puzzleAttempts,
  onRecordPuzzleResult,
}) => {
  const [mode, setMode] = useState<'arena' | 'survival'>('arena');
  const [themeFilter, setThemeFilter] = useState<PuzzleTheme | 'adaptive'>('adaptive');
  const [puzzleIndex, setPuzzleIndex] = useState(0);

  // Survival state
  const [survivalLives, setSurvivalLives] = useState(3);
  const [survivalStreak, setSurvivalStreak] = useState(0);
  const [survivalOver, setSurvivalOver] = useState(false);

  const filteredPuzzles = useMemo<ChessPuzzle[]>(() => {
    if (mode === 'survival') {
      return [...PUZZLE_BANK].sort((a, b) => a.rating - b.rating);
    }
    if (themeFilter === 'adaptive') {
      // Adaptive sorting: prioritize puzzles near the user's real puzzleRating that haven't been solved recently
      const solvedIds = new Set(puzzleAttempts.filter((a) => a.solved).map((a) => a.puzzleId));
      return [...PUZZLE_BANK].sort((a, b) => {
        const aSolved = solvedIds.has(a.id) ? 1 : 0;
        const bSolved = solvedIds.has(b.id) ? 1 : 0;
        if (aSolved !== bSolved) return aSolved - bSolved;
        return Math.abs(a.rating - profile.puzzleRating) - Math.abs(b.rating - profile.puzzleRating);
      });
    }
    const list = PUZZLE_BANK.filter((p) => p.theme === themeFilter);
    return list.length > 0 ? list : PUZZLE_BANK;
  }, [mode, themeFilter, puzzleAttempts, profile.puzzleRating]);

  const currentPuzzle = filteredPuzzles[puzzleIndex % filteredPuzzles.length] || PUZZLE_BANK[0];

  const [fen, setFen] = useState<string>(currentPuzzle.fen);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [status, setStatus] = useState<'playing' | 'solved' | 'wrong'>('playing');
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);

  const loadPuzzle = (nextIdx: number, list = filteredPuzzles) => {
    const p = list[nextIdx % list.length] || PUZZLE_BANK[0];
    setPuzzleIndex(nextIdx % list.length);
    setFen(p.fen);
    setStepIdx(0);
    setStatus('playing');
    setHintsUsed(0);
    setShowHint(false);
    setLastMove(null);
  };

  // Reset board when puzzle changes due to filter/mode
  React.useEffect(() => {
    setFen(currentPuzzle.fen);
    setStepIdx(0);
    setStatus('playing');
    setHintsUsed(0);
    setShowHint(false);
    setLastMove(null);
  }, [currentPuzzle.id]);

  const puzzleOrientation = useMemo(() => {
    const c = new Chess(currentPuzzle.fen);
    return c.turn();
  }, [currentPuzzle.fen]);

  const handleMove = async (from: Square, to: Square, promotion?: PieceType) => {
    if (status === 'solved' || survivalOver) return false;
    const expectedUci = currentPuzzle.solutionUci[stepIdx];
    const playedUci = `${from}${to}${promotion || ''}`;

    const chess = new Chess(fen);
    const legal = chess.move({ from, to, promotion: promotion || 'q' });
    if (!legal) return false;

    const isCorrect =
      playedUci === expectedUci ||
      (expectedUci.length === 4 && `${from}${to}` === expectedUci) ||
      chess.isCheckmate();

    if (isCorrect) {
      setFen(chess.fen());
      setLastMove({ from, to });
      const nextStep = stepIdx + 1;

      if (nextStep >= currentPuzzle.solutionUci.length || chess.isCheckmate()) {
        // Puzzle Solved!
        setStatus('solved');
        playChessSound('success', preferences.soundEnabled);
        const delta = Math.max(8, Math.round(24 - hintsUsed * 6));
        const ratingAfter = profile.puzzleRating + delta;
        const nextStreak = mode === 'survival' ? survivalStreak + 1 : survivalStreak;
        if (mode === 'survival') setSurvivalStreak(nextStreak);

        await onRecordPuzzleResult(
          {
            id: `pza-${Date.now()}`,
            puzzleId: currentPuzzle.id,
            theme: currentPuzzle.theme,
            solved: true,
            hintsUsed,
            ratingBefore: profile.puzzleRating,
            ratingAfter,
            timestamp: new Date().toISOString(),
          },
          currentPuzzle.xpReward,
          mode === 'survival' ? nextStreak : undefined
        );
      } else {
        // Play opponent automatic reply after brief beat
        playChessSound('move', preferences.soundEnabled);
        const replyUci = currentPuzzle.solutionUci[nextStep];
        const parsedReply = uciToMove(replyUci);
        if (parsedReply) {
          window.setTimeout(() => {
            const replyChess = new Chess(chess.fen());
            const replyMove = replyChess.move(parsedReply);
            if (replyMove) {
              setFen(replyChess.fen());
              setLastMove({ from: replyMove.from, to: replyMove.to });
              setStepIdx(nextStep + 1);
            }
          }, 320);
        } else {
          setStepIdx(nextStep);
        }
      }
      return true;
    } else {
      // Wrong move
      setStatus('wrong');
      playChessSound('error', preferences.soundEnabled);
      const ratingAfter = Math.max(400, profile.puzzleRating - 12);

      if (mode === 'survival') {
        const remaining = survivalLives - 1;
        setSurvivalLives(remaining);
        if (remaining <= 0) {
          setSurvivalOver(true);
        }
      }

      await onRecordPuzzleResult(
        {
          id: `pza-${Date.now()}`,
          puzzleId: currentPuzzle.id,
          theme: currentPuzzle.theme,
          solved: false,
          hintsUsed,
          ratingBefore: profile.puzzleRating,
          ratingAfter,
          timestamp: new Date().toISOString(),
        },
        0
      );
      return false;
    }
  };

  const totalSolved = puzzleAttempts.filter((a) => a.solved).length;
  const successRate =
    puzzleAttempts.length > 0 ? Math.round((totalSolved / puzzleAttempts.length) * 100) : 0;

  const hintHighlight = useMemo(() => {
    if (!showHint || !currentPuzzle.solutionUci[stepIdx]) return [];
    return [currentPuzzle.solutionUci[stepIdx].slice(0, 2)];
  }, [showHint, currentPuzzle, stepIdx]);

  return (
    <div className="space-y-5">
      {/* Header & Mode Switch */}
      <div className="card-premium flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <span className="badge-pill bg-gold-500/15 text-gold-400">
            <Puzzle className="h-3.5 w-3.5" />
            Verified Tactical & Endgame Arena
          </span>
          <h1 className="mt-1.5 font-display text-2xl font-bold">Chess Puzzle Arena</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-xl border border-slate-300 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-navy-800">
            <button
              type="button"
              onClick={() => {
                setMode('arena');
                setSurvivalOver(false);
                loadPuzzle(0);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                mode === 'arena' ? 'bg-gold-500 text-navy-950' : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              Adaptive Puzzles
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('survival');
                setSurvivalLives(3);
                setSurvivalStreak(0);
                setSurvivalOver(false);
                loadPuzzle(0);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                mode === 'survival' ? 'bg-rose-500 text-white' : 'text-slate-500 dark:text-slate-300'
              }`}
            >
              Survival Challenge (3 Lives)
            </button>
          </div>

          <div className="rounded-xl bg-slate-100 px-3.5 py-2 text-right dark:bg-navy-800">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Puzzle Rating</p>
            <p className="font-mono text-base font-bold text-gold-400">{profile.puzzleRating}</p>
          </div>
          <div className="rounded-xl bg-slate-100 px-3.5 py-2 text-right dark:bg-navy-800">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Success Rate</p>
            <p className="font-mono text-base font-bold text-emerald-400">{successRate}%</p>
          </div>
        </div>
      </div>

      {/* Theme Filter Chips (Arena Mode) */}
      {mode === 'arena' && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setThemeFilter('adaptive');
              setPuzzleIndex(0);
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              themeFilter === 'adaptive'
                ? 'bg-emerald-500 text-white'
                : 'bg-slate-200 text-slate-700 dark:bg-navy-800 dark:text-slate-300'
            }`}
          >
            <Sparkles className="mr-1 inline h-3.5 w-3.5" />
            Adaptive For My Level
          </button>
          {(Object.keys(PUZZLE_THEME_LABELS) as PuzzleTheme[]).map((theme) => (
            <button
              key={theme}
              type="button"
              onClick={() => {
                setThemeFilter(theme);
                setPuzzleIndex(0);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                themeFilter === theme
                  ? 'bg-gold-500 text-navy-950'
                  : 'bg-slate-200 text-slate-700 dark:bg-navy-800 dark:text-slate-300'
              }`}
            >
              {PUZZLE_THEME_LABELS[theme]}
            </button>
          ))}
        </div>
      )}

      {/* Survival Status Banner */}
      {mode === 'survival' && (
        <div className="card-elevated flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-sm font-bold text-gold-400">
              <Flame className="h-4 w-4" />
              Streak: {survivalStreak}
            </span>
            <span className="text-xs text-slate-400">Best Record: {profile.bestSurvivalStreak}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`h-5 w-5 ${
                  i < survivalLives ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Main Puzzle Board + Side Panel */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ChessBoard
            fen={fen}
            orientation={puzzleOrientation}
            boardTheme={preferences.boardTheme}
            lastMove={lastMove}
            highlightSquares={hintHighlight}
            interactive={status !== 'solved' && !survivalOver}
            onMove={handleMove}
          />
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="card-premium p-5">
            <div className="flex items-center justify-between">
              <span className="badge-pill bg-gold-500/15 text-gold-400">
                {PUZZLE_THEME_LABELS[currentPuzzle.theme]}
              </span>
              <span className="font-mono text-xs text-slate-400">
                Rating {currentPuzzle.rating} • +{currentPuzzle.xpReward} XP
              </span>
            </div>

            <h2 className="mt-2 font-display text-xl font-bold">{currentPuzzle.title}</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {puzzleOrientation === 'w' ? 'White' : 'Black'} to move and find the winning continuation!
            </p>

            {survivalOver ? (
              <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-center">
                <Shield className="mx-auto h-8 w-8 text-rose-400" />
                <p className="mt-2 text-base font-bold text-rose-300">Survival Run Complete!</p>
                <p className="mt-1 text-xs text-slate-300">
                  Final Streak: {survivalStreak} • Best Record: {Math.max(profile.bestSurvivalStreak, survivalStreak)}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSurvivalLives(3);
                    setSurvivalStreak(0);
                    setSurvivalOver(false);
                    loadPuzzle(0);
                  }}
                  className="btn-gold mt-3 text-xs"
                >
                  Start New Survival Run
                </button>
              </div>
            ) : (
              <>
                {status === 'solved' && (
                  <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/15 p-4 text-xs">
                    <div className="flex items-center gap-2 font-bold text-emerald-300">
                      <Trophy className="h-4 w-4" />
                      <span>Puzzle Solved! +{currentPuzzle.xpReward} XP</span>
                    </div>
                    <p className="mt-1.5 leading-relaxed text-emerald-100">{currentPuzzle.explanation}</p>
                    <button
                      type="button"
                      onClick={() => loadPuzzle(puzzleIndex + 1)}
                      className="btn-emerald mt-3 w-full py-2 text-xs"
                    >
                      <span>Next Puzzle</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {status === 'wrong' && (
                  <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3.5 text-xs text-rose-200">
                    Not the strongest move! Check Checks, Captures, and Threats, then try again or request a hint.
                  </div>
                )}

                {showHint && status !== 'solved' && (
                  <div className="mt-4 rounded-xl border border-gold-500/40 bg-gold-500/10 p-3.5 text-xs text-gold-200">
                    <span className="font-semibold">Hint: </span>
                    {currentPuzzle.hint}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={status === 'solved'}
                    onClick={() => {
                      setShowHint(true);
                      setHintsUsed((h) => h + 1);
                    }}
                    className="btn-gold py-2 text-xs"
                  >
                    <Lightbulb className="h-4 w-4" />
                    Hint
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFen(currentPuzzle.fen);
                      setStepIdx(0);
                      setStatus('playing');
                    }}
                    className="btn-secondary text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => loadPuzzle(puzzleIndex + 1)}
                    className="btn-secondary text-xs"
                  >
                    Skip / Next
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
