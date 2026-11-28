// ============================================================
// CHESS ROYALE — Home Screen
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  Dimensions, StatusBar, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, TIME_CONTROLS, BOT_LEVELS, getRank, ELO_RANKS } from '../constants';
import { useApp } from '../store/AppStore';
import { joinMatchmaking, leaveMatchmaking, watchGame } from '../services/firebase';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const { state } = useApp();
  const { profile } = state;

  const [selectedTimeControl, setSelectedTimeControl] = useState(TIME_CONTROLS[2]);
  const [isMatchmaking, setIsMatchmaking] = useState(false);
  const [matchmakingTime, setMatchmakingTime] = useState(0);

  const rank = getRank(profile?.elo || 1200);

  useEffect(() => {
    let timer;
    if (isMatchmaking) {
      timer = setInterval(() => setMatchmakingTime(t => t + 1), 1000);
    } else {
      setMatchmakingTime(0);
    }
    return () => clearInterval(timer);
  }, [isMatchmaking]);

  const handlePlayOnline = async () => {
    if (isMatchmaking) {
      await leaveMatchmaking(state.user.uid, selectedTimeControl.time);
      setIsMatchmaking(false);
      return;
    }
    setIsMatchmaking(true);
    try {
      const result = await joinMatchmaking(state.user.uid, profile?.elo || 1200, selectedTimeControl.time);
      if (result.gameId) {
        setIsMatchmaking(false);
        navigation.navigate('Game', {
          gameId: result.gameId,
          playerColor: result.color,
          timeControl: selectedTimeControl.time,
          gameMode: 'online',
          opponentData: result.opponentData,
        });
      }
      // If waiting: polling handled by matchmaking watcher
    } catch (e) {
      setIsMatchmaking(false);
      alert('Failed to find match. Please try again.');
    }
  };

  const handlePlayBot = (level) => {
    const color = Math.random() > 0.5 ? 'white' : 'black';
    navigation.navigate('Game', {
      playerColor: color,
      timeControl: selectedTimeControl.time,
      gameMode: 'bot',
      botLevel: level,
    });
  };

  const handlePlayLocal = () => {
    navigation.navigate('Game', {
      playerColor: 'white',
      timeControl: selectedTimeControl.time,
      gameMode: 'local',
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

        {/* ── Header ── */}
        <SafeAreaView edges={['top']}>
          <LinearGradient colors={['#1A1A35', '#0D0D1A']} style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.logoText}>♟ Chess Royale</Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.headerRight}>
              <Text style={styles.headerAvatar}>{profile?.avatar || '👤'}</Text>
            </TouchableOpacity>
          </LinearGradient>
        </SafeAreaView>

        {/* ── Player Stats Card ── */}
        <View style={styles.statsCard}>
          <LinearGradient colors={['#1E1E40', '#141428']} style={styles.statsGradient}>
            <View style={styles.statsTop}>
              <View>
                <Text style={styles.greetingText}>
                  Welcome back, {profile?.username || 'Player'}
                </Text>
                <View style={styles.rankRow}>
                  <Text style={[styles.rankIcon, { color: rank.color }]}>{rank.icon}</Text>
                  <Text style={[styles.rankName, { color: rank.color }]}>{rank.name}</Text>
                </View>
              </View>
              <View style={styles.eloBox}>
                <Text style={styles.eloLabel}>ELO</Text>
                <Text style={styles.eloValue}>{profile?.elo || 1200}</Text>
              </View>
            </View>
            <View style={styles.miniStats}>
              <MiniStat label="W" value={profile?.wins || 0} color={COLORS.green} />
              <View style={styles.statDivider} />
              <MiniStat label="D" value={profile?.draws || 0} color={COLORS.gold} />
              <View style={styles.statDivider} />
              <MiniStat label="L" value={profile?.losses || 0} color={COLORS.red} />
              <View style={styles.statDivider} />
              <MiniStat label="💎" value={profile?.tokens || 0} color={COLORS.gold} />
            </View>
          </LinearGradient>
        </View>

        {/* ── Time Control Selector ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Time Control</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.timeScroll}>
            {TIME_CONTROLS.map((tc) => (
              <TouchableOpacity
                key={tc.time}
                style={[styles.timeBtn, selectedTimeControl.time === tc.time && styles.timeBtnActive]}
                onPress={() => setSelectedTimeControl(tc)}
              >
                <Text style={styles.timeIcon}>{tc.icon}</Text>
                <Text style={[styles.timeLabel, selectedTimeControl.time === tc.time && styles.timeLabelActive]}>
                  {tc.display}
                </Text>
                <Text style={[styles.timeType, selectedTimeControl.time === tc.time && styles.timeTypeActive]}>
                  {tc.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* ── Play Online ── */}
        <View style={styles.section}>
          <TouchableOpacity onPress={handlePlayOnline} activeOpacity={0.85}>
            <LinearGradient
              colors={isMatchmaking ? ['#2E6DA4', '#1A3D5C'] : COLORS.goldGradient}
              style={styles.mainPlayBtn}
            >
              {isMatchmaking ? (
                <>
                  <Text style={styles.mainPlayIcon}>⏳</Text>
                  <Text style={styles.mainPlayText}>Searching... {matchmakingTime}s</Text>
                  <Text style={styles.mainPlaySub}>Tap to cancel</Text>
                </>
              ) : (
                <>
                  <Text style={styles.mainPlayIcon}>🌍</Text>
                  <Text style={[styles.mainPlayText, { color: '#000' }]}>Play Online</Text>
                  <Text style={[styles.mainPlaySub, { color: '#000000AA' }]}>Match with players worldwide</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* ── Other Play Modes ── */}
        <View style={styles.section}>
          <View style={styles.modeGrid}>
            <TouchableOpacity style={styles.modeCard} onPress={() => navigation.navigate('Friends')}>
              <Text style={styles.modeIcon}>👥</Text>
              <Text style={styles.modeTitle}>Friends</Text>
              <Text style={styles.modeSub}>Challenge a friend</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modeCard} onPress={handlePlayLocal}>
              <Text style={styles.modeIcon}>📱</Text>
              <Text style={styles.modeTitle}>Local</Text>
              <Text style={styles.modeSub}>Pass & play</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Play vs Bot ── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Play vs Computer</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {BOT_LEVELS.map((bot, idx) => (
              <TouchableOpacity
                key={bot.name}
                style={styles.botCard}
                onPress={() => handlePlayBot(idx)}
              >
                <Text style={styles.botAvatar}>{bot.avatar}</Text>
                <Text style={styles.botName}>{bot.name}</Text>
                <Text style={styles.botElo}>{bot.elo}</Text>
                <Text style={styles.botDesc}>{bot.description}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* ── Quick Links ── */}
        <View style={styles.section}>
          <View style={styles.quickLinks}>
            <TouchableOpacity style={styles.quickLink} onPress={() => navigation.navigate('Leaderboard')}>
              <Text style={styles.quickLinkIcon}>🏆</Text>
              <Text style={styles.quickLinkText}>Leaderboard</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickLink} onPress={() => navigation.navigate('Shop')}>
              <Text style={styles.quickLinkIcon}>🛍</Text>
              <Text style={styles.quickLinkText}>Shop</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickLink} onPress={() => navigation.navigate('Profile')}>
              <Text style={styles.quickLinkIcon}>📊</Text>
              <Text style={styles.quickLinkText}>Stats</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickLink} onPress={() => navigation.navigate('Settings')}>
              <Text style={styles.quickLinkIcon}>⚙️</Text>
              <Text style={styles.quickLinkText}>Settings</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const MiniStat = ({ label, value, color }) => (
  <View style={styles.miniStat}>
    <Text style={[styles.miniStatVal, { color }]}>{value}</Text>
    <Text style={styles.miniStatLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  scroll: { flexGrow: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  headerLeft: {},
  logoText: { color: COLORS.gold, fontSize: 22, fontWeight: '900', letterSpacing: 0.5 },
  headerRight: {},
  headerAvatar: { fontSize: 32 },
  statsCard: { margin: 16, borderRadius: 16, overflow: 'hidden' },
  statsGradient: { borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.bgHighlight },
  statsTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  greetingText: { color: COLORS.textSecondary, fontSize: 14, marginBottom: 6 },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rankIcon: { fontSize: 24 },
  rankName: { fontSize: 20, fontWeight: '800' },
  eloBox: { alignItems: 'center', backgroundColor: COLORS.bgElevated, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  eloLabel: { color: COLORS.textSecondary, fontSize: 12, marginBottom: 2 },
  eloValue: { color: COLORS.gold, fontSize: 28, fontWeight: '900' },
  miniStats: { flexDirection: 'row', backgroundColor: COLORS.bgElevated, borderRadius: 10, padding: 12 },
  miniStat: { flex: 1, alignItems: 'center' },
  miniStatVal: { fontSize: 20, fontWeight: '800' },
  miniStatLabel: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: COLORS.bgHighlight },
  section: { paddingHorizontal: 16, marginBottom: 20 },
  sectionTitle: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '700', letterSpacing: 1, marginBottom: 10, textTransform: 'uppercase' },
  timeScroll: { flexGrow: 0 },
  timeBtn: { alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, marginRight: 8, backgroundColor: COLORS.bgCard, borderWidth: 1, borderColor: 'transparent', minWidth: 70 },
  timeBtnActive: { borderColor: COLORS.gold, backgroundColor: COLORS.bgHighlight },
  timeIcon: { fontSize: 18, marginBottom: 2 },
  timeLabel: { color: COLORS.textSecondary, fontSize: 15, fontWeight: '700' },
  timeLabelActive: { color: COLORS.gold },
  timeType: { color: COLORS.textMuted, fontSize: 10, marginTop: 1 },
  timeTypeActive: { color: COLORS.goldLight },
  mainPlayBtn: { borderRadius: 16, padding: 24, alignItems: 'center' },
  mainPlayIcon: { fontSize: 36, marginBottom: 8 },
  mainPlayText: { fontSize: 24, fontWeight: '900', color: '#fff' },
  mainPlaySub: { fontSize: 14, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  modeGrid: { flexDirection: 'row', gap: 12 },
  modeCard: { flex: 1, backgroundColor: COLORS.bgCard, borderRadius: 14, padding: 18, alignItems: 'center', borderWidth: 1, borderColor: COLORS.bgHighlight },
  modeIcon: { fontSize: 32, marginBottom: 8 },
  modeTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '700' },
  modeSub: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  botCard: { backgroundColor: COLORS.bgCard, borderRadius: 14, padding: 14, marginRight: 10, alignItems: 'center', width: 110, borderWidth: 1, borderColor: COLORS.bgHighlight },
  botAvatar: { fontSize: 32, marginBottom: 6 },
  botName: { color: COLORS.textPrimary, fontSize: 14, fontWeight: '700' },
  botElo: { color: COLORS.gold, fontSize: 13, fontWeight: '600', marginTop: 2 },
  botDesc: { color: COLORS.textMuted, fontSize: 10, textAlign: 'center', marginTop: 4 },
  quickLinks: { flexDirection: 'row', justifyContent: 'space-around' },
  quickLink: { alignItems: 'center', padding: 12 },
  quickLinkIcon: { fontSize: 28, marginBottom: 6 },
  quickLinkText: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '500' },
});
