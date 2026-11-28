// ============================================================
// CHESS ROYALE — Firebase Configuration
// Replace these values with your own Firebase project config
// Get it from: console.firebase.google.com → Project Settings → Your Apps
// ============================================================

import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged, updateProfile } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, updateDoc, collection, query, where, getDocs, onSnapshot, addDoc, deleteDoc, serverTimestamp, orderBy, limit } from 'firebase/firestore';
import { getDatabase, ref, set, get, onValue, off, push, remove, update, onDisconnect } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyAeAJ-66oR6ViyvPxHuQETw_kJzNGj6THE",
  authDomain: "chess-royale-57b1b.firebaseapp.com",
  databaseURL: "https://chess-royale-57b1b-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "chess-royale-57b1b",
  storageBucket: "chess-royale-57b1b.firebasestorage.app",
  messagingSenderId: "44018706270",
  appId: "1:44018706270:web:6a784c0d0e155b9705d1cf"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

// ============================================================
// AUTH SERVICES
// ============================================================

export const registerUser = async (email, password, username) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(userCredential.user, { displayName: username });
  await setDoc(doc(db, 'users', userCredential.user.uid), {
    uid: userCredential.user.uid,
    username,
    email,
    elo: 1200,
    tokens: 500, // Starting tokens
    gamesPlayed: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    winStreak: 0,
    createdAt: serverTimestamp(),
    country: 'Unknown',
    avatar: 'default',
    board: 'classic',
    pieceSet: 'classic',
    friends: [],
    achievements: [],
    isOnline: true,
    lastSeen: serverTimestamp(),
  });
  return userCredential.user;
};

export const loginUser = (email, password) =>
  signInWithEmailAndPassword(auth, email, password);

export const logoutUser = () => signOut(auth);

export const onAuthChange = (callback) => onAuthStateChanged(auth, callback);

// ============================================================
// USER PROFILE SERVICES
// ============================================================

export const getUserProfile = async (uid) => {
  const snap = await getDoc(doc(db, 'users', uid));
  return snap.exists() ? snap.data() : null;
};

export const updateUserProfile = async (uid, data) => {
  await updateDoc(doc(db, 'users', uid), { ...data, updatedAt: serverTimestamp() });
};

export const setUserOnline = async (uid, isOnline) => {
  await updateDoc(doc(db, 'users', uid), { isOnline, lastSeen: serverTimestamp() });
  const presenceRef = ref(rtdb, `presence/${uid}`);
  await set(presenceRef, { isOnline, lastSeen: Date.now() });
  if (isOnline) {
    onDisconnect(presenceRef).set({ isOnline: false, lastSeen: Date.now() });
  }
};

export const searchUsers = async (searchTerm) => {
  const q = query(
    collection(db, 'users'),
    where('username', '>=', searchTerm),
    where('username', '<=', searchTerm + '\uf8ff'),
    limit(20)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => d.data());
};

export const getLeaderboard = async (limitCount = 50) => {
  const q = query(collection(db, 'users'), orderBy('elo', 'desc'), limit(limitCount));
  const snap = await getDocs(q);
  return snap.docs.map((d, i) => ({ ...d.data(), rank: i + 1 }));
};

// ============================================================
// FRIEND SERVICES
// ============================================================

export const sendFriendRequest = async (fromUid, toUid) => {
  await addDoc(collection(db, 'friendRequests'), {
    from: fromUid,
    to: toUid,
    status: 'pending',
    createdAt: serverTimestamp(),
  });
};

export const acceptFriendRequest = async (requestId, fromUid, toUid) => {
  await updateDoc(doc(db, 'friendRequests', requestId), { status: 'accepted' });
  const fromRef = doc(db, 'users', fromUid);
  const toRef = doc(db, 'users', toUid);
  const [fromSnap, toSnap] = await Promise.all([getDoc(fromRef), getDoc(toRef)]);
  const fromFriends = fromSnap.data().friends || [];
  const toFriends = toSnap.data().friends || [];
  await Promise.all([
    updateDoc(fromRef, { friends: [...fromFriends, toUid] }),
    updateDoc(toRef, { friends: [...toFriends, fromUid] }),
  ]);
};

