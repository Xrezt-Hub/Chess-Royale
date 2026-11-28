// ============================================================
// CHESS ROYALE — Chess Engine & AI Bot
// Built on chess.js with custom minimax AI
// ============================================================

import { Chess } from 'chess.js';

// ============================================================
// PIECE VALUES (centipawns)
// ============================================================
const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

// Piece-square tables for positional evaluation
const PST = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
};

const squareToIndex = (square) => {
  const file = square.charCodeAt(0) - 97;
  const rank = parseInt(square[1]) - 1;
  return (7 - rank) * 8 + file;
};

const evaluatePiece = (piece, square) => {
  if (!piece) return 0;
  const value = PIECE_VALUES[piece.type] || 0;
  const pst = PST[piece.type];
  const idx = piece.color === 'w' ? squareToIndex(square) : 63 - squareToIndex(square);
  const positional = pst ? pst[idx] : 0;
  return piece.color === 'w' ? value + positional : -(value + positional);
};

const evaluateBoard = (chess) => {
  if (chess.isCheckmate()) return chess.turn() === 'w' ? -99999 : 99999;
  if (chess.isDraw()) return 0;

  let score = 0;
  const board = chess.board();
  board.forEach((row, rankIdx) => {
    row.forEach((piece, fileIdx) => {
      if (piece) {
        const square = String.fromCharCode(97 + fileIdx) + (8 - rankIdx);
        score += evaluatePiece(piece, square);
      }
    });
  });
  return score;
};

// Alpha-beta minimax
const minimax = (chess, depth, alpha, beta, maximizing) => {
  if (depth === 0 || chess.isGameOver()) return evaluateBoard(chess);

  const moves = chess.moves();
  if (maximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const val = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      maxEval = Math.max(maxEval, val);
      alpha = Math.max(alpha, val);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const val = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      minEval = Math.min(minEval, val);
      beta = Math.min(beta, val);
      if (beta <= alpha) break;
    }
    return minEval;
  }
};

export const getBotMove = (fen, depth = 3) => {
  const chess = new Chess(fen);
  const moves = chess.moves();
  if (!moves.length) return null;

  let bestMove = null;
  let bestVal = chess.turn() === 'w' ? -Infinity : Infinity;
  const isMaximizing = chess.turn() === 'w';

  // Add randomness for lower depths
  const shuffled = [...moves].sort(() => Math.random() - 0.5);

  for (const move of shuffled) {
    chess.move(move);
    const val = minimax(chess, depth - 1, -Infinity, Infinity, !isMaximizing);
    chess.undo();

    if (isMaximizing ? val > bestVal : val < bestVal) {
      bestVal = val;
      bestMove = move;
    }
  }
  return bestMove;
};

// ============================================================
// POSITION ANALYSIS (for post-game review)
// ============================================================

export const analyzePosition = (fen) => {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  const score = evaluateBoard(chess);

  // Find top 3 moves
  const rankedMoves = moves.map(move => {
    chess.move(move);
    const val = evaluateBoard(chess);
    chess.undo();
    return { move: move.san, score: val };
  }).sort((a, b) => chess.turn() === 'w' ? b.score - a.score : a.score - b.score).slice(0, 3);

  return {
    score,
    turn: chess.turn(),
    isCheck: chess.isCheck(),
    isCheckmate: chess.isCheckmate(),
    isDraw: chess.isDraw(),
    isStalemate: chess.isStalemate(),
    legalMoves: moves.length,
    bestMoves: rankedMoves,
  };
};

export const getMoveQuality = (prevFen, movePlayed, depth = 3) => {
  const chess = new Chess(prevFen);
  const moves = chess.moves();
  const isWhite = chess.turn() === 'w';

  // Get eval before move
  const beforeEval = minimax(new Chess(prevFen), depth, -Infinity, Infinity, isWhite);

  // Get eval after move
  const after = new Chess(prevFen);
  after.move(movePlayed);
  const afterEval = minimax(after, depth, -Infinity, Infinity, !isWhite);

  // Best possible move
  let bestEval = isWhite ? -Infinity : Infinity;
  for (const m of moves) {
    const test = new Chess(prevFen);
    test.move(m);
    const val = minimax(test, depth - 1, -Infinity, Infinity, !isWhite);
    if (isWhite ? val > bestEval : val < bestEval) bestEval = val;
  }

  const lostAdvantage = isWhite ? bestEval - afterEval : afterEval - bestEval;

  if (lostAdvantage < 20) return { quality: 'best', label: 'Best!', color: '#00C853', symbol: '!!' };
  if (lostAdvantage < 60) return { quality: 'excellent', label: 'Excellent', color: '#4CAF7D', symbol: '!' };
  if (lostAdvantage < 150) return { quality: 'good', label: 'Good', color: '#8BC34A', symbol: '' };
  if (lostAdvantage < 300) return { quality: 'inaccuracy', label: 'Inaccuracy', color: '#FF9800', symbol: '?!' };
  if (lostAdvantage < 600) return { quality: 'mistake', label: 'Mistake', color: '#FF5722', symbol: '?' };
  return { quality: 'blunder', label: 'Blunder!', color: '#F44336', symbol: '??' };
};

// ============================================================
// GAME STATE HELPERS
// ============================================================

export const createNewGame = (fen) => new Chess(fen || undefined);

export const getLegalMoves = (fen, square) => {
  const chess = new Chess(fen);
  return chess.moves({ square, verbose: true }).map(m => m.to);
};

export const makeChessMove = (fen, from, to, promotion = 'q') => {
  const chess = new Chess(fen);
  const move = chess.move({ from, to, promotion });
  if (!move) return null;
  return {
    fen: chess.fen(),
    pgn: chess.pgn(),
    san: move.san,
    captured: move.captured,
    isCheck: chess.isCheck(),
    isCheckmate: chess.isCheckmate(),
    isDraw: chess.isDraw(),
    isStalemate: chess.isStalemate(),
    isGameOver: chess.isGameOver(),
    gameResult: chess.isCheckmate()
      ? (chess.turn() === 'w' ? 'black' : 'white')
      : chess.isDraw() ? 'draw' : null,
  };
};

export const parsePGN = (pgn) => {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const history = chess.history({ verbose: true });
  return history;
};

export const getFenAtMove = (pgn, moveIndex) => {
  const chess = new Chess();
  const moves = chess.history ? chess.history() : [];
  chess.loadPgn(pgn);
  const history = chess.history({ verbose: true });
  const game = new Chess();
  for (let i = 0; i <= moveIndex && i < history.length; i++) {
    game.move(history[i].san);
  }
  return game.fen();
};
