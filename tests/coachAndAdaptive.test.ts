import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { evaluatePositionLocally } from '../src/engine/localEvaluator';
import {
  analyzeMoveWithCoach,
  classifyMove,
  computeAccuracyFromAcpl,
  getContextualHint,
} from '../src/coach/coachEngine';
import {
  adaptProfileFromGame,
  createDefaultProfile,
  recordSpacedRepetitionResult,
} from '../src/learning/adaptiveEngine';
import {
  buildSkillRadarData,
  computePerformanceSummary,
  generateWeeklyImprovementReport,
} from '../src/analytics/analyticsService';
import { exportAllData, importAllData, saveProfile } from '../src/storage/db';
import type { SavedGame } from '../src/types/chess';

describe('Engine, AI Chess Coach, Adaptive Learning & Persistence', () => {
  it('evaluates a position locally and returns a legal best move', () => {
    const startFen = new Chess().fen();
    const ev = evaluatePositionLocally(startFen, 2, 10);
    expect(ev.bestMoveUci.length).toBeGreaterThanOrEqual(4);
    expect(ev.source).toBe('local-evaluator');
  });

  it('classifies moves consistently across all 7 categories', () => {
    expect(
      classifyMove({
        cpLoss: 5,
        isTopEngineMove: true,
        isCheckmate: false,
        isTacticalBrilliance: true,
        missedForcedMate: false,
        walkedIntoMate: false,
      })
    ).toBe('Brilliant');

    expect(
      classifyMove({
        cpLoss: 0,
        isTopEngineMove: true,
        isCheckmate: false,
        isTacticalBrilliance: false,
        missedForcedMate: false,
        walkedIntoMate: false,
      })
    ).toBe('Best');

    expect(
      classifyMove({
        cpLoss: 25,
        isTopEngineMove: false,
        isCheckmate: false,
        isTacticalBrilliance: false,
        missedForcedMate: false,
        walkedIntoMate: false,
      })
    ).toBe('Excellent');

    expect(
      classifyMove({
        cpLoss: 60,
        isTopEngineMove: false,
        isCheckmate: false,
        isTacticalBrilliance: false,
        missedForcedMate: false,
        walkedIntoMate: false,
      })
    ).toBe('Good');

    expect(
      classifyMove({
        cpLoss: 110,
        isTopEngineMove: false,
        isCheckmate: false,
        isTacticalBrilliance: false,
        missedForcedMate: false,
        walkedIntoMate: false,
      })
    ).toBe('Inaccuracy');

    expect(
      classifyMove({
        cpLoss: 200,
        isTopEngineMove: false,
        isCheckmate: false,
        isTacticalBrilliance: false,
        missedForcedMate: false,
        walkedIntoMate: false,
      })
    ).toBe('Mistake');

    expect(
      classifyMove({
        cpLoss: 450,
        isTopEngineMove: false,
        isCheckmate: false,
        isTacticalBrilliance: false,
        missedForcedMate: false,
        walkedIntoMate: false,
      })
    ).toBe('Blunder');
  });

  it('produces complete 7-part coaching explanations and detects Queen safety blunders', () => {
    const chess = new Chess('4k3/8/8/3r4/8/8/8/3QK3 w - - 0 1');
    const fenBefore = chess.fen();
    // Blunder: leave Queen exposed or walk into Rook capture? Move King e1-f1 leaving Queen d1 attacked by Rook d5!
    const played = chess.move('Kf1');
    const fenAfter = chess.fen();

    const explanation = analyzeMoveWithCoach({
      fenBefore,
      fenAfter,
      playedUci: `${played.from}${played.to}`,
      playedSan: played.san,
      moveNumber: 1,
      moverColor: 'w',
      evalBefore: { cp: 500, mate: null, bestMoveUci: 'd1d5', pv: ['d1d5'], depth: 8, source: 'local-evaluator' },
      evalAfter: { cp: -400, mate: null, bestMoveUci: 'd5d1', pv: ['d5d1'], depth: 8, source: 'local-evaluator' },
      level: 'beginner',
    });

    expect(explanation.classification).toBe('Blunder');
    expect(explanation.whatHappened).toBeTruthy();
    expect(explanation.verdict).toBeTruthy();
    expect(explanation.why).toContain('Queen');
    expect(explanation.threatCreated).toBeTruthy();
    expect(explanation.threatMissed).toContain('Queen');
    expect(explanation.betterAlternative).toContain('Qxd5');
    expect(explanation.lessonToLearn).toContain('Queen Safety');
    expect(explanation.detectedWeaknesses).toContain('queen_safety');
  });

  it('provides progressive 3-stage Socratic hints without spoiling stage 1', () => {
    const fen = new Chess().fen();
    const h1 = getContextualHint(fen, 'e2e4', 'beginner', 1);
    const h2 = getContextualHint(fen, 'e2e4', 'beginner', 2);
    const h3 = getContextualHint(fen, 'e2e4', 'beginner', 3);

    expect(h1.arrow).toBeUndefined();
    expect(h2.highlightSquare).toBe('e2');
    expect(h3.arrow).toEqual({ from: 'e2', to: 'e4', color: '#F5C451' });
  });

  it('adapts learning profile from game weaknesses and updates SM-2 spaced repetition', () => {
    const baseProfile = createDefaultProfile();
    const mockGame: SavedGame = {
      id: 'g-test',
      date: new Date().toISOString(),
      mode: 'learn_ai',
      coachingMode: 'learn',
      playerColor: 'w',
      opponentStrength: 4,
      result: 'loss',
      termination: 'Checkmate',
      pgn: '1. e4 e5',
      finalFen: new Chess().fen(),
      moveCount: 10,
      accuracy: 58,
      acpl: 120,
      blunders: 2,
      mistakes: 1,
      inaccuracies: 1,
      brilliantMoves: 0,
      bestMoves: 2,
      moveAnalyses: [
        {
          moveNumber: 4,
          san: 'Kf1',
          uci: 'e1f1',
          color: 'w',
          fenBefore: '',
          fenAfter: '',
          classification: 'Blunder',
          evalBeforeCp: 500,
          evalAfterCp: -400,
          centipawnLoss: 900,
          bestMoveUci: 'd1d5',
          bestMoveSan: 'Qxd5',
          whatHappened: '',
          verdict: '',
          why: '',
          threatCreated: '',
          threatMissed: '',
          betterAlternative: '',
          lessonToLearn: '',
          detectedWeaknesses: ['queen_safety'],
        },
      ],
    };

    const adapted = adaptProfileFromGame(baseProfile, mockGame);
    expect(adapted.weaknessCounts.queen_safety).toBe(1);
    expect(adapted.spacedRepetitionQueue.length).toBe(1);

    const itemId = adapted.spacedRepetitionQueue[0].id;
    const afterPass = recordSpacedRepetitionResult(adapted, itemId, true);
    expect(afterPass.spacedRepetitionQueue[0].repetitions).toBe(1);
    expect(afterPass.spacedRepetitionQueue[0].lastResult).toBe('pass');
  });

  it('computes real analytics, radar data, weekly report, and JSON backup round-trip', async () => {
    const profile = createDefaultProfile();
    profile.playerName = 'Test Champion';
    profile.xp = 320;
    await saveProfile(profile);

    const summary = computePerformanceSummary(profile, [], []);
    expect(summary.totalGames).toBe(0);
    expect(computeAccuracyFromAcpl(0)).toBe(100);
    expect(buildSkillRadarData(profile)).toHaveLength(6);

    const report = generateWeeklyImprovementReport(profile, [], []);
    expect(report.recommendations.length).toBeGreaterThan(0);

    const exported = await exportAllData();
    const restored = await importAllData(JSON.stringify(exported));
    expect(restored.ok).toBe(true);
    expect(restored.data?.profile.playerName).toBe('Test Champion');
    expect(restored.data?.profile.xp).toBe(320);
  });
});
