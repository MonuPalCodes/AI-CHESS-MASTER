import React, { useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  Sparkles,
} from 'lucide-react';
import type { MoveExplanation, SavedGame, UserPreferences } from '../types/chess';
import { ChessBoard } from '../components/ChessBoard';
import { EvalBar } from '../components/EvalBar';
import { MoveCoachPanel } from '../components/MoveCoachPanel';
import {
  analyzeMoveWithCoach,
  CLASSIFICATION_STYLES,
  computeAccuracyFromAcpl,
} from '../coach/coachEngine';
import { moveToUci } from '../chess/chessService';
import { evaluatePositionLocally } from '../engine/localEvaluator';

interface GameAnalysisPageProps {
  games: SavedGame[];
  preferences: UserPreferences;
  selectedGameId?: string | null;
  onSaveAnalyzedGame: (game: SavedGame) => Promise<void>;
}

export const GameAnalysisPage: React.FC<GameAnalysisPageProps> = ({
  games,
  preferences,
  selectedGameId,
  onSaveAnalyzedGame,
}) => {
  const [activeId, setActiveId] = useState<string>(selectedGameId || games[0]?.id || '');
  const [pgnInput, setPgnInput] = useState<string>('');
  const [pgnError, setPgnError] = useState<string | null>(null);
  const [analyzingPgn, setAnalyzingPgn] = useState(false);
  const [plyIndex, setPlyIndex] = useState<number>(0);

  React.useEffect(() => {
    if (selectedGameId) {
      setActiveId(selectedGameId);
      setPlyIndex(0);
    }
  }, [selectedGameId]);

  const activeGame = useMemo(
    () => games.find((g) => g.id === activeId) || games[0] || null,
    [games, activeId]
  );

  // Reconstruct positions for stepping through the game
  const timeline = useMemo(() => {
    if (!activeGame) return [{ fen: new Chess().fen(), lastMove: null, analysis: null as MoveExplanation | null }];
    const replay = new Chess();
    const steps: { fen: string; lastMove: { from: string; to: string } | null; analysis: MoveExplanation | null }[] = [
      { fen: replay.fen(), lastMove: null, analysis: null },
    ];
    try {
      const loader = new Chess();
      if (activeGame.pgn) {
        loader.loadPgn(activeGame.pgn);
        const verbose = loader.history({ verbose: true });
        verbose.forEach((mv, idx) => {
          replay.move(mv);
          const matched =
            activeGame.moveAnalyses.find(
              (a) => a.san === mv.san && a.moveNumber === Math.floor(idx / 2) + 1 && a.color === mv.color
            ) || null;
          steps.push({
            fen: replay.fen(),
            lastMove: { from: mv.from, to: mv.to },
            analysis: matched,
          });
        });
      }
    } catch {
      // Fallback to finalFen if custom start FEN
      steps.push({ fen: activeGame.finalFen, lastMove: null, analysis: activeGame.moveAnalyses[0] || null });
    }
    return steps;
  }, [activeGame]);

  const clampedPly = Math.max(0, Math.min(timeline.length - 1, plyIndex));
  const currentStep = timeline[clampedPly];

  const handleAnalyzePgn = async () => {
    setPgnError(null);
    if (!pgnInput.trim()) {
      setPgnError('Paste a valid PGN (for example: 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6) first.');
      return;
    }

    setAnalyzingPgn(true);
    try {
      const loader = new Chess();
      loader.loadPgn(pgnInput.trim());
      const verbose = loader.history({ verbose: true });
      if (verbose.length === 0) {
        setPgnError('No legal chess moves found in that PGN.');
        setAnalyzingPgn(false);
        return;
      }

      const replay = new Chess();
      const analyses: MoveExplanation[] = [];

      for (let i = 0; i < verbose.length; i++) {
        const mv = verbose[i];
        const fenBefore = replay.fen();
        const evalBefore = evaluatePositionLocally(fenBefore, 2, 18);
        replay.move(mv);
        const fenAfter = replay.fen();
        const evalAfter = evaluatePositionLocally(fenAfter, 2, 18);

        analyses.push(
          analyzeMoveWithCoach({
            fenBefore,
            fenAfter,
            playedUci: moveToUci(mv),
            playedSan: mv.san,
            moveNumber: Math.floor(i / 2) + 1,
            moverColor: mv.color,
            evalBefore,
            evalAfter,
            level: preferences.coachingLevel,
          })
        );
      }

      const whiteMoves = analyses.filter((a) => a.color === 'w');
      const acpl =
        whiteMoves.length > 0
          ? Math.round(whiteMoves.reduce((s, m) => s + m.centipawnLoss, 0) / whiteMoves.length)
          : 0;
      const accuracy = computeAccuracyFromAcpl(acpl);

      const newId = `pgn-${Date.now()}`;
      const newGame: SavedGame = {
        id: newId,
        date: new Date().toISOString(),
        mode: 'analyse_game',
        coachingMode: 'learn',
        playerColor: 'w',
        opponentStrength: 10,
        result: replay.isCheckmate() ? (replay.turn() === 'b' ? 'win' : 'loss') : 'draw',
        termination: 'Imported PGN Analysis',
        pgn: loader.pgn(),
        finalFen: replay.fen(),
        moveCount: verbose.length,
        accuracy,
        acpl,
        blunders: whiteMoves.filter((m) => m.classification === 'Blunder').length,
        mistakes: whiteMoves.filter((m) => m.classification === 'Mistake').length,
        inaccuracies: whiteMoves.filter((m) => m.classification === 'Inaccuracy').length,
        brilliantMoves: whiteMoves.filter((m) => m.classification === 'Brilliant').length,
        bestMoves: whiteMoves.filter((m) => m.classification === 'Best').length,
        moveAnalyses: analyses,
      };

      await onSaveAnalyzedGame(newGame);
      setActiveId(newId);
      setPlyIndex(1);
      setPgnInput('');
    } catch {
      setPgnError('Invalid PGN format. Please check the chess notation and try again.');
    } finally {
      setAnalyzingPgn(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="card-premium flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <span className="badge-pill bg-gold-500/15 text-gold-400">
            <FileSearch className="h-3.5 w-3.5" />
            Move-by-Move Post-Game Review
          </span>
          <h1 className="mt-1.5 font-display text-2xl font-bold">Game Analysis Studio</h1>
        </div>

        {games.length > 0 && (
          <select
            aria-label="Select Saved Game"
            value={activeGame?.id || ''}
            onChange={(e) => {
              setActiveId(e.target.value);
              setPlyIndex(0);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-navy-800"
          >
            {games.map((g) => (
              <option key={g.id} value={g.id}>
                {new Date(g.date).toLocaleDateString()} • {g.result.toUpperCase()} • {g.accuracy}% Acc ({g.moveCount} plies)
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Paste Custom PGN Analyzer */}
      <div className="card-premium p-5">
        <h2 className="text-sm font-bold">Analyze Any PGN Game</h2>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={pgnInput}
            onChange={(e) => setPgnInput(e.target.value)}
            placeholder="Paste PGN here, e.g. 1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O"
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-navy-800"
          />
          <button
            type="button"
            disabled={analyzingPgn}
            onClick={handleAnalyzePgn}
            className="btn-gold py-2 text-xs"
          >
            <Sparkles className="h-4 w-4" />
            {analyzingPgn ? 'Analyzing...' : 'Analyze PGN'}
          </button>
        </div>
        {pgnError && <p className="mt-2 text-xs text-rose-400">{pgnError}</p>}
      </div>

      {!activeGame ? (
        <div className="card-premium p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No saved games yet! Play a game in Play Chess (or paste a PGN above) to review every move with your AI Chess
          Coach.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <ChessBoard
              fen={currentStep.fen}
              orientation={activeGame.playerColor}
              boardTheme={preferences.boardTheme}
              lastMove={currentStep.lastMove}
              interactive={false}
              sizeClassName="w-full max-w-[480px]"
            />

            {/* Playback Controls */}
            <div className="flex items-center justify-center gap-2">
              <button type="button" onClick={() => setPlyIndex(0)} className="btn-secondary p-2" aria-label="Start">
                <ChevronFirst className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlyIndex((p) => Math.max(0, p - 1))}
                className="btn-secondary p-2"
                aria-label="Previous Move"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-3 font-mono text-xs text-slate-400">
                Move {clampedPly} / {timeline.length - 1}
              </span>
              <button
                type="button"
                onClick={() => setPlyIndex((p) => Math.min(timeline.length - 1, p + 1))}
                className="btn-secondary p-2"
                aria-label="Next Move"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPlyIndex(timeline.length - 1)}
                className="btn-secondary p-2"
                aria-label="End"
              >
                <ChevronLast className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-6">
            {/* Summary Strip */}
            <div className="grid grid-cols-4 gap-2">
              <div className="card-elevated p-3 text-center">
                <p className="text-[10px] uppercase text-slate-400">Accuracy</p>
                <p className="font-display text-lg font-bold text-emerald-400">{activeGame.accuracy}%</p>
              </div>
              <div className="card-elevated p-3 text-center">
                <p className="text-[10px] uppercase text-slate-400">ACPL</p>
                <p className="font-display text-lg font-bold text-gold-400">{activeGame.acpl}</p>
              </div>
              <div className="card-elevated p-3 text-center">
                <p className="text-[10px] uppercase text-slate-400">Mistakes</p>
                <p className="font-display text-lg font-bold text-orange-400">{activeGame.mistakes}</p>
              </div>
              <div className="card-elevated p-3 text-center">
                <p className="text-[10px] uppercase text-slate-400">Blunders</p>
                <p className="font-display text-lg font-bold text-rose-400">{activeGame.blunders}</p>
              </div>
            </div>

            <EvalBar
              cp={currentStep.analysis ? currentStep.analysis.evalAfterCp : 0}
              mate={null}
              compact
            />

            <MoveCoachPanel explanation={currentStep.analysis} />

            {/* Clickable Move List */}
            <div className="card-premium p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                Click Any Move to Inspect
              </h3>
              <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
                {timeline.slice(1).map((step, i) => {
                  const idx = i + 1;
                  const style = step.analysis ? CLASSIFICATION_STYLES[step.analysis.classification] : null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPlyIndex(idx)}
                      className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition ${
                        clampedPly === idx
                          ? 'border-gold-400 bg-gold-500/20 font-bold text-gold-300'
                          : 'border-slate-700/50 bg-navy-800/60 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {Math.floor(i / 2) + 1}.{i % 2 === 1 ? '..' : ''}{' '}
                      {step.analysis?.san || `Move ${idx}`}
                      {style && <span className={`ml-1 ${style.badgeText}`}>{style.symbol}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
