// ============================================================
// CHESS ROYALE — Friends Screen
// ============================================================

import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList, TextInput, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, getRank, TIME_CONTROLS } from '../constants';
import { useApp } from '../store/AppStore';
import {
  searchUsers, sendFriendRequest, getFriendRequests, acceptFriendRequest,
  getUserProfile, challengeFriend, watchChallenges,
} from '../services/firebase';

export default function FriendsScreen({ navigation }) {
  const { state } = useApp();
  const { profile, user } = state;

  const [tab, setTab] = useState('friends'); // friends | search | requests
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [friendProfiles, setFriendProfiles] = useState([]);
  const [friendRequests, setFriendRequests] = useState([]);
  const [pendingChallenges, setPendingChallenges] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    // Load friend profiles
    const loadFriends = async () => {
      const friends = profile?.friends || [];
      const profiles = await Promise.all(friends.map(uid => getUserProfile(uid)));
      setFriendProfiles(profiles.filter(Boolean));
    };
    loadFriends();

    // Watch friend requests
    const unsubRequests = getFriendRequests(user.uid, setFriendRequests);
    // Watch challenges
    const unsubChallenges = watchChallenges(user.uid, setPendingChallenges);

    return () => {
      unsubRequests?.();
      unsubChallenges?.();
    };
  }, [user, profile]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    try {
      const results = await searchUsers(searchQuery.trim());
      setSearchResults(results.filter(u => u.uid !== user.uid));
    } catch (e) {
      Alert.alert('Error', 'Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFriend = async (targetUser) => {
    try {
      await sendFriendRequest(user.uid, targetUser.uid);
      Alert.alert('Request Sent', `Friend request sent to ${targetUser.username}!`);
    } catch (e) {
      Alert.alert('Error', 'Failed to send friend request.');
    }
  };

  const handleAcceptRequest = async (request) => {
    try {
      await acceptFriendRequest(request.id, request.from, user.uid);
      setFriendRequests(prev => prev.filter(r => r.id !== request.id));
      Alert.alert('Friend Added!', 'You are now friends.');
    } catch (e) {
      Alert.alert('Error', 'Failed to accept request.');
    }
  };

  const handleChallenge = (friend) => {
    Alert.alert(
      `Challenge ${friend.username}`,
      'Choose time control',
      TIME_CONTROLS.slice(1, 5).map(tc => ({
        text: `${tc.icon} ${tc.display} ${tc.label}`,
        onPress: async () => {
          try {
            await challengeFriend(user.uid, friend.uid, tc.time);
            Alert.alert('Challenge Sent!', `${friend.username} has been challenged to a ${tc.display} game.`);
          } catch (e) {
            Alert.alert('Error', 'Failed to send challenge.');
          }
        },
      })).concat([{ text: 'Cancel', style: 'cancel' }])
    );
  };

  const handleAcceptChallenge = async (challenge) => {
    navigation.navigate('Game', {
      gameId: challenge.id,
      playerColor: 'black', // challenger gets white
      timeControl: challenge.timeControl,
      gameMode: 'online',
    });
  };

  const renderFriend = ({ item }) => {
    const rank = getRank(item.elo || 1200);
    return (
      <View style={styles.friendCard}>
        <View style={styles.friendLeft}>
          <Text style={styles.friendAvatar}>{item.avatar || '👤'}</Text>
          <View style={styles.onlineDot} style={[styles.onlineDot, { backgroundColor: item.isOnline ? COLORS.green : COLORS.textMuted }]} />
        </View>
        <View style={styles.friendInfo}>
          <Text style={styles.friendName}>{item.username}</Text>
          <View style={styles.friendMeta}>
            <Text style={[styles.friendRank, { color: rank.color }]}>{rank.icon} {rank.name}</Text>
            <Text style={styles.friendElo}>{item.elo} ELO</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.challengeBtn} onPress={() => handleChallenge(item)}>
          <Text style={styles.challengeBtnText}>⚔️ Play</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderSearchResult = ({ item }) => {
    const isFriend = profile?.friends?.includes(item.uid);
    const rank = getRank(item.elo || 1200);
    return (
      <View style={styles.friendCard}>
        <Text style={styles.friendAvatar}>{item.avatar || '👤'}</Text>
        <View style={styles.friendInfo}>
          <Text style={styles.friendName}>{item.username}</Text>
          <Text style={[styles.friendRank, { color: rank.color }]}>{rank.icon} {item.elo} ELO</Text>
        </View>
        {isFriend ? (
          <Text style={styles.alreadyFriend}>✓ Friend</Text>
        ) : (
          <TouchableOpacity style={styles.addBtn} onPress={() => handleAddFriend(item)}>
            <Text style={styles.addBtnText}>+ Add</Text>
          </TouchableOpacity>
        )}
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
          <Text style={styles.headerTitle}>Friends</Text>
          <View style={styles.headerRight}>
            {friendRequests.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{friendRequests.length}</Text>
              </View>
            )}
          </View>
        </View>
      </SafeAreaView>

      {/* Incoming challenges */}
      {pendingChallenges.length > 0 && (
        <View style={styles.challengeBanner}>
          {pendingChallenges.map(challenge => (
            <View key={challenge.id} style={styles.challengeRow}>
              <Text style={styles.challengeText}>⚔️ You were challenged!</Text>
              <TouchableOpacity style={styles.acceptBtn} onPress={() => handleAcceptChallenge(challenge)}>
                <Text style={styles.acceptBtnText}>Accept</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Tabs */}
      <View style={styles.tabs}>
        {[
          { key: 'friends', label: 'Friends', count: friendProfiles.length },
          { key: 'search', label: 'Find', count: null },
          { key: 'requests', label: 'Requests', count: friendRequests.length },
        ].map(t => (
          <TouchableOpacity
            key={t.key}
            style={[styles.tab, tab === t.key && styles.tabActive]}
            onPress={() => setTab(t.key)}
          >
            <Text style={[styles.tabText, tab === t.key && styles.tabTextActive]}>
              {t.label} {t.count > 0 ? `(${t.count})` : ''}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      {tab === 'search' && (
        <View style={styles.searchContainer}>
          <View style={styles.searchRow}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by username..."
              placeholderTextColor={COLORS.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              autoCapitalize="none"
            />
            <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
              <Text style={styles.searchBtnText}>Search</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={searchResults}
            keyExtractor={item => item.uid}
            renderItem={renderSearchResult}
            ListEmptyComponent={<Text style={styles.emptyText}>Search for players by username</Text>}
          />
        </View>
      )}

      {tab === 'friends' && (
        <FlatList
          data={friendProfiles}
          keyExtractor={item => item.uid}
          renderItem={renderFriend}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>👥</Text>
              <Text style={styles.emptyText}>No friends yet.</Text>
              <Text style={styles.emptySubtext}>Search for players to add them!</Text>
            </View>
          }
        />
      )}

      {tab === 'requests' && (
        <FlatList
          data={friendRequests}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.requestCard}>
              <Text style={styles.requestFrom}>Friend request from {item.from}</Text>
              <View style={styles.requestBtns}>
                <TouchableOpacity style={styles.acceptBtn} onPress={() => handleAcceptRequest(item)}>
                  <Text style={styles.acceptBtnText}>Accept</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.declineBtn}>
                  <Text style={styles.declineBtnText}>Decline</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>No pending friend requests</Text>}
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
  headerRight: { width: 50, alignItems: 'flex-end' },
  badge: { backgroundColor: COLORS.red, borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  challengeBanner: { margin: 12, backgroundColor: COLORS.gold + '20', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: COLORS.gold },
  challengeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  challengeText: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '600' },
  tabs: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 16, backgroundColor: COLORS.bgCard, borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: COLORS.bgHighlight },
  tabText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: COLORS.gold },
  searchContainer: { flex: 1, paddingHorizontal: 16 },
  searchRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  searchInput: { flex: 1, backgroundColor: COLORS.bgCard, borderRadius: 12, padding: 14, color: COLORS.textPrimary, fontSize: 15, borderWidth: 1, borderColor: COLORS.bgHighlight },
  searchBtn: { backgroundColor: COLORS.gold, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' },
  searchBtnText: { color: '#000', fontWeight: '700', fontSize: 15 },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  friendCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.bgCard, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.bgHighlight, gap: 10 },
  friendLeft: { position: 'relative' },
  friendAvatar: { fontSize: 36 },
  onlineDot: { position: 'absolute', bottom: 0, right: 0, width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: COLORS.bg },
  friendInfo: { flex: 1 },
  friendName: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '700' },
  friendMeta: { flexDirection: 'row', gap: 8, marginTop: 2 },
  friendRank: { fontSize: 13, fontWeight: '600' },
  friendElo: { color: COLORS.textSecondary, fontSize: 13 },
  challengeBtn: { backgroundColor: COLORS.bgElevated, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: COLORS.gold + '40' },
  challengeBtnText: { color: COLORS.gold, fontWeight: '700', fontSize: 13 },
  addBtn: { backgroundColor: COLORS.blue + '20', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: COLORS.blue },
  addBtnText: { color: COLORS.blue, fontWeight: '700', fontSize: 13 },
  alreadyFriend: { color: COLORS.green, fontSize: 13, fontWeight: '600' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: COLORS.textSecondary, fontSize: 15, textAlign: 'center' },
  emptySubtext: { color: COLORS.textMuted, fontSize: 13, marginTop: 4 },
  requestCard: { backgroundColor: COLORS.bgCard, borderRadius: 14, padding: 14, marginBottom: 10 },
  requestFrom: { color: COLORS.textPrimary, fontSize: 15, marginBottom: 10 },
  requestBtns: { flexDirection: 'row', gap: 10 },
  acceptBtn: { backgroundColor: COLORS.green, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  acceptBtnText: { color: '#fff', fontWeight: '700' },
  declineBtn: { backgroundColor: COLORS.bgElevated, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  declineBtnText: { color: COLORS.textSecondary, fontWeight: '700' },
});
