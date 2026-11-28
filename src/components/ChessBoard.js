// ============================================================
// CHESS ROYALE — Interactive Chess Board Component
// ============================================================

import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View, TouchableOpacity, Text, StyleSheet, Dimensions, Animated, Platform,
} from 'react-native';
import { Chess } from 'chess.js';
import * as Haptics from 'expo-haptics';
import { getLegalMoves, makeChessMove } from '../services/chessEngine';
import { COLORS } from '../constants';
import { useApp } from '../store/AppStore';

const { width } = Dimensions.get('window');
const BOARD_SIZE = width - 32;
const SQUARE_SIZE = BOARD_SIZE / 8;

const UNICODE_PIECES = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};

const PIECE_SIZES = {
  K: 36, Q: 34, R: 30, B: 30, N: 30, P: 26,
};

const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

export default function ChessBoard({
  fen,
  onMove,
  playerColor = 'white',
  disabled = false,
  lastMove = null,
  boardTheme = { light: COLORS.boardLight, dark: COLORS.boardDark },
  showCoordinates = true,
  flipped = false,
  checkSquare = null,
}) {
  const { state } = useApp();
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [animatingPiece, setAnimatingPiece] = useState(null);
  const [promotionModal, setPromotionModal] = useState(null);
  const chess = new Chess(fen);

  const displayFiles = flipped ? [...files].reverse() : files;
  const displayRanks = flipped ? [...ranks].reverse() : ranks;

  const handleSquarePress = useCallback((square) => {
    if (disabled) return;

    const piece = chess.get(square);

    if (selectedSquare === square) {
      setSelectedSquare(null);
      setLegalMoves([]);
      return;
    }

    if (selectedSquare && legalMoves.includes(square)) {
      // Check promotion
      const piece = chess.get(selectedSquare);
      const isPromotion = piece?.type === 'p' &&
        ((playerColor === 'white' && square[1] === '8') ||
         (playerColor === 'black' && square[1] === '1'));

      if (isPromotion) {
        setPromotionModal({ from: selectedSquare, to: square });
        return;
      }
      executeMove(selectedSquare, square);
      return;
    }

    if (piece && piece.color === (playerColor === 'white' ? 'w' : 'b') && chess.turn() === (playerColor === 'white' ? 'w' : 'b')) {
      setSelectedSquare(square);
      const moves = getLegalMoves(fen, square);
      setLegalMoves(moves);
      if (state.settings?.vibrationEnabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  }, [selectedSquare, legalMoves, fen, playerColor, disabled]);

  const executeMove = useCallback((from, to, promotion = 'q') => {
    const result = makeChessMove(fen, from, to, promotion);
    if (result) {
      setSelectedSquare(null);
      setLegalMoves([]);
      setPromotionModal(null);
      if (state.settings?.vibrationEnabled) {
        Haptics.impactAsync(result.isCheck ? Haptics.ImpactFeedbackStyle.Heavy : Haptics.ImpactFeedbackStyle.Medium);
      }
      onMove?.(result, { from, to, promotion });
    }
  }, [fen, onMove, state.settings]);

  const getPieceAt = (square) => {
    const piece = chess.get(square);
    if (!piece) return null;
    return UNICODE_PIECES[piece.color.toUpperCase() + piece.type.toUpperCase()];
  };

  const getPieceSizeAt = (square) => {
    const piece = chess.get(square);
    if (!piece) return 28;
    return PIECE_SIZES[piece.type.toUpperCase()] || 28;
  };

  const getSquareColor = (file, rank) => {
    const fileIdx = files.indexOf(file);
    const rankIdx = parseInt(rank) - 1;
    return (fileIdx + rankIdx) % 2 === 0 ? boardTheme.dark : boardTheme.light;
  };

  const isLightSquare = (file, rank) => {
    const fileIdx = files.indexOf(file);
    const rankIdx = parseInt(rank) - 1;
    return (fileIdx + rankIdx) % 2 !== 0;
  };

  const renderSquare = (file, rank) => {
    const square = `${file}${rank}`;
    const piece = getPieceAt(square);
    const pieceSize = getPieceSizeAt(square);
    const isSelected = selectedSquare === square;
    const isLegal = legalMoves.includes(square);
    const isLastMove = lastMove && (lastMove.from === square || lastMove.to === square);
    const isCheck = checkSquare === square;
    const squareColor = getSquareColor(file, rank);
    const isLight = isLightSquare(file, rank);

    return (
      <TouchableOpacity
        key={square}
        style={[
          styles.square,
          { backgroundColor: squareColor, width: SQUARE_SIZE, height: SQUARE_SIZE },
          isSelected && { backgroundColor: COLORS.boardSelected },
          isLastMove && { backgroundColor: isLight ? 'rgba(205,210,106,0.6)' : 'rgba(165,170,66,0.7)' },
          isCheck && { backgroundColor: COLORS.boardCheck },
        ]}
        onPress={() => handleSquarePress(square)}
        activeOpacity={0.9}
      >
        {/* Legal move indicator */}
        {isLegal && (
          <View style={piece ? styles.captureIndicator : styles.moveIndicator} />
        )}

        {/* Piece */}
        {piece && (
          <Text style={[
            styles.piece,
            { fontSize: pieceSize },
            chess.get(square)?.color === 'w' ? styles.whitePiece : styles.blackPiece,
          ]}>
            {piece}
          </Text>
        )}

        {/* Coordinates */}
        {showCoordinates && rank === (flipped ? '8' : '1') && (
          <Text style={[styles.coordFile, { color: isLight ? boardTheme.dark : boardTheme.light }]}>
            {file}
          </Text>
        )}
        {showCoordinates && file === (flipped ? 'h' : 'a') && (
          <Text style={[styles.coordRank, { color: isLight ? boardTheme.dark : boardTheme.light }]}>
            {rank}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.board}>
        {displayRanks.map(rank => (
          <View key={rank} style={styles.row}>
            {displayFiles.map(file => renderSquare(file, rank))}
          </View>
        ))}
      </View>

      {/* Promotion Modal */}
      {promotionModal && (
        <View style={styles.promotionOverlay}>
          <View style={styles.promotionModal}>
            <Text style={styles.promotionTitle}>Promote Pawn</Text>
            <View style={styles.promotionRow}>
              {['q', 'r', 'b', 'n'].map(piece => {
                const color = playerColor === 'white' ? 'w' : 'b';
                const unicode = UNICODE_PIECES[color.toUpperCase() + piece.toUpperCase()];
                return (
                  <TouchableOpacity
                    key={piece}
                    style={styles.promotionPiece}
                    onPress={() => executeMove(promotionModal.from, promotionModal.to, piece)}
                  >
                    <Text style={[
                      styles.promotionPieceText,
                      color === 'w' ? styles.whitePiece : styles.blackPiece,
                    ]}>
                      {unicode}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  board: {
    width: BOARD_SIZE,
    height: BOARD_SIZE,
    borderRadius: 4,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },
  row: { flexDirection: 'row' },
  square: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  piece: {
    textAlign: 'center',
    includeFontPadding: false,
  },
  whitePiece: {
    color: '#FFFFFF',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0.5, height: 1 },
    textShadowRadius: 2,
  },
  blackPiece: {
    color: '#1A1A1A',
    textShadowColor: 'rgba(255,255,255,0.3)',
    textShadowOffset: { width: 0, height: 0.5 },
    textShadowRadius: 1,
  },
  moveIndicator: {
    position: 'absolute',
    width: SQUARE_SIZE * 0.3,
    height: SQUARE_SIZE * 0.3,
    borderRadius: SQUARE_SIZE * 0.15,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  captureIndicator: {
    position: 'absolute',
    width: SQUARE_SIZE - 4,
    height: SQUARE_SIZE - 4,
    borderRadius: 2,
    borderWidth: 4,
    borderColor: 'rgba(0,0,0,0.25)',
  },
  coordFile: {
    position: 'absolute',
    bottom: 1,
    right: 2,
    fontSize: 9,
    fontWeight: '700',
    opacity: 0.8,
  },
  coordRank: {
    position: 'absolute',
    top: 1,
    left: 2,
    fontSize: 9,
    fontWeight: '700',
    opacity: 0.8,
  },
  promotionOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  promotionModal: {
    backgroundColor: COLORS.bgCard,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  promotionTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 16,
  },
  promotionRow: { flexDirection: 'row', gap: 12 },
  promotionPiece: {
    width: 60,
    height: 60,
    backgroundColor: COLORS.bgElevated,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  promotionPieceText: { fontSize: 36 },
});
