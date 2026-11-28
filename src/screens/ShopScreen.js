// ============================================================
// CHESS ROYALE — Shop Screen
// ============================================================

import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  FlatList, Alert, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SHOP_ITEMS } from '../constants';
import { useApp } from '../store/AppStore';
import { purchaseItem, equipItem, updateUserProfile } from '../services/firebase';

const { width } = Dimensions.get('window');

export default function ShopScreen({ navigation }) {
  const { state, dispatch } = useApp();
  const { profile } = state;

  const [activeTab, setActiveTab] = useState('boards');
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(false);

  const purchasedItems = profile?.purchasedItems || [];
  const currentBoard = profile?.board || 'classic';
  const currentPieces = profile?.pieceSet || 'classic';

  const handlePurchase = async (item) => {
    if (purchasedItems.includes(item.id)) {
      await equipItemHandler(item);
      return;
    }

    if (profile?.tokens < item.price) {
      Alert.alert('Not Enough Tokens', `You need ${item.price - profile?.tokens} more tokens.`);
      return;
    }

    Alert.alert(
      `Buy ${item.name}?`,
      `This will cost ${item.price} 💎 tokens.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Purchase',
          onPress: async () => {
            setLoading(true);
            try {
              await purchaseItem(state.user.uid, item);
              dispatch({ type: 'UPDATE_PROFILE', payload: {
                tokens: profile.tokens - item.price,
                purchasedItems: [...purchasedItems, item.id],
              }});
              await equipItemHandler(item);
              Alert.alert('Purchased!', `${item.name} has been added to your collection.`);
            } catch (e) {
              Alert.alert('Error', e.message || 'Purchase failed.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const equipItemHandler = async (item) => {
    const type = activeTab === 'boards' ? 'board' : 'pieceSet';
    await equipItem(state.user.uid, type, item.id);
    dispatch({ type: 'UPDATE_PROFILE', payload: { [type]: item.id } });
  };

  const items = SHOP_ITEMS[activeTab] || [];

  const isOwned = (item) => item.price === 0 || purchasedItems.includes(item.id);
  const isEquipped = (item) => {
    if (activeTab === 'boards') return currentBoard === item.id;
    if (activeTab === 'pieces') return currentPieces === item.id;
    return false;
  };

  const renderBoardPreview = (item) => (
    <View style={styles.boardPreview}>
      {[0, 1, 2, 3].map(row => (
        <View key={row} style={styles.boardRow}>
          {[0, 1, 2, 3].map(col => (
            <View
              key={col}
              style={[
                styles.boardCell,
                { backgroundColor: (row + col) % 2 === 0 ? item.light : item.dark }
              ]}
            />
          ))}
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Shop</Text>
          <View style={styles.tokenBadge}>
            <Text style={styles.tokenText}>💎 {profile?.tokens || 0}</Text>
          </View>
        </View>
      </SafeAreaView>

      {/* Daily bonus */}
      <View style={styles.dailyBonus}>
        <LinearGradient colors={['#1E1E40', '#141428']} style={styles.dailyGradient}>
          <Text style={styles.dailyIcon}>🎁</Text>
          <View style={styles.dailyInfo}>
            <Text style={styles.dailyTitle}>Daily Reward</Text>
            <Text style={styles.dailyDesc}>Play a game to earn tokens!</Text>
          </View>
          <View style={styles.dailyReward}>
            <Text style={styles.dailyRewardText}>+25 💎</Text>
          </View>
        </LinearGradient>
      </View>

      {/* Token packages */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Token Packages</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { amount: 100, bonus: 0, price: '$0.99', emoji: '💎' },
            { amount: 500, bonus: 50, price: '$3.99', emoji: '💎💎' },
            { amount: 1200, bonus: 200, price: '$7.99', emoji: '💎💎💎', best: true },
            { amount: 2500, bonus: 500, price: '$14.99', emoji: '👑' },
          ].map((pkg) => (
            <TouchableOpacity
              key={pkg.amount}
              style={[styles.tokenPkg, pkg.best && styles.tokenPkgBest]}
              onPress={() => Alert.alert('Coming Soon', 'In-app purchases coming in v1.1!')}
            >
              {pkg.best && (
                <LinearGradient colors={COLORS.goldGradient} style={styles.bestBadge}>
                  <Text style={styles.bestText}>BEST</Text>
                </LinearGradient>
              )}
              <Text style={styles.pkgEmoji}>{pkg.emoji}</Text>
              <Text style={styles.pkgAmount}>{pkg.amount}</Text>
              {pkg.bonus > 0 && <Text style={styles.pkgBonus}>+{pkg.bonus} bonus</Text>}
              <Text style={styles.pkgPrice}>{pkg.price}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Tab selector */}
      <View style={styles.tabs}>
        {['boards', 'pieces', 'avatars'].map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Items grid */}
      <FlatList
        data={items}
        numColumns={2}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.gridRow}
        renderItem={({ item }) => {
          const owned = isOwned(item);
          const equipped = isEquipped(item);

          return (
            <TouchableOpacity
              style={[styles.itemCard, equipped && styles.itemCardEquipped]}
              onPress={() => handlePurchase(item)}
              disabled={loading}
            >
              {equipped && (
                <View style={styles.equippedBadge}>
                  <Text style={styles.equippedText}>✓ Equipped</Text>
                </View>
              )}

              {/* Preview */}
              {activeTab === 'boards' ? (
                renderBoardPreview(item)
              ) : (
                <Text style={styles.itemEmoji}>
                  {activeTab === 'pieces' ? '♟♛♚' : item.id === 'default' ? '👤' :
                   item.id === 'knight' ? '♞' : item.id === 'king' ? '♚' :
                   item.id === 'queen' ? '♛' : item.id === 'dragon' ? '🐉' : '🧙'}
                </Text>
              )}

              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemDesc} numberOfLines={1}>{item.description}</Text>

              <View style={styles.itemFooter}>
                {owned ? (
                  <View style={[styles.itemBtn, equipped ? styles.itemBtnEquipped : styles.itemBtnOwned]}>
                    <Text style={styles.itemBtnText}>{equipped ? '✓ Using' : 'Equip'}</Text>
                  </View>
                ) : (
                  <LinearGradient colors={COLORS.goldGradient} style={styles.itemBtn}>
                    <Text style={[styles.itemBtnText, { color: '#000' }]}>💎 {item.price}</Text>
                  </LinearGradient>
                )}
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { padding: 8 },
  backIcon: { color: COLORS.textPrimary, fontSize: 22 },
  headerTitle: { flex: 1, color: COLORS.textPrimary, fontSize: 22, fontWeight: '800', textAlign: 'center' },
  tokenBadge: { backgroundColor: COLORS.bgCard, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: COLORS.gold },
  tokenText: { color: COLORS.gold, fontWeight: '700', fontSize: 15 },
  dailyBonus: { marginHorizontal: 16, marginBottom: 16, borderRadius: 12, overflow: 'hidden' },
  dailyGradient: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: COLORS.gold + '40' },
  dailyIcon: { fontSize: 28, marginRight: 12 },
  dailyInfo: { flex: 1 },
  dailyTitle: { color: COLORS.textPrimary, fontSize: 16, fontWeight: '700' },
  dailyDesc: { color: COLORS.textSecondary, fontSize: 13 },
  dailyReward: { backgroundColor: COLORS.gold + '20', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  dailyRewardText: { color: COLORS.gold, fontWeight: '700' },
  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700', letterSpacing: 1, marginBottom: 10, textTransform: 'uppercase' },
  tokenPkg: { backgroundColor: COLORS.bgCard, borderRadius: 14, padding: 16, marginRight: 10, alignItems: 'center', width: 110, borderWidth: 1, borderColor: COLORS.bgHighlight },
  tokenPkgBest: { borderColor: COLORS.gold, backgroundColor: COLORS.bgHighlight },
  bestBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, marginBottom: 6 },
  bestText: { color: '#000', fontSize: 10, fontWeight: '900' },
  pkgEmoji: { fontSize: 28, marginBottom: 6 },
  pkgAmount: { color: COLORS.textPrimary, fontSize: 20, fontWeight: '900' },
  pkgBonus: { color: COLORS.green, fontSize: 11, marginTop: 2 },
  pkgPrice: { color: COLORS.gold, fontSize: 16, fontWeight: '700', marginTop: 8 },
  tabs: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 16, backgroundColor: COLORS.bgCard, borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: COLORS.bgHighlight },
  tabText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 14 },
  tabTextActive: { color: COLORS.gold },
  grid: { paddingHorizontal: 10, paddingBottom: 40 },
  gridRow: { justifyContent: 'space-between', marginBottom: 12 },
  itemCard: { width: (width - 36) / 2, backgroundColor: COLORS.bgCard, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: COLORS.bgHighlight, alignItems: 'center' },
  itemCardEquipped: { borderColor: COLORS.gold },
  equippedBadge: { position: 'absolute', top: 8, right: 8, backgroundColor: COLORS.gold, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2 },
  equippedText: { color: '#000', fontSize: 9, fontWeight: '800' },
  boardPreview: { width: 60, height: 60, borderRadius: 6, overflow: 'hidden', marginBottom: 10 },
  boardRow: { flexDirection: 'row', flex: 1 },
  boardCell: { flex: 1 },
  itemEmoji: { fontSize: 36, marginBottom: 10 },
  itemName: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  itemDesc: { color: COLORS.textSecondary, fontSize: 11, textAlign: 'center', marginTop: 2, marginBottom: 10 },
  itemFooter: { width: '100%' },
  itemBtn: { width: '100%', paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  itemBtnOwned: { backgroundColor: COLORS.bgElevated },
  itemBtnEquipped: { backgroundColor: COLORS.gold + '20' },
  itemBtnText: { color: COLORS.textPrimary, fontWeight: '700', fontSize: 13 },
});
