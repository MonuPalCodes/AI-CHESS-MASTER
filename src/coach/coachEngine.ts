import { Chess } from 'chess.js';
import type {
  CoachingLevel,
  EngineEvaluation,
  MoveClassification,
  MoveExplanation,
  PieceColor,
  WeaknessTag,
} from '../types/chess';
import {
  CENTER_SQUARES,
  PIECE_NAMES,
  PIECE_VALUES,
  detectForkTargets,
  findAttackedPieces,
  uciToMove,
  uciToSan,
} from '../chess/chessService';

export interface ClassificationStyle {
  badgeBg: string;
  badgeText: string;
  borderColor: string;
  symbol: string;
}

export const CLASSIFICATION_STYLES: Record<MoveClassification, ClassificationStyle> = {
  Brilliant: {
    badgeBg: 'bg-cyan-500/20',
    badgeText: 'text-cyan-300',
    borderColor: 'border-cyan-500/40',
    symbol: '!!',
  },
  Best: {
    badgeBg: 'bg-emerald-500/20',
    badgeText: 'text-emerald-300',
    borderColor: 'border-emerald-500/40',
    symbol: '★',
  },
  Excellent: {
    badgeBg: 'bg-emerald-500/15',
    badgeText: 'text-emerald-400',
    borderColor: 'border-emerald-500/30',
    symbol: '!',
  },
  Good: {
    badgeBg: 'bg-sky-500/15',
    badgeText: 'text-sky-300',
    borderColor: 'border-sky-500/30',
    symbol: '✓',
  },
  Inaccuracy: {
    badgeBg: 'bg-amber-500/20',
    badgeText: 'text-amber-300',
    borderColor: 'border-amber-500/40',
    symbol: '?!',
  },
  Mistake: {
    badgeBg: 'bg-orange-500/20',
    badgeText: 'text-orange-300',
    borderColor: 'border-orange-500/40',
    symbol: '?',
  },
  Blunder: {
    badgeBg: 'bg-rose-500/20',
    badgeText: 'text-rose-300',
    borderColor: 'border-rose-500/40',
    symbol: '??',
  },
};

/**
 * Classifies a chess move consistently using engine centipawn loss and tactical context.
 * Never classifies arbitrarily: thresholds are deterministic and transparent.
 */
export function classifyMove(params: {
  cpLoss: number;
  isTopEngineMove: boolean;
  isCheckmate: boolean;
  isTacticalBrilliance: boolean;
  missedForcedMate: boolean;
  walkedIntoMate: boolean;
}): MoveClassification {
  const { cpLoss, isTopEngineMove, isCheckmate, isTacticalBrilliance, missedForcedMate, walkedIntoMate } = params;

  if (isCheckmate) return 'Best';
  if (walkedIntoMate) return 'Blunder';
  if (missedForcedMate && cpLoss > 180) return 'Blunder';
  if (isTacticalBrilliance && cpLoss <= 20) return 'Brilliant';
  if (isTopEngineMove || cpLoss <= 15) return 'Best';
  if (cpLoss <= 35) return 'Excellent';
  if (cpLoss <= 75) return 'Good';
  if (cpLoss <= 140) return 'Inaccuracy';
  if (cpLoss <= 280) return 'Mistake';
  return 'Blunder';
}

/**
 * Converts average centipawn loss (ACPL) into a realistic 0–100 accuracy score.
 */
export function computeAccuracyFromAcpl(acpl: number): number {
  const clamped = Math.max(0, acpl);
  const acc = 103.1668 * Math.exp(-0.004354 * clamped) - 3.1668;
  return Math.max(0, Math.min(100, Math.round(acc)));
}

/**
 * Analyzes a played move and produces a complete 7-part personal coaching explanation
 * tailored to Beginner, Intermediate, or Advanced level.
 */
