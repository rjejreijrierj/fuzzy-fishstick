export class LoreSystem {
  private discoveredLore = new Set<string>()
  private readonly totalItems = 8

  addLore(id: string, title: string, content: string): void {
    this.discoveredLore.add(id)
  }

  getLore(id: string): boolean {
    return this.discoveredLore.has(id)
  }

  getDiscoveryPercentage(): number {
    return (this.discoveredLore.size / this.totalItems) * 100
  }

  getTotalItems(): number {
    return this.totalItems
  }

  getDiscoveredCount(): number {
    return this.discoveredLore.size
  }
}
