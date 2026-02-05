import * as THREE from 'three'
import * as CANNON from 'cannon-es'
import { Player } from './Player'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

interface DeformedData {
  name: string
  color: number
  speed: number
  modelPath: string
  ability: 'chase' | 'patrol' | 'ambush'
}

const deformedTypes: DeformedData[] = [
  { name: 'The Amalgam', color: 0x8b0000, speed: 6.5, modelPath: '/models/Powerful%20Jaban-Bombul.glb', ability: 'chase' },
  { name: 'Hollow One', color: 0x660000, speed: 7.5, modelPath: '/models/Powerful%20Jaban-Bombul%20(1).glb', ability: 'chase' },
  { name: 'The Wretch', color: 0x440000, speed: 5.5, modelPath: '/models/Powerful%20Jaban-Bombul%20(2).glb', ability: 'ambush' },
  { name: 'Cluster', color: 0xaa0000, speed: 6.0, modelPath: '/models/Powerful%20Jaban-Bombul%20(3).glb', ability: 'patrol' }
]

export class Deformed {
  public mesh: THREE.Group
  public body: CANNON.Body
  private targetPlayer: Player
  private wanderAngle = 0
  private updateCounter = 0
  private deformedData: DeformedData
  private chaseTimer = 0
  private lastDamageTime = 0
  private damageInterval = 30 // 30 frames = ~1 second at 30fps
  private stunTimer = 0
  private isStunned = false

  constructor(
    scene: THREE.Scene,
    world: CANNON.World,
    position: [number, number, number],
    targetPlayer: Player,
    index: number
  ) {
    this.targetPlayer = targetPlayer
    this.deformedData = deformedTypes[index % deformedTypes.length]
    this.mesh = new THREE.Group()
    this.mesh.position.set(position[0], position[1], position[2])

    // Try to load model, fallback to procedural
    this.loadDeformedModel(scene)

    // Add mesh to scene
    scene.add(this.mesh)

    // Physics body
    const shape = new CANNON.Sphere(1.5)
    this.body = new CANNON.Body({
      mass: 2,
      shape: shape,
      linearDamping: 0.5,
      fixedRotation: true
    })
    this.body.position.set(position[0], position[1], position[2])
    world.addBody(this.body)
  }

  update(world: CANNON.World): void {
    this.updateCounter++

    // Handle stun
    if (this.isStunned) {
      this.stunTimer--
      if (this.stunTimer <= 0) {
        this.isStunned = false
      }
      // Stop movement while stunned
      this.body.velocity.x = 0
      this.body.velocity.z = 0
      return
    }

    // Simple AI: seek player or wander based on ability
    const distToPlayer = this.mesh.position.distanceTo(this.targetPlayer.mesh.position)
    const speed = this.deformedData.speed

    switch (this.deformedData.ability) {
      case 'chase':
        // Always chase if within range
        if (distToPlayer < 50) {
          const direction = new THREE.Vector3()
          direction.subVectors(this.targetPlayer.mesh.position, this.mesh.position)
          direction.normalize()

          this.body.velocity.x = direction.x * speed
          this.body.velocity.z = direction.z * speed
        } else {
          // Wander
          this.wanderBehavior()
        }
        break

      case 'ambush':
        // Patrol normally, but if player gets too close, sudden chase
        if (distToPlayer < 20) {
          const direction = new THREE.Vector3()
          direction.subVectors(this.targetPlayer.mesh.position, this.mesh.position)
          direction.normalize()
          const aggressiveSpeed = speed * 1.5

          this.body.velocity.x = direction.x * aggressiveSpeed
          this.body.velocity.z = direction.z * aggressiveSpeed
          this.chaseTimer = 300 // Chase for 5 seconds
        } else if (this.chaseTimer > 0) {
          const direction = new THREE.Vector3()
          direction.subVectors(this.targetPlayer.mesh.position, this.mesh.position)
          direction.normalize()

          this.body.velocity.x = direction.x * (speed * 1.5)
          this.body.velocity.z = direction.z * (speed * 1.5)
          this.chaseTimer--
        } else {
          this.wanderBehavior()
        }
        break

      case 'patrol':
        // Patrol in patterns, occasionally chase
        if (distToPlayer < 25) {
          const direction = new THREE.Vector3()
          direction.subVectors(this.targetPlayer.mesh.position, this.mesh.position)
          direction.normalize()

          this.body.velocity.x = direction.x * speed
          this.body.velocity.z = direction.z * speed
        } else {
          this.wanderBehavior()
        }
        break
    }
  }

  syncMeshWithBody(): void {
    // Update mesh position from body - called after physics step
    this.mesh.position.copy(this.body.position as any)
  }

  private wanderBehavior(): void {
    if (this.updateCounter % 60 === 0) {
      this.wanderAngle += (Math.random() - 0.5) * Math.PI
    }

    const wanderSpeed = this.deformedData.speed * 0.5
    this.body.velocity.x = Math.cos(this.wanderAngle) * wanderSpeed
    this.body.velocity.z = Math.sin(this.wanderAngle) * wanderSpeed
  }

  private loadDeformedModel(scene: THREE.Scene): void {
    const loader = new GLTFLoader()
    loader.load(
      this.deformedData.modelPath,
      (gltf) => {
        console.log('Deformed model loaded:', this.deformedData.modelPath)
        const model = gltf.scene
        model.traverse((node) => {
          if ((node as THREE.Mesh).isMesh) {
            const mesh = node as THREE.Mesh
            mesh.castShadow = true
            mesh.receiveShadow = true
          }
        })
        this.mesh.add(model)
      },
      undefined,
      (error) => {
        console.warn('Failed to load deformed model, using procedural:', error)
        this.createProceduralMesh()
      }
    )
  }

  private createProceduralMesh(): void {
    // Fallback procedural mesh
    const bodyGeometry = new THREE.IcosahedronGeometry(1.5, 3)
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: this.deformedData.color,
      metalness: 0.3,
      roughness: 0.7,
      emissive: this.deformedData.color,
      emissiveIntensity: 0.2
    })
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
    body.castShadow = true
    this.mesh.add(body)

    // Add limbs
    const limbPositions = [
      [1, 0.5, 0],
      [-1, 0.5, 0],
      [0, 1, 1],
      [0, 1, -1]
    ]

    limbPositions.forEach((pos) => {
      const limbGeometry = new THREE.SphereGeometry(0.4, 8, 8)
      const limb = new THREE.Mesh(limbGeometry, bodyMaterial)
      limb.position.set(pos[0], pos[1], pos[2])
      limb.castShadow = true
      this.mesh.add(limb)
    })
  }

  getName(): string {
    return this.deformedData.name
  }

  getAbility(): string {
    return this.deformedData.ability
  }

  stun(duration: number = 150): void {
    this.isStunned = true
    this.stunTimer = duration // 150 frames ~= 5 seconds at 30fps
  }

  isCurrentlyStunned(): boolean {
    return this.isStunned
  }

  canDealDamage(): boolean {
    const timeSinceLastDamage = this.updateCounter - this.lastDamageTime
    if (timeSinceLastDamage >= this.damageInterval) {
      this.lastDamageTime = this.updateCounter
      return true
    }
    return false
  }
}