export function analyzeMoveWithCoach(params: {
  fenBefore: string;
  fenAfter: string;
  playedUci: string;
  playedSan: string;
  moveNumber: number;
  moverColor: PieceColor;
  evalBefore: EngineEvaluation;
  evalAfter: EngineEvaluation;
  level: CoachingLevel;
}): MoveExplanation {
  const { fenBefore, fenAfter, playedUci, playedSan, moveNumber, moverColor, evalBefore, evalAfter, level } = params;

  const chessBefore = new Chess(fenBefore);
  const chessAfter = new Chess(fenAfter);
  const parsed = uciToMove(playedUci);
  const movedPiece = parsed ? chessBefore.get(parsed.from) : null;
  const capturedPiece = parsed ? chessBefore.get(parsed.to) : null;

  const sign = moverColor === 'w' ? 1 : -1;
  const playerEvalBefore = evalBefore.cp * sign;
  const playerEvalAfter = evalAfter.cp * sign;
  const rawLoss = Math.max(0, playerEvalBefore - playerEvalAfter);

  const isTopEngineMove = Boolean(evalBefore.bestMoveUci && playedUci.startsWith(evalBefore.bestMoveUci.slice(0, 4)));
  const cpLoss = isTopEngineMove ? 0 : Math.round(rawLoss);

  const isCheckmate = chessAfter.isCheckmate();
  const isCheck = chessAfter.inCheck();
  const isCastle = playedSan === 'O-O' || playedSan === 'O-O-O';
  const isPromotion = Boolean(parsed?.promotion);

  const forkTargets = detectForkTargets(fenAfter, moverColor);
  const ownAttackedAfter = findAttackedPieces(fenAfter, moverColor);
  const undefendedOwn = ownAttackedAfter.filter((p) => !p.defended);
  const queenInDanger = ownAttackedAfter.find((p) => p.type === 'q');

  // Check if the move is a brilliant tactical blow (sacrifice or winning fork that is top engine move)
  const movedIntoAttack =
    parsed && movedPiece ? chessAfter.isAttacked(parsed.to, moverColor === 'w' ? 'b' : 'w') : false;
  const isTacticalBrilliance =
    isTopEngineMove &&
    ((movedIntoAttack && movedPiece && PIECE_VALUES[movedPiece.type] >= 3 && playerEvalAfter >= 150) ||
      (forkTargets.length >= 2 && playerEvalAfter >= 180));

  const missedForcedMate =
    evalBefore.mate !== null && evalBefore.mate * sign > 0 && (evalAfter.mate === null || evalAfter.mate * sign <= 0);
  const walkedIntoMate =
    evalAfter.mate !== null && evalAfter.mate * sign < 0 && (evalBefore.mate === null || evalBefore.mate * sign >= 0);

  const classification = classifyMove({
    cpLoss,
    isTopEngineMove,
    isCheckmate,
    isTacticalBrilliance,
    missedForcedMate,
    walkedIntoMate,
  });

  const pieceName = movedPiece ? PIECE_NAMES[movedPiece.type] : 'piece';
  const fromSq = parsed?.from ?? '';
  const toSq = parsed?.to ?? '';
  const bestMoveSan = evalBefore.bestMoveUci ? uciToSan(fenBefore, evalBefore.bestMoveUci) : playedSan;

  // 1. What happened?
  let whatHappened = `You moved your ${pieceName} from ${fromSq} to ${toSq} (${playedSan}).`;
  if (isCastle) {
    whatHappened =
      playedSan === 'O-O'
        ? 'You castled kingside (O-O), tucking your King safely behind pawns and activating your Rook.'
        : 'You castled queenside (O-O-O), moving your King to safety and bringing your Rook to the center.';
  } else if (isCheckmate) {
    whatHappened = `Checkmate! Your ${pieceName} moved to ${toSq} (${playedSan}) and trapped the opponent's King!`;
  } else if (isPromotion && parsed?.promotion) {
    whatHappened = `You promoted your Pawn on ${toSq} into a powerful ${PIECE_NAMES[parsed.promotion]}!`;
  } else if (capturedPiece) {
    whatHappened = `Your ${pieceName} captured the opponent's ${PIECE_NAMES[capturedPiece.type]} on ${toSq} (${playedSan}).`;
  } else if (isCheck) {
    whatHappened = `You moved your ${pieceName} to ${toSq} (${playedSan}), putting the opponent's King in check!`;
  }

  // 2. Was the move good or bad?
  const verdictMap: Record<MoveClassification, string> = {
    Brilliant: 'Brilliant move! You found a sharp tactical idea that punishes the opponent.',
    Best: 'Best move! You chose the strongest move in the position.',
    Excellent: 'Excellent move! Very strong and keeps your position in great shape.',
    Good: 'Good move. Solid and practical, keeping your game on track.',
    Inaccuracy: 'Small inaccuracy. Not terrible, but there was a noticeably stronger move.',
    Mistake: 'Mistake. This gives your opponent a real opportunity to take the upper hand.',
    Blunder: 'Blunder! This loses significant material or gives away a winning advantage.',
  };
  const verdict = verdictMap[classification];

  // Detect weaknesses for adaptive learning profile
  const detectedWeaknesses: WeaknessTag[] = [];
  if (classification === 'Mistake' || classification === 'Blunder') {
    if (queenInDanger) detectedWeaknesses.push('queen_safety');
    if (undefendedOwn.length > 0) detectedWeaknesses.push('hanging_pieces');
    if (walkedIntoMate) detectedWeaknesses.push('king_safety');
    if (moveNumber <= 8 && !isCastle) detectedWeaknesses.push('opening_development');
    if (missedForcedMate || cpLoss >= 250) detectedWeaknesses.push('missed_tactics');
    if (detectedWeaknesses.length === 0) detectedWeaknesses.push('blunder_prevention');
  }

  // 3. Why was it good or bad? (Tailored to Beginner / Intermediate / Advanced)
  const isCenterMove = CENTER_SQUARES.has(toSq);
  const isDeveloping = moveNumber <= 10 && movedPiece && (movedPiece.type === 'n' || movedPiece.type === 'b');
  let why = '';

  if (classification === 'Brilliant' || classification === 'Best' || classification === 'Excellent' || classification === 'Good') {
    if (level === 'beginner') {
      if (isCastle) {
        why = 'Great job! Castling hides your King in a safe castle and wakes up your Rook to join the fight.';
      } else if (isCenterMove && movedPiece?.type === 'p') {
        why = 'You moved your Pawn to the middle of the board. Great! Controlling the center gives all your pieces more room to move.';
      } else if (isDeveloping) {
        why = `Awesome! Bringing your ${pieceName} out early helps your team work together instead of sleeping on the back row.`;
      } else if (capturedPiece) {
        why = `Nice capture! Taking the opponent's ${PIECE_NAMES[capturedPiece.type]} makes your army stronger.`;
      } else if (isCheck) {
        why = 'Checking the enemy King forces them to defend right away and keeps you in charge!';
      } else {
        why = `Smart move! Your ${pieceName} is now on a safer, more active square where it helps your whole team.`;
      }
    } else if (level === 'intermediate') {
      if (isCastle) {
        why = 'Castling improves king safety, connects your rooks, and prepares central or flank play.';
      } else if (isCenterMove) {
        why = 'This move improves central control and opens development lines for your minor pieces.';
      } else if (forkTargets.length >= 2) {
        why = 'This creates a strong tactical double attack, forcing your opponent to concede material or positional concessions.';
      } else {
        why = `This maintains your evaluation (only ${cpLoss} cp difference from top engine choice) and keeps piece coordination healthy.`;
      }
    } else {
      const pvLine = evalAfter.pv.slice(0, 3).join(' ');
      why = `Engine evaluation stands at ${(evalAfter.cp / 100).toFixed(2)} (cp loss: ${cpLoss}). ${
        isCenterMove
          ? 'Reinforces central tension and piece mobility.'
          : 'Preserves dynamic balance and limits opponent counterplay.'
      }${pvLine ? ` Key continuation: ${pvLine}.` : ''}`;
    }
  } else {
    // Inaccuracy / Mistake / Blunder
    if (level === 'beginner') {
      if (queenInDanger) {
        why = `Uh oh! Your Queen on ${queenInDanger.square} is in danger of being captured. Remember, the Queen is your strongest piece (9 points)!`;
      } else if (undefendedOwn.length > 0) {
        const p = undefendedOwn[0];
        why = `Watch out! Your ${PIECE_NAMES[p.type]} on ${p.square} has no friend protecting it, so the opponent can take it for free.`;
      } else if (walkedIntoMate) {
        why = 'Be very careful! This opens the door for the opponent to checkmate your King.';
      } else {
        why = `This move lets the opponent get ahead. Before moving, always check if your pieces are safe and if a stronger move is waiting.`;
      }
    } else if (level === 'intermediate') {
      if (queenInDanger) {
        why = `Your Queen on ${queenInDanger.square} is exposed to attack, costing roughly ${(cpLoss / 100).toFixed(1)} pawns of advantage.`;
      } else if (undefendedOwn.length > 0) {
        const p = undefendedOwn[0];
        why = `This leaves your ${PIECE_NAMES[p.type]} on ${p.square} undefended (hanging), allowing a tactical capture.`;
      } else {
        why = `This concedes about ${(cpLoss / 100).toFixed(1)} pawns of evaluation by missing a more active tactical or positional continuation.`;
      }
    } else {
      why = `Evaluation dropped by ${(cpLoss / 100).toFixed(2)} pawns (from ${(evalBefore.cp / 100).toFixed(2)} to ${(evalAfter.cp / 100).toFixed(2)}). ${
        undefendedOwn.length > 0
          ? `Tactical vulnerability on ${undefendedOwn[0].square} (${PIECE_NAMES[undefendedOwn[0].type]}).`
          : `Allowed stronger opponent candidate moves starting with ${evalAfter.bestMoveUci || 'central counterplay'}.`
      }`;
    }
  }

  // 4. What threat did I create?
  let threatCreated = 'No immediate capture threat, focusing instead on positioning your pieces.';
  if (isCheckmate) {
    threatCreated = 'You delivered checkmate — the ultimate threat!';
  } else if (isCheck) {
    threatCreated = `Direct check to the opponent's King — they must respond immediately.`;
  } else if (forkTargets.length >= 2) {
    const names = forkTargets
      .slice(0, 2)
      .map((t) => `${PIECE_NAMES[t.type]} on ${t.square}`)
      .join(' and ');
    threatCreated = `Double attack! You are threatening both the ${names}.`;
  } else if (forkTargets.length === 1) {
    threatCreated = `You are attacking the opponent's ${PIECE_NAMES[forkTargets[0].type]} on ${forkTargets[0].square}.`;
  } else if (isCenterMove) {
    threatCreated = `You put pressure on the center from ${toSq}, restricting opponent squares.`;
  } else if (isCastle) {
    threatCreated = 'You activated your Rook toward the center files while securing your King.';
  }

  // 5. What threat did I miss?
  let threatMissed = 'No dangerous immediate threats missed on this turn.';
  if (walkedIntoMate) {
    threatMissed = 'You missed a forced checkmate threat against your own King!';
  } else if (queenInDanger && (classification === 'Mistake' || classification === 'Blunder')) {
    threatMissed = `Your Queen on ${queenInDanger.square} is under attack — move or protect her!`;
  } else if (undefendedOwn.length > 0 && (classification === 'Inaccuracy' || classification === 'Mistake' || classification === 'Blunder')) {
    const p = undefendedOwn[0];
    threatMissed = `Your ${PIECE_NAMES[p.type]} on ${p.square} is undefended and can be captured.`;
  } else if (missedForcedMate) {
    threatMissed = `You had a forced checkmate available with ${bestMoveSan}!`;
  } else if (classification === 'Mistake' || classification === 'Blunder') {
    threatMissed = `Your opponent can now seize the initiative with ${uciToSan(fenAfter, evalAfter.bestMoveUci)}.`;
  }

  // 6. What was the better alternative?
  let betterAlternative = `Your move (${playedSan}) was already the top choice!`;
  if (!isTopEngineMove && cpLoss > 15 && evalBefore.bestMoveUci) {
    betterAlternative = `${bestMoveSan} (${evalBefore.bestMoveUci}) was stronger — it would have saved about ${(cpLoss / 100).toFixed(1)} pawns of advantage.`;
  }

  // 7. What lesson should I learn?
  let lessonToLearn = 'Keep checking "Checks, Captures, and Threats" before every move!';
  if (queenInDanger && (classification === 'Mistake' || classification === 'Blunder')) {
    lessonToLearn = 'Queen Safety Rule: Before every move, ask "Can the opponent attack or trap my Queen?"';
  } else if (undefendedOwn.length > 0 && cpLoss > 75) {
    lessonToLearn = 'LPDO ("Loose Pieces Drop Off"): Keep every piece defended by a pawn or another piece.';
  } else if (isCastle) {
    lessonToLearn = 'King Safety Mastery: Early castling protects your King and brings your Rooks into the game.';
  } else if (isCenterMove) {
    lessonToLearn = 'Center Control: Whoever controls d4, d5, e4, and e5 enjoys faster attacks and safer defense.';
  } else if (isDeveloping) {
    lessonToLearn = 'Opening Principle: Develop Knights and Bishops before moving the same piece twice.';
  } else if (missedForcedMate) {
    lessonToLearn = 'Always look for Checks first — a forcing check often leads directly to checkmate.';
  }

  return {
    moveNumber,
    san: playedSan,
    uci: playedUci,
    color: moverColor,
    fenBefore,
    fenAfter,
    classification,
    evalBeforeCp: evalBefore.cp,
    evalAfterCp: evalAfter.cp,
    centipawnLoss: cpLoss,
    bestMoveUci: evalBefore.bestMoveUci || playedUci,
    bestMoveSan,
    whatHappened,
    verdict,
    why,
    threatCreated,
    threatMissed,
    betterAlternative,
    lessonToLearn,
    detectedWeaknesses,
  };
}

