import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants';

export default function GameTimer({ timeMs, isActive, onTimeout, color }) {
  const [displayTime, setDisplayTime] = useState(timeMs);
  const intervalRef = useRef(null);
  const lastTickRef = useRef(Date.now());

  useEffect(() => {
    setDisplayTime(timeMs);
  }, [timeMs]);

  useEffect(() => {
    if (isActive) {
      lastTickRef.current = Date.now();
      intervalRef.current = setInterval(() => {
        const now = Date.now();
        const elapsed = now - lastTickRef.current;
        lastTickRef.current = now;
        setDisplayTime(prev => {
          const next = Math.max(0, prev - elapsed);
          if (next <= 0) {
            clearInterval(intervalRef.current);
            onTimeout?.();
          }
          return next;
        });
      }, 100);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [isActive]);

  const formatTime = (ms) => {
    const totalSeconds = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    if (minutes === 0 && totalSeconds <= 10) {
      // Show deciseconds when low
      const deciseconds = Math.floor((ms % 1000) / 100);
      return `${seconds}.${deciseconds}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const isLow = displayTime < 30000;
  const isCritical = displayTime < 10000;

  return (
    <View style={[
      styles.container,
      isActive && styles.active,
      isCritical && styles.critical,
    ]}>
      <Text style={styles.colorLabel}>{color === 'white' ? '♔' : '♚'}</Text>
      <Text style={[
        styles.time,
        isLow && styles.timeLow,
        isCritical && styles.timeCritical,
        isActive && styles.timeActive,
      ]}>
        {formatTime(displayTime)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.bgCard,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    minWidth: 120,
  },
  active: {
    borderColor: COLORS.gold,
    backgroundColor: COLORS.bgHighlight,
  },
  critical: {
    borderColor: COLORS.red,
    backgroundColor: 'rgba(224,82,82,0.15)',
  },
  colorLabel: {
    fontSize: 20,
  },
  time: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 1,
    minWidth: 70,
    textAlign: 'center',
  },
  timeActive: { color: COLORS.textPrimary },
  timeLow: { color: '#FF9800' },
  timeCritical: { color: COLORS.red },
});
