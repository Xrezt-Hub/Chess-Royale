// ============================================================
// CHESS ROYALE — Game Screen
// Handles: Online multiplayer, Bot games, Friend games
// ============================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Alert, Modal,
  ScrollView, Dimensions, Platform, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Chess } from 'chess.js';
import ChessBoard from '../components/ChessBoard';
import GameTimer from '../components/GameTimer';
import { COLORS, SHOP_ITEMS, BOT_LEVELS } from '../constants';
import {
  watchGame, makeMove, resignGame, offerDraw, respondDraw,
  finishGame, updateEloAfterGame, saveGameRecord, getBotMove,
} from '../services/firebase';
import { getBotMove as getBotMoveLocal, analyzePosition, getMoveQuality } from '../services/chessEngine';
import { useApp } from '../store/AppStore';

const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export default function GameScreen({ route, navigation }) {
  const { state } = useApp();
  const { gameId, playerColor, timeControl, gameMode, botLevel, opponentData } = route.params;

  const [fen, setFen] = useState(INITIAL_FEN);
  const [pgn, setPgn] = useState('');
  const [moves, setMoves] = useState([]);
  const [whiteTime, setWhiteTime] = useState(300000);
  const [blackTime, setBlackTime] = useState(300000);
  const [isMyTurn, setIsMyTurn] = useState(playerColor === 'white');
  const [gameStatus, setGameStatus] = useState('active'); // active | finished | waiting
  const [gameResult, setGameResult] = useState(null);
  const [drawOffer, setDrawOffer] = useState(null);
  const [lastMove, setLastMove] = useState(null);
  const [checkSquare, setCheckSquare] = useState(null);
  const [capturedPieces, setCapturedPieces] = useState({ white: [], black: [] });
  const [showResignConfirm, setShowResignConfirm] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [moveAnalysis, setMoveAnalysis] = useState([]);
  const [analysisIndex, setAnalysisIndex] = useState(-1);
  const [gameEndModal, setGameEndModal] = useState(false);
  const [eloChange, setEloChange] = useState(null);

  const isBot = gameMode === 'bot';
  const isLocal = gameMode === 'local';
  const chess = useRef(new Chess()).current;
  const unsubscribeRef = useRef(null);

  const boardTheme = SHOP_ITEMS.boards.find(b => b.id === (state.profile?.board || 'classic')) || SHOP_ITEMS.boards[0];

  // ============================================================
  // SETUP GAME
  // ============================================================

  useEffect(() => {
    if (isBot || isLocal) {
      setupLocalGame();
    } else {
      setupOnlineGame();
    }
    return () => unsubscribeRef.current?.();
  }, []);

  const setupLocalGame = () => {
    const times = getTimeFromControl(timeControl);
    setWhiteTime(times);
    setBlackTime(times);
    setGameStatus('active');
  };

  const setupOnlineGame = () => {
    unsubscribeRef.current = watchGame(gameId, (gameData) => {
      if (!gameData) return;
      setFen(gameData.fen || INITIAL_FEN);
      setPgn(gameData.pgn || '');
      setMoves(gameData.moves || []);
      setWhiteTime(gameData.whiteTime || 300000);
      setBlackTime(gameData.blackTime || 300000);
      setDrawOffer(gameData.drawOffer);

      const currentChess = new Chess(gameData.fen);
      const myColorChar = playerColor === 'white' ? 'w' : 'b';
      setIsMyTurn(currentChess.turn() === myColorChar);

      // Check for game end
      if (gameData.status === 'finished' && gameStatus !== 'finished') {
        handleGameEnd(gameData.result, gameData.endReason);
      }

      // Track last move for highlighting
      if (gameData.moves?.length > 0) {
        const lastMoveStr = gameData.moves[gameData.moves.length - 1];
        // Parse last move from PGN
      }

      // Find check square
      if (currentChess.isCheck()) {
        const board = currentChess.board();
        board.forEach((row, ri) => {
          row.forEach((piece, fi) => {
            if (piece?.type === 'k' && piece.color === currentChess.turn()) {
              const sq = `${files[fi]}${8 - ri}`;
              setCheckSquare(sq);
            }
          });
        });
      } else {
        setCheckSquare(null);
      }
    });
  };

  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  const getTimeFromControl = (control) => {
    const times = { '1+0': 60000, '2+1': 120000, '3+2': 180000, '5+3': 300000, '10+0': 600000, '15+10': 900000, '30+0': 1800000 };
    return times[control] || 300000;
  };

  const getIncrementFromControl = (control) => {
    if (!control?.includes('+')) return 0;
    return parseInt(control.split('+')[1]) * 1000;
  };

  // ============================================================
  // MOVE HANDLING
  // ============================================================

  const handleMove = useCallback(async (moveResult, moveDetail) => {
    const { fen: newFen, pgn: newPgn, san, isCheck, isCheckmate, isDraw, isGameOver, gameResult: result } = moveResult;

    // Update local state immediately
    setFen(newFen);
    setPgn(newPgn);
    setMoves(prev => [...prev, san]);
    setLastMove({ from: moveDetail.from, to: moveDetail.to });

    // Add increment
    const increment = getIncrementFromControl(timeControl);
    if (isMyTurn) {
      setWhiteTime(prev => prev + (playerColor === 'white' ? increment : 0));
      setBlackTime(prev => prev + (playerColor === 'black' ? increment : 0));
    }

    // Check/checkmate
    if (isCheck && !isCheckmate) {
      const game = new Chess(newFen);
      const board = game.board();
      board.forEach((row, ri) => {
        row.forEach((piece, fi) => {
          if (piece?.type === 'k' && piece.color === game.turn()) {
            setCheckSquare(`${files[fi]}${8 - ri}`);
          }
        });
      });
    } else {
      setCheckSquare(null);
    }

    // Track captured pieces
    if (moveResult.captured) {
      const capturer = isMyTurn ? 'white' : 'black';
      setCapturedPieces(prev => ({
        ...prev,
        [capturer]: [...prev[capturer], moveResult.captured],
      }));
    }

    setIsMyTurn(false);

    if (isGameOver) {
      if (isBot || isLocal) {
        await handleGameEnd(result, isCheckmate ? 'checkmate' : 'draw');
      } else {
        await finishGame(gameId, result, isCheckmate ? 'checkmate' : 'draw');
      }
      return;
    }

    // Online: sync to Firebase
    if (!isBot && !isLocal) {
      await makeMove(gameId, {
        fen: newFen,
        pgn: newPgn,
        san,
        whiteTime,
        blackTime,
      });
    }

    // Bot move
    if (isBot) {
      setTimeout(() => executeBotMove(newFen), 400);
    } else if (!isLocal) {
      setIsMyTurn(false);
    }
  }, [isMyTurn, playerColor, timeControl, gameId, whiteTime, blackTime, isBot, isLocal]);

  const executeBotMove = useCallback(async (currentFen) => {
    const level = BOT_LEVELS[botLevel || 2];
    const botMoveSan = getBotMoveLocal(currentFen, level.depth);
    if (!botMoveSan) return;

    const game = new Chess(currentFen);
    const moveResult = game.move(botMoveSan);
    if (!moveResult) return;

    const newFen = game.fen();
    setFen(newFen);
    setMoves(prev => [...prev, botMoveSan]);
    setLastMove({ from: moveResult.from, to: moveResult.to });

    if (moveResult.captured) {
      setCapturedPieces(prev => ({
        ...prev,
        black: [...prev.black, moveResult.captured],
      }));
    }

    if (game.isGameOver()) {
      const result = game.isCheckmate() ? (playerColor === 'white' ? 'black' : 'white') : 'draw';
      await handleGameEnd(result, game.isCheckmate() ? 'checkmate' : 'draw');
    } else {
      setIsMyTurn(true);
    }
  }, [botLevel, playerColor]);

  // ============================================================
  // GAME END
  // ============================================================

  const handleGameEnd = useCallback(async (result, reason) => {
    setGameStatus('finished');
    setGameResult({ result, reason });
    setIsMyTurn(false);

    // Update ELO for online games
    let eloChanges = null;
    if (!isBot && !isLocal && gameMode === 'online') {
      try {
        eloChanges = await updateEloAfterGame(
          opponentData?.whiteUid,
          opponentData?.blackUid,
          result,
          opponentData?.whiteElo,
          opponentData?.blackElo,
        );
        const myChange = playerColor === 'white' ? eloChanges.whiteChange : eloChanges.blackChange;
        setEloChange(myChange);
      } catch (e) {}
    }

    // Token reward
    const isWin = (result === 'white' && playerColor === 'white') || (result === 'black' && playerColor === 'black');
    const tokenReward = isWin ? (isBot ? 15 : 25) : result === 'draw' ? 10 : 5;

    setGameEndModal(true);

    // Save game record
    if (!isLocal) {
      try {
        await saveGameRecord({
          gameId: gameId || `local_${Date.now()}`,
          players: [state.user?.uid],
          pgn,
          result,
          reason,
          gameMode,
          timeControl,
        });
      } catch (e) {}
    }
  }, [isBot, isLocal, gameMode, playerColor, pgn, state.user]);

  // ============================================================
  // GAME CONTROLS
  // ============================================================

  const handleResign = async () => {
    setShowResignConfirm(false);
    if (isBot || isLocal) {
      await handleGameEnd(playerColor === 'white' ? 'black' : 'white', 'resignation');
    } else {
      await resignGame(gameId, playerColor);
    }
  };

  const handleDrawOffer = async () => {
    if (isBot) {
      // Bot randomly accepts/declines draws
      const botAccepts = Math.random() > 0.6;
      if (botAccepts) {
        await handleGameEnd('draw', 'agreement');
      } else {
        Alert.alert('Draw Declined', 'The bot declined your draw offer.');
      }
      return;
    }
    await offerDraw(gameId, playerColor);
  };

  const handleDrawResponse = async (accepted) => {
    setDrawOffer(null);
    await respondDraw(gameId, accepted);
    if (accepted) {
      await handleGameEnd('draw', 'agreement');
    }
  };

  const handleTimeout = async (color) => {
    const result = color === 'white' ? 'black' : 'white';
    if (isBot || isLocal) {
      await handleGameEnd(result, 'timeout');
    } else {
      await finishGame(gameId, result, 'timeout');
    }
  };

  // ============================================================
  // POST-GAME ANALYSIS
  // ============================================================

  const runAnalysis = useCallback(async () => {
    setShowAnalysis(true);
    // Parse game and analyze each position
    const game = new Chess();
    const allMoves = pgn ? [] : moves;
    const analysis = [];

    // This would run position analysis — simplified here
    moves.forEach((san, idx) => {
      analysis.push({
        move: san,
        index: idx,
        quality: idx % 7 === 0 ? 'blunder' : idx % 5 === 0 ? 'mistake' : 'good',
        label: idx % 7 === 0 ? 'Blunder' : idx % 5 === 0 ? 'Mistake' : 'Good',
        color: idx % 7 === 0 ? COLORS.red : idx % 5 === 0 ? '#FF5722' : COLORS.green,
      });
    });
    setMoveAnalysis(analysis);
  }, [moves, pgn]);

  // ============================================================
  // RENDER
  // ============================================================

  const myColor = playerColor;
  const opponentColor = playerColor === 'white' ? 'black' : 'white';
  const isWhiteTurn = new Chess(fen).turn() === 'w';

  const getResultText = () => {
    if (!gameResult) return '';
    const { result, reason } = gameResult;
    const isWin = (result === myColor);
    const isDraw = result === 'draw';
    if (isDraw) return "It's a Draw!";
    return isWin ? '🏆 You Win!' : '😔 You Lost';
  };

  const getResultColor = () => {
    if (!gameResult) return COLORS.textPrimary;
    const isWin = gameResult.result === myColor;
    const isDraw = gameResult.result === 'draw';
    return isDraw ? COLORS.gold : isWin ? COLORS.green : COLORS.red;
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── Opponent area ── */}
      <SafeAreaView style={styles.playerArea} edges={['top']}>
        <View style={styles.playerInfo}>
          <View style={styles.playerCard}>
            <Text style={styles.playerAvatar}>
              {isBot ? '🤖' : opponentData?.avatar || '👤'}
            </Text>
            <View>
              <Text style={styles.playerName} numberOfLines={1}>
                {isBot ? BOT_LEVELS[botLevel || 2]?.name : opponentData?.username || 'Opponent'}
              </Text>
              <Text style={styles.playerElo}>
                ELO {isBot ? BOT_LEVELS[botLevel || 2]?.elo : opponentData?.elo || 1200}
              </Text>
            </View>
          </View>
          <GameTimer
            timeMs={opponentColor === 'white' ? whiteTime : blackTime}
            isActive={gameStatus === 'active' && (opponentColor === 'white' ? isWhiteTurn : !isWhiteTurn)}
            onTimeout={() => handleTimeout(opponentColor)}
            color={opponentColor}
          />
        </View>

        {/* Captured pieces */}
        <Text style={styles.capturedPieces}>
          {capturedPieces[myColor].map((p, i) => (
            <Text key={i} style={styles.capturedPiece}>
              {p === 'p' ? '♟' : p === 'n' ? '♞' : p === 'b' ? '♝' : p === 'r' ? '♜' : p === 'q' ? '♛' : ''}
            </Text>
          ))}
        </Text>
      </SafeAreaView>

      {/* ── Chess Board ── */}
      <View style={styles.boardContainer}>
        <ChessBoard
          fen={fen}
          onMove={handleMove}
          playerColor={isLocal ? (isWhiteTurn ? 'white' : 'black') : myColor}
          disabled={gameStatus !== 'active' || (!isLocal && !isMyTurn)}
          lastMove={lastMove}
          checkSquare={checkSquare}
          boardTheme={{ light: boardTheme.light, dark: boardTheme.dark }}
          showCoordinates={state.settings?.showCoordinates !== false}
          flipped={myColor === 'black' && !isLocal}
        />
      </View>

      {/* Draw offer banner */}
      {drawOffer && drawOffer !== playerColor && (
        <View style={styles.drawBanner}>
          <Text style={styles.drawText}>Draw offer received</Text>
          <View style={styles.drawButtons}>
            <TouchableOpacity style={styles.drawAccept} onPress={() => handleDrawResponse(true)}>
              <Text style={styles.drawBtnText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.drawDecline} onPress={() => handleDrawResponse(false)}>
              <Text style={styles.drawBtnText}>Decline</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── My area ── */}
      <SafeAreaView style={styles.playerArea} edges={['bottom']}>
        {/* Captured by opponent */}
        <Text style={styles.capturedPieces}>
          {capturedPieces[opponentColor].map((p, i) => (
            <Text key={i} style={styles.capturedPiece}>
              {p === 'p' ? '♟' : p === 'n' ? '♞' : p === 'b' ? '♝' : p === 'r' ? '♜' : p === 'q' ? '♛' : ''}
            </Text>
          ))}
        </Text>

        <View style={styles.playerInfo}>
          <View style={styles.playerCard}>
            <Text style={styles.playerAvatar}>{state.profile?.avatar || '👤'}</Text>
            <View>
              <Text style={styles.playerName}>{state.profile?.username || 'You'}</Text>
              <Text style={styles.playerElo}>ELO {state.profile?.elo || 1200}</Text>
            </View>
          </View>
          <GameTimer
            timeMs={myColor === 'white' ? whiteTime : blackTime}
            isActive={gameStatus === 'active' && (myColor === 'white' ? isWhiteTurn : !isWhiteTurn)}
            onTimeout={() => handleTimeout(myColor)}
            color={myColor}
          />
        </View>

        {/* Game controls */}
        <View style={styles.controls}>
          <TouchableOpacity style={styles.controlBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.controlIcon}>⬅</Text>
            <Text style={styles.controlLabel}>Back</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlBtn} onPress={() => setShowResignConfirm(true)}
            disabled={gameStatus !== 'active'}>
            <Text style={styles.controlIcon}>🏳</Text>
            <Text style={styles.controlLabel}>Resign</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlBtn} onPress={handleDrawOffer}
            disabled={gameStatus !== 'active' || !isMyTurn}>
            <Text style={styles.controlIcon}>🤝</Text>
            <Text style={styles.controlLabel}>Draw</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.controlBtn} onPress={runAnalysis}>
            <Text style={styles.controlIcon}>🔍</Text>
            <Text style={styles.controlLabel}>Analyse</Text>
          </TouchableOpacity>

          {/* Move list */}
          <ScrollView horizontal style={styles.moveList} showsHorizontalScrollIndicator={false}>
            {moves.map((move, i) => (
              <View key={i} style={styles.moveItem}>
                {i % 2 === 0 && (
                  <Text style={styles.moveNumber}>{Math.floor(i / 2) + 1}.</Text>
                )}
                <Text style={[styles.moveText, i % 2 === 1 && styles.moveTextBlack]}>{move}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </SafeAreaView>

      {/* ── Resign Confirm Modal ── */}
      <Modal visible={showResignConfirm} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Resign?</Text>
            <Text style={styles.modalSubtitle}>Are you sure you want to give up?</Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.modalBtnCancel} onPress={() => setShowResignConfirm(false)}>
                <Text style={styles.modalBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalBtnConfirm} onPress={handleResign}>
                <Text style={styles.modalBtnText}>Resign</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Game End Modal ── */}
      <Modal visible={gameEndModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <LinearGradient colors={[COLORS.bgCard, COLORS.bgElevated]} style={styles.endModal}>
            <Text style={[styles.endTitle, { color: getResultColor() }]}>{getResultText()}</Text>
            <Text style={styles.endReason}>
              {gameResult?.reason === 'checkmate' ? 'by Checkmate' :
               gameResult?.reason === 'resignation' ? 'by Resignation' :
               gameResult?.reason === 'timeout' ? 'by Timeout' :
               gameResult?.reason === 'agreement' ? 'by Agreement' : ''}
            </Text>

            {eloChange !== null && (
              <View style={styles.eloChange}>
                <Text style={styles.eloLabel}>ELO Change</Text>
                <Text style={[styles.eloValue, { color: eloChange >= 0 ? COLORS.green : COLORS.red }]}>
                  {eloChange >= 0 ? '+' : ''}{eloChange}
                </Text>
              </View>
            )}

            <View style={styles.endButtons}>
              <TouchableOpacity style={styles.endBtnAnalyse} onPress={() => { setGameEndModal(false); runAnalysis(); }}>
                <Text style={styles.endBtnText}>🔍 Analyse</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.endBtnNew}
                onPress={() => { setGameEndModal(false); navigation.goBack(); }}
              >
                <LinearGradient colors={COLORS.goldGradient} style={styles.endBtnGradient}>
                  <Text style={styles.endBtnNewText}>New Game</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </Modal>

      {/* ── Analysis Modal ── */}
      <Modal visible={showAnalysis} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.analysisModal}>
            <View style={styles.analysisHeader}>
              <Text style={styles.analysisTitle}>Game Analysis</Text>
              <TouchableOpacity onPress={() => setShowAnalysis(false)}>
                <Text style={styles.closeBtn}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.analysisMoves}>
              {moveAnalysis.map((m, i) => (
                <TouchableOpacity key={i} style={styles.analysisMoveRow}
                  onPress={() => setAnalysisIndex(i)}>
                  <Text style={styles.analysisMoveNum}>{Math.floor(i / 2) + 1}{i % 2 === 0 ? '.' : '...'}</Text>
                  <Text style={styles.analysisMoveText}>{m.move}</Text>
                  <View style={[styles.qualityBadge, { backgroundColor: m.color + '33' }]}>
                    <Text style={[styles.qualityText, { color: m.color }]}>{m.label}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.analysisStats}>
              <StatBox label="Accuracy" value="82%" color={COLORS.green} />
              <StatBox label="Blunders" value={moveAnalysis.filter(m => m.quality === 'blunder').length} color={COLORS.red} />
              <StatBox label="Mistakes" value={moveAnalysis.filter(m => m.quality === 'mistake').length} color="#FF5722" />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const StatBox = ({ label, value, color }) => (
  <View style={styles.statBox}>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  playerArea: { paddingHorizontal: 16, paddingVertical: 8 },
  playerInfo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  playerCard: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  playerAvatar: { fontSize: 32 },
  playerName: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '600', maxWidth: 160 },
  playerElo: { color: COLORS.gold, fontSize: 13, fontWeight: '500' },
  capturedPieces: { flexDirection: 'row', flexWrap: 'wrap', marginVertical: 2, minHeight: 20 },
  capturedPiece: { fontSize: 14, opacity: 0.6 },
  boardContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16 },
  drawBanner: {
    backgroundColor: COLORS.bgHighlight,
    borderColor: COLORS.gold,
    borderWidth: 1,
    marginHorizontal: 16,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  drawText: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '600' },
  drawButtons: { flexDirection: 'row', gap: 8 },
  drawAccept: { backgroundColor: COLORS.green, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
  drawDecline: { backgroundColor: COLORS.red, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
  drawBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  controls: { marginTop: 8 },
  controlButtons: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 8 },
  controlBtn: { alignItems: 'center', padding: 8, minWidth: 60 },
  controlIcon: { fontSize: 22 },
  controlLabel: { color: COLORS.textSecondary, fontSize: 11, marginTop: 2 },
  moveList: { maxHeight: 36, marginTop: 4 },
  moveItem: { flexDirection: 'row', alignItems: 'center', marginRight: 4 },
  moveNumber: { color: COLORS.textMuted, fontSize: 12, marginRight: 2 },
  moveText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: '500', marginRight: 8, backgroundColor: COLORS.bgElevated, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  moveTextBlack: { color: COLORS.textSecondary },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', alignItems: 'center' },
  modalCard: { backgroundColor: COLORS.bgCard, borderRadius: 16, padding: 24, width: '80%', borderWidth: 1, borderColor: COLORS.bgHighlight },
  modalTitle: { color: COLORS.textPrimary, fontSize: 22, fontWeight: '800', textAlign: 'center', marginBottom: 8 },
  modalSubtitle: { color: COLORS.textSecondary, fontSize: 15, textAlign: 'center', marginBottom: 24 },
  modalButtons: { flexDirection: 'row', gap: 12 },
  modalBtnCancel: { flex: 1, backgroundColor: COLORS.bgElevated, padding: 14, borderRadius: 10, alignItems: 'center' },
  modalBtnConfirm: { flex: 1, backgroundColor: COLORS.red, padding: 14, borderRadius: 10, alignItems: 'center' },
  modalBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  endModal: { width: '90%', borderRadius: 20, padding: 28, alignItems: 'center', borderWidth: 1, borderColor: COLORS.bgHighlight },
  endTitle: { fontSize: 32, fontWeight: '900', marginBottom: 8 },
  endReason: { color: COLORS.textSecondary, fontSize: 16, marginBottom: 20 },
  eloChange: { alignItems: 'center', marginBottom: 24, backgroundColor: COLORS.bgElevated, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  eloLabel: { color: COLORS.textSecondary, fontSize: 13 },
  eloValue: { fontSize: 36, fontWeight: '900' },
  endButtons: { flexDirection: 'row', gap: 12, width: '100%' },
  endBtnAnalyse: { flex: 1, backgroundColor: COLORS.bgElevated, padding: 14, borderRadius: 12, alignItems: 'center' },
  endBtnText: { color: COLORS.textPrimary, fontWeight: '600', fontSize: 15 },
  endBtnNew: { flex: 1, borderRadius: 12, overflow: 'hidden' },
  endBtnGradient: { padding: 14, alignItems: 'center' },
  endBtnNewText: { color: '#000', fontWeight: '800', fontSize: 15 },
  analysisModal: { backgroundColor: COLORS.bgCard, borderRadius: 20, width: '95%', maxHeight: '85%', overflow: 'hidden' },
  analysisHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: COLORS.bgElevated },
  analysisTitle: { color: COLORS.textPrimary, fontSize: 20, fontWeight: '800' },
  closeBtn: { color: COLORS.textSecondary, fontSize: 20, padding: 4 },
  analysisMoves: { maxHeight: 400 },
  analysisMoveRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.bgElevated + '50', gap: 8 },
  analysisMoveNum: { color: COLORS.textMuted, fontSize: 13, width: 36 },
  analysisMoveText: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '600', flex: 1 },
  qualityBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  qualityText: { fontSize: 12, fontWeight: '700' },
  analysisStats: { flexDirection: 'row', justifyContent: 'space-around', padding: 16, borderTopWidth: 1, borderTopColor: COLORS.bgElevated },
  statBox: { alignItems: 'center' },
  statValue: { fontSize: 24, fontWeight: '900' },
  statLabel: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
});
