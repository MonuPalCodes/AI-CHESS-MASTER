import { Chess, Move } from 'chess.js';
import type { EngineEvaluation, PieceType } from '../types/chess';
import { moveToUci } from '../chess/chessService';

const PIECE_CP: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (rank 8 at index 0, rank 1 at index 7)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 22, 22, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 5, 5, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

function getPstBonus(type: PieceType, row: number, col: number, isWhite: boolean): number {
  const r = isWhite ? row : 7 - row;
  switch (type) {
    case 'p':
      return PAWN_PST[r][col];
    case 'n':
      return KNIGHT_PST[r][col];
    case 'b':
      return BISHOP_PST[r][col];
    case 'r':
      return ROOK_PST[r][col];
    case 'q':
      return QUEEN_PST[r][col];
    case 'k':
      return KING_PST[r][col];
  }
}

/** Static evaluation in centipawns from White's perspective */
export function evaluateBoardStatic(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -9999 : 9999;
  }
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const base = PIECE_CP[piece.type];
      const pst = getPstBonus(piece.type, r, c, piece.color === 'w');
      score += piece.color === 'w' ? base + pst : -(base + pst);
    }
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => {
    const scoreA = (a.captured ? 10 * PIECE_CP[a.captured] - PIECE_CP[a.piece] : 0) + (a.promotion ? 800 : 0);
    const scoreB = (b.captured ? 10 * PIECE_CP[b.captured] - PIECE_CP[b.piece] : 0) + (b.promotion ? 800 : 0);
    return scoreB - scoreA;
  });
}

function alphaBeta(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoardStatic(chess);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));

  if (maximizingWhite) {
    let best = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const val = alphaBeta(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      chess.move(move);
      const val = alphaBeta(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

/**
 * Local TypeScript alpha-beta chess evaluator.
 * Used as an offline fallback if Stockfish WASM cannot load, and for fast deterministic unit tests.
 */
export function evaluatePositionLocally(fen: string, depth = 2, strength = 10): EngineEvaluation {
  const chess = new Chess(fen);
  const moves = orderMoves(chess.moves({ verbose: true }));
  if (moves.length === 0) {
    const staticCp = evaluateBoardStatic(chess);
    return {
      cp: staticCp,
      mate: chess.isCheckmate() ? 0 : null,
      bestMoveUci: '',
      pv: [],
      depth,
      source: 'local-evaluator',
    };
  }

  const isWhiteTurn = chess.turn() === 'w';
  const scored: { move: Move; score: number }[] = [];

  for (const move of moves) {
    chess.move(move);
    const score = alphaBeta(chess, Math.max(1, depth - 1), -Infinity, Infinity, !isWhiteTurn);
    chess.undo();
    scored.push({ move, score });
  }

  scored.sort((a, b) => (isWhiteTurn ? b.score - a.score : a.score - b.score));

  // For beginner strength levels (1-5), occasionally pick among top 3 moves so beginners have a fair game
  let chosen = scored[0];
  if (strength <= 3 && scored.length > 2) {
    const pool = scored.slice(0, Math.min(4, scored.length));
    chosen = pool[Math.floor(Math.random() * pool.length)];
  } else if (strength <= 6 && scored.length > 1) {
    const pool = scored.slice(0, Math.min(2, scored.length));
    chosen = pool[Math.floor(Math.random() * pool.length)];
  }

  const bestScore = scored[0].score;
  const mate = Math.abs(bestScore) >= 9000 ? (bestScore > 0 ? 1 : -1) : null;
  const uci = moveToUci(chosen.move);

  return {
    cp: Math.max(-1500, Math.min(1500, Math.round(bestScore))),
    mate,
    bestMoveUci: uci,
    pv: [uci],
    depth,
    source: 'local-evaluator',
  };
}
