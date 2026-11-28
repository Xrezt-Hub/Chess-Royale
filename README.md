# ♟ Chess Royale

A professional multiplayer chess app built with React Native & Expo — with ELO ranking, bot matches, friends, a token shop, and AI game analysis.

---

## Features

- **Online Multiplayer** — real-time matchmaking against global players, ELO-based pairing
- **Friends System** — add friends, challenge them, see who's online
- **Bot Matches** — 6 difficulty levels from Rookie (400) to Grandmaster (2400)
- **Local Pass & Play** — two players on one device
- **ELO Rating** — accurate K-factor system, rank up from Pawn to Grandmaster
- **Token Economy** — earn tokens by playing, spend in the shop
- **Shop** — 8 board themes, 6 piece sets, avatars
- **Game Analysis** — post-game move quality review (blunders, mistakes, good moves)
- **Draw & Resign** — full game control options
- **Leaderboard** — global top 100 players
- **Achievements** — unlock rewards for milestones
- **Dark UI** — premium gold & deep navy aesthetic

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native + Expo 51 |
| Navigation | React Navigation 6 |
| Auth & DB | Firebase (Auth + Firestore + RTDB) |
| Chess Logic | chess.js |
| AI Engine | Custom Minimax + Alpha-Beta Pruning |
| Fonts | Google Fonts (Inter, Playfair Display) |
| Haptics | Expo Haptics |
| Storage | AsyncStorage |

---

## Setup Guide (Step by Step)

### 1. Clone & install

```bash
git clone https://github.com/YOUR_USERNAME/chess-royale.git
cd chess-royale
npm install
```

### 2. Create Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click **Add project** → name it "chess-royale"
3. Enable **Authentication** → Sign-in method → **Email/Password**
4. Enable **Cloud Firestore** → Start in test mode
5. Enable **Realtime Database** → Start in test mode (US region recommended)
6. Go to **Project Settings** → **Your apps** → Add Web App → Copy config

### 3. Add Firebase config

Edit `src/services/firebase.js` and replace the placeholder config:

```js
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### 4. Firebase Security Rules

**Firestore Rules** (Firebase Console → Firestore → Rules):
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId;
    }
    match /games/{gameId} {
      allow read, write: if request.auth != null;
    }
    match /friendRequests/{id} {
      allow read, write: if request.auth != null;
    }
    match /challenges/{id} {
      allow read, write: if request.auth != null;
    }
  }
}
```

**Realtime Database Rules** (Firebase Console → RTDB → Rules):
```json
{
  "rules": {
    "games": {
      "$gameId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    },
    "matchmaking": {
      ".read": "auth != null",
      ".write": "auth != null"
    },
    "presence": {
      "$uid": {
        ".read": "auth != null",
        ".write": "auth.uid == $uid"
      }
    }
  }
}
```

### 5. Run locally

```bash
# Install Expo CLI globally if not installed
npm install -g expo-cli

# Start development server
npx expo start

# Scan QR code with Expo Go app on your phone
```

---

## Building the APK

### Option A: Using EAS Build (Recommended — builds in cloud, free)

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Configure project (run once)
eas build:configure

# Update app.json with your EAS project ID
# (EAS will tell you the ID after `eas build:configure`)

# Build APK (free tier — takes ~15 min in cloud)
eas build --platform android --profile preview

# Download APK from the link EAS gives you
```

### Option B: Local build (requires Android Studio)

```bash
# Generate native code
npx expo prebuild --platform android

# Build debug APK
cd android
./gradlew assembleDebug

# APK location: android/app/build/outputs/apk/debug/app-debug.apk
```

---

## GitHub Actions CI (Auto-build APK on push)

Create `.github/workflows/build.yml`:

```yaml
name: Build Android APK

on:
  push:
    branches: [main]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Setup Expo
        uses: expo/expo-github-action@v8
        with:
          expo-version: latest
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}

      - name: Install dependencies
        run: npm install

      - name: Build APK
        run: eas build --platform android --profile preview --non-interactive
        env:
          EXPO_TOKEN: ${{ secrets.EXPO_TOKEN }}
```

Then add `EXPO_TOKEN` to your GitHub repo secrets (Settings → Secrets → New secret).
Get your token at: https://expo.dev/accounts/[username]/settings/access-tokens

---

## Project Structure

```
chess-royale/
├── App.js                    # Entry point, navigation
├── app.json                  # Expo config
├── eas.json                  # EAS Build config
├── src/
│   ├── constants/            # Colors, fonts, shop items, ELO ranks
│   ├── store/                # Global state (React Context)
│   ├── services/
│   │   ├── firebase.js       # All Firebase operations
│   │   └── chessEngine.js    # Minimax AI, move analysis
│   ├── components/
│   │   ├── ChessBoard.js     # Interactive board
│   │   └── GameTimer.js      # Countdown clock
│   └── screens/
│       ├── AuthScreen.js     # Login / Register
│       ├── HomeScreen.js     # Dashboard, play menu
│       ├── GameScreen.js     # Active game
│       ├── ProfileScreen.js  # Stats, achievements, history
│       ├── ShopScreen.js     # Token shop
│       ├── FriendsScreen.js  # Friend system
│       ├── LeaderboardScreen.js
│       └── SettingsScreen.js
└── assets/                   # App icon, splash screen
```

---

## Customisation

### Add a new board theme
In `src/constants/index.js`, add to `SHOP_ITEMS.boards`:
```js
{ id: 'custom', name: 'My Board', price: 300, description: 'Custom', light: '#...', dark: '#...' }
```

### Adjust bot difficulty
In `src/constants/index.js`, adjust `BOT_LEVELS` depth values.
Higher depth = stronger but slower. Recommended max on mobile: 15.

### Change ELO K-factor
In `src/services/firebase.js`, edit the `calculateElo` function.

### Add new time controls
In `src/constants/index.js`, add to `TIME_CONTROLS` array.

---

## Roadmap / What to add next

- [ ] Push notifications for challenges
- [ ] Puzzles mode
- [ ] Tournament brackets
- [ ] Voice chat during games
- [ ] Opening explorer
- [ ] Stockfish integration via WebAssembly
- [ ] Google Play Store submission
- [ ] In-app purchases (RevenueCat)

---

## Contributing

PRs welcome. Please open an issue first for large changes.

---

## License

MIT © Chess Royale
