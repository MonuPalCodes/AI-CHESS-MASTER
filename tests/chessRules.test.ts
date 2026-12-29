import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import {
  detectForkTargets,
  findAttackedPieces,
  getGameStatus,
  getMaterialBalance,
  isPromotionMove,
} from '../src/chess/chessService';

describe('Chess Rules & Legality (chess.js authority)', () => {
  it('supports legal opening moves and rejects illegal moves', () => {
    const chess = new Chess();
    expect(chess.move({ from: 'e2', to: 'e4' })).toBeTruthy();
    expect(() => chess.move({ from: 'e7', to: 'e4' })).toThrow();
    expect(chess.move({ from: 'e7', to: 'e5' })).toBeTruthy();
    expect(chess.move({ from: 'g1', to: 'f3' })).toBeTruthy();
  });

  it('supports Kingside and Queenside Castling', () => {
    const kingside = new Chess('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4');
    const mvK = kingside.move({ from: 'e1', to: 'g1' });
    expect(mvK?.san).toBe('O-O');
    expect(kingside.get('f1')?.type).toBe('r');

    const queenside = new Chess('r3kbnr/pppqpppp/2n5/3p4/3P4/2N2Q2/PPP1PPPP/R3KBNR w KQkq - 4 5');
    const mvQ = queenside.move({ from: 'e1', to: 'c1' });
    expect(mvQ?.san).toBe('O-O-O');
    expect(queenside.get('d1')?.type).toBe('r');
  });

  it('supports En Passant capture', () => {
    const chess = new Chess('rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3');
    const ep = chess.move({ from: 'e5', to: 'd6' });
    expect(ep).toBeTruthy();
    expect(ep?.captured).toBe('p');
    expect(chess.get('d5')).toBeUndefined();
  });

  it('supports Pawn Promotion detection and execution', () => {
    const chess = new Chess('8/4P3/8/8/8/8/6k1/4K3 w - - 0 1');
    expect(isPromotionMove(chess, 'e7', 'e8')).toBe(true);
    const promo = chess.move({ from: 'e7', to: 'e8', promotion: 'q' });
    expect(promo?.promotion).toBe('q');
    expect(chess.get('e8')?.type).toBe('q');
  });

  it('detects Checkmate, Stalemate, and Insufficient Material Draw', () => {
    const mate = new Chess('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1');
    mate.move('Rd8');
    const mateStatus = getGameStatus(mate);
    expect(mateStatus.isCheckmate).toBe(true);
    expect(mateStatus.winner).toBe('w');

    const stalemate = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    // Move Queen to f6 -> stalemate? Check exact stalemate FEN:
    const realStalemate = new Chess('7k/5Q2/7K/8/8/8/8/8 b - - 0 1');
    const smStatus = getGameStatus(realStalemate);
    expect(smStatus.isStalemate).toBe(true);
    expect(smStatus.isDraw).toBe(true);

    const insuff = new Chess('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(getGameStatus(insuff).isInsufficientMaterial).toBe(true);
  });

  it('supports Undo cleanly', () => {
    const chess = new Chess();
    const startFen = chess.fen();
    chess.move('e4');
    chess.move('e5');
    chess.undo();
    chess.undo();
    expect(chess.fen()).toBe(startFen);
  });

  it('computes material balance, attacked pieces, and fork targets accurately', () => {
    const forkPos = new Chess('r3k3/ppp5/8/3N4/8/8/PPP5/4K3 w q - 0 1');
    forkPos.move('Nc7+');
    const targets = detectForkTargets(forkPos.fen(), 'w');
    expect(targets.some((t) => t.square === 'a8' && t.type === 'r')).toBe(true);

    const hanging = findAttackedPieces('4k3/8/8/3q4/8/8/8/3RK3 b - - 0 1', 'b');
    expect(hanging.some((p) => p.type === 'q' && !p.defended)).toBe(true);

    const mat = getMaterialBalance(new Chess());
    expect(mat.white).toBe(39);
    expect(mat.black).toBe(39);
    expect(mat.diff).toBe(0);
  });
});
