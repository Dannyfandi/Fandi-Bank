'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Award, ChevronLeft, ChevronRight, Play, RotateCcw, Shield } from 'lucide-react'
import { GameHudBar } from '../engine/GameHudBar'
import { gameAudio } from '../engine/gameAudio'
import { ObjectPool, ParticleSystem } from '../engine/objectPool'
import { useCanvasLoop } from '../engine/useCanvasLoop'
import type { SwGameProps } from './LightsaberDuelGame'

interface TrenchObstacle {
  lane: number
  y: number
  speed: number
  kind: 'turret' | 'tie' | 'laser'
}

const LANE_COUNT = 5

function makeObstacle(): TrenchObstacle {
  return { lane: 0, y: -30, speed: 220, kind: 'turret' }
}

export function TrenchRunGame({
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
  const [distance, setDistance] = useState(0)
  const [sector, setSector] = useState(1)
  const [highScore, setHighScore] = useState(0)
  const [sessionCoins, setSessionCoins] = useState(0)

  const obsPoolRef = useRef(new ObjectPool<TrenchObstacle>(40, makeObstacle))
  const particlesRef = useRef(new ParticleSystem(160))
  const touchStartXRef = useRef<number | null>(null)

  const simRef = useRef({
    lane: 2,
    playerX: 180,
    bankAngle: 0,
    lives: 3,
    invulnTimer: 0,
    shakeTime: 0,
    distance: 0,
    sector: 1,
    lastCoinMilestone: 0,
    waveCounter: 0,
    spawnTimer: 0.6,
    thrusterTimer: 0,
    lastUiSync: 0,
    width: 360,
    height: 350,
    running: false,
  })

  const startRun = useCallback(() => {
    obsPoolRef.current.clear()
    particlesRef.current.clear()
    const w = simRef.current.width || 360
    simRef.current = {
      ...simRef.current,
      lane: 2,
      playerX: w * 0.5,
      bankAngle: 0,
      lives: 3,
      invulnTimer: 0,
      shakeTime: 0,
      distance: 0,
      sector: 1,
      lastCoinMilestone: 0,
      waveCounter: 0,
      spawnTimer: 0.5,
      thrusterTimer: 0,
      lastUiSync: 0,
      running: true,
    }
    setLives(3)
    setDistance(0)
    setSector(1)
    setSessionCoins(0)
    setPaused(false)
    setPhase('playing')
    gameAudio.swThrusterShift()
  }, [])

  const shiftLane = useCallback(
    (delta: -1 | 1) => {
      if (phase !== 'playing' || paused) return
      const s = simRef.current
      const next = Math.max(0, Math.min(LANE_COUNT - 1, s.lane + delta))
      if (next !== s.lane) {
        s.lane = next
        s.bankAngle = delta * 0.34
        gameAudio.swThrusterShift()
      }
    },
    [phase, paused]
  )

  useEffect(() => {
    if (phase !== 'playing' || paused) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        shiftLane(-1)
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        shiftLane(1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, paused, shiftLane])

  useCanvasLoop(canvasRef, phase === 'playing' && !paused, {
    onResize: (w, h) => {
      simRef.current.width = w
      simRef.current.height = h
      if (!simRef.current.running) {
        simRef.current.playerX = (simRef.current.lane + 0.5) * (w / LANE_COUNT)
      }
    },
    onAutoPause: () => {
      if (phase === 'playing') setPaused(true)
    },
    update: (dt, elapsed) => {
      const s = simRef.current
      if (!s.running) return

      const speedMult = 1 + Math.min(2.2, (s.distance / 1100) * 0.42)
      s.distance += dt * 78 * speedMult

      const nextSector = Math.floor(s.distance / 450) + 1
      if (nextSector !== s.sector) {
        s.sector = nextSector
        setSector(nextSector)
      }

      const milestone = Math.floor(s.distance / 350)
      if (milestone > s.lastCoinMilestone) {
        s.lastCoinMilestone = milestone
        const granted = onEarnCoins(2, 'sw_trench')
        if (granted > 0) setSessionCoins((prev) => prev + granted)
        gameAudio.swKyberChime(760)
      }

      if (elapsed - s.lastUiSync >= 0.1) {
        s.lastUiSync = elapsed
        setDistance(Math.floor(s.distance))
      }

      if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt)
      if (s.shakeTime > 0) s.shakeTime = Math.max(0, s.shakeTime - dt)

      // Smooth ship X & banking recovery
      const laneW = s.width / LANE_COUNT
      const targetX = (s.lane + 0.5) * laneW
      s.playerX += (targetX - s.playerX) * Math.min(1, dt * 18)
      s.bankAngle *= Math.pow(0.84, dt * 60)

      // Ion thruster exhaust trail
      s.thrusterTimer -= dt
      if (s.thrusterTimer <= 0) {
        s.thrusterTimer = 0.035
        const py = s.height * 0.78
        particlesRef.current.emitTrail(s.playerX - 7, py + 15, (Math.random() - 0.5) * 16, 130, '#22D3EE', 2.8, 0.22)
        particlesRef.current.emitTrail(s.playerX + 7, py + 15, (Math.random() - 0.5) * 16, 130, '#22D3EE', 2.8, 0.22)
      }

      // Algorithmic obstacle waves guaranteeing 1–2 navigable safe lanes
      s.spawnTimer -= dt
      if (s.spawnTimer <= 0) {
        s.waveCounter += 1
        s.spawnTimer = Math.max(0.32, 0.84 - s.sector * 0.045)

        if (s.waveCounter % 3 === 0) {
          // Laser gate blocking 3 lanes, leaving 2 adjacent safe lanes
          const safeStart = Math.floor(Math.random() * (LANE_COUNT - 1))
          for (let l = 0; l < LANE_COUNT; l++) {
            if (l === safeStart || l === safeStart + 1) continue
            const obs = obsPoolRef.current.acquire()
            if (obs) {
              obs.lane = l
              obs.y = -24
              obs.kind = 'laser'
              obs.speed = 210 * speedMult
            }
          }
        } else {
          // 1 or 2 individual TIEs / Turrets with guaranteed open path
          const count = s.sector >= 2 && Math.random() > 0.45 ? 2 : 1
          const used = new Set<number>()
          for (let k = 0; k < count; k++) {
            const lane = Math.floor(Math.random() * LANE_COUNT)
            if (used.has(lane)) continue
            used.add(lane)
            const obs = obsPoolRef.current.acquire()
            if (obs) {
              obs.lane = lane
              obs.y = -28 - k * 24
              obs.kind = Math.random() > 0.45 ? 'tie' : 'turret'
              obs.speed = (225 + Math.random() * 45) * speedMult
            }
          }
        }
      }

      // Move obstacles & check forgiving hitbox collisions
      const playerY = s.height * 0.78
      const pool = obsPoolRef.current
      for (let i = pool.activeCount - 1; i >= 0; i--) {
        const obs = pool.get(i)
        obs.y += obs.speed * dt
        const obsX = (obs.lane + 0.5) * laneW

        if (
          s.invulnTimer <= 0 &&
          Math.abs(obs.y - playerY) < 20 &&
          Math.abs(obsX - s.playerX) < laneW * 0.42
        ) {
          pool.releaseAt(i)
          s.lives -= 1
          s.invulnTimer = 1.15
          s.shakeTime = 0.18
          setLives(s.lives)
          particlesRef.current.emitBurst({
            x: s.playerX,
            y: playerY,
            count: 24,
            color: '#FB3767',
            secondaryColor: '#FBBF24',
            speedMin: 80,
            speedMax: 260,
            shape: 'spark',
          })
          gameAudio.swExplosion()

          if (s.lives <= 0) {
            s.running = false
            const finalMeters = Math.floor(s.distance)
            setDistance(finalMeters)
            setHighScore((prev) => Math.max(prev, finalMeters))
            setPhase('over')
            onRoundEnd()
            return
          }
        } else if (obs.y > s.height + 40) {
          pool.releaseAt(i)
        }
      }

      particlesRef.current.update(dt)
    },
    render: (ctx, w, h, _alpha, elapsed) => {
      const s = simRef.current
      const laneW = w / LANE_COUNT

      ctx.save()
      if (s.shakeTime > 0) {
        const amp = 7 * (s.shakeTime / 0.18)
        ctx.translate((Math.random() - 0.5) * amp * 2, (Math.random() - 0.5) * amp * 2)
      }

      // Deep Death Star trench floor
      ctx.fillStyle = '#050811'
      ctx.fillRect(0, 0, w, h)

      // Armored trench side walls with parallax structural panels
      const wallW = Math.max(8, w * 0.03)
      ctx.fillStyle = '#0D172B'
      ctx.fillRect(0, 0, wallW, h)
      ctx.fillRect(w - wallW, 0, wallW, h)

      // Moving bulkhead ribs (depth illusion)
      const speedMult = 1 + Math.min(2.2, (s.distance / 1100) * 0.42)
      const ribOffset = (elapsed * 220 * speedMult) % 44
      ctx.strokeStyle = 'rgba(251, 55, 103, 0.16)'
      ctx.lineWidth = 1.5
      for (let ry = ribOffset; ry < h; ry += 44) {
        ctx.beginPath()
        ctx.moveTo(0, ry)
        ctx.lineTo(w, ry)
        ctx.stroke()
      }

      // 5 Lane dividers
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)'
      ctx.lineWidth = 1
      for (let i = 1; i < LANE_COUNT; i++) {
        const lx = i * laneW
        ctx.beginPath()
        ctx.moveTo(lx, 0)
        ctx.lineTo(lx, h)
        ctx.stroke()
      }

      // Subtle active lane highlight
      ctx.fillStyle = 'rgba(34, 211, 238, 0.05)'
      ctx.fillRect(s.lane * laneW, 0, laneW, h)

      // Draw obstacles
      const pool = obsPoolRef.current
      for (let i = 0; i < pool.activeCount; i++) {
        const obs = pool.get(i)
        const ox = (obs.lane + 0.5) * laneW
        if (obs.kind === 'laser') {
          ctx.fillStyle = 'rgba(251, 55, 103, 0.35)'
          ctx.fillRect(ox - laneW * 0.46, obs.y - 8, laneW * 0.92, 16)
          ctx.fillStyle = '#FB3767'
          ctx.fillRect(ox - laneW * 0.46, obs.y - 4, laneW * 0.92, 8)
          ctx.fillStyle = '#FFFFFF'
          ctx.fillRect(ox - laneW * 0.44, obs.y - 1.5, laneW * 0.88, 3)
        } else if (obs.kind === 'tie') {
          // Crisp TIE Interceptor silhouette
          ctx.save()
          ctx.translate(ox, obs.y)
          ctx.fillStyle = '#1E293B'
          ctx.strokeStyle = '#FB3767'
          ctx.lineWidth = 2
          ctx.fillRect(-17, -13, 5, 26)
          ctx.strokeRect(-17, -13, 5, 26)
          ctx.fillRect(12, -13, 5, 26)
          ctx.strokeRect(12, -13, 5, 26)
          ctx.beginPath()
          ctx.moveTo(-12, 0)
          ctx.lineTo(12, 0)
          ctx.stroke()
          ctx.fillStyle = '#0F172A'
          ctx.beginPath()
          ctx.arc(0, 0, 7, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.fillStyle = '#FB3767'
          ctx.beginPath()
          ctx.arc(0, 0, 2.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        } else {
          // Imperial Turbolaser Turret
          ctx.save()
          ctx.translate(ox, obs.y)
          ctx.fillStyle = '#334155'
          ctx.strokeStyle = '#FBBF24'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(0, 0, 14, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
          ctx.fillStyle = '#FB3767'
          ctx.fillRect(-5, 4, 3, 12)
          ctx.fillRect(2, 4, 3, 12)
          ctx.restore()
        }
      }

      // Draw Player X-Wing (with banking roll + invulnerability blink)
      const blinkHide = s.invulnTimer > 0 && Math.floor(s.invulnTimer * 16) % 2 === 0
      if (!blinkHide) {
        const py = h * 0.78
        ctx.save()
        ctx.translate(s.playerX, py)
        ctx.rotate(s.bankAngle)

        // S-foil wings
        ctx.fillStyle = '#0F172A'
        ctx.strokeStyle = '#22D3EE'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(-22, 10)
        ctx.lineTo(-4, -2)
        ctx.lineTo(4, -2)
        ctx.lineTo(22, 10)
        ctx.lineTo(18, 15)
        ctx.lineTo(-18, 15)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Fuselage nose
        ctx.fillStyle = '#E2E8F0'
        ctx.beginPath()
        ctx.moveTo(0, -22)
        ctx.lineTo(5, 14)
        ctx.lineTo(-5, 14)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()

        // Wingtip laser cannons
        ctx.strokeStyle = '#FB3767'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(-21, 10)
        ctx.lineTo(-21, -4)
        ctx.moveTo(21, 10)
        ctx.lineTo(21, -4)
        ctx.stroke()

        // Cockpit glass
        ctx.fillStyle = '#22D3EE'
        ctx.beginPath()
        ctx.ellipse(0, -2, 2.5, 5, 0, 0, Math.PI * 2)
        ctx.fill()

        ctx.restore()
      }

      particlesRef.current.render(ctx)
      ctx.restore()
    },
  })

  return (
    <div className="surface-card p-4 sm:p-6 border border-[#1A3A5C] bg-[#0C1324] space-y-4 select-none">
      <GameHudBar
        title={isEs ? 'Trinchera de la Estrella de la Muerte' : 'Death Star Trench Run'}
        subtitle={
          isEs
            ? '5 carriles · Desliza, toca botones o usa ← → / A D'
            : '5 lanes · Swipe, tap arrows, or press ← → / A D'
        }
        accentClass="text-[#FB3767]"
        badgeText={`${isEs ? 'Sector' : 'Sector'} ${sector}`}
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
            <span className="px-2.5 min-h-8 inline-flex items-center rounded-full bg-[#050811] border border-[#1A3A5C] text-xs font-mono font-bold text-[#F0F7FF] tabular-nums">
              {distance}m
            </span>
          </div>
        }
      />

      <div
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null) return
          const dx = e.changedTouches[0].clientX - touchStartXRef.current
          if (dx > 28) shiftLane(1)
          else if (dx < -28) shiftLane(-1)
          touchStartXRef.current = null
        }}
        className="relative rounded-[16px] overflow-hidden border border-[#1A3A5C] bg-[#050811] h-[350px] sm:h-[385px] touch-none"
      >
        <canvas ref={canvasRef} className="w-full h-full block touch-none" />

        {phase === 'playing' && !paused && (
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 pointer-events-auto">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault()
                shiftLane(-1)
              }}
              aria-label={isEs ? 'Mover a la izquierda' : 'Move left'}
              className="flex-1 max-w-[140px] min-h-14 rounded-[14px] bg-[#0C1324]/80 hover:bg-[#121D35] active:scale-95 border border-[#22D3EE]/35 text-[#F0F7FF] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-7 h-7" />
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault()
                shiftLane(1)
              }}
              aria-label={isEs ? 'Mover a la derecha' : 'Move right'}
              className="flex-1 max-w-[140px] min-h-14 rounded-[14px] bg-[#0C1324]/80 hover:bg-[#121D35] active:scale-95 border border-[#22D3EE]/35 text-[#F0F7FF] flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-7 h-7" />
            </button>
          </div>
        )}

        {phase === 'idle' && (
          <div className="absolute inset-0 bg-[#050811]/88 flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="space-y-1 max-w-xs">
              <h4 className="font-display text-xl font-extrabold text-[#F0F7FF]">
                {isEs ? 'Vuelo en la Trinchera' : 'Trench Run Survival'}
              </h4>
              <p className="text-xs text-[#93B1CC]">
                {isEs
                  ? 'Esquiva torretas, cazas TIE y barreras láser por los 5 carriles. Cada 350m sumas monedas.'
                  : 'Dodge turrets, TIE interceptors, and laser gates across 5 lanes. Earn coins every 350m.'}
              </p>
            </div>
            {highScore > 0 && (
              <p className="text-xs font-mono font-bold text-[#FBBF24] tabular-nums">
                {isEs ? 'Récord:' : 'Best:'} {highScore}m
              </p>
            )}
            <button
              type="button"
              onClick={startRun}
              className="min-h-12 px-6 rounded-[12px] bg-[#FB3767] hover:bg-[#FB7185] active:scale-95 text-white font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Iniciar Carrera' : 'Launch X-Wing'}</span>
            </button>
          </div>
        )}

        {phase === 'playing' && paused && (
          <div className="absolute inset-0 bg-[#050811]/90 flex flex-col items-center justify-center gap-3 z-10">
            <p className="font-display text-lg font-extrabold text-[#22D3EE]">
              {isEs ? 'Misión en pausa' : 'Mission Paused'}
            </p>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="min-h-11 px-5 rounded-[12px] bg-[#22D3EE] text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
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
              <h4 className="font-display text-2xl font-extrabold text-[#FB3767]">
                {isEs ? `Sector ${sector} alcanzado` : `Reached Sector ${sector}`}
              </h4>
              <p className="text-sm text-[#93B1CC] tabular-nums">
                {isEs ? 'Distancia:' : 'Distance:'}{' '}
                <strong className="text-[#FBBF24]">{distance}m</strong> ·{' '}
                <strong className="text-[#34D399]">+{sessionCoins} Coins</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={startRun}
              className="min-h-12 px-6 rounded-[12px] bg-[#FB3767] hover:bg-[#FB7185] active:scale-95 text-white font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEs ? 'Volar de nuevo' : 'Fly Again'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs font-mono px-1">
        <span className="text-[#93B1CC] tabular-nums">
          {isEs ? 'Récord' : 'Best'}: <strong className="text-[#FBBF24]">{highScore}m</strong>
        </span>
        <span className="text-[#34D399] font-bold tabular-nums">+{sessionCoins} Coins</span>
      </div>
    </div>
  )
}
