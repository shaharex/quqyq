import Phaser from 'phaser'

const entrance = { x: 120, y: 215 }
const route = [
  { x: 160, y: 183 },
  { x: 207, y: 178 },
  { x: 216, y: 149 },
  { x: 235, y: 133 },
  { x: 264, y: 133 },
]
export type CafePhase = 'ready' | 'walking' | 'arrived'

export class CafeScene extends Phaser.Scene {
  private student?: Phaser.GameObjects.Sprite
  private shadow!: Phaser.GameObjects.Ellipse
  private halo!: Phaser.GameObjects.Image
  private marker!: Phaser.GameObjects.Graphics
  private steam!: Phaser.GameObjects.Graphics
  private path!: Phaser.GameObjects.Graphics
  private activeTween?: Phaser.Tweens.Tween
  private phase: CafePhase = 'ready'
  private run = 0
  private disposed = false

  constructor(
    private readonly showPhase: (phase: CafePhase) => void,
    private readonly startInterview: () => void,
  ) { super('cafe') }

  preload() {
    const assets = import.meta.env.BASE_URL + 'assets/cafe/'
    this.load.image('room', assets + 'room.png')
    this.load.image('counter', assets + 'counter.png')
    for (const name of ['student', 'manager', 'aruzhan']) {
      this.load.spritesheet(name, assets + name + '.png', { frameWidth: 32, frameHeight: 48 })
    }
  }

  create() {
    if (this.disposed) return
    this.add.image(0, 0, 'room').setOrigin(0)
    const makeAnimation = (key: string, sheet: string, start: number, end: number, fps: number) => {
      this.anims.create({
        key, frames: this.anims.generateFrameNumbers(sheet, { start, end }),
        frameRate: fps, repeat: -1,
      })
    }
    for (const [i, direction] of ['front', 'right', 'back'].entries()) {
      makeAnimation('idle-' + direction, 'student', i * 10, i * 10 + 3, 2)
      makeAnimation('walk-' + direction, 'student', i * 10 + 4, i * 10 + 9, 9)
    }
    makeAnimation('manager-idle', 'manager', 0, 3, 2)

    const glow = this.textures.createCanvas('manager-glow', 68, 68)!
    const gradient = glow.context.createRadialGradient(34, 34, 2, 34, 34, 33)
    gradient.addColorStop(0, 'rgba(255, 225, 143, 0.94)')
    gradient.addColorStop(1, 'rgba(255, 219, 126, 0)')
    glow.context.fillStyle = gradient
    glow.context.fillRect(0, 0, 68, 68)
    glow.refresh()
    this.halo = this.add.image(264, 78, 'manager-glow').setAlpha(0.3)
    this.add.sprite(264, 97, 'manager').setOrigin(0.5, 1).play('manager-idle')
    makeAnimation('aruzhan-idle', 'aruzhan', 0, 3, 1.5)
    this.add.sprite(351, 95, 'aruzhan').setOrigin(0.5, 1).setFlipX(true).play('aruzhan-idle')
    this.add.image(0, 0, 'counter').setOrigin(0)
    this.steam = this.add.graphics()
    this.path = this.add.graphics()
    this.shadow = this.add.ellipse(0, 0, 20, 5, 0x584b3e, 0.32)
    this.student = this.add.sprite(0, 0, 'student').setOrigin(0.5, 1)
    this.marker = this.add.graphics()
    this.marker.fillStyle(0x704831).fillTriangle(-4, -2, 4, -2, 0, 3)
    this.marker.fillStyle(0xffda88).fillTriangle(-3, -3, 3, -3, 0, 1)
    const manager = this.add.zone(264, 79, 52, 49).setInteractive({ useHandCursor: true })
    manager.on('pointerover', () => this.highlight(true))
    manager.on('pointerout', () => this.highlight(false))
    manager.on('pointerdown', () => this.approach())
    this.reset()
  }

  highlight(on: boolean) {
    if (this.halo && this.phase === 'ready') this.halo.setAlpha(on ? 1 : 0.3)
  }

  reset() {
    ++this.run
    this.activeTween?.stop()
    this.activeTween = undefined
    if (!this.student || this.disposed) return
    this.phase = 'ready'
    this.student.setPosition(entrance.x, entrance.y).play('idle-right')
    this.shadow.setPosition(entrance.x, entrance.y - 2)
    this.path.clear()
    this.marker.setVisible(true)
    this.highlight(false)
    this.showPhase(this.phase)
  }

  dispose() {
    this.disposed = true
    ++this.run
    this.activeTween?.stop()
  }

  approach() {
    if (this.disposed || !this.student || this.phase !== 'ready') return
    const run = this.run
    this.phase = 'walking'
    this.marker.setVisible(false)
    this.halo.setAlpha(0.45)
    this.showPhase(this.phase)
    this.walkTo(0, run)
  }

  private walkTo(index: number, run: number) {
    if (run !== this.run || this.disposed) return
    const student = this.student!
    if (index === route.length) {
      this.activeTween = undefined
      this.phase = 'arrived'
      student.play('idle-back')
      this.path.clear()
      this.showPhase(this.phase)
      if (run === this.run && !this.disposed) this.startInterview()
      return
    }
    const point = route[index]
    const dx = point.x - student.x
    const dy = point.y - student.y
    student.play(-dy > dx ? 'walk-back' : 'walk-right', true)
    this.path.clear().fillStyle(0xffe7ad, 0.72)
    let from = { x: student.x, y: student.y }
    for (const to of route.slice(index)) {
      const length = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y)
      for (let d = 7; d < length; d += 8) {
        this.path.fillEllipse(from.x + (to.x - from.x) * d / length,
          from.y + (to.y - from.y) * d / length, 2, 1)
      }
      from = to
    }
    this.activeTween = this.tweens.add({
      targets: student, x: point.x, y: point.y, duration: Math.hypot(dx, dy) * 15,
      onUpdate: () => this.shadow.setPosition(student.x, student.y - 2),
      onComplete: () => this.walkTo(index + 1, run),
    })
  }

  update(time: number) {
    if (!this.student || this.disposed) return
    this.marker.setPosition(entrance.x, entrance.y - 49 + Math.round(Math.sin(time / 380)))
    this.steam.clear()
    for (let i = 0; i < 3; i++) {
      const age = (time / 1900 + i / 3) % 1
      const x = 283 + Math.sin(age * 5 + i) * 1.8
      const y = 81 - age * 12
      this.steam.lineStyle(1, 0xfff2d3, Math.sin(age * Math.PI) * 0.84)
      this.steam.beginPath().moveTo(x, y).lineTo(x + 1, y - 2).lineTo(x, y - 3).strokePath()
    }
  }
}

