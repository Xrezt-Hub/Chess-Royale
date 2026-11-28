// ============================================================
// CHESS ROYALE — Profile Screen
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, getRank, ACHIEVEMENTS } from '../constants';
import { useApp } from '../store/AppStore';
import { logoutUser, getGameHistory, setUserOnline } from '../services/firebase';

export default function ProfileScreen({ navigation }) {
  const { state, dispatch } = useApp();
  const { profile, user } = state;
  const [gameHistory, setGameHistory] = useState([]);
  const rank = getRank(profile?.elo || 1200);

  useEffect(() => {
    if (user) {
      getGameHistory(user.uid).then(setGameHistory).catch(() => {});
    }
  }, [user]);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          if (user) await setUserOnline(user.uid, false);
          await logoutUser();
          dispatch({ type: 'LOGOUT' });
        },
      },
    ]);
  };

  const winRate = profile?.gamesPlayed > 0
    ? Math.round((profile.wins / profile.gamesPlayed) * 100)
    : 0;

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profile</Text>
          <TouchableOpacity onPress={handleLogout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Hero */}
        <LinearGradient colors={['#1E1E40', '#0D0D1A']} style={styles.hero}>
          <Text style={styles.avatar}>{profile?.avatar || '👤'}</Text>
          <Text style={styles.username}>{profile?.username}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.rankChip}>
            <Text style={[styles.rankIcon, { color: rank.color }]}>{rank.icon}</Text>
            <Text style={[styles.rankName, { color: rank.color }]}>{rank.name}</Text>
          </View>
          <Text style={styles.eloDisplay}>{profile?.elo || 1200} ELO</Text>
          <View style={styles.tokenDisplay}>
            <Text style={styles.tokenCount}>💎 {profile?.tokens || 0} tokens</Text>
          </View>
        </LinearGradient>

        {/* Stats grid */}
        <View style={styles.statsGrid}>
          <StatCard label="Games" value={profile?.gamesPlayed || 0} icon="🎮" />
          <StatCard label="Wins" value={profile?.wins || 0} icon="✅" color={COLORS.green} />
          <StatCard label="Losses" value={profile?.losses || 0} icon="❌" color={COLORS.red} />
          <StatCard label="Draws" value={profile?.draws || 0} icon="🤝" color={COLORS.gold} />
          <StatCard label="Win Rate" value={`${winRate}%`} icon="📈" color={COLORS.blue} />
          <StatCard label="Streak" value={profile?.winStreak || 0} icon="🔥" color="#FF5722" />
        </View>

        {/* Achievements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Achievements</Text>
          <View style={styles.achievements}>
            {ACHIEVEMENTS.map(ach => {
              const unlocked = profile?.achievements?.includes(ach.id);
              return (
                <View key={ach.id} style={[styles.achievement, !unlocked && styles.achievementLocked]}>
                  <Text style={styles.achievementIcon}>{ach.icon}</Text>
                  <Text style={[styles.achievementName, !unlocked && { color: COLORS.textMuted }]}>
                    {ach.name}
                  </Text>
                  <Text style={styles.achievementDesc}>{ach.description}</Text>
                  <Text style={styles.achievementReward}>+{ach.reward} 💎</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Game History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Games</Text>
          {gameHistory.length === 0 ? (
            <Text style={styles.emptyText}>No games played yet. Start playing!</Text>
          ) : (
            gameHistory.slice(0, 10).map((game, i) => {
              const isWin = game.result === (game.white === user?.uid ? 'white' : 'black');
              const isDraw = game.result === 'draw';
              return (
                <View key={i} style={styles.gameRow}>
                  <View style={[styles.resultDot, { backgroundColor: isDraw ? COLORS.gold : isWin ? COLORS.green : COLORS.red }]} />
                  <Text style={styles.gameOpponent}>vs Opponent</Text>
                  <Text style={styles.gameControl}>{game.timeControl}</Text>
                  <Text style={[styles.gameResult, { color: isDraw ? COLORS.gold : isWin ? COLORS.green : COLORS.red }]}>
                    {isDraw ? 'Draw' : isWin ? 'Win' : 'Loss'}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const StatCard = ({ label, value, icon, color }) => (
  <View style={styles.statCard}>
    <Text style={styles.statIcon}>{icon}</Text>
    <Text style={[styles.statValue, color && { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  backIcon: { color: COLORS.textPrimary, fontSize: 22, padding: 8 },
  headerTitle: { flex: 1, color: COLORS.textPrimary, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  logoutText: { color: COLORS.red, fontSize: 15, padding: 8 },
  hero: { padding: 32, alignItems: 'center' },
  avatar: { fontSize: 56, marginBottom: 12 },
  username: { color: COLORS.textPrimary, fontSize: 24, fontWeight: '900', marginBottom: 4 },
  email: { color: COLORS.textSecondary, fontSize: 14, marginBottom: 12 },
  rankChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.bgElevated, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, marginBottom: 8 },
  rankIcon: { fontSize: 18 },
  rankName: { fontSize: 16, fontWeight: '700' },
  eloDisplay: { color: COLORS.gold, fontSize: 32, fontWeight: '900', marginBottom: 8 },
  tokenDisplay: { backgroundColor: COLORS.bgCard, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  tokenCount: { color: COLORS.gold, fontSize: 16, fontWeight: '600' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 8 },
  statCard: { flex: 1, minWidth: '30%', backgroundColor: COLORS.bgCard, borderRadius: 12, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: COLORS.bgHighlight },
  statIcon: { fontSize: 22, marginBottom: 6 },
  statValue: { color: COLORS.textPrimary, fontSize: 22, fontWeight: '900' },
  statLabel: { color: COLORS.textSecondary, fontSize: 11, marginTop: 2 },
  section: { padding: 16 },
  sectionTitle: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 12, textTransform: 'uppercase' },
  achievements: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  achievement: { backgroundColor: COLORS.bgCard, borderRadius: 12, padding: 12, alignItems: 'center', width: '30%', minWidth: 90, borderWidth: 1, borderColor: COLORS.gold + '40' },
  achievementLocked: { borderColor: COLORS.bgHighlight, opacity: 0.5 },
  achievementIcon: { fontSize: 24, marginBottom: 4 },
  achievementName: { color: COLORS.textPrimary, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  achievementDesc: { color: COLORS.textMuted, fontSize: 9, textAlign: 'center', marginTop: 2 },
  achievementReward: { color: COLORS.gold, fontSize: 11, marginTop: 4 },
  gameRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.bgHighlight, gap: 10 },
  resultDot: { width: 10, height: 10, borderRadius: 5 },
  gameOpponent: { flex: 1, color: COLORS.textPrimary, fontSize: 15 },
  gameControl: { color: COLORS.textSecondary, fontSize: 13 },
  gameResult: { fontSize: 15, fontWeight: '700', minWidth: 40, textAlign: 'right' },
  emptyText: { color: COLORS.textMuted, textAlign: 'center', paddingVertical: 24, fontSize: 15 },
});
