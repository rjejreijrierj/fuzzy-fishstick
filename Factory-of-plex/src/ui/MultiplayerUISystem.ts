import { MultiplayerManager, GameMode, LobbyData } from '../multiplayer/MultiplayerManager'

export class MultiplayerUISystem {
  private multiplayerManager: MultiplayerManager
  private currentMode: GameMode | null = null
  private onModeSelected: ((mode: GameMode) => void) | null = null
  private onGameStart: (() => void) | null = null

  constructor() {
    this.multiplayerManager = new MultiplayerManager()
  }

  async initialize(): Promise<void> {
    await this.multiplayerManager.initialize()
    this.createMainMenu()
  }

  setOnModeSelected(callback: (mode: GameMode) => void): void {
    this.onModeSelected = callback
  }

  setOnGameStart(callback: () => void): void {
    this.onGameStart = callback
  }

  private createMainMenu(): void {
    const container = document.body
    const menu = document.createElement('div')
    menu.id = 'main-menu'
    menu.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
      font-family: Arial, sans-serif;
    `

    const content = document.createElement('div')
    content.style.cssText = `
      text-align: center;
      color: white;
    `

    const title = document.createElement('h1')
    title.textContent = 'Factory of Plex'
    title.style.cssText = 'font-size: 48px; margin-bottom: 40px; color: #00ff00;'
    content.appendChild(title)

    const buttonContainer = document.createElement('div')
    buttonContainer.style.cssText = `
      display: flex;
      gap: 30px;
      justify-content: center;
    `

    const singlePlayerBtn = this.createButton('Single Player', () => {
      this.currentMode = 'singleplayer'
      if (this.onModeSelected) this.onModeSelected('singleplayer')
      this.closeMenu(menu)
      if (this.onGameStart) this.onGameStart()
    })

    const multiplayerBtn = this.createButton('Multiplayer', () => {
      this.closeMenu(menu)
      this.showNameInput()
    })

    buttonContainer.appendChild(singlePlayerBtn)
    buttonContainer.appendChild(multiplayerBtn)
    content.appendChild(buttonContainer)

    menu.appendChild(content)
    container.appendChild(menu)
  }

  private showNameInput(): void {
    const container = document.body
    const menu = document.createElement('div')
    menu.id = 'name-input-menu'
    menu.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
      font-family: Arial, sans-serif;
    `

    const content = document.createElement('div')
    content.style.cssText = `
      text-align: center;
      color: white;
    `

    const title = document.createElement('h2')
    title.textContent = 'Enter Your Name'
    title.style.cssText = 'font-size: 32px; margin-bottom: 30px; color: #00ff00;'
    content.appendChild(title)

    const input = document.createElement('input')
    input.type = 'text'
    input.placeholder = 'Enter player name...'
    input.style.cssText = `
      padding: 10px 15px;
      font-size: 16px;
      border: 2px solid #00ff00;
      border-radius: 5px;
      background: #0d0d1a;
      color: #00ff00;
      width: 250px;
      margin-bottom: 20px;
    `
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') confirmBtn.click()
    })
    content.appendChild(input)

    const confirmBtn = this.createButton('Continue', async () => {
      const name = input.value.trim()
      if (name.length === 0) {
        alert('Please enter a name!')
        return
      }

      await this.multiplayerManager.setPlayerName(name)
      await this.multiplayerManager.requestVoicePermission()
      this.closeMenu(menu)
      this.showLobbyMenu()
    })

    content.appendChild(document.createElement('br'))
    content.appendChild(confirmBtn)

    menu.appendChild(content)
    container.appendChild(menu)
    input.focus()
  }

  private showLobbyMenu(): void {
    const container = document.body
    const menu = document.createElement('div')
    menu.id = 'lobby-menu'
    menu.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
      font-family: Arial, sans-serif;
    `

    const content = document.createElement('div')
    content.style.cssText = `
      text-align: center;
      color: white;
    `

    const title = document.createElement('h2')
    title.textContent = 'Lobby Options'
    title.style.cssText = 'font-size: 32px; margin-bottom: 30px; color: #00ff00;'
    content.appendChild(title)

    const buttonContainer = document.createElement('div')
    buttonContainer.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 15px;
      align-items: center;
    `

    const publicBtn = this.createButton('Create Public Lobby', async () => {
      const lobby = await this.multiplayerManager.createPublicLobby()
      this.closeMenu(menu)
      this.currentMode = 'multiplayer'
      if (this.onModeSelected) this.onModeSelected('multiplayer')
      this.showLobbyWaitScreen(lobby)
      if (this.onGameStart) this.onGameStart()
    })

    const privateBtn = this.createButton('Create Private Lobby', async () => {
      const lobby = await this.multiplayerManager.createPrivateLobby()
      this.closeMenu(menu)
      this.currentMode = 'multiplayer'
      if (this.onModeSelected) this.onModeSelected('multiplayer')
      this.showPrivateLobbyCode(lobby)
      if (this.onGameStart) this.onGameStart()
    })

    const randomBtn = this.createButton('Join Random Lobby', async () => {
      const lobby = await this.multiplayerManager.joinRandomLobby()
      if (lobby) {
        this.closeMenu(menu)
        this.currentMode = 'multiplayer'
        if (this.onModeSelected) this.onModeSelected('multiplayer')
        if (this.onGameStart) this.onGameStart()
      } else {
        alert('No available lobbies found!')
      }
    })

    const codeBtn = this.createButton('Join Lobby by Code', () => {
      this.closeMenu(menu)
      this.showCodeInput()
    })

    buttonContainer.appendChild(publicBtn)
    buttonContainer.appendChild(privateBtn)
    buttonContainer.appendChild(randomBtn)
    buttonContainer.appendChild(codeBtn)
    content.appendChild(buttonContainer)

    menu.appendChild(content)
    container.appendChild(menu)
  }

  private showPrivateLobbyCode(lobby: LobbyData): void {
    const codeDisplay = document.createElement('div')
    codeDisplay.id = 'lobby-code-display'
    codeDisplay.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #00ff00;
      color: #000;
      padding: 15px 20px;
      border-radius: 5px;
      font-weight: bold;
      font-size: 16px;
      z-index: 999;
      cursor: pointer;
    `
    codeDisplay.textContent = `Lobby Code: ${lobby.code} (Click to copy)`
    codeDisplay.addEventListener('click', () => {
      navigator.clipboard.writeText(lobby.code || '')
      codeDisplay.textContent = 'Code copied to clipboard!'
      setTimeout(() => {
        codeDisplay.textContent = `Lobby Code: ${lobby.code} (Click to copy)`
      }, 2000)
    })
    document.body.appendChild(codeDisplay)
  }

  private showLobbyWaitScreen(lobby: LobbyData): void {
    const screen = document.createElement('div')
    screen.id = 'lobby-wait-screen'
    screen.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 999;
      font-family: Arial, sans-serif;
      color: white;
    `

    const content = document.createElement('div')
    content.style.cssText = `
      text-align: center;
    `

    const title = document.createElement('h2')
    title.textContent = 'Waiting for players...'
    title.style.cssText = 'color: #00ff00; margin-bottom: 20px;'
    content.appendChild(title)

    const playerList = document.createElement('div')
    playerList.id = 'lobby-players'
    playerList.style.cssText = `
      margin-bottom: 20px;
      font-size: 14px;
    `
    lobby.players.forEach((player) => {
      const playerDiv = document.createElement('div')
      playerDiv.textContent = `🟢 ${player.name}`
      playerDiv.style.margin = '5px 0'
      playerList.appendChild(playerDiv)
    })
    content.appendChild(playerList)

    screen.appendChild(content)
    document.body.appendChild(screen)
  }

  private showCodeInput(): void {
    const container = document.body
    const menu = document.createElement('div')
    menu.id = 'code-input-menu'
    menu.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      display: flex;
      justify-content: center;
      align-items: center;
      z-index: 1000;
      font-family: Arial, sans-serif;
    `

    const content = document.createElement('div')
    content.style.cssText = `
      text-align: center;
      color: white;
    `

    const title = document.createElement('h2')
    title.textContent = 'Enter Lobby Code'
    title.style.cssText = 'font-size: 32px; margin-bottom: 30px; color: #00ff00;'
    content.appendChild(title)

    const input = document.createElement('input')
    input.type = 'text'
    input.placeholder = 'Enter 6-character code...'
    input.maxLength = 6
    input.style.cssText = `
      padding: 10px 15px;
      font-size: 16px;
      border: 2px solid #00ff00;
      border-radius: 5px;
      background: #0d0d1a;
      color: #00ff00;
      width: 200px;
      margin-bottom: 20px;
      text-transform: uppercase;
    `
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') joinBtn.click()
    })
    content.appendChild(input)

    const joinBtn = this.createButton('Join', async () => {
      const code = input.value.trim().toUpperCase()
      if (code.length !== 6) {
        alert('Please enter a valid 6-character code!')
        return
      }

      const lobby = await this.multiplayerManager.joinPrivateLobby(code)
      if (lobby) {
        this.closeMenu(menu)
        this.currentMode = 'multiplayer'
        if (this.onModeSelected) this.onModeSelected('multiplayer')
        if (this.onGameStart) this.onGameStart()
      } else {
        alert('Lobby not found!')
      }
    })

    content.appendChild(document.createElement('br'))
    content.appendChild(joinBtn)

    menu.appendChild(content)
    container.appendChild(menu)
    input.focus()
  }

  private createButton(text: string, onClick: () => void): HTMLButtonElement {
    const button = document.createElement('button')
    button.textContent = text
    button.style.cssText = `
      padding: 12px 30px;
      font-size: 16px;
      background: #00ff00;
      color: #000;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      font-weight: bold;
      transition: all 0.3s;
      min-width: 200px;
    `
    button.addEventListener('mouseover', () => {
      button.style.background = '#00cc00'
      button.style.transform = 'scale(1.05)'
    })
    button.addEventListener('mouseout', () => {
      button.style.background = '#00ff00'
      button.style.transform = 'scale(1)'
    })
    button.addEventListener('click', onClick)
    return button
  }

  private closeMenu(menu: HTMLElement): void {
    menu.style.display = 'none'
    menu.remove()
  }

  addMuteButton(): void {
    const muteBtn = document.createElement('button')
    muteBtn.id = 'mute-button'
    muteBtn.textContent = '🎤 Unmuted'
    muteBtn.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      padding: 10px 15px;
      background: #00ff00;
      color: #000;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      font-weight: bold;
      z-index: 500;
    `

    muteBtn.addEventListener('click', () => {
      this.multiplayerManager.toggleMute()
      const isMuted = this.multiplayerManager.isMicMuted()
      muteBtn.textContent = isMuted ? '🔇 Muted' : '🎤 Unmuted'
      muteBtn.style.background = isMuted ? '#ff0000' : '#00ff00'
    })

    document.body.appendChild(muteBtn)

    // Also add keyboard shortcut
    document.addEventListener('keypress', (e) => {
      if (e.key.toLowerCase() === 'm') {
        muteBtn.click()
      }
    })
  }

  getCurrentMode(): GameMode | null {
    return this.currentMode
  }

  getMultiplayerManager(): MultiplayerManager {
    return this.multiplayerManager
  }
}
