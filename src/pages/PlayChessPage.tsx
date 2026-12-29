import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import {
  AlertCircle,
  Brain,
  Flag,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type {
  BoardArrow,
  CoachingMode,
  EngineEvaluation,
  GameMode,
  MoveExplanation,
  PieceColor,
  PieceType,
  SavedGame,
  UserPreferences,
} from '../types/chess';
import { ChessBoard } from '../components/ChessBoard';
import { EvalBar } from '../components/EvalBar';
import { MoveCoachPanel } from '../components/MoveCoachPanel';
import { ChessPieceSvg } from '../components/ChessPieces';
import {
  getCapturedPieces,
  getGameStatus,
  getMaterialBalance,
  moveToUci,
  uciToMove,
} from '../chess/chessService';
import {
  ENGINE_PRESETS,
  stockfishEngine,
  type EngineStatus,
} from '../engine/stockfishEngine';
import {
  analyzeMoveWithCoach,
  CLASSIFICATION_STYLES,
  computeAccuracyFromAcpl,
  getContextualHint,
  type ContextualHint,
} from '../coach/coachEngine';
import { playChessSound } from '../utils/sound';

const PRACTICE_SETUPS: Record<string, { label: string; fen: string; desc: string }> = {
  standard: {
    label: 'Standard Game',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    desc: 'Full 32-piece chess game from the starting position.',
  },
  piece_pawn: {
    label: 'Pawn Practice',
    fen: '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1',
    desc: 'Master pawn races, diagonal captures, and promotions.',
  },
  piece_knight: {
    label: 'Knight Practice',
    fen: '4k3/1n4n1/pppppppp/8/8/PPPPPPPP/1N4N1/4K3 w - - 0 1',
    desc: 'Practice L-shaped jumps and Knight forks.',
  },
  piece_bishop: {
    label: 'Bishop Practice',
    fen: '4k3/2b2b2/pppppppp/8/8/PPPPPPPP/2B2B2/4K3 w - - 0 1',
    desc: 'Dominate long diagonals with the Bishop pair.',
  },
  piece_rook: {
    label: 'Rook Practice',
    fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1',
    desc: 'Control open files, castling, and back-rank pressure.',
  },
  piece_queen: {
    label: 'Queen Practice',
    fen: '3qk3/pppppppp/8/8/8/8/PPPPPPPP/3QK3 w - - 0 1',
    desc: 'Practice Queen safety and multi-directional attacks.',
  },
  opening_italian: {
    label: 'Italian Game Opening',
    fen: 'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    desc: 'Classic open game focusing on center control and rapid castling.',
  },
  opening_queens_gambit: {
    label: "Queen's Gambit Opening",
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2',
    desc: 'Fight for the center with d4 and c4.',
  },
  endgame_queen: {
    label: 'Endgame: King & Queen Mate',
    fen: '4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1',
    desc: 'Practice checkmating a lone King cleanly without stalemate.',
  },
  endgame_ladder: {
    label: 'Endgame: Two-Rook Ladder',
    fen: '4k3/8/8/8/8/8/8/R3K2R w - - 0 1',
    desc: 'Alternate Rooks to push the King to the edge and checkmate.',
  },
};

interface PlayChessPageProps {
  initialMode: GameMode;
  preferences: UserPreferences;
  engineStatus: EngineStatus;
  engineError: string | null;
  onRetryEngine: () => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onSaveGame: (game: SavedGame) => Promise<void>;
  onOpenAnalysis: (gameId: string) => void;
}

export const PlayChessPage: React.FC<PlayChessPageProps> = ({
  initialMode,
  preferences,
  engineStatus,
  engineError,
  onRetryEngine,
  onUpdatePreferences,
  onSaveGame,
  onOpenAnalysis,
}) => {
  const [gameMode, setGameMode] = useState<GameMode>(initialMode);
  const [coachingMode, setCoachingMode] = useState<CoachingMode>(preferences.defaultCoachingMode);
  const [setupKey, setSetupKey] = useState<string>('standard');
  const [playerColor, setPlayerColor] = useState<PieceColor>('w');
  const [orientation, setOrientation] = useState<PieceColor>('w');

  const chessRef = useRef<Chess>(new Chess());
  const [fen, setFen] = useState<string>(chessRef.current.fen());
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [moveAnalyses, setMoveAnalyses] = useState<MoveExplanation[]>([]);
  const [currentEval, setCurrentEval] = useState<EngineEvaluation>({
    cp: 15,
    mate: null,
    bestMoveUci: 'e2e4',
    pv: ['e2e4'],
    depth: 1,
    source: 'local-evaluator',
  });
  const [aiThinking, setAiThinking] = useState(false);
  const [analyzingMove, setAnalyzingMove] = useState(false);
  const [hint, setHint] = useState<ContextualHint | null>(null);
  const [hintStage, setHintStage] = useState<0 | 1 | 2 | 3>(0);
  const [gameSavedId, setGameSavedId] = useState<string | null>(null);

  const isFreePlay = gameMode === 'free_play';

  // Sync setup when initialMode changes
  useEffect(() => {
    setGameMode(initialMode);
    if (initialMode === 'practice_piece') {
      startNewGame('piece_knight', 'w', initialMode);
    } else if (initialMode === 'opening_practice') {
      startNewGame('opening_italian', 'w', initialMode);
    } else if (initialMode === 'endgame_practice') {
      startNewGame('endgame_queen', 'w', initialMode);
    } else {
      startNewGame('standard', 'w', initialMode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode]);

  const startNewGame = useCallback(
    (newSetupKey = setupKey, color: PieceColor = playerColor, mode: GameMode = gameMode) => {
      const setup = PRACTICE_SETUPS[newSetupKey] || PRACTICE_SETUPS.standard;
      const fresh = new Chess(setup.fen);
      chessRef.current = fresh;
      setSetupKey(newSetupKey);
      setPlayerColor(color);
      setOrientation(color);
      setGameMode(mode);
      setFen(fresh.fen());
      setLastMove(null);
      setMoveAnalyses([]);
      setHint(null);
      setHintStage(0);
      setGameSavedId(null);
      setCurrentEval({
        cp: 15,
        mate: null,
        bestMoveUci: '',
        pv: [],
        depth: 1,
        source: engineStatus === 'ready' ? 'stockfish-wasm' : 'local-evaluator',
      });
    },
    [setupKey, playerColor, gameMode, engineStatus]
  );

  // Trigger AI move when it's the AI's turn
  useEffect(() => {
    const chess = chessRef.current;
    if (isFreePlay || chess.isGameOver()) return;
    if (chess.turn() === playerColor) return;

    let cancelled = false;
    setAiThinking(true);

    (async () => {
      const fenBefore = chess.fen();
      const ev = await stockfishEngine.getBestMoveForStrength(fenBefore, preferences.engineStrength);
      if (cancelled) return;

      const parsed = uciToMove(ev.bestMoveUci);
      if (parsed) {
        const played = chess.move(parsed);
        if (played) {
          setFen(chess.fen());
          setLastMove({ from: played.from, to: played.to });
          setCurrentEval(ev);
          setHint(null);
          setHintStage(0);
          playChessSound(
            chess.inCheck() ? 'check' : played.captured ? 'capture' : 'move',
            preferences.soundEnabled
          );
        }
      }
      setAiThinking(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [fen, isFreePlay, playerColor, preferences.engineStrength, preferences.soundEnabled]);

  const status = useMemo(() => getGameStatus(new Chess(fen)), [fen]);
  const material = useMemo(() => getMaterialBalance(new Chess(fen)), [fen]);
  const captured = useMemo(() => getCapturedPieces(new Chess(fen)), [fen]);

  const handlePlayerMove = useCallback(
    async (from: Square, to: Square, promotion?: PieceType) => {
      const chess = chessRef.current;
      if (chess.isGameOver() || aiThinking) return false;
      if (!isFreePlay && chess.turn() !== playerColor) return false;

      const fenBefore = chess.fen();
      const moverColor = chess.turn();
      const moveNumber = Math.floor(chess.history().length / 2) + 1;

      let played;
      try {
        played = chess.move({ from, to, promotion: promotion || 'q' });
      } catch {
        return false;
      }
      if (!played) return false;

      const fenAfter = chess.fen();
      setFen(fenAfter);
      setLastMove({ from: played.from, to: played.to });
      setHint(null);
      setHintStage(0);

      if (chess.isGameOver()) {
        playChessSound('gameover', preferences.soundEnabled);
      } else if (chess.inCheck()) {
        playChessSound('check', preferences.soundEnabled);
      } else if (played.san === 'O-O' || played.san === 'O-O-O') {
        playChessSound('castle', preferences.soundEnabled);
      } else if (played.promotion) {
        playChessSound('promote', preferences.soundEnabled);
      } else if (played.captured) {
        playChessSound('capture', preferences.soundEnabled);
      } else {
        playChessSound('move', preferences.soundEnabled);
      }

      // Analyze the player's move using Stockfish / Coach
      setAnalyzingMove(true);
      try {
        const [evalBefore, evalAfter] = await Promise.all([
          stockfishEngine.evaluate(fenBefore, { depth: 8, movetimeMs: 250, skillLevel: 20 }),
          stockfishEngine.evaluate(fenAfter, { depth: 8, movetimeMs: 250, skillLevel: 20 }),
        ]);

        setCurrentEval(evalAfter);
        const explanation = analyzeMoveWithCoach({
          fenBefore,
          fenAfter,
          playedUci: moveToUci(played),
          playedSan: played.san,
          moveNumber,
          moverColor,
          evalBefore,
          evalAfter,
          level: preferences.coachingLevel,
        });
        setMoveAnalyses((prev) => [...prev, explanation]);
      } finally {
        setAnalyzingMove(false);
      }

      return true;
    },
    [aiThinking, isFreePlay, playerColor, preferences.coachingLevel, preferences.soundEnabled]
  );

  const handleUndo = () => {
    if (coachingMode === 'challenge' && !isFreePlay) return;
    const chess = chessRef.current;
    if (chess.history().length === 0 || aiThinking) return;
    if (!isFreePlay && chess.turn() === playerColor && chess.history().length >= 2) {
      chess.undo(); // AI move
      chess.undo(); // Player move
    } else {
      chess.undo();
    }
    setFen(chess.fen());
    setLastMove(null);
    setMoveAnalyses((prev) => prev.slice(0, -1));
    setHint(null);
    setHintStage(0);
  };

  const handleRequestHint = async () => {
    if (aiThinking || status.isGameOver) return;
    const nextStage = Math.min(3, hintStage + 1) as 1 | 2 | 3;
    const ev = await stockfishEngine.evaluate(fen, { depth: 10, movetimeMs: 350, skillLevel: 20 });
    setCurrentEval(ev);
    const contextual = getContextualHint(fen, ev.bestMoveUci, preferences.coachingLevel, nextStage);
    setHint(contextual);
    setHintStage(nextStage);
  };

  const handleFinishAndSave = async (resigned = false) => {
    const chess = chessRef.current;
    const playerMoves = moveAnalyses.filter((m) => m.color === playerColor);
    const acpl =
      playerMoves.length > 0
        ? Math.round(playerMoves.reduce((s, m) => s + m.centipawnLoss, 0) / playerMoves.length)
        : 0;
    const accuracy = playerMoves.length > 0 ? computeAccuracyFromAcpl(acpl) : 100;

    let result: SavedGame['result'] = 'draw';
    let termination = status.reason;
    if (resigned) {
      result = 'loss';
      termination = 'Player resigned';
    } else if (status.isCheckmate) {
      result = status.winner === playerColor ? 'win' : 'loss';
    } else if (status.isDraw) {
      result = 'draw';
    } else {
      result = currentEval.cp * (playerColor === 'w' ? 1 : -1) > 100 ? 'win' : 'draw';
      termination = 'Saved session for analysis';
    }

    const id = `game-${Date.now()}`;
    const saved: SavedGame = {
      id,
      date: new Date().toISOString(),
      mode: gameMode,
      coachingMode,
      playerColor,
      opponentStrength: preferences.engineStrength,
      result,
      termination,
      pgn: chess.pgn(),
      finalFen: chess.fen(),
      moveCount: chess.history().length,
      accuracy,
      acpl,
      blunders: playerMoves.filter((m) => m.classification === 'Blunder').length,
      mistakes: playerMoves.filter((m) => m.classification === 'Mistake').length,
      inaccuracies: playerMoves.filter((m) => m.classification === 'Inaccuracy').length,
      brilliantMoves: playerMoves.filter((m) => m.classification === 'Brilliant').length,
      bestMoves: playerMoves.filter((m) => m.classification === 'Best').length,
      moveAnalyses,
    };

    await onSaveGame(saved);
    setGameSavedId(id);
  };

  const latestExplanation = moveAnalyses.length > 0 ? moveAnalyses[moveAnalyses.length - 1] : null;
  const arrows: BoardArrow[] = useMemo(() => {
    const list: BoardArrow[] = [];
    if (hint?.arrow) list.push(hint.arrow);
    else if (
      coachingMode === 'learn' &&
      latestExplanation &&
      (latestExplanation.classification === 'Mistake' || latestExplanation.classification === 'Blunder') &&
      latestExplanation.bestMoveUci.length >= 4
    ) {
      list.push({
        from: latestExplanation.bestMoveUci.slice(0, 2),
        to: latestExplanation.bestMoveUci.slice(2, 4),
        color: '#10B981',
      });
    }
    return list;
  }, [hint, coachingMode, latestExplanation]);

  const highlightSquares = hint?.highlightSquare ? [hint.highlightSquare] : [];

  return (
    <div className="space-y-4">
      {/* Top Mode & Coaching Controls */}
      <div className="card-premium flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Game Mode"
            value={gameMode}
            onChange={(e) => {
              const m = e.target.value as GameMode;
              setGameMode(m);
              if (m === 'practice_piece') startNewGame('piece_knight', playerColor, m);
              else if (m === 'opening_practice') startNewGame('opening_italian', playerColor, m);
              else if (m === 'endgame_practice') startNewGame('endgame_queen', playerColor, m);
              else startNewGame('standard', playerColor, m);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-navy-800"
          >
            <option value="learn_ai">Learn with AI</option>
            <option value="play_ai">Play against AI</option>
            <option value="practice_piece">Practice a Specific Piece</option>
            <option value="opening_practice">Opening Practice</option>
            <option value="endgame_practice">Endgame Practice</option>
            <option value="free_play">Free Play (2-Player Local)</option>
          </select>

          <select
            aria-label="Board Setup"
            value={setupKey}
            onChange={(e) => startNewGame(e.target.value, playerColor, gameMode)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-navy-800"
          >
            {Object.entries(PRACTICE_SETUPS).map(([key, item]) => (
              <option key={key} value={key}>
                {item.label}
              </option>
            ))}
          </select>

          {/* Coaching Mode Switcher */}
          <div className="flex rounded-xl border border-slate-300 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-navy-800">
            {(
              [
                { id: 'guide', label: 'A. Guide Me' },
                { id: 'learn', label: 'B. Learn Mode' },
                { id: 'challenge', label: 'C. Challenge' },
              ] as { id: CoachingMode; label: string }[]
            ).map((cm) => (
              <button
                key={cm.id}
                type="button"
                onClick={() => setCoachingMode(cm.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  coachingMode === cm.id
                    ? 'bg-gold-500 text-navy-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {cm.label}
              </button>
            ))}
          </div>
        </div>

        {/* Engine Strength Preset */}
        {!isFreePlay && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">AI Strength:</span>
            <select
              aria-label="AI Strength"
              value={preferences.engineStrength}
              onChange={(e) => onUpdatePreferences({ engineStrength: Number(e.target.value) })}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-navy-800"
            >
              {ENGINE_PRESETS.map((p) => (
                <option key={p.id} value={p.skillLevel + 1}>
                  {p.label} ({p.approxElo})
                </option>
              ))}
              <option value={preferences.engineStrength}>Custom Level {preferences.engineStrength}/20</option>
            </select>
          </div>
        )}
      </div>

      {/* Engine Status Error Banner with Retry */}
      {engineStatus === 'error' && engineError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{engineError}</span>
          </div>
          <button type="button" onClick={onRetryEngine} className="btn-secondary py-1 text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Stockfish
          </button>
        </div>
      )}

      {/* Main Play Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left/Center: Chessboard & Action Bar */}
        <div className="space-y-3 lg:col-span-7">
          {/* Status Banner */}
          <div className="card-elevated flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  status.isGameOver
                    ? 'bg-gold-400'
                    : aiThinking
                      ? 'animate-ping bg-emerald-400'
                      : 'bg-emerald-500'
                }`}
              />
              <span className="text-sm font-semibold">
                {status.isGameOver
                  ? status.reason
                  : aiThinking
                    ? 'AI Engine is thinking...'
                    : `${chessRef.current.turn() === 'w' ? 'White' : 'Black'} to move${status.isCheck ? ' (CHECK!)' : ''}`}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Material: {material.diff > 0 ? `+${material.diff} White` : material.diff < 0 ? `+${Math.abs(material.diff)} Black` : 'Even'}</span>
            </div>
          </div>

          {/* Captured Pieces Top */}
          <div className="flex min-h-[26px] items-center gap-1 px-1">
            {(orientation === 'w' ? captured.b : captured.w).map((p, i) => (
              <div key={`top-${p}-${i}`} className="h-5 w-5">
                <ChessPieceSvg color={orientation === 'w' ? 'w' : 'b'} type={p} />
              </div>
            ))}
          </div>

          <ChessBoard
            fen={fen}
            orientation={orientation}
            boardTheme={preferences.boardTheme}
            showCoordinates={preferences.showCoordinates}
            showLegalMoves={preferences.showLegalMoves}
            lastMove={lastMove}
            highlightSquares={highlightSquares}
            arrows={arrows}
            allowedColor={isFreePlay ? 'both' : playerColor}
            interactive={!status.isGameOver && !aiThinking}
            onMove={handlePlayerMove}
          />

          {/* Captured Pieces Bottom */}
          <div className="flex min-h-[26px] items-center gap-1 px-1">
            {(orientation === 'w' ? captured.w : captured.b).map((p, i) => (
              <div key={`bot-${p}-${i}`} className="h-5 w-5">
                <ChessPieceSvg color={orientation === 'w' ? 'b' : 'w'} type={p} />
              </div>
            ))}
          </div>

          {/* Board Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {(coachingMode === 'guide' || coachingMode === 'learn') && (
              <button type="button" onClick={handleRequestHint} className="btn-gold py-2 text-xs">
                <Lightbulb className="h-4 w-4" />
                <span>{hintStage === 0 ? 'Ask Coach Hint' : hintStage === 1 ? 'Show Piece' : 'Reveal Move'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleUndo}
              disabled={(coachingMode === 'challenge' && !isFreePlay) || chessRef.current.history().length === 0}
              className="btn-secondary text-xs disabled:opacity-40"
              title={coachingMode === 'challenge' ? 'Undo disabled in Challenge Mode' : 'Undo last move'}
            >
              <Undo2 className="h-4 w-4" />
              <span>Undo</span>
            </button>

            <button
              type="button"
              onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}
              className="btn-secondary text-xs"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Flip Board</span>
            </button>

            <button type="button" onClick={() => startNewGame()} className="btn-secondary text-xs">
              <RotateCcw className="h-4 w-4" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={() => handleFinishAndSave(false)}
              disabled={chessRef.current.history().length === 0 || Boolean(gameSavedId)}
              className="btn-emerald py-2 text-xs"
            >
              <Save className="h-4 w-4" />
              <span>{gameSavedId ? 'Saved!' : 'Save & Score Game'}</span>
            </button>

            {!status.isGameOver && !isFreePlay && (
              <button
                type="button"
                onClick={() => handleFinishAndSave(true)}
                className="btn-secondary border-rose-500/30 text-xs text-rose-400 hover:bg-rose-500/10"
              >
                <Flag className="h-3.5 w-3.5" />
                <span>Resign</span>
              </button>
            )}
          </div>

          {gameSavedId && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs">
              <span className="font-semibold text-emerald-300">
                Game saved to your local history and adaptive learning profile updated!
              </span>
              <button
                type="button"
                onClick={() => onOpenAnalysis(gameSavedId)}
                className="btn-emerald py-1.5 text-xs"
              >
                Open Full Analysis
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Eval Bar, Hint, AI Coach Panel, Move History */}
        <div className="space-y-4 lg:col-span-5">
          <EvalBar cp={currentEval.cp} mate={currentEval.mate} source={currentEval.source} />

          {/* Socratic Contextual Hint Box */}
          {hint && (
            <div className="rounded-2xl border border-gold-500/40 bg-gold-500/10 p-4 text-xs">
              <div className="flex items-center gap-2 font-semibold text-gold-400">
                <Lightbulb className="h-4 w-4" />
                <span>Coach Hint (Stage {hint.stage}/3)</span>
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-800 dark:text-gold-100">{hint.message}</p>
            </div>
          )}

          {/* AI Coach Live Panel */}
          {coachingMode === 'challenge' && !status.isGameOver ? (
            <div className="card-premium p-4">
              <div className="flex items-center gap-2 text-gold-400">
                <Brain className="h-4 w-4" />
                <span className="text-sm font-semibold">Challenge Mode Active</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Play independently without live move spoilers! When you finish or click "Save & Score Game", your full
                move-by-move AI Coach breakdown will unlock in Game Analysis.
              </p>
            </div>
          ) : (
            <MoveCoachPanel explanation={latestExplanation} analyzing={analyzingMove} />
          )}

          {/* Move History Table */}
          <div className="card-premium p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Sparkles className="h-3.5 w-3.5 text-gold-400" />
                Move History ({chessRef.current.history().length} plies)
              </h3>
            </div>
            {chessRef.current.history().length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No moves played yet.</p>
            ) : (
              <div className="max-h-48 overflow-y-auto pr-1">
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {chessRef.current.history().map((san, idx) => {
                    const analysis = moveAnalyses.find(
                      (m) => m.san === san && m.moveNumber === Math.floor(idx / 2) + 1
                    );
                    const clsStyle = analysis ? CLASSIFICATION_STYLES[analysis.classification] : null;
                    return (
                      <div
                        key={`${idx}-${san}`}
                        className="flex items-center justify-between rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono dark:bg-navy-800/80"
                      >
                        <span>
                          <span className="mr-1.5 text-slate-400">{Math.floor(idx / 2) + 1}.</span>
                          <span className="font-semibold">{san}</span>
                        </span>
                        {clsStyle && (
                          <span className={`text-[10px] font-bold ${clsStyle.badgeText}`}>{clsStyle.symbol}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
