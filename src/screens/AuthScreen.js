// ============================================================
// CHESS ROYALE — Auth Screen (Login / Register)
// ============================================================

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../constants';
import { registerUser, loginUser } from '../services/firebase';

export default function AuthScreen() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async () => {
    if (!email || !password || (!isLogin && !username)) {
      Alert.alert('Missing fields', 'Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Password too short', 'Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        await loginUser(email, password);
      } else {
        if (username.length < 3) {
          Alert.alert('Username too short', 'Must be at least 3 characters.');
          setLoading(false);
          return;
        }
        await registerUser(email, password, username);
      }
      // Auth state change handled by AppStore
    } catch (e) {
      let msg = e.message || 'Authentication failed.';
      if (msg.includes('user-not-found') || msg.includes('wrong-password')) {
        msg = 'Invalid email or password.';
      } else if (msg.includes('email-already-in-use')) {
        msg = 'This email is already registered.';
      } else if (msg.includes('invalid-email')) {
        msg = 'Please enter a valid email address.';
      }
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#0D0D1A', '#141428', '#1A1A35']} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <SafeAreaView edges={['top']}>

            {/* Logo */}
            <View style={styles.logoContainer}>
              <Text style={styles.logoEmoji}>♟</Text>
              <Text style={styles.logoTitle}>Chess Royale</Text>
              <Text style={styles.logoSub}>Play chess with the world</Text>
            </View>

            {/* Card */}
            <View style={styles.card}>
              {/* Tab switcher */}
              <View style={styles.tabs}>
                <TouchableOpacity
                  style={[styles.tab, isLogin && styles.tabActive]}
                  onPress={() => setIsLogin(true)}
                >
                  <Text style={[styles.tabText, isLogin && styles.tabTextActive]}>Login</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tab, !isLogin && styles.tabActive]}
                  onPress={() => setIsLogin(false)}
                >
                  <Text style={[styles.tabText, !isLogin && styles.tabTextActive]}>Register</Text>
                </TouchableOpacity>
              </View>

              {/* Fields */}
              {!isLogin && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Username</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your username"
                    placeholderTextColor={COLORS.textMuted}
                    value={username}
                    onChangeText={setUsername}
                    autoCapitalize="none"
                    maxLength={20}
                  />
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your email"
                  placeholderTextColor={COLORS.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Password</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your password"
                  placeholderTextColor={COLORS.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>

              {/* Submit button */}
              <TouchableOpacity
                style={styles.submitBtn}
                onPress={handleAuth}
                disabled={loading}
                activeOpacity={0.85}
              >
                <LinearGradient colors={COLORS.goldGradient} style={styles.submitGradient}>
                  {loading ? (
                    <ActivityIndicator color="#000" />
                  ) : (
                    <Text style={styles.submitText}>
                      {isLogin ? 'Sign In' : 'Create Account'}
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              {/* New player bonus */}
              {!isLogin && (
                <View style={styles.bonusBox}>
                  <Text style={styles.bonusText}>🎁 New players get 500 tokens!</Text>
                </View>
              )}
            </View>

            {/* Features */}
            <View style={styles.features}>
              {[
                { icon: '🌍', text: 'Play with millions of players worldwide' },
                { icon: '🤖', text: 'Practice against AI at any level' },
                { icon: '📈', text: 'Track your ELO and improvement' },
                { icon: '💎', text: 'Customise your pieces and boards' },
              ].map((f, i) => (
                <View key={i} style={styles.featureRow}>
                  <Text style={styles.featureIcon}>{f.icon}</Text>
                  <Text style={styles.featureText}>{f.text}</Text>
                </View>
              ))}
            </View>

          </SafeAreaView>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, padding: 24 },
  logoContainer: { alignItems: 'center', marginTop: 20, marginBottom: 32 },
  logoEmoji: { fontSize: 64, marginBottom: 8 },
  logoTitle: { color: COLORS.gold, fontSize: 36, fontWeight: '900', letterSpacing: 1 },
  logoSub: { color: COLORS.textSecondary, fontSize: 16, marginTop: 4 },
  card: { backgroundColor: COLORS.bgCard, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: COLORS.bgHighlight, marginBottom: 24 },
  tabs: { flexDirection: 'row', backgroundColor: COLORS.bg, borderRadius: 12, padding: 4, marginBottom: 24 },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: COLORS.bgHighlight },
  tabText: { color: COLORS.textSecondary, fontSize: 16, fontWeight: '600' },
  tabTextActive: { color: COLORS.gold },
  inputGroup: { marginBottom: 16 },
  inputLabel: { color: COLORS.textSecondary, fontSize: 13, fontWeight: '600', marginBottom: 8, letterSpacing: 0.5 },
  input: { backgroundColor: COLORS.bgElevated, borderRadius: 12, padding: 14, color: COLORS.textPrimary, fontSize: 16, borderWidth: 1, borderColor: COLORS.bgHighlight },
  submitBtn: { marginTop: 8, borderRadius: 14, overflow: 'hidden' },
  submitGradient: { padding: 16, alignItems: 'center' },
  submitText: { color: '#000', fontSize: 18, fontWeight: '900' },
  bonusBox: { marginTop: 16, backgroundColor: COLORS.green + '15', borderRadius: 10, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.green + '40' },
  bonusText: { color: COLORS.green, fontWeight: '600', fontSize: 14 },
  features: { gap: 12 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: { fontSize: 24, width: 32, textAlign: 'center' },
  featureText: { color: COLORS.textSecondary, fontSize: 15, flex: 1 },
});
