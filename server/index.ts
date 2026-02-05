import express from 'express'
import http from 'http'
import { Server, Socket } from 'socket.io'
import cors from 'cors'

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
})

app.use(cors())
app.use(express.json())

interface Lobby {
  id: string
  code?: string
  isPublic: boolean
  host: string
  players: Map<string, PlayerInfo>
  maxPlayers: number
  createdAt: number
}

interface PlayerInfo {
  id: string
  name: string
  socketId: string
  isMuted: boolean
}

const lobbies = new Map<string, Lobby>()
const playerLobbies = new Map<string, string>() // playerId -> lobbyId

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

function generateLobbyCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

io.on('connection', (socket: Socket) => {
  console.log(`Player connected: ${socket.id}`)

  // Create public lobby
  socket.on('create_public_lobby', (playerName: string, callback) => {
    const lobbyId = generateId()
    const playerId = generateId()
    const lobby: Lobby = {
      id: lobbyId,
      isPublic: true,
      host: playerName,
      players: new Map(),
      maxPlayers: 4,
      createdAt: Date.now()
    }

    lobby.players.set(playerId, {
      id: playerId,
      name: playerName,
      socketId: socket.id,
      isMuted: false
    })

    lobbies.set(lobbyId, lobby)
    playerLobbies.set(playerId, lobbyId)
    socket.join(lobbyId)

    console.log(`Public lobby created: ${lobbyId}`)
    callback({
      lobbyId,
      playerId,
      players: Array.from(lobby.players.values())
    })
  })

  // Create private lobby
  socket.on('create_private_lobby', (playerName: string, callback) => {
    const lobbyId = generateId()
    const playerId = generateId()
    const code = generateLobbyCode()
    const lobby: Lobby = {
      id: lobbyId,
      code: code,
      isPublic: false,
      host: playerName,
      players: new Map(),
      maxPlayers: 4,
      createdAt: Date.now()
    }

    lobby.players.set(playerId, {
      id: playerId,
      name: playerName,
      socketId: socket.id,
      isMuted: false
    })

    lobbies.set(lobbyId, lobby)
    playerLobbies.set(playerId, lobbyId)
    socket.join(lobbyId)

    console.log(`Private lobby created: ${lobbyId} with code: ${code}`)
    callback({
      lobbyId,
      playerId,
      code,
      players: Array.from(lobby.players.values())
    })
  })

  // Join public lobby
  socket.on('join_random_lobby', (playerName: string, callback) => {
    const publicLobbies = Array.from(lobbies.values()).filter(
      (l) => l.isPublic && l.players.size < l.maxPlayers
    )

    if (publicLobbies.length === 0) {
      callback({ success: false, error: 'No available lobbies' })
      return
    }

    const lobby = publicLobbies[0]
    const playerId = generateId()

    lobby.players.set(playerId, {
      id: playerId,
      name: playerName,
      socketId: socket.id,
      isMuted: false
    })

    playerLobbies.set(playerId, lobby.id)
    socket.join(lobby.id)

    io.to(lobby.id).emit('player_joined', {
      playerId,
      name: playerName,
      players: Array.from(lobby.players.values())
    })

    console.log(`Player ${playerName} joined lobby: ${lobby.id}`)
    callback({
      success: true,
      lobbyId: lobby.id,
      playerId,
      players: Array.from(lobby.players.values())
    })
  })

  // Join private lobby by code
  socket.on('join_private_lobby', (code: string, playerName: string, callback) => {
    const lobby = Array.from(lobbies.values()).find((l) => l.code === code)

    if (!lobby) {
      callback({ success: false, error: 'Lobby not found' })
      return
    }

    if (lobby.players.size >= lobby.maxPlayers) {
      callback({ success: false, error: 'Lobby is full' })
      return
    }

    const playerId = generateId()
    lobby.players.set(playerId, {
      id: playerId,
      name: playerName,
      socketId: socket.id,
      isMuted: false
    })

    playerLobbies.set(playerId, lobby.id)
    socket.join(lobby.id)

    io.to(lobby.id).emit('player_joined', {
      playerId,
      name: playerName,
      players: Array.from(lobby.players.values())
    })

    console.log(`Player ${playerName} joined private lobby: ${lobby.id}`)
    callback({
      success: true,
      lobbyId: lobby.id,
      playerId,
      players: Array.from(lobby.players.values())
    })
  })

  // Item collected - sync to all players in lobby
  socket.on('item_collected', (data: { lobbyId: string; itemId: string; playerName: string }) => {
    console.log(`Item ${data.itemId} collected by ${data.playerName}`)
    io.to(data.lobbyId).emit('item_collected', {
      itemId: data.itemId,
      playerName: data.playerName
    })
  })

  // Mute status update
  socket.on('mute_status', (data: { lobbyId: string; playerId: string; isMuted: boolean }) => {
    const lobby = lobbies.get(data.lobbyId)
    if (lobby && lobby.players.has(data.playerId)) {
      const player = lobby.players.get(data.playerId)!
      player.isMuted = data.isMuted
      io.to(data.lobbyId).emit('player_mute_status', {
        playerId: data.playerId,
        isMuted: data.isMuted
      })
    }
  })

  // Voice call signaling
  socket.on('offer', (data: { to: string; offer: RTCSessionDescriptionInit }) => {
    io.to(data.to).emit('offer', {
      from: socket.id,
      offer: data.offer
    })
  })

  socket.on('answer', (data: { to: string; answer: RTCSessionDescriptionInit }) => {
    io.to(data.to).emit('answer', {
      from: socket.id,
      answer: data.answer
    })
  })

  socket.on('ice_candidate', (data: { to: string; candidate: RTCIceCandidate }) => {
    io.to(data.to).emit('ice_candidate', {
      from: socket.id,
      candidate: data.candidate
    })
  })

  // Disconnect
  socket.on('disconnect', () => {
    // Find and remove player from lobby
    for (const [playerId, lobbyId] of playerLobbies.entries()) {
      const lobby = lobbies.get(lobbyId)
      if (lobby && lobby.players.has(playerId)) {
        const player = lobby.players.get(playerId)!
        if (player.socketId === socket.id) {
          lobby.players.delete(playerId)
          playerLobbies.delete(playerId)
          io.to(lobbyId).emit('player_left', { playerId })

          if (lobby.players.size === 0) {
            lobbies.delete(lobbyId)
            console.log(`Empty lobby ${lobbyId} deleted`)
          }
          break
        }
      }
    }

    console.log(`Player disconnected: ${socket.id}`)
  })
})

const PORT = process.env.PORT || 3000
server.listen(PORT, () => {
  console.log(`🚀 Multiplayer server running on port ${PORT}`)
})
