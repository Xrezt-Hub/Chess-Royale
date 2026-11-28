import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, getRank } from '../constants';
import { getLeaderboard } from '../services/firebase';
import { useApp } from '../store/AppStore';

export default function LeaderboardScreen({ navigation }) {
  const { state } = useApp();
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getLeaderboard(100)
      .then(setLeaders)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const myRank = leaders.findIndex(l => l.uid === state.user?.uid) + 1;

  const getMedalEmoji = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return null;
  };

  const renderItem = ({ item, index }) => {
    const rank = index + 1;
    const rnk = getRank(item.elo);
    const isMe = item.uid === state.user?.uid;
    const medal = getMedalEmoji(rank);

    return (
      <View style={[styles.row, isMe && styles.rowMe, rank <= 3 && styles.rowTop]}>
        <View style={styles.rankCell}>
          {medal ? (
            <Text style={styles.medal}>{medal}</Text>
          ) : (
            <Text style={styles.rankNum}>#{rank}</Text>
          )}
        </View>
        <Text style={styles.avatar}>{item.avatar || '👤'}</Text>
        <View style={styles.info}>
          <Text style={[styles.username, isMe && { color: COLORS.gold }]}>
            {item.username} {isMe ? '(You)' : ''}
          </Text>
          <Text style={[styles.rankLabel, { color: rnk.color }]}>{rnk.icon} {rnk.name}</Text>
        </View>
        <View style={styles.stats}>
          <Text style={styles.elo}>{item.elo}</Text>
          <Text style={styles.gamesPlayed}>{item.gamesPlayed || 0} games</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>🏆 Leaderboard</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      {myRank > 0 && (
        <View style={styles.myRankBanner}>
          <Text style={styles.myRankText}>Your rank: #{myRank} · {state.profile?.elo} ELO</Text>
        </View>
      )}

      {loading ? (
        <ActivityIndicator color={COLORS.gold} size="large" style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={leaders}
          keyExtractor={item => item.uid}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<Text style={styles.empty}>No players yet. Be the first!</Text>}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  backIcon: { color: COLORS.textPrimary, fontSize: 22, padding: 8 },
  headerTitle: { flex: 1, color: COLORS.textPrimary, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  myRankBanner: { backgroundColor: COLORS.gold + '20', borderRadius: 10, marginHorizontal: 16, marginBottom: 10, padding: 10, alignItems: 'center', borderWidth: 1, borderColor: COLORS.gold },
  myRankText: { color: COLORS.gold, fontWeight: '700', fontSize: 15 },
  list: { paddingHorizontal: 12, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.bgCard, borderRadius: 12, marginBottom: 8, padding: 12, borderWidth: 1, borderColor: COLORS.bgHighlight, gap: 10 },
  rowMe: { borderColor: COLORS.gold, backgroundColor: COLORS.bgHighlight },
  rowTop: { borderColor: COLORS.gold + '40' },
  rankCell: { width: 36, alignItems: 'center' },
  medal: { fontSize: 24 },
  rankNum: { color: COLORS.textSecondary, fontSize: 15, fontWeight: '700' },
  avatar: { fontSize: 28 },
  info: { flex: 1 },
  username: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '700' },
  rankLabel: { fontSize: 12, marginTop: 2 },
  stats: { alignItems: 'flex-end' },
  elo: { color: COLORS.gold, fontSize: 18, fontWeight: '900' },
  gamesPlayed: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  empty: { color: COLORS.textSecondary, textAlign: 'center', paddingTop: 60, fontSize: 16 },
});
