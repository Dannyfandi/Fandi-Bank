'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Award, Gem, Play, RotateCcw, Shield } from 'lucide-react'
import { GameHudBar } from '../engine/GameHudBar'
import { gameAudio } from '../engine/gameAudio'
import { ObjectPool, ParticleSystem } from '../engine/objectPool'
import { useCanvasLoop } from '../engine/useCanvasLoop'
import type { SwGameProps } from './LightsaberDuelGame'

interface Asteroid {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  rot: number
  vRot: number
  seed: number
}

interface KyberCrystal {
  x: number
  y: number
  vy: number
  phase: number
}

interface StarDot {
  x: number
  y: number
  speed: number
  size: number
  alpha: number
}

function makeAsteroid(): Asteroid {
  return { x: 0, y: -30, vx: 0, vy: 120, radius: 18, rot: 0, vRot: 1, seed: 1 }
}

function makeCrystal(): KyberCrystal {
  return { x: 0, y: -20, vy: 110, phase: 0 }
}

function createStarfield(count: number): StarDot[] {
  return Array.from({ length: count }, (_, idx) => ({
    x: ((idx * 73) % 100) / 100,
    y: ((idx * 37) % 100) / 100,
    speed: 28 + (idx % 3) * 34,
    size: 1 + (idx % 3) * 0.65,
    alpha: 0.25 + (idx % 3) * 0.22,
  }))
}

