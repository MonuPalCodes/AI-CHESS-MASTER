import { Chess, Move, Square } from 'chess.js';
import type { PieceColor, PieceType } from '../types/chess';

export const PIECE_VALUES: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const PIECE_NAMES: Record<PieceType, string> = {
  p: 'Pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
  k: 'King',
};

export const CENTER_SQUARES = new Set(['d4', 'd5', 'e4', 'e5']);
export const EXTENDED_CENTER = new Set([
  'c3', 'd3', 'e3', 'f3',
  'c4', 'd4', 'e4', 'f4',
  'c5', 'd5', 'e5', 'f5',
  'c6', 'd6', 'e6', 'f6',
]);

export interface GameStatusInfo {
  isGameOver: boolean;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  isThreefoldRepetition: boolean;
  isInsufficientMaterial: boolean;
  winner: PieceColor | null;
  reason: string;
}

export function getGameStatus(chess: Chess): GameStatusInfo {
  const isCheck = chess.inCheck();
  const isCheckmate = chess.isCheckmate();
  const isStalemate = chess.isStalemate();
  const isThreefoldRepetition = chess.isThreefoldRepetition();
  const isInsufficientMaterial = chess.isInsufficientMaterial();
  const isDraw = chess.isDraw();
  const isGameOver = chess.isGameOver();

  let winner: PieceColor | null = null;
  let reason = 'Game in progress';

  if (isCheckmate) {
    winner = chess.turn() === 'w' ? 'b' : 'w';
    reason = `Checkmate! ${winner === 'w' ? 'White' : 'Black'} wins.`;
  } else if (isStalemate) {
    reason = 'Draw by Stalemate (no legal moves, not in check).';
  } else if (isThreefoldRepetition) {
    reason = 'Draw by Threefold Repetition.';
  } else if (isInsufficientMaterial) {
    reason = 'Draw by Insufficient Material.';
  } else if (isDraw) {
    reason = 'Draw (50-move rule or dead position).';
  } else if (isCheck) {
    reason = `${chess.turn() === 'w' ? 'White' : 'Black'} is in Check!`;
  }

  return {
    isGameOver,
    isCheck,
    isCheckmate,
    isStalemate,
    isDraw,
    isThreefoldRepetition,
    isInsufficientMaterial,
    winner,
    reason,
  };
}

export function getMaterialBalance(chess: Chess): { white: number; black: number; diff: number } {
  let white = 0;
  let black = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq) continue;
      const val = PIECE_VALUES[sq.type];
      if (sq.color === 'w') white += val;
      else black += val;
    }
  }
  return { white, black, diff: white - black };
}

export function isPromotionMove(chess: Chess, from: Square, to: Square): boolean {
  const piece = chess.get(from);
  if (!piece || piece.type !== 'p') return false;
  const targetRank = to[1];
  return (piece.color === 'w' && targetRank === '8') || (piece.color === 'b' && targetRank === '1');
}

export function uciToMove(uci: string): { from: Square; to: Square; promotion?: PieceType } | null {
  if (!uci || uci.length < 4) return null;
  const from = uci.slice(0, 2) as Square;
  const to = uci.slice(2, 4) as Square;
  const promotion = uci.length >= 5 ? (uci[4] as PieceType) : undefined;
  return { from, to, promotion };
}

export function moveToUci(move: Move): string {
  return `${move.from}${move.to}${move.promotion ?? ''}`;
}

export function uciToSan(fen: string, uci: string): string {
  try {
    const c = new Chess(fen);
    const parsed = uciToMove(uci);
    if (!parsed) return uci;
    const result = c.move(parsed);
    return result ? result.san : uci;
  } catch {
    return uci;
  }
}

export function getKingSquare(chess: Chess, color: PieceColor): Square | null {
  for (const row of chess.board()) {
    for (const sq of row) {
      if (sq && sq.type === 'k' && sq.color === color) {
        return sq.square;
      }
    }
  }
  return null;
}

export interface ThreatenedPiece {
  square: Square;
  type: PieceType;
  color: PieceColor;
  value: number;
  defended: boolean;
}

/**
 * Finds pieces belonging to `targetColor` that are currently attacked by the opponent.
 * Useful for AI Coach threat detection (e.g. hanging Queen, undefended pieces, forks).
 */
export function findAttackedPieces(fen: string, targetColor: PieceColor): ThreatenedPiece[] {
  const chess = new Chess(fen);
  const attackerColor: PieceColor = targetColor === 'w' ? 'b' : 'w';
  const threatened: ThreatenedPiece[] = [];

  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== targetColor || cell.type === 'k') continue;
      const isAttacked = chess.isAttacked(cell.square, attackerColor);
      if (isAttacked) {
        const defended = chess.isAttacked(cell.square, targetColor);
        threatened.push({
          square: cell.square,
          type: cell.type,
          color: cell.color,
          value: PIECE_VALUES[cell.type],
          defended,
        });
      }
    }
  }

  return threatened.sort((a, b) => b.value - a.value);
}

/**
 * Checks if a move creates an attack on 2+ valuable opponent pieces (or King + piece) — a Fork / Double Attack.
 */
export function detectForkTargets(fenAfter: string, moverColor: PieceColor): ThreatenedPiece[] {
  const opponentColor: PieceColor = moverColor === 'w' ? 'b' : 'w';
  const attacked = findAttackedPieces(fenAfter, opponentColor);
  return attacked.filter((p) => p.value >= 3 || !p.defended);
}

export function getCapturedPieces(chess: Chess): { w: PieceType[]; b: PieceType[] } {
  const starting: Record<PieceColor, Record<PieceType, number>> = {
    w: { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 },
    b: { p: 8, n: 2, b: 2, r: 2, q: 1, k: 1 },
  };
  const current: Record<PieceColor, Record<PieceType, number>> = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
  };

  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell) current[cell.color][cell.type]++;
    }
  }

  const order: PieceType[] = ['q', 'r', 'b', 'n', 'p'];
  const capturedByWhite: PieceType[] = [];
  const capturedByBlack: PieceType[] = [];

  for (const t of order) {
    const missingBlack = Math.max(0, starting.b[t] - current.b[t]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(t);
    const missingWhite = Math.max(0, starting.w[t] - current.w[t]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(t);
  }

  return { w: capturedByWhite, b: capturedByBlack };
}
