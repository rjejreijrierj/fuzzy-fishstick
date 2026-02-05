# Factory of Plex - Multiplayer Guide

## Running Locally

### 1. Start the Backend Server

```bash
cd server
npm install
npm run dev
```

The server will start on `http://localhost:3000`

### 2. Start the Game Client

In a new terminal:

```bash
cd Factory-of-plex
npm install
npm run dev
```

The game will start on `http://localhost:5173`

### 3. Play Multiplayer

1. Go to `http://localhost:5173`
2. Choose **Multiplayer**
3. Enter your player name
4. Choose lobby option:
   - **Create Public Lobby** - Friends join from random lobby list
   - **Create Private Lobby** - Get a 6-character code to share with friends
   - **Join Random Lobby** - Join someone's public lobby
   - **Join by Code** - Enter a 6-character code to join private lobby

### Features

✅ **Voice Chat** - Press M to mute/unmute microphone
✅ **Shared Item Collection** - When anyone collects an item, ALL players' counters increase
✅ **Real-time Sync** - All actions synchronized via Socket.io

### Deployment (Optional)

For 24/7 multiplayer with friends, deploy to:
- **Railway.app** (recommended, free tier)
- **Render.com** (free tier)
- **Heroku** (paid now)

Just push the `server` folder to any Node.js hosting and update the `serverUrl` in `MultiplayerManager.ts`
