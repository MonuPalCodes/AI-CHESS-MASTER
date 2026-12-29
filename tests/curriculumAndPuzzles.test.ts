import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { LESSONS } from '../src/learning/curriculum';
import { PUZZLE_BANK } from '../src/puzzles/puzzleBank';
import { uciToMove } from '../src/chess/chessService';

describe('Academy Curriculum & Puzzle Bank Integrity (Zero Invalid Positions)', () => {
  it('covers all 7 progressive learning phases with valid FENs and legal exercise moves', () => {
    const phases = new Set(LESSONS.map((l) => l.phase));
    expect(phases.size).toBe(7);

    for (const lesson of LESSONS) {
      // Demo FEN must parse cleanly
      expect(() => new Chess(lesson.demoFen)).not.toThrow();

      // Exercise FEN must parse cleanly and every validMoveUci must be legal
      for (const uci of lesson.exercise.validMovesUci) {
        const chess = new Chess(lesson.exercise.fen);
        const parsed = uciToMove(uci);
        expect(parsed, `Lesson ${lesson.id} UCI ${uci}`).not.toBeNull();
        const result = chess.move(parsed!);
        expect(result, `Lesson ${lesson.id} move ${uci} must be legal`).toBeTruthy();
      }

      // Quiz must have valid correctIndex
      expect(lesson.quiz.correctIndex).toBeGreaterThanOrEqual(0);
      expect(lesson.quiz.correctIndex).toBeLessThan(lesson.quiz.options.length);
    }
  });

  it('covers all 10 puzzle themes and every puzzle solution sequence is 100% legal', () => {
    const themes = new Set(PUZZLE_BANK.map((p) => p.theme));
    expect(themes.size).toBe(10);

    for (const puzzle of PUZZLE_BANK) {
      const chess = new Chess(puzzle.fen);
      expect(puzzle.solutionUci.length, `Puzzle ${puzzle.id} must have >=1 move`).toBeGreaterThan(0);

      for (const uci of puzzle.solutionUci) {
        const parsed = uciToMove(uci);
        expect(parsed, `Puzzle ${puzzle.id} invalid UCI ${uci}`).not.toBeNull();
        const move = chess.move(parsed!);
        expect(move, `Puzzle ${puzzle.id} illegal move ${uci} on ${chess.fen()}`).toBeTruthy();
      }

      // Mate in 1/2/3 puzzles (except multi-threat) should end in checkmate if tagged mate_in_1 or mate_in_3
      if (puzzle.theme === 'mate_in_1' || puzzle.theme === 'mate_in_3') {
        expect(chess.isCheckmate(), `Puzzle ${puzzle.id} should end in checkmate`).toBe(true);
      }
    }
  });
});
