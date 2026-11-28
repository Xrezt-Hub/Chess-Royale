// ============================================================
// CHESS ROYALE — Global State Store (React Context)
// ============================================================

import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthChange, getUserProfile, setUserOnline } from '../services/firebase';

const AppContext = createContext();

const initialState = {
  user: null,
  profile: null,
  isLoading: true,
  isAuthenticated: false,
  settings: {
    soundEnabled: true,
    vibrationEnabled: true,
    showCoordinates: true,
    autoPromoteToQueen: true,
    boardFlip: false,
    animationSpeed: 'normal',
    theme: 'dark',
  },
  activeGame: null,
  pendingChallenges: [],
  notifications: [],
};

const reducer = (state, action) => {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload, isAuthenticated: !!action.payload, isLoading: false };
    case 'SET_PROFILE':
      return { ...state, profile: action.payload };
    case 'UPDATE_PROFILE':
      return { ...state, profile: { ...state.profile, ...action.payload } };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case 'SET_ACTIVE_GAME':
      return { ...state, activeGame: action.payload };
    case 'SET_CHALLENGES':
      return { ...state, pendingChallenges: action.payload };
    case 'ADD_NOTIFICATION':
      return { ...state, notifications: [action.payload, ...state.notifications].slice(0, 20) };
    case 'CLEAR_NOTIFICATIONS':
      return { ...state, notifications: [] };
    case 'LOGOUT':
      return { ...initialState, isLoading: false };
    default:
      return state;
  }
};

export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    loadSettings();
    const unsubscribe = onAuthChange(async (user) => {
      if (user) {
        dispatch({ type: 'SET_USER', payload: user });
        const profile = await getUserProfile(user.uid);
        dispatch({ type: 'SET_PROFILE', payload: profile });
        setUserOnline(user.uid, true);
      } else {
        dispatch({ type: 'SET_USER', payload: null });
        dispatch({ type: 'SET_PROFILE', payload: null });
      }
    });
    return unsubscribe;
  }, []);

  const loadSettings = async () => {
    try {
      const saved = await AsyncStorage.getItem('settings');
      if (saved) dispatch({ type: 'UPDATE_SETTINGS', payload: JSON.parse(saved) });
    } catch {}
  };

  const updateSettings = async (newSettings) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: newSettings });
    try {
      const merged = { ...state.settings, ...newSettings };
      await AsyncStorage.setItem('settings', JSON.stringify(merged));
    } catch {}
  };

  return (
    <AppContext.Provider value={{ state, dispatch, updateSettings }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
