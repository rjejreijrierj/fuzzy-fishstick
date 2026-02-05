import * as THREE from 'three'

export class UISystem {
  private sprintBarContainer: HTMLElement | null = null
  private sprintFill: HTMLElement | null = null

  constructor() {
    this.injectStyles()
    this.setupDeathScreen()
    this.setupSprintBar()
  }

  private injectStyles(): void {
    // Inject UI styles
    if (!document.getElementById('ui-styles')) {
      const style = document.createElement('style')
      style.id = 'ui-styles'
      style.textContent = `
        #sprint-bar {
          position: absolute;
          bottom: 20px;
          right: 20px;
          width: 200px;
          height: 20px;
          background: rgba(0, 0, 0, 0.7);
          border: 2px solid #00ff00;
          border-radius: 4px;
          overflow: hidden;
          display: none;
        }

        #sprint-fill {
          height: 100%;
          background: linear-gradient(90deg, #00ff00, #00aa00);
          width: 100%;
          transition: width 0.1s linear;
          box-shadow: 0 0 10px #00ff00;
        }
      `
      document.head.appendChild(style)
    }
    
    // Inject death screen styles
    if (!document.getElementById('death-screen-styles')) {
      const style = document.createElement('style')
      style.id = 'death-screen-styles'
      style.textContent = `
        .game-over {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.9);
          display: none;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          z-index: 800;
          color: #ff0000;
          font-family: 'Courier New', monospace;
          text-align: center;
        }

        .game-over.active {
          display: flex;
        }

        .game-over h1 {
          font-size: 48px;
          margin-bottom: 20px;
          text-shadow: 0 0 20px #ff0000;
        }

        .game-over p {
          font-size: 20px;
          margin: 10px 0;
        }

        .game-over-buttons {
          display: flex;
          gap: 20px;
          margin-top: 40px;
          flex-wrap: wrap;
          justify-content: center;
        }

        .game-over-button {
          background: #ff0000;
          color: #000;
          border: 2px solid #ff0000;
          padding: 12px 30px;
          font-size: 16px;
          font-family: 'Courier New', monospace;
          cursor: pointer;
          transition: all 0.3s;
          font-weight: bold;
        }

        .game-over-button:hover {
          background: #ff3333;
          border-color: #ff3333;
        }
      `
      document.head.appendChild(style)
    }
  }

  private setupSprintBar(): void {
    let sprintBar = document.getElementById('sprint-bar')
    if (!sprintBar) {
      const container = document.getElementById('ui-container')
      if (container) {
        sprintBar = document.createElement('div')
        sprintBar.id = 'sprint-bar'
        const fill = document.createElement('div')
        fill.id = 'sprint-fill'
        sprintBar.appendChild(fill)
        container.appendChild(sprintBar)
      }
    }
    this.sprintBarContainer = sprintBar
    this.sprintFill = document.getElementById('sprint-fill')
  }

  private setupDeathScreen(): void {
    // Update or create death screen HTML elements
    let deathScreen = document.getElementById('game-over')
    if (!deathScreen) {
      const container = document.getElementById('ui-container')
      if (container) {
        deathScreen = document.createElement('div')
        deathScreen.id = 'game-over'
        container.appendChild(deathScreen)
      }
    }
    
    if (deathScreen) {
      deathScreen.className = 'game-over'
      deathScreen.style.pointerEvents = 'all'
      deathScreen.innerHTML = `
        <h1 id="game-over-title">YOU DIED</h1>
        <p id="game-over-text"></p>
        <div class="game-over-buttons">
          <button class="game-over-button" id="respawn-btn">RESPAWN</button>
          <button class="game-over-button" id="title-btn">TITLE SCREEN</button>
        </div>
      `

      // Add click event listeners
      document.getElementById('respawn-btn')?.addEventListener('click', () => {
        location.reload()
      })
      document.getElementById('title-btn')?.addEventListener('click', () => {
        // Show start screen and hide game-over, then reset game
        const startScreen = document.getElementById('start-screen')
        const gameOver = document.getElementById('game-over')
        if (startScreen) startScreen.classList.remove('hidden')
        if (gameOver) gameOver.classList.remove('active')
        // Reset game state if game instance exists
        if ((window as any).gameInstance && (window as any).gameInstance.resetGame) {
          (window as any).gameInstance.resetGame()
        }
      })
    }
  }

  updatePosition(position: THREE.Vector3): void {
    document.getElementById('pos-x')!.textContent = position.x.toFixed(1)
    document.getElementById('pos-y')!.textContent = position.y.toFixed(1)
    document.getElementById('pos-z')!.textContent = position.z.toFixed(1)
  }

  updateHealth(health: number): void {
    document.getElementById('health')!.textContent = Math.max(0, health).toString()
  }

  updateCollected(count: number): void {
    document.getElementById('collected')!.textContent = count.toString()
  }

  updateStamina(stamina: number, maxStamina: number = 100): void {
    if (this.sprintFill) {
      const percent = (stamina / maxStamina) * 100
      this.sprintFill.style.width = percent + '%'
    }
    if (this.sprintBarContainer) {
      this.sprintBarContainer.style.display = 'block'
    }
  }

  updateInventoryDisplay(items: any[]): void {
    const inventoryList = document.getElementById('inventory-list')
    if (inventoryList) {
      inventoryList.innerHTML = ''
      items.forEach((item) => {
        const itemDiv = document.createElement('div')
        itemDiv.className = 'inventory-item'
        itemDiv.textContent = item.name
        itemDiv.style.padding = '8px 10px'
        itemDiv.style.margin = '5px 0'
        itemDiv.style.backgroundColor = 'transparent'
        itemDiv.style.borderLeft = '2px solid transparent'
        itemDiv.style.cursor = 'pointer'
        itemDiv.style.transition = 'all 0.3s'
        itemDiv.style.color = '#00ff00'
        itemDiv.style.fontFamily = "'Courier New', monospace"
        
        itemDiv.addEventListener('mouseenter', () => {
          itemDiv.style.backgroundColor = 'rgba(0, 255, 0, 0.2)'
          itemDiv.style.borderLeft = '2px solid #00ff00'
        })
        itemDiv.addEventListener('mouseleave', () => {
          itemDiv.style.backgroundColor = 'transparent'
          itemDiv.style.borderLeft = '2px solid transparent'
        })
        
        itemDiv.addEventListener('click', () => {
          if (item.loreContent) {
            this.showLoreEntry(item.name, item.loreContent)
          }
        })
        
        inventoryList.appendChild(itemDiv)
      })
    }
  }

  private showLoreEntry(title: string, content: string): void {
    const entry = document.getElementById('lore-entry')
    if (entry) {
      const titleEl = document.getElementById('lore-title')
      const contentEl = document.getElementById('lore-content')
      if (titleEl) titleEl.textContent = title
      if (contentEl) contentEl.textContent = content
      entry.classList.add('active')
    }
  }
}
