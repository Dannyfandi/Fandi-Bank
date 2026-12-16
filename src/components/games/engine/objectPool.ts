/**
 * Zero-GC fixed-capacity ObjectPool using swap-remove (O(1) acquire & release).
 * Eliminates garbage collection spikes in 60fps Canvas loops.
 */
export class ObjectPool<T> {
  private readonly items: T[]
  private count = 0

  constructor(capacity: number, factory: () => T) {
    this.items = Array.from({ length: capacity }, factory)
  }

  get activeCount(): number {
    return this.count
  }

  get capacity(): number {
    return this.items.length
  }

  acquire(): T | null {
    if (this.count >= this.items.length) return null
    const item = this.items[this.count]
    this.count += 1
    return item
  }

  releaseAt(index: number): void {
    if (index < 0 || index >= this.count) return
    const lastIdx = this.count - 1
    if (index !== lastIdx) {
      const tmp = this.items[index]
      this.items[index] = this.items[lastIdx]
      this.items[lastIdx] = tmp
    }
    this.count -= 1
  }

  get(index: number): T {
    return this.items[index]
  }

  clear(): void {
    this.count = 0
  }
}

export type ParticleShape = 'circle' | 'spark' | 'ring' | 'star'

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  endSize: number
  life: number
  maxLife: number
  color: string
  gravity: number
  drag: number
  shape: ParticleShape
  rotation: number
  vRot: number
}

function createEmptyParticle(): Particle {
  return {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    endSize: 0,
    life: 0,
    maxLife: 0.4,
    color: '#ffffff',
    gravity: 0,
    drag: 0.96,
    shape: 'circle',
    rotation: 0,
    vRot: 0,
  }
}

export interface BurstOptions {
  x: number
  y: number
  count: number
  color: string
  secondaryColor?: string
  speedMin?: number
  speedMax?: number
  sizeMin?: number
  sizeMax?: number
  lifeMin?: number
  lifeMax?: number
  gravity?: number
  drag?: number
  shape?: ParticleShape
}

export class ParticleSystem {
  private readonly pool: ObjectPool<Particle>

  constructor(capacity = 180) {
    this.pool = new ObjectPool<Particle>(capacity, createEmptyParticle)
  }

  emitBurst(opts: BurstOptions): void {
    const speedMin = opts.speedMin ?? 70
    const speedMax = opts.speedMax ?? 220
    const sizeMin = opts.sizeMin ?? 2.5
    const sizeMax = opts.sizeMax ?? 6
    const lifeMin = opts.lifeMin ?? 0.22
    const lifeMax = opts.lifeMax ?? 0.52
    const gravity = opts.gravity ?? 0
    const drag = opts.drag ?? 0.94
    const shape = opts.shape ?? 'circle'

    for (let i = 0; i < opts.count; i++) {
      const p = this.pool.acquire()
      if (!p) break
      const angle = Math.random() * Math.PI * 2
      const speed = speedMin + Math.random() * (speedMax - speedMin)
      p.x = opts.x
      p.y = opts.y
      p.vx = Math.cos(angle) * speed
      p.vy = Math.sin(angle) * speed
      p.size = sizeMin + Math.random() * (sizeMax - sizeMin)
      p.endSize = 0.5
      p.maxLife = lifeMin + Math.random() * (lifeMax - lifeMin)
      p.life = p.maxLife
      p.color =
        opts.secondaryColor && Math.random() > 0.55 ? opts.secondaryColor : opts.color
      p.gravity = gravity
      p.drag = drag
      p.shape = shape
      p.rotation = angle
      p.vRot = (Math.random() - 0.5) * 8
    }
  }

  emitRing(x: number, y: number, color: string, startSize = 14, endSize = 68, maxLife = 0.32): void {
    const p = this.pool.acquire()
    if (!p) return
    p.x = x
    p.y = y
    p.vx = 0
    p.vy = 0
    p.size = startSize
    p.endSize = endSize
    p.life = maxLife
    p.maxLife = maxLife
    p.color = color
    p.gravity = 0
    p.drag = 1
    p.shape = 'ring'
    p.rotation = 0
    p.vRot = 0
  }

  emitTrail(x: number, y: number, vx: number, vy: number, color: string, size = 3.5, maxLife = 0.25): void {
    const p = this.pool.acquire()
    if (!p) return
    p.x = x
    p.y = y
    p.vx = vx
    p.vy = vy
    p.size = size
    p.endSize = 0.4
    p.life = maxLife
    p.maxLife = maxLife
    p.color = color
    p.gravity = 0
    p.drag = 0.96
    p.shape = 'circle'
    p.rotation = 0
    p.vRot = 0
  }

  update(dt: number): void {
    const dragStep = dt * 60
    for (let i = this.pool.activeCount - 1; i >= 0; i--) {
      const p = this.pool.get(i)
      p.life -= dt
      if (p.life <= 0) {
        this.pool.releaseAt(i)
        continue
      }
      const d = p.drag < 1 ? Math.pow(p.drag, dragStep) : 1
      p.vx *= d
      p.vy = p.vy * d + p.gravity * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rotation += p.vRot * dt
    }
  }

  render(ctx: CanvasRenderingContext2D): void {
    ctx.save()
    for (let i = 0; i < this.pool.activeCount; i++) {
      const p = this.pool.get(i)
      const t = 1 - p.life / p.maxLife
      const alpha = Math.max(0, 1 - t)
      const radius = p.size + (p.endSize - p.size) * t

      ctx.globalAlpha = alpha
      if (p.shape === 'ring') {
        ctx.strokeStyle = p.color
        ctx.lineWidth = Math.max(1, 3.2 * alpha)
        ctx.beginPath()
        ctx.arc(p.x, p.y, Math.max(1, radius), 0, Math.PI * 2)
        ctx.stroke()
      } else if (p.shape === 'spark') {
        ctx.strokeStyle = p.color
        ctx.lineWidth = Math.max(1.2, radius * 0.55)
        ctx.lineCap = 'round'
        const len = Math.max(4, radius * 2.4)
        ctx.beginPath()
        ctx.moveTo(p.x, p.y)
        ctx.lineTo(p.x - Math.cos(p.rotation) * len, p.y - Math.sin(p.rotation) * len)
        ctx.stroke()
      } else if (p.shape === 'star') {
        ctx.fillStyle = p.color
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        const r = Math.max(1.5, radius)
        ctx.beginPath()
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2
          const next = a + Math.PI / 4
          if (k === 0) ctx.moveTo(Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4)
          else ctx.lineTo(Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4)
          ctx.lineTo(Math.cos(next) * r * 0.45, Math.sin(next) * r * 0.45)
        }
        ctx.closePath()
        ctx.fill()
        ctx.restore()
      } else {
        ctx.fillStyle = p.color
        ctx.beginPath()
        ctx.arc(p.x, p.y, Math.max(0.8, radius), 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
  }

  clear(): void {
    this.pool.clear()
  }
}