export const getFriendRequests = (uid, callback) => {
  const q = query(collection(db, 'friendRequests'), where('to', '==', uid), where('status', '==', 'pending'));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

export const challengeFriend = async (fromUid, toUid, timeControl) => {
  return await addDoc(collection(db, 'challenges'), {
    from: fromUid,
    to: toUid,
    timeControl,
    status: 'pending',
    createdAt: serverTimestamp(),
  });
};

export const watchChallenges = (uid, callback) => {
  const q = query(collection(db, 'challenges'), where('to', '==', uid), where('status', '==', 'pending'));
  return onSnapshot(q, snap => callback(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
};

// ============================================================
// MATCHMAKING SERVICES
// ============================================================

export const joinMatchmaking = async (uid, elo, timeControl) => {
  const queueRef = ref(rtdb, `matchmaking/${timeControl}`);
  const snap = await get(queueRef);
  const queue = snap.val() || {};

  // Look for opponent within ELO range
  const players = Object.entries(queue).filter(([id]) => id !== uid);
  const match = players.find(([, data]) => Math.abs(data.elo - elo) < 300);

  if (match) {
    const [opponentId, opponentData] = match;
    // Remove both from queue
    await remove(ref(rtdb, `matchmaking/${timeControl}/${opponentId}`));
    // Create game
    const gameId = `${uid}_${opponentId}_${Date.now()}`;
    const isWhite = Math.random() > 0.5;
    await createGame(gameId, {
      white: isWhite ? uid : opponentId,
      black: isWhite ? opponentId : uid,
      whiteElo: isWhite ? elo : opponentData.elo,
      blackElo: isWhite ? opponentData.elo : elo,
      timeControl,
    });
    return { gameId, color: isWhite ? 'white' : 'black' };
  } else {
    // Add to queue
    await set(ref(rtdb, `matchmaking/${timeControl}/${uid}`), { uid, elo, joinedAt: Date.now() });
    return { waiting: true };
  }
};

export const leaveMatchmaking = async (uid, timeControl) => {
  await remove(ref(rtdb, `matchmaking/${timeControl}/${uid}`));
};

export const watchMatchmaking = (uid, timeControl, callback) => {
  const queueRef = ref(rtdb, `matchmaking/${timeControl}`);
  const unsubscribe = onValue(queueRef, (snap) => {
    const data = snap.val() || {};
    // Check if a game was created for this user
    callback(data);
  });
  return () => off(queueRef, 'value', unsubscribe);
};

// ============================================================
// GAME SERVICES
// ============================================================

export const createGame = async (gameId, gameData) => {
  await set(ref(rtdb, `games/${gameId}`), {
    ...gameData,
    pgn: '',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    moves: [],
    status: 'active',
    whiteTime: getTimeFromControl(gameData.timeControl),
    blackTime: getTimeFromControl(gameData.timeControl),
    lastMoveAt: Date.now(),
    drawOffer: null,
    createdAt: Date.now(),
  });
  return gameId;
};

const getTimeFromControl = (control) => {
  const times = { '1+0': 60, '3+2': 180, '5+3': 300, '10+0': 600, '15+10': 900, '30+0': 1800 };
  return (times[control] || 300) * 1000;
};

export const watchGame = (gameId, callback) => {
  const gameRef = ref(rtdb, `games/${gameId}`);
  onValue(gameRef, snap => callback(snap.val()));
  return () => off(gameRef);
};

export const makeMove = async (gameId, moveData) => {
  const gameRef = ref(rtdb, `games/${gameId}`);
  const snap = await get(gameRef);
  const game = snap.val();
  const moves = game.moves || [];
  await update(gameRef, {
    fen: moveData.fen,
    pgn: moveData.pgn,
    moves: [...moves, moveData.san],
    lastMoveAt: Date.now(),
    whiteTime: moveData.whiteTime,
    blackTime: moveData.blackTime,
  });
};

export const resignGame = async (gameId, resigningColor) => {
  await update(ref(rtdb, `games/${gameId}`), {
    status: 'finished',
    result: resigningColor === 'white' ? 'black' : 'white',
    endReason: 'resignation',
    endedAt: Date.now(),
  });
};

export const offerDraw = async (gameId, offeringColor) => {
  await update(ref(rtdb, `games/${gameId}`), { drawOffer: offeringColor });
};

export const respondDraw = async (gameId, accepted) => {
  if (accepted) {
    await update(ref(rtdb, `games/${gameId}`), {
      status: 'finished',
      result: 'draw',
      endReason: 'agreement',
      drawOffer: null,
      endedAt: Date.now(),
    });
  } else {
    await update(ref(rtdb, `games/${gameId}`), { drawOffer: null });
  }
};

export const finishGame = async (gameId, result, endReason) => {
  await update(ref(rtdb, `games/${gameId}`), {
    status: 'finished',
    result,
    endReason,
    endedAt: Date.now(),
  });
};

export const saveGameRecord = async (gameData) => {
  await addDoc(collection(db, 'games'), {
    ...gameData,
    savedAt: serverTimestamp(),
  });
};

// ============================================================
// ELO CALCULATION
// ============================================================

export const calculateElo = (playerElo, opponentElo, result) => {
  const K = playerElo < 1200 ? 40 : playerElo < 2000 ? 20 : 10;
  const expected = 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  const score = result === 'win' ? 1 : result === 'draw' ? 0.5 : 0;
  return Math.round(K * (score - expected));
};

export const updateEloAfterGame = async (whiteUid, blackUid, result, whiteElo, blackElo) => {
  let whiteResult, blackResult;
  if (result === 'white') { whiteResult = 'win'; blackResult = 'loss'; }
  else if (result === 'black') { whiteResult = 'loss'; blackResult = 'win'; }
  else { whiteResult = 'draw'; blackResult = 'draw'; }

  const whiteChange = calculateElo(whiteElo, blackElo, whiteResult);
  const blackChange = calculateElo(blackElo, whiteElo, blackResult);

  const [wSnap, bSnap] = await Promise.all([
    getDoc(doc(db, 'users', whiteUid)),
    getDoc(doc(db, 'users', blackUid)),
  ]);

  const wData = wSnap.data();
  const bData = bSnap.data();

  const tokenReward = result === 'draw' ? 10 : 25;

  await Promise.all([
    updateDoc(doc(db, 'users', whiteUid), {
      elo: Math.max(100, wData.elo + whiteChange),
      gamesPlayed: wData.gamesPlayed + 1,
      wins: whiteResult === 'win' ? wData.wins + 1 : wData.wins,
      losses: whiteResult === 'loss' ? wData.losses + 1 : wData.losses,
      draws: whiteResult === 'draw' ? wData.draws + 1 : wData.draws,
      tokens: wData.tokens + (whiteResult === 'win' ? tokenReward : whiteResult === 'draw' ? 10 : 5),
    }),
    updateDoc(doc(db, 'users', blackUid), {
      elo: Math.max(100, bData.elo + blackChange),
      gamesPlayed: bData.gamesPlayed + 1,
      wins: blackResult === 'win' ? bData.wins + 1 : bData.wins,
      losses: blackResult === 'loss' ? bData.losses + 1 : bData.losses,
      draws: blackResult === 'draw' ? bData.draws + 1 : bData.draws,
      tokens: bData.tokens + (blackResult === 'win' ? tokenReward : blackResult === 'draw' ? 10 : 5),
    }),
  ]);

  return { whiteChange, blackChange };
};

// ============================================================
// SHOP SERVICES
// ============================================================

export const purchaseItem = async (uid, item) => {
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  const user = snap.data();

  if (user.tokens < item.price) throw new Error('Insufficient tokens');

  const purchasedItems = user.purchasedItems || [];
  if (purchasedItems.includes(item.id)) throw new Error('Already owned');

  await updateDoc(userRef, {
    tokens: user.tokens - item.price,
    purchasedItems: [...purchasedItems, item.id],
  });
};

export const equipItem = async (uid, type, itemId) => {
  await updateDoc(doc(db, 'users', uid), { [type]: itemId });
};

// ============================================================
// GAME HISTORY
// ============================================================

export const getGameHistory = async (uid, limitCount = 20) => {
  const q = query(
    collection(db, 'games'),
    where('players', 'array-contains', uid),
    orderBy('savedAt', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
};
