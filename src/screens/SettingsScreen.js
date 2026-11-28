import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Switch, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS } from '../constants';
import { useApp } from '../store/AppStore';

export default function SettingsScreen({ navigation }) {
  const { state, updateSettings } = useApp();
  const { settings } = state;

  const toggle = (key) => updateSettings({ [key]: !settings[key] });

  const SettingRow = ({ label, desc, settingKey, type = 'switch', options, value, onChange }) => (
    <View style={styles.row}>
      <View style={styles.rowInfo}>
        <Text style={styles.rowLabel}>{label}</Text>
        {desc && <Text style={styles.rowDesc}>{desc}</Text>}
      </View>
      {type === 'switch' && (
        <Switch
          value={settings[settingKey]}
          onValueChange={() => toggle(settingKey)}
          trackColor={{ false: COLORS.bgElevated, true: COLORS.gold + '80' }}
          thumbColor={settings[settingKey] ? COLORS.gold : COLORS.textMuted}
        />
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll}>
        <SectionHeader title="Gameplay" />
        <SettingRow label="Auto-promote to Queen" desc="Skip promotion dialog" settingKey="autoPromoteToQueen" />
        <SettingRow label="Show Coordinates" desc="Display file and rank labels" settingKey="showCoordinates" />
        <SettingRow label="Board Flip" desc="Flip board for local games" settingKey="boardFlip" />

        <SectionHeader title="Audio & Haptics" />
        <SettingRow label="Sound Effects" desc="Move sounds and notifications" settingKey="soundEnabled" />
        <SettingRow label="Vibration" desc="Haptic feedback on moves" settingKey="vibrationEnabled" />

        <SectionHeader title="Account" />
        <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('Profile')}>
          <Text style={styles.linkLabel}>View Profile</Text>
          <Text style={styles.linkArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('Shop')}>
          <Text style={styles.linkLabel}>Shop & Customisation</Text>
          <Text style={styles.linkArrow}>›</Text>
        </TouchableOpacity>

        <SectionHeader title="About" />
        <View style={styles.aboutCard}>
          <Text style={styles.aboutTitle}>♟ Chess Royale</Text>
          <Text style={styles.aboutVersion}>Version 1.0.0</Text>
          <Text style={styles.aboutDesc}>
            A professional chess app with online multiplayer, ELO ranking, and deep game analysis. Built with React Native & Firebase.
          </Text>
        </View>

        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
}

const SectionHeader = ({ title }) => (
  <Text style={styles.sectionHeader}>{title}</Text>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  backIcon: { color: COLORS.textPrimary, fontSize: 22, padding: 8 },
  headerTitle: { flex: 1, color: COLORS.textPrimary, fontSize: 20, fontWeight: '800', textAlign: 'center' },
  scroll: { padding: 16 },
  sectionHeader: { color: COLORS.textSecondary, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginTop: 20, marginBottom: 8, paddingLeft: 4 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.bgCard, borderRadius: 12, padding: 16, marginBottom: 8, borderWidth: 1, borderColor: COLORS.bgHighlight },
  rowInfo: { flex: 1 },
  rowLabel: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '600' },
  rowDesc: { color: COLORS.textSecondary, fontSize: 12, marginTop: 2 },
  linkRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.bgCard, borderRadius: 12, padding: 16, marginBottom: 8, borderWidth: 1, borderColor: COLORS.bgHighlight },
  linkLabel: { flex: 1, color: COLORS.textPrimary, fontSize: 15, fontWeight: '600' },
  linkArrow: { color: COLORS.textSecondary, fontSize: 20 },
  aboutCard: { backgroundColor: COLORS.bgCard, borderRadius: 14, padding: 20, borderWidth: 1, borderColor: COLORS.bgHighlight, alignItems: 'center', marginTop: 8 },
  aboutTitle: { color: COLORS.gold, fontSize: 22, fontWeight: '900', marginBottom: 4 },
  aboutVersion: { color: COLORS.textSecondary, fontSize: 14, marginBottom: 12 },
  aboutDesc: { color: COLORS.textSecondary, fontSize: 14, textAlign: 'center', lineHeight: 20 },
});
