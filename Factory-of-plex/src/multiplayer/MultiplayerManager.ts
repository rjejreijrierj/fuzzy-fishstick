import { io as ioClient, Socket } from 'socket.io-client'

export interface LobbyData {
  id: string
  code?: string
  isPublic: boolean
  host: string
  players: PlayerInfo[]
  maxPlayers: number
}

export interface PlayerInfo {
  id: string
  name: string
  isMuted: boolean
}

export type GameMode = 'singleplayer' | 'multiplayer'
export type LobbyType = 'public' | 'private' | 'random'

export class MultiplayerManager {
  private socket: Socket | null = null
  private playerName: string = ''
  private playerId: string = ''
  private currentLobby: LobbyData | null = null
  private isMuted: boolean = false
  private localStream: MediaStream | null = null
  private peerConnections: Map<string, RTCPeerConnection> = new Map()
  private remoteStreams: Map<string, MediaStream> = new Map()
  private onPlayerJoined: ((player: PlayerInfo) => void) | null = null
  private onPlayerLeft: ((playerId: string) => void) | null = null
  private onRemoteStream: ((playerId: string, stream: MediaStream) => void) | null = null
  private onLobbyCreated: ((lobby: LobbyData) => void) | null = null
  private onItemCollected: ((playerName: string, itemId: string) => void) | null = null
  private serverUrl: string = 'http://localhost:3000'

  constructor() {
    this.playerId = this.generateId()
  }

  private generateId(): string {
    return `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  async initialize(): Promise<void> {
    // Initialize Socket.io connection
    this.socket = ioClient(this.serverUrl, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    })

    this.socket.on('connect', () => {
      console.log('Connected to multiplayer server')
    })

    this.socket.on('disconnect', () => {
      console.log('Disconnected from multiplayer server')
    })

    this.socket.on('player_joined', (data: { playerId: string; name: string; players: PlayerInfo[] }) => {
      if (this.onPlayerJoined) {
        this.onPlayerJoined({
          id: data.playerId,
          name: data.name,
          isMuted: false
        })
      }
    })

    this.socket.on('player_left', (data: { playerId: string }) => {
      if (this.onPlayerLeft) {
        this.onPlayerLeft(data.playerId)
      }
    })

    this.socket.on('item_collected', (data: { itemId: string; playerName: string }) => {
      if (this.onItemCollected) {
        this.onItemCollected(data.playerName, data.itemId)
      }
    })

    console.log('Multiplayer Manager initialized')
  }

  async setPlayerName(name: string): Promise<void> {
    this.playerName = name
    console.log(`Player name set to: ${name}`)
  }

  async requestVoicePermission(): Promise<boolean> {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false
      })
      console.log('Voice permission granted')
      return true
    } catch (error) {
      console.warn('Voice permission denied:', error)
      return false
    }
  }

  toggleMute(): void {
    if (!this.localStream) return

    this.isMuted = !this.isMuted
    this.localStream.getAudioTracks().forEach((track) => {
      track.enabled = !this.isMuted
    })
    console.log(`Microphone ${this.isMuted ? 'muted' : 'unmuted'}`)
  }

  isMicMuted(): boolean {
    return this.isMuted
  }

  // Lobby Management
  async createPublicLobby(): Promise<LobbyData> {
    if (!this.socket) {
      console.error('Socket not initialized')
      return null!
    }

    return new Promise((resolve) => {
      this.socket!.emit('create_public_lobby', this.playerName, (response: any) => {
        this.playerId = response.playerId
        const lobby: LobbyData = {
          id: response.lobbyId,
          isPublic: true,
          host: this.playerName,
          players: response.players,
          maxPlayers: 4
        }
        this.currentLobby = lobby
        console.log('Public lobby created:', lobby.id)
        if (this.onLobbyCreated) {
          this.onLobbyCreated(lobby)
        }
        resolve(lobby)
      })
    })
  }

  async createPrivateLobby(): Promise<LobbyData> {
    if (!this.socket) {
      console.error('Socket not initialized')
      return null!
    }

    return new Promise((resolve) => {
      this.socket!.emit('create_private_lobby', this.playerName, (response: any) => {
        this.playerId = response.playerId
        const lobby: LobbyData = {
          id: response.lobbyId,
          code: response.code,
          isPublic: false,
          host: this.playerName,
          players: response.players,
          maxPlayers: 4
        }
        this.currentLobby = lobby
        console.log('Private lobby created with code:', response.code)
        if (this.onLobbyCreated) {
          this.onLobbyCreated(lobby)
        }
        resolve(lobby)
      })
    })
  }

  async joinRandomLobby(): Promise<LobbyData | null> {
    if (!this.socket) {
      console.error('Socket not initialized')
      return null
    }

    return new Promise((resolve) => {
      this.socket!.emit('join_random_lobby', this.playerName, (response: any) => {
        if (response.success) {
          this.playerId = response.playerId
          const lobby: LobbyData = {
            id: response.lobbyId,
            isPublic: true,
            host: 'Unknown',
            players: response.players,
            maxPlayers: 4
          }
          this.currentLobby = lobby
          console.log('Joined random lobby:', response.lobbyId)
          resolve(lobby)
        } else {
          console.warn('Failed to join random lobby:', response.error)
          resolve(null)
        }
      })
    })
  }

  async joinPrivateLobby(code: string): Promise<LobbyData | null> {
    if (!this.socket) {
      console.error('Socket not initialized')
      return null
    }

    return new Promise((resolve) => {
      this.socket!.emit('join_private_lobby', code, this.playerName, (response: any) => {
        if (response.success) {
          this.playerId = response.playerId
          const lobby: LobbyData = {
            id: response.lobbyId,
            code: code,
            isPublic: false,
            host: 'Unknown',
            players: response.players,
            maxPlayers: 4
          }
          this.currentLobby = lobby
          console.log('Joined private lobby:', response.lobbyId)
          resolve(lobby)
        } else {
          console.warn('Failed to join private lobby:', response.error)
          resolve(null)
        }
      })
    })
  }

  private generateLobbyCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = ''
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    return code
  }

  getLobbyCode(): string | undefined {
    return this.currentLobby?.code
  }

  getCurrentLobby(): LobbyData | null {
    return this.currentLobby
  }

  getPlayerId(): string {
    return this.playerId
  }

  getPlayerName(): string {
    return this.playerName
  }

  setOnPlayerJoined(callback: (player: PlayerInfo) => void): void {
    this.onPlayerJoined = callback
  }

  setOnPlayerLeft(callback: (playerId: string) => void): void {
    this.onPlayerLeft = callback
  }

  setOnRemoteStream(callback: (playerId: string, stream: MediaStream) => void): void {
    this.onRemoteStream = callback
  }

  setOnLobbyCreated(callback: (lobby: LobbyData) => void): void {
    this.onLobbyCreated = callback
  }

  setOnItemCollected(callback: (playerName: string, itemId: string) => void): void {
    this.onItemCollected = callback
  }

  reportItemCollected(itemId: string): void {
    if (!this.socket || !this.currentLobby) {
      console.warn('Cannot report item collection: not connected to lobby')
      return
    }

    this.socket.emit('item_collected', {
      lobbyId: this.currentLobby.id,
      itemId: itemId,
      playerName: this.playerName
    })
  }

  getLocalStream(): MediaStream | null {
    return this.localStream
  }

  disconnect(): void {
    this.localStream?.getTracks().forEach((track) => track.stop())
    this.peerConnections.forEach((pc) => pc.close())
    if (this.socket) {
      this.socket.disconnect()
    }
    console.log('Disconnected from multiplayer')
  }
}
