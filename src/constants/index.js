// ============================================================
// CHESS ROYALE — App Constants
// ============================================================

export const COLORS = {
  // Primary backgrounds
  bg: '#0D0D1A',
  bgCard: '#141428',
  bgElevated: '#1A1A35',
  bgHighlight: '#1E1E40',

  // Accent
  gold: '#E8B84B',
  goldLight: '#F5D07A',
  goldDark: '#B8922A',

  // Status
  green: '#4CAF7D',
  red: '#E05252',
  blue: '#5B8DEF',
  purple: '#9B6DFF',

  // Text
  textPrimary: '#F0EFE8',
  textSecondary: '#8C8BA0',
  textMuted: '#52516A',

  // Chess board
  boardLight: '#F0D9B5',
  boardDark: '#B58863',
  boardHighlight: 'rgba(255, 255, 0, 0.4)',
  boardSelected: 'rgba(20, 85, 30, 0.6)',
  boardLastMove: 'rgba(205, 210, 106, 0.4)',
  boardCheck: 'rgba(255, 0, 0, 0.5)',
  boardMove: 'rgba(0, 0, 0, 0.2)',

  // Gradients
  goldGradient: ['#E8B84B', '#B8922A'],
  purpleGradient: ['#9B6DFF', '#6B3FEF'],
  greenGradient: ['#4CAF7D', '#2E8B57'],
  bgGradient: ['#0D0D1A', '#141428'],
};

export const FONTS = {
  display: 'PlayfairDisplay_700Bold',
  displayRegular: 'PlayfairDisplay_400Regular',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
};

export const TIME_CONTROLS = [
  { label: 'Bullet', time: '1+0', display: '1 min', icon: '⚡' },
  { label: 'Bullet', time: '2+1', display: '2+1', icon: '⚡' },
  { label: 'Blitz', time: '3+2', display: '3+2', icon: '🔥' },
  { label: 'Blitz', time: '5+3', display: '5+3', icon: '🔥' },
  { label: 'Rapid', time: '10+0', display: '10 min', icon: '⏱' },
  { label: 'Rapid', time: '15+10', display: '15+10', icon: '⏱' },
  { label: 'Classical', time: '30+0', display: '30 min', icon: '♟' },
];

export const BOT_LEVELS = [
  { name: 'Rookie', elo: 400, depth: 1, description: 'Just learning the rules', avatar: '🤖' },
  { name: 'Amateur', elo: 800, depth: 3, description: 'Knows basic tactics', avatar: '🤖' },
  { name: 'Club Player', elo: 1200, depth: 5, description: 'Plays solid chess', avatar: '🤖' },
  { name: 'Expert', elo: 1600, depth: 8, description: 'Strong tactical player', avatar: '🤖' },
  { name: 'Master', elo: 2000, depth: 12, description: 'Near-master strength', avatar: '🤖' },
  { name: 'Grandmaster', elo: 2400, depth: 18, description: 'Godlike chess mind', avatar: '🤖' },
];

export const SHOP_ITEMS = {
  boards: [
    { id: 'classic', name: 'Classic', price: 0, description: 'The timeless wooden board', light: '#F0D9B5', dark: '#B58863', owned: true },
    { id: 'ocean', name: 'Ocean Depths', price: 200, description: 'Serene blue tones', light: '#A8D8EA', dark: '#2E6DA4' },
    { id: 'forest', name: 'Forest Green', price: 200, description: 'Lush emerald hues', light: '#B8D9B1', dark: '#2D6A4F' },
    { id: 'midnight', name: 'Midnight', price: 300, description: 'Dark elegance', light: '#4A4A6A', dark: '#1A1A3A' },
    { id: 'rose', name: 'Rose Gold', price: 350, description: 'Luxurious rose tones', light: '#E8C5C5', dark: '#C47C7C' },
    { id: 'neon', name: 'Neon Cyber', price: 500, description: 'Futuristic glow', light: '#1A1A2E', dark: '#0F0F1A', neon: true },
    { id: 'marble', name: 'Marble Palace', price: 400, description: 'Italian marble luxury', light: '#E8E8E0', dark: '#8A8A80' },
    { id: 'volcano', name: 'Volcano', price: 450, description: 'Fiery red passion', light: '#FF9B6B', dark: '#8B2500' },
  ],
  pieces: [
    { id: 'classic', name: 'Classic', price: 0, description: 'Traditional Staunton pieces', owned: true },
    { id: 'medieval', name: 'Medieval', price: 300, description: 'Knight, Bishop, King reimagined' },
    { id: 'minimal', name: 'Minimal', price: 250, description: 'Clean geometric design' },
    { id: 'fantasy', name: 'Fantasy', price: 400, description: 'Dragons, wizards, and more' },
    { id: 'neon', name: 'Neon Glow', price: 500, description: 'Glowing futuristic pieces' },
    { id: 'gold', name: 'Gold & Silver', price: 600, description: 'Premium metallic pieces' },
  ],
  avatars: [
    { id: 'default', name: 'Default', price: 0, owned: true },
    { id: 'knight', name: 'Knight', price: 100 },
    { id: 'king', name: 'King', price: 150 },
    { id: 'queen', name: 'Queen', price: 150 },
    { id: 'dragon', name: 'Dragon', price: 300 },
    { id: 'wizard', name: 'Wizard', price: 300 },
  ],
};

export const ACHIEVEMENTS = [
  { id: 'first_win', name: 'First Blood', description: 'Win your first game', icon: '⚔️', reward: 50 },
  { id: 'win_streak_5', name: 'On Fire', description: 'Win 5 games in a row', icon: '🔥', reward: 100 },
  { id: 'elo_1500', name: 'Rising Star', description: 'Reach 1500 ELO', icon: '⭐', reward: 200 },
  { id: 'elo_2000', name: 'Master Mind', description: 'Reach 2000 ELO', icon: '🧠', reward: 500 },
  { id: 'games_100', name: 'Veteran', description: 'Play 100 games', icon: '🎖️', reward: 150 },
  { id: 'sacrifice', name: 'Sacrificial Lamb', description: 'Win after sacrificing a queen', icon: '👑', reward: 100 },
  { id: 'bullet_king', name: 'Bullet King', description: 'Win 10 bullet games', icon: '⚡', reward: 100 },
];

export const ELO_RANKS = [
  { name: 'Pawn', min: 0, max: 999, color: '#8B6914', icon: '♟' },
  { name: 'Knight', min: 1000, max: 1199, color: '#808080', icon: '♞' },
  { name: 'Bishop', min: 1200, max: 1399, color: '#228B22', icon: '♝' },
  { name: 'Rook', min: 1400, max: 1599, color: '#4169E1', icon: '♜' },
  { name: 'Queen', min: 1600, max: 1999, color: '#9B6DFF', icon: '♛' },
  { name: 'King', min: 2000, max: 2399, color: '#E8B84B', icon: '♚' },
  { name: 'Grandmaster', min: 2400, max: 9999, color: '#FF4500', icon: '👑' },
];

export const getRank = (elo) => ELO_RANKS.find(r => elo >= r.min && elo <= r.max) || ELO_RANKS[0];
