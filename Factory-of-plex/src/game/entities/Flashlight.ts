import * as THREE from 'three'
import * as CANNON from 'cannon-es'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export class Flashlight {
  public mesh: THREE.Group
  public body: CANNON.Body
  public collected = false
  public isEquipped = false
  public battery = 100 // Battery percentage
  private rotationSpeed = Math.random() * 0.03 + 0.01
  private light: THREE.SpotLight | null = null
  private batteryDrainRate = 0.15 // Battery drain per second when on

  constructor(
    scene: THREE.Scene,
    world: CANNON.World,
    position: [number, number, number]
  ) {
    this.mesh = new THREE.Group()
    this.mesh.position.set(position[0], position[1], position[2])

    // Load flashlight model
    this.loadFlashlightModel(scene)

    // Physics body
    const shape = new CANNON.Sphere(0.2)
    this.body = new CANNON.Body({
      mass: 0.5,
      shape: shape,
      linearDamping: 0.5,
      fixedRotation: true
    })
    this.body.position.set(position[0], position[1], position[2])
    world.addBody(this.body)

    // Create spotlight for flashlight
    this.light = new THREE.SpotLight(0xffffff, 2, 50, Math.PI / 6, 0.8, 1)
    this.light.castShadow = true
    this.light.visible = false
  }

  update(camera: THREE.Camera, deltaTime: number): void {
    // Rotate if not collected
    if (!this.collected) {
      this.mesh.rotation.y += this.rotationSpeed
    }

    // Update battery if equipped and light is on
    if (this.isEquipped && this.light && this.light.visible) {
      this.battery = Math.max(0, this.battery - this.batteryDrainRate * deltaTime)
      if (this.battery <= 0) {
        this.turnOffLight()
      }
    }

    // Position light at camera if equipped
    if (this.isEquipped && this.light) {
      this.light.position.copy(camera.position)
      this.light.target.position.copy(camera.position).addScaledVector(
        new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion),
        40
      )
      this.light.target.updateMatrixWorld()
    }
  }

  private loadFlashlightModel(scene: THREE.Scene): void {
    const loader = new GLTFLoader()
    loader.load(
      '/models/pro_flashlight.glb',
      (gltf) => {
        console.log('Flashlight model loaded')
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
        console.warn('Failed to load flashlight model, using fallback:', error)
        this.createFallbackMesh()
      }
    )
  }

  private createFallbackMesh(): void {
    // Fallback procedural mesh if model fails to load
    const bodyGeometry = new THREE.CylinderGeometry(0.15, 0.15, 0.5, 8)
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.8,
      roughness: 0.2,
      emissive: 0xffaa00,
      emissiveIntensity: 0.3
    })
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
    body.castShadow = true
    this.mesh.add(body)

    const glassGeometry = new THREE.CylinderGeometry(0.12, 0.12, 0.1, 8)
    const glassMaterial = new THREE.MeshStandardMaterial({
      color: 0xffff99,
      metalness: 0.3,
      roughness: 0.1,
      emissive: 0xffff00,
      emissiveIntensity: 0.5
    })
    const glass = new THREE.Mesh(glassGeometry, glassMaterial)
    glass.position.z = 0.3
    glass.castShadow = true
    this.mesh.add(glass)
  }

  toggleLight(camera: THREE.Camera): void {
    if (!this.light) return

    if (this.light.visible) {
      this.turnOffLight()
    } else if (this.battery > 0) {
      this.light.visible = true
    }
  }

  private turnOffLight(): void {
    if (this.light) {
      this.light.visible = false
    }
  }

  getLight(): THREE.SpotLight | null {
    return this.light
  }

  rechargeBattery(): void {
    this.battery = 100
  }

  isLightOn(): boolean {
    return this.light ? this.light.visible : false
  }

  addToScene(scene: THREE.Scene): void {
    scene.add(this.mesh)
    if (this.light) {
      scene.add(this.light)
      scene.add(this.light.target)
    }
  }

  removeFromScene(scene: THREE.Scene): void {
    scene.remove(this.mesh)
    if (this.light) {
      scene.remove(this.light)
      scene.remove(this.light.target)
    }
  }
}