export interface ContextualHint {
  stage: 1 | 2 | 3;
  message: string;
  highlightSquare?: string;
  arrow?: { from: string; to: string; color: string };
}

/**
 * Generates Socratic progressive hints so the learner discovers the move themselves
 * instead of getting spoiled immediately.
 */
export function getContextualHint(
  fen: string,
  bestMoveUci: string,
  level: CoachingLevel,
  stage: 1 | 2 | 3
): ContextualHint {
  const chess = new Chess(fen);
  const parsed = uciToMove(bestMoveUci);
  if (!parsed) {
    return { stage, message: 'Look for a move that develops a piece or improves your King safety.' };
  }

  const piece = chess.get(parsed.from);
  const target = chess.get(parsed.to);
  const pieceName = piece ? PIECE_NAMES[piece.type] : 'piece';
  const san = uciToSan(fen, bestMoveUci);

  if (stage === 1) {
    if (san.includes('#')) {
      return {
        stage: 1,
        message: 'Look closely! You have a winning checkmate right now — which piece can deliver the final check?',
      };
    }
    if (san.includes('+')) {
      return {
        stage: 1,
        message: 'Think about forcing moves: can one of your pieces put the opponent King in check?',
      };
    }
    if (target) {
      return {
        stage: 1,
        message: `Spot the target! Is there an enemy ${PIECE_NAMES[target.type]} you can capture safely?`,
      };
    }
    if (CENTER_SQUARES.has(parsed.to)) {
      return {
        stage: 1,
        message:
          level === 'beginner'
            ? 'Ask yourself: which piece can step forward to help control the middle 4 squares of the board?'
            : 'Look for a candidate move that strengthens your central control and piece activity.',
      };
    }
    return {
      stage: 1,
      message: `Check your ${pieceName}s — one of them has a much better square waiting!`,
    };
  }

  if (stage === 2) {
    return {
      stage: 2,
      message: `Focus on your ${pieceName} on ${parsed.from}. Where is the strongest square it can move to?`,
      highlightSquare: parsed.from,
    };
  }

  return {
    stage: 3,
    message: `Recommended move: Play ${san} (move your ${pieceName} from ${parsed.from} to ${parsed.to}).`,
    highlightSquare: parsed.from,
    arrow: { from: parsed.from, to: parsed.to, color: '#F5C451' },
  };
}
