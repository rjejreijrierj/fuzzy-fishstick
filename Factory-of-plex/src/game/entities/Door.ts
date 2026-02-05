import * as THREE from 'three'
import * as CANNON from 'cannon-es'

export class Door {
  public mesh: THREE.Group
  public body: CANNON.Body
  private rotationSpeed = 0.02

  constructor(
    scene: THREE.Scene,
    world: CANNON.World,
    position: [number, number, number]
  ) {
    this.mesh = new THREE.Group()
    this.mesh.position.set(position[0], position[1], position[2])

    // Create door frame
    const frameGeometry = new THREE.BoxGeometry(2.5, 4, 0.3)
    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b4513,
      metalness: 0.3,
      roughness: 0.7,
      emissive: 0x1a1a1a
    })
    const frame = new THREE.Mesh(frameGeometry, frameMaterial)
    frame.castShadow = true
    frame.receiveShadow = true
    this.mesh.add(frame)

    // Create door panel
    const doorGeometry = new THREE.BoxGeometry(2, 3.8, 0.1)
    const doorMaterial = new THREE.MeshStandardMaterial({
      color: 0x654321,
      metalness: 0.2,
      roughness: 0.8,
      emissive: 0x2a2a2a
    })
    const door = new THREE.Mesh(doorGeometry, doorMaterial)
    door.position.z = 0.15
    door.castShadow = true
    door.receiveShadow = true
    this.mesh.add(door)

    // Add glowing effect
    const glowGeometry = new THREE.BoxGeometry(2.8, 4.3, 0.5)
    const glowMaterial = new THREE.MeshStandardMaterial({
      color: 0x00ff88,
      emissive: 0x00ff88,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.3,
      side: THREE.BackSide
    })
    const glow = new THREE.Mesh(glowGeometry, glowMaterial)
    this.mesh.add(glow)

    // Add point light
    const light = new THREE.PointLight(0x00ff88, 2, 20)
    light.castShadow = true
    light.position.z = 2
    this.mesh.add(light)

    // Door handle
    const handleGeometry = new THREE.SphereGeometry(0.15, 16, 16)
    const handleMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.9,
      roughness: 0.1
    })
    const handle = new THREE.Mesh(handleGeometry, handleMaterial)
    handle.position.set(0.8, 0, 0.25)
    handle.castShadow = true
    this.mesh.add(handle)

    // Physics body for collision
    const shape = new CANNON.Box(new CANNON.Vec3(1.25, 2, 0.25))
    this.body = new CANNON.Body({ mass: 0, shape })
    this.body.position.set(position[0], position[1], position[2])
    world.addBody(this.body)

    // Add to scene
    scene.add(this.mesh)
  }

  update(): void {
    // Gentle pulsing glow animation
    const time = Date.now() * 0.001
    const scale = 1 + Math.sin(time * 2) * 0.1
    this.mesh.scale.set(1, scale, 1)
  }
}