export function FalconFlightGame({
  lang,
  earnedThisMinute,
  onEarnCoins,
  onRoundEnd,
}: SwGameProps) {
  const isEs = lang === 'es'
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle')
  const [paused, setPaused] = useState(false)
  const [lives, setLives] = useState(3)
  const [crystals, setCrystals] = useState(0)
  const [survivalSecs, setSurvivalSecs] = useState(0)
  const [highScore, setHighScore] = useState(0)
  const [sessionCoins, setSessionCoins] = useState(0)

  const asteroidsRef = useRef(new ObjectPool<Asteroid>(36, makeAsteroid))
  const crystalsRef = useRef(new ObjectPool<KyberCrystal>(12, makeCrystal))
  const particlesRef = useRef(new ParticleSystem(180))
  const starsRef = useRef<StarDot[]>(createStarfield(48))
  const keysRef = useRef<{ up: boolean; down: boolean; left: boolean; right: boolean }>({
    up: false,
    down: false,
    left: false,
    right: false,
  })

  // Zero-re-render Phantom Joystick + Ship physics kept entirely in ref!
  const simRef = useRef({
    shipX: 180,
    shipY: 260,
    shipVx: 0,
    shipVy: 0,
    lives: 3,
    crystals: 0,
    survival: 0,
    invulnTimer: 0,
    shakeTime: 0,
    asteroidTimer: 0.6,
    crystalTimer: 1.5,
    thrusterTimer: 0,
    lastUiSync: 0,
    width: 360,
    height: 360,
    running: false,
    // Phantom joystick rendered directly on Canvas (0 React renders on pointermove!)
    joyActive: false,
    joyOriginX: 0,
    joyOriginY: 0,
    joyCurrX: 0,
    joyCurrY: 0,
    joyId: -1,
  })

  const startFlight = useCallback(() => {
    asteroidsRef.current.clear()
    crystalsRef.current.clear()
    particlesRef.current.clear()
    const w = simRef.current.width || 360
    const h = simRef.current.height || 360
    simRef.current = {
      ...simRef.current,
      shipX: w * 0.5,
      shipY: h * 0.72,
      shipVx: 0,
      shipVy: 0,
      lives: 3,
      crystals: 0,
      survival: 0,
      invulnTimer: 0,
      shakeTime: 0,
      asteroidTimer: 0.55,
      crystalTimer: 1.3,
      thrusterTimer: 0,
      lastUiSync: 0,
      running: true,
      joyActive: false,
      joyId: -1,
    }
    setLives(3)
    setCrystals(0)
    setSurvivalSecs(0)
    setSessionCoins(0)
    setPaused(false)
    setPhase('playing')
    gameAudio.swThrusterShift()
  }, [])

  // Keyboard WASD + Arrow keys support
  useEffect(() => {
    if (phase !== 'playing') return
    const handleKey = (e: KeyboardEvent, pressed: boolean) => {
      const k = e.key.toLowerCase()
      if (k === 'arrowleft' || k === 'a') {
        if (pressed) e.preventDefault()
        keysRef.current.left = pressed
      } else if (k === 'arrowright' || k === 'd') {
        if (pressed) e.preventDefault()
        keysRef.current.right = pressed
      } else if (k === 'arrowup' || k === 'w') {
        if (pressed) e.preventDefault()
        keysRef.current.up = pressed
      } else if (k === 'arrowdown' || k === 's') {
        if (pressed) e.preventDefault()
        keysRef.current.down = pressed
      }
    }
    const down = (e: KeyboardEvent) => handleKey(e, true)
    const up = (e: KeyboardEvent) => handleKey(e, false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      keysRef.current = { up: false, down: false, left: false, right: false }
    }
  }, [phase])

  useCanvasLoop(canvasRef, phase === 'playing' && !paused, {
    onResize: (w, h) => {
      simRef.current.width = w
      simRef.current.height = h
      if (!simRef.current.running) {
        simRef.current.shipX = w * 0.5
        simRef.current.shipY = h * 0.72
      }
    },
    onAutoPause: () => {
      if (phase === 'playing') setPaused(true)
    },
    update: (dt, elapsed) => {
      const s = simRef.current
      if (!s.running) return

      s.survival += dt
      const difficulty = 1 + Math.min(2.0, s.survival * 0.025)

      if (elapsed - s.lastUiSync >= 0.25) {
        s.lastUiSync = elapsed
        setSurvivalSecs(Math.floor(s.survival))
      }

      if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt)
      if (s.shakeTime > 0) s.shakeTime = Math.max(0, s.shakeTime - dt)

      // Input abstraction: Phantom Joystick + Keyboard combined
      let ix = 0
      let iy = 0
      if (s.joyActive) {
        const dx = s.joyCurrX - s.joyOriginX
        const dy = s.joyCurrY - s.joyOriginY
        const maxR = 54
        const dist = Math.hypot(dx, dy)
        if (dist > 4) {
          const clamped = Math.min(dist, maxR) / maxR
          ix = (dx / dist) * clamped
          iy = (dy / dist) * clamped
        }
      }
      if (keysRef.current.left) ix -= 1
      if (keysRef.current.right) ix += 1
      if (keysRef.current.up) iy -= 1
      if (keysRef.current.down) iy += 1

      const mag = Math.hypot(ix, iy)
      if (mag > 1) {
        ix /= mag
        iy /= mag
      }

      const maxSpeed = 275
      s.shipVx += (ix * maxSpeed - s.shipVx) * Math.min(1, dt * 14)
      s.shipVy += (iy * maxSpeed - s.shipVy) * Math.min(1, dt * 14)
      s.shipX = Math.max(22, Math.min(s.width - 22, s.shipX + s.shipVx * dt))
      s.shipY = Math.max(24, Math.min(s.height - 24, s.shipY + s.shipVy * dt))

      // Starfield parallax
      for (const star of starsRef.current) {
        star.y += (star.speed * difficulty * dt) / Math.max(1, s.height)
        if (star.y > 1) {
          star.y -= 1
          star.x = Math.random()
        }
      }

      // Falcon sublight thruster particles
      s.thrusterTimer -= dt
      if (s.thrusterTimer <= 0) {
        s.thrusterTimer = 0.03
        particlesRef.current.emitTrail(
          s.shipX + (Math.random() - 0.5) * 10,
          s.shipY + 17,
          (Math.random() - 0.5) * 20,
          115,
          '#22D3EE',
          2.6,
          0.22
        )
      }

      // Spawn asteroids
      s.asteroidTimer -= dt
      if (s.asteroidTimer <= 0) {
        s.asteroidTimer = Math.max(0.24, 0.72 - s.survival * 0.008)
        const a = asteroidsRef.current.acquire()
        if (a) {
          a.radius = 14 + Math.random() * 14
          a.x = a.radius + Math.random() * Math.max(20, s.width - a.radius * 2)
          a.y = -a.radius - 10
          a.vx = (Math.random() - 0.5) * 58 * difficulty
          a.vy = (115 + Math.random() * 85) * difficulty
          a.rot = Math.random() * Math.PI * 2
          a.vRot = (Math.random() - 0.5) * 3.4
          a.seed = Math.floor(Math.random() * 100)
        }
      }

      // Spawn Kyber crystals
      s.crystalTimer -= dt
      if (s.crystalTimer <= 0) {
        s.crystalTimer = 1.9 + Math.random() * 1.1
        const c = crystalsRef.current.acquire()
        if (c) {
          c.x = 28 + Math.random() * Math.max(20, s.width - 56)
          c.y = -18
          c.vy = (95 + Math.random() * 35) * Math.min(1.6, difficulty)
          c.phase = Math.random() * Math.PI * 2
        }
      }

      // Update Kyber crystals (with subtle magnetic pull near ship)
      const cPool = crystalsRef.current
      for (let i = cPool.activeCount - 1; i >= 0; i--) {
        const c = cPool.get(i)
        c.y += c.vy * dt
        c.phase += dt * 5

        const dx = s.shipX - c.x
        const dy = s.shipY - c.y
        const dist = Math.hypot(dx, dy)
        if (dist < 76 && dist > 1) {
          c.x += (dx / dist) * 180 * dt
          c.y += (dy / dist) * 180 * dt
        }

        if (dist < 26) {
          cPool.releaseAt(i)
          s.crystals += 1
          setCrystals(s.crystals)
          const granted = onEarnCoins(2, 'sw_falcon')
          if (granted > 0) setSessionCoins((prev) => prev + granted)
          particlesRef.current.emitBurst({
            x: c.x,
            y: c.y,
            count: 14,
            color: '#22D3EE',
            secondaryColor: '#FBBF24',
            speedMin: 60,
            speedMax: 180,
            shape: 'star',
          })
          gameAudio.swKyberChime(660 + (s.crystals % 6) * 55)
        } else if (c.y > s.height + 28) {
          cPool.releaseAt(i)
        }
      }

      // Update asteroids (forgiving 82% circular hitbox for heroic near-misses)
      const aPool = asteroidsRef.current
      for (let i = aPool.activeCount - 1; i >= 0; i--) {
        const a = aPool.get(i)
        a.x += a.vx * dt
        a.y += a.vy * dt
        a.rot += a.vRot * dt

        if (a.x < a.radius && a.vx < 0) a.vx *= -1
        if (a.x > s.width - a.radius && a.vx > 0) a.vx *= -1

        const dx = s.shipX - a.x
        const dy = s.shipY - a.y
        const hitDist = (a.radius + 14) * 0.82
        if (s.invulnTimer <= 0 && dx * dx + dy * dy <= hitDist * hitDist) {
          aPool.releaseAt(i)
          s.lives -= 1
          s.invulnTimer = 1.25
          s.shakeTime = 0.2
          setLives(s.lives)
          particlesRef.current.emitBurst({
            x: s.shipX,
            y: s.shipY,
            count: 26,
            color: '#FB3767',
            secondaryColor: '#FBBF24',
            speedMin: 80,
            speedMax: 250,
            shape: 'spark',
          })
          gameAudio.swExplosion()

          if (s.lives <= 0) {
            s.running = false
            const finalSecs = Math.floor(s.survival)
            setSurvivalSecs(finalSecs)
            setHighScore((prev) => Math.max(prev, s.crystals))
            setPhase('over')
            onRoundEnd()
            return
          }
        } else if (a.y > s.height + a.radius + 20) {
          aPool.releaseAt(i)
        }
      }

      particlesRef.current.update(dt)
    },
    render: (ctx, w, h) => {
      const s = simRef.current
      ctx.save()

      if (s.shakeTime > 0) {
        const amp = 7 * (s.shakeTime / 0.2)
        ctx.translate((Math.random() - 0.5) * amp * 2, (Math.random() - 0.5) * amp * 2)
      }

      // Deep space background
      ctx.fillStyle = '#050811'
      ctx.fillRect(0, 0, w, h)

      // 3-layer starfield parallax
      for (const star of starsRef.current) {
        ctx.fillStyle = `rgba(226, 232, 240, ${star.alpha})`
        ctx.beginPath()
        ctx.arc(star.x * w, star.y * h, star.size, 0, Math.PI * 2)
        ctx.fill()
      }

      // Render Kyber crystals
      const cPool = crystalsRef.current
      for (let i = 0; i < cPool.activeCount; i++) {
        const c = cPool.get(i)
        const pulse = 1 + Math.sin(c.phase) * 0.14
        ctx.save()
        ctx.translate(c.x, c.y)
        ctx.scale(pulse, pulse)
        ctx.fillStyle = 'rgba(34, 211, 238, 0.25)'
        ctx.beginPath()
        ctx.arc(0, 0, 14, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#22D3EE'
        ctx.strokeStyle = '#FFFFFF'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(0, -11)
        ctx.lineTo(7, 0)
        ctx.lineTo(0, 11)
        ctx.lineTo(-7, 0)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }

      // Render jagged vector asteroids
      const aPool = asteroidsRef.current
      for (let i = 0; i < aPool.activeCount; i++) {
        const a = aPool.get(i)
        ctx.save()
        ctx.translate(a.x, a.y)
        ctx.rotate(a.rot)
        ctx.fillStyle = '#1E293B'
        ctx.strokeStyle = '#64748B'
        ctx.lineWidth = 2
        ctx.beginPath()
        const verts = 8
        for (let v = 0; v < verts; v++) {
          const ang = (v / verts) * Math.PI * 2
          const jitter = 0.78 + (((a.seed + v * 17) % 10) / 10) * 0.32
          const r = a.radius * jitter
          const vx = Math.cos(ang) * r
          const vy = Math.sin(ang) * r
          if (v === 0) ctx.moveTo(vx, vy)
          else ctx.lineTo(vx, vy)
        }
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Crater detail
        ctx.fillStyle = '#0F172A'
        ctx.beginPath()
        ctx.arc(a.radius * 0.22, -a.radius * 0.12, a.radius * 0.24, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // Render Millennium Falcon silhouette
      const blinkHide = s.invulnTimer > 0 && Math.floor(s.invulnTimer * 16) % 2 === 0
      if (!blinkHide) {
        const bank = Math.max(-0.28, Math.min(0.28, s.shipVx / 750))
        ctx.save()
        ctx.translate(s.shipX, s.shipY)
        ctx.rotate(bank)

        // Saucer hull
        ctx.fillStyle = '#CBD5E1'
        ctx.strokeStyle = '#22D3EE'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(0, 2, 16, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()

        // Twin front mandibles
        ctx.fillStyle = '#E2E8F0'
        ctx.beginPath()
        ctx.moveTo(-11, -5)
        ctx.lineTo(-5, -22)
        ctx.lineTo(-2, -22)
        ctx.lineTo(-2, -6)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        ctx.beginPath()
        ctx.moveTo(11, -5)
        ctx.lineTo(5, -22)
        ctx.lineTo(2, -22)
        ctx.lineTo(2, -6)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Offset starboard cockpit
        ctx.fillStyle = '#0F172A'
        ctx.beginPath()
        ctx.ellipse(11, -4, 3, 5, 0.2, 0, Math.PI * 2)
        ctx.fill()

        // Sublight rear glow bar
        ctx.strokeStyle = '#22D3EE'
        ctx.lineWidth = 3.5
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.arc(0, 2, 14, Math.PI * 0.24, Math.PI * 0.76)
        ctx.stroke()

        ctx.restore()
      }

      particlesRef.current.render(ctx)

      // Phantom Joystick rendered directly in Canvas (0 React overhead!)
      if (s.joyActive) {
        const dx = s.joyCurrX - s.joyOriginX
        const dy = s.joyCurrY - s.joyOriginY
        const maxR = 54
        const dist = Math.hypot(dx, dy)
        const clampRatio = dist > maxR ? maxR / dist : 1
        const knobX = s.joyOriginX + dx * clampRatio
        const knobY = s.joyOriginY + dy * clampRatio

        ctx.save()
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)'
        ctx.fillStyle = 'rgba(34, 211, 238, 0.08)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(s.joyOriginX, s.joyOriginY, maxR, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()

        ctx.fillStyle = 'rgba(34, 211, 238, 0.55)'
        ctx.strokeStyle = '#FFFFFF'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(knobX, knobY, 18, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }

      ctx.restore()
    },
  })

  return (
    <div className="surface-card p-4 sm:p-6 border border-[#1A3A5C] bg-[#0C1324] space-y-4 select-none">
      <GameHudBar
        title={isEs ? 'Vuelo del Halcón Milenario' : 'Millennium Falcon Flight'}
        subtitle={
          isEs
            ? 'Joystick fantasma al arrastrar (o WASD) · Recoge cristales Kyber'
            : 'Drag anywhere for phantom joystick (or WASD) · Collect Kyber crystals'
        }
        accentClass="text-[#34D399]"
        badgeText="PHANTOM STICK"
        earnedThisMinute={earnedThisMinute}
        isPlaying={phase === 'playing'}
        isPaused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        lang={lang}
        rightSlot={
          <div className="inline-flex items-center gap-2">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3].map((n) => (
                <Shield
                  key={n}
                  className={`w-4 h-4 ${
                    n <= lives ? 'text-[#22D3EE] fill-[#22D3EE]' : 'text-[#1E293B]'
                  }`}
                />
              ))}
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 min-h-8 rounded-full bg-[#050811] border border-[#1A3A5C] text-xs font-mono font-bold text-[#22D3EE] tabular-nums">
              <Gem className="w-3.5 h-3.5" />
              {crystals}
            </span>
          </div>
        }
      />

      <div className="relative rounded-[16px] overflow-hidden border border-[#1A3A5C] bg-[#050811] h-[350px] sm:h-[385px] touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (phase !== 'playing' || paused) return
            e.preventDefault()
            e.currentTarget.setPointerCapture(e.pointerId)
            const rect = e.currentTarget.getBoundingClientRect()
            const x = e.clientX - rect.left
            const y = e.clientY - rect.top
            simRef.current.joyActive = true
            simRef.current.joyId = e.pointerId
            simRef.current.joyOriginX = x
            simRef.current.joyOriginY = y
            simRef.current.joyCurrX = x
            simRef.current.joyCurrY = y
          }}
          onPointerMove={(e) => {
            if (!simRef.current.joyActive || simRef.current.joyId !== e.pointerId) return
            e.preventDefault()
            const rect = e.currentTarget.getBoundingClientRect()
            simRef.current.joyCurrX = e.clientX - rect.left
            simRef.current.joyCurrY = e.clientY - rect.top
          }}
          onPointerUp={(e) => {
            if (simRef.current.joyId === e.pointerId) {
              simRef.current.joyActive = false
              simRef.current.joyId = -1
            }
          }}
          onPointerCancel={(e) => {
            if (simRef.current.joyId === e.pointerId) {
              simRef.current.joyActive = false
              simRef.current.joyId = -1
            }
          }}
          className="w-full h-full block touch-none cursor-grab active:cursor-grabbing"
        />

        {phase === 'idle' && (
          <div className="absolute inset-0 bg-[#050811]/88 flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="space-y-1 max-w-xs">
              <h4 className="font-display text-xl font-extrabold text-[#F0F7FF]">
                {isEs ? 'Campo de Asteroides' : 'Asteroid Field Run'}
              </h4>
              <p className="text-xs text-[#93B1CC]">
                {isEs
                  ? 'Toca y arrastra en cualquier zona para activar el joystick fantasma (o usa WASD/Flechas). Cada cristal Kyber suma +2 coins.'
                  : 'Touch and drag anywhere for the phantom joystick (or use WASD/Arrows). Each Kyber crystal awards +2 coins.'}
              </p>
            </div>
            <button
              type="button"
              onClick={startFlight}
              className="min-h-12 px-6 rounded-[12px] bg-[#34D399] hover:bg-[#6EE7B7] active:scale-95 text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Despegar Halcón' : 'Launch Falcon'}</span>
            </button>
          </div>
        )}

        {phase === 'playing' && paused && (
          <div className="absolute inset-0 bg-[#050811]/90 flex flex-col items-center justify-center gap-3 z-10">
            <p className="font-display text-lg font-extrabold text-[#22D3EE]">
              {isEs ? 'Vuelo en pausa' : 'Flight Paused'}
            </p>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="min-h-11 px-5 rounded-[12px] bg-[#34D399] text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Continuar' : 'Resume'}</span>
            </button>
          </div>
        )}

        {phase === 'over' && (
          <div className="absolute inset-0 bg-[#050811]/92 flex flex-col items-center justify-center p-6 text-center space-y-4 z-10">
            <Award className="w-12 h-12 text-[#FBBF24]" />
            <div className="space-y-1">
              <h4 className="font-display text-2xl font-extrabold text-[#F0F7FF]">
                {isEs ? 'Escudos Agotados' : 'Shields Depleted'}
              </h4>
              <p className="text-sm text-[#93B1CC] tabular-nums">
                {crystals} Kyber · {survivalSecs}s ·{' '}
                <strong className="text-[#34D399]">+{sessionCoins} Coins</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={startFlight}
              className="min-h-12 px-6 rounded-[12px] bg-[#34D399] hover:bg-[#6EE7B7] active:scale-95 text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEs ? 'Volver a Volar' : 'Fly Again'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs font-mono px-1">
        <span className="text-[#93B1CC] tabular-nums">
          {isEs ? 'Tiempo' : 'Time'}: <strong className="text-[#F0F7FF]">{survivalSecs}s</strong>
        </span>
        <span className="text-[#FBBF24] tabular-nums">
          {isEs ? 'Récord' : 'Best'}: {highScore} Kyber
        </span>
        <span className="text-[#34D399] font-bold tabular-nums">+{sessionCoins} Coins</span>
      </div>
    </div>
  )
}
