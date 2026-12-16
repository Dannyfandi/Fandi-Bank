'use client'

import { useCallback, useRef, useState } from 'react'
import { Award, Flame, Play, RotateCcw, Shield, Timer } from 'lucide-react'
import { GameHudBar } from '../engine/GameHudBar'
import { gameAudio } from '../engine/gameAudio'
import { ObjectPool, ParticleSystem } from '../engine/objectPool'
import { useCanvasLoop } from '../engine/useCanvasLoop'

export interface SwGameProps {
  lang: 'es' | 'en'
  earnedThisMinute: number
  onEarnCoins: (amount: number, gameId: string) => number
  onRoundEnd: () => void
}

interface DuelTarget {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  life: number
  maxLife: number
  kind: 'sith' | 'jedi'
  rot: number
}

interface TrailPoint {
  x: number
  y: number
  life: number
}

const DUEL_SECONDS = 60

function makeTarget(): DuelTarget {
  return { x: 0, y: 0, vx: 0, vy: 0, radius: 26, life: 0, maxLife: 1.4, kind: 'sith', rot: 0 }
}

export function LightsaberDuelGame({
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
  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [bestScore, setBestScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(DUEL_SECONDS)
  const [sessionCoins, setSessionCoins] = useState(0)

  const targetsRef = useRef(new ObjectPool<DuelTarget>(24, makeTarget))
  const particlesRef = useRef(new ParticleSystem(200))
  const trailRef = useRef<TrailPoint[]>([])

  const simRef = useRef({
    lives: 3,
    score: 0,
    combo: 0,
    timeLeft: DUEL_SECONDS,
    spawnTimer: 0.4,
    hitStop: 0,
    shakeTime: 0,
    shakeAmp: 0,
    pointerDown: false,
    width: 360,
    height: 330,
    lastUiSync: 0,
    running: false,
  })

  const endDuel = useCallback(() => {
    const s = simRef.current
    if (!s.running) return
    s.running = false
    setPhase('over')
    setPaused(false)
    setBestScore((prev) => Math.max(prev, s.score))
    onRoundEnd()
  }, [onRoundEnd])

  const startDuel = useCallback(() => {
    targetsRef.current.clear()
    particlesRef.current.clear()
    trailRef.current = []
    simRef.current = {
      ...simRef.current,
      lives: 3,
      score: 0,
      combo: 0,
      timeLeft: DUEL_SECONDS,
      spawnTimer: 0.35,
      hitStop: 0,
      shakeTime: 0,
      shakeAmp: 0,
      pointerDown: false,
      lastUiSync: 0,
      running: true,
    }
    setLives(3)
    setScore(0)
    setCombo(0)
    setTimeLeft(DUEL_SECONDS)
    setSessionCoins(0)
    setPaused(false)
    setPhase('playing')
    gameAudio.swSaberIgnite()
  }, [])

  const strikeAt = useCallback(
    (x: number, y: number) => {
      const s = simRef.current
      if (!s.running || paused) return

      trailRef.current.push({ x, y, life: 0.16 })
      if (trailRef.current.length > 18) trailRef.current.shift()

      const pool = targetsRef.current
      for (let i = pool.activeCount - 1; i >= 0; i--) {
        const t = pool.get(i)
        const dx = x - t.x
        const dy = y - t.y
        const hitR = t.radius + 14 // generous touch radius
        if (dx * dx + dy * dy <= hitR * hitR) {
          pool.releaseAt(i)
          if (t.kind === 'sith') {
            s.score += 1
            s.combo += 1
            s.hitStop = 0.035 // 35ms hit-stop for arcade impact
            s.shakeTime = 0.08
            s.shakeAmp = 4.5
            setScore(s.score)
            setCombo(s.combo)

            particlesRef.current.emitBurst({
              x: t.x,
              y: t.y,
              count: 16,
              color: '#FB3767',
              secondaryColor: '#FDE047',
              speedMin: 90,
              speedMax: 290,
              sizeMin: 2.5,
              sizeMax: 5.5,
              shape: 'spark',
            })
            particlesRef.current.emitRing(t.x, t.y, '#22D3EE', 12, 54, 0.24)
            gameAudio.swSaberSlash(s.combo)

            if (s.score % 2 === 0) {
              const granted = onEarnCoins(2, 'sw_duel')
              if (granted > 0) setSessionCoins((prev) => prev + granted)
            }
          } else {
            // Slashed a friendly Jedi decoy
            s.combo = 0
            s.lives -= 1
            s.shakeTime = 0.16
            s.shakeAmp = 8
            setCombo(0)
            setLives(s.lives)
            particlesRef.current.emitBurst({
              x: t.x,
              y: t.y,
              count: 18,
              color: '#22D3EE',
              secondaryColor: '#FFFFFF',
              speedMin: 70,
              speedMax: 220,
              shape: 'circle',
            })
            gameAudio.swSaberClash()
            if (s.lives <= 0) {
              endDuel()
              return
            }
          }
        }
      }
    },
    [paused, onEarnCoins, endDuel]
  )

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  useCanvasLoop(canvasRef, phase === 'playing' && !paused, {
    onResize: (w, h) => {
      simRef.current.width = w
      simRef.current.height = h
    },
    onAutoPause: () => {
      if (phase === 'playing') setPaused(true)
    },
    update: (dt, elapsed) => {
      const s = simRef.current
      if (!s.running) return

      // Decay blade swipe trail & particles even during hit-stop
      for (let i = trailRef.current.length - 1; i >= 0; i--) {
        trailRef.current[i].life -= dt
        if (trailRef.current[i].life <= 0) trailRef.current.splice(i, 1)
      }
      particlesRef.current.update(dt)

      if (s.shakeTime > 0) s.shakeTime = Math.max(0, s.shakeTime - dt)
      if (s.hitStop > 0) {
        s.hitStop = Math.max(0, s.hitStop - dt)
        return
      }

      // Countdown clock
      s.timeLeft = Math.max(0, s.timeLeft - dt)
      if (elapsed - s.lastUiSync >= 0.1) {
        s.lastUiSync = elapsed
        setTimeLeft(Math.ceil(s.timeLeft))
      }
      if (s.timeLeft <= 0) {
        setTimeLeft(0)
        endDuel()
        return
      }

      // Dynamic spawn rate
      s.spawnTimer -= dt
      if (s.spawnTimer <= 0) {
        const nextInterval = Math.max(0.32, 0.85 - s.score * 0.012)
        s.spawnTimer = nextInterval

        const t = targetsRef.current.acquire()
        if (t) {
          const pad = 42
          t.x = pad + Math.random() * Math.max(40, s.width - pad * 2)
          t.y = pad + Math.random() * Math.max(40, s.height - pad * 2)
          t.vx = (Math.random() - 0.5) * 44
          t.vy = (Math.random() - 0.5) * 44
          t.radius = 25
          t.kind = Math.random() < 0.78 ? 'sith' : 'jedi'
          t.maxLife = Math.max(0.85, 1.55 - s.score * 0.014)
          t.life = t.maxLife
          t.rot = Math.random() * Math.PI * 2
        }
      }

      // Update active targets
      const pool = targetsRef.current
      for (let i = pool.activeCount - 1; i >= 0; i--) {
        const t = pool.get(i)
        t.life -= dt
        t.x += t.vx * dt
        t.y += t.vy * dt
        t.rot += dt * (t.kind === 'sith' ? 3.2 : -1.5)

        // Bounce cleanly off arena borders
        if (t.x < 34 || t.x > s.width - 34) t.vx *= -1
        if (t.y < 34 || t.y > s.height - 34) t.vy *= -1

        if (t.life <= 0) {
          const wasSith = t.kind === 'sith'
          pool.releaseAt(i)
          if (wasSith) {
            s.combo = 0
            s.lives -= 1
            s.shakeTime = 0.12
            s.shakeAmp = 6
            setCombo(0)
            setLives(s.lives)
            gameAudio.swSaberClash()
            if (s.lives <= 0) {
              endDuel()
              return
            }
          }
        }
      }
    },
    render: (ctx, w, h) => {
      const s = simRef.current
      ctx.save()

      // Subtle diminishing screen-shake
      if (s.shakeTime > 0) {
        const mag = s.shakeAmp * (s.shakeTime / 0.14)
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2)
      }

      // Deep holographic duel chamber background
      ctx.fillStyle = '#050811'
      ctx.fillRect(0, 0, w, h)

      // Tactical targeting grid
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)'
      ctx.lineWidth = 1
      const step = 36
      for (let gx = step; gx < w; gx += step) {
        ctx.beginPath()
        ctx.moveTo(gx, 0)
        ctx.lineTo(gx, h)
        ctx.stroke()
      }
      for (let gy = step; gy < h; gy += step) {
        ctx.beginPath()
        ctx.moveTo(0, gy)
        ctx.lineTo(w, gy)
        ctx.stroke()
      }

      // Center radar ring
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)'
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, Math.min(w, h) * 0.34, 0, Math.PI * 2)
      ctx.stroke()

      // Render active targets (distinct shapes for colorblind clarity)
      const pool = targetsRef.current
      for (let i = 0; i < pool.activeCount; i++) {
        const t = pool.get(i)
        const ratio = Math.max(0, t.life / t.maxLife)

        ctx.save()
        ctx.translate(t.x, t.y)

        if (t.kind === 'sith') {
          // Outer shrinking telegraph ring
          ctx.strokeStyle = 'rgba(251, 55, 103, 0.85)'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.arc(0, 0, t.radius + ratio * 16, 0, Math.PI * 2)
          ctx.stroke()

          // Rotating crimson diamond Sith strike
          ctx.rotate(t.rot)
          ctx.fillStyle = 'rgba(251, 55, 103, 0.28)'
          ctx.strokeStyle = '#FB3767'
          ctx.lineWidth = 2.5
          ctx.beginPath()
          ctx.moveTo(0, -t.radius)
          ctx.lineTo(t.radius, 0)
          ctx.lineTo(0, t.radius)
          ctx.lineTo(-t.radius, 0)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()

          // White plasma cross-blade core
          ctx.strokeStyle = '#FFFFFF'
          ctx.lineWidth = 2.8
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(-10, -10)
          ctx.lineTo(10, 10)
          ctx.moveTo(10, -10)
          ctx.lineTo(-10, 10)
          ctx.stroke()
        } else {
          // Calm cyan Jedi decoy (circle + shield chevron — DO NOT SLASH)
          ctx.fillStyle = 'rgba(34, 211, 238, 0.16)'
          ctx.strokeStyle = '#22D3EE'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(0, 0, t.radius * 0.9, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()

          ctx.strokeStyle = '#A5F3FC'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(0, 0, t.radius * 0.45, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.restore()
      }

      // Render glowing Lightsaber swipe trail
      const pts = trailRef.current
      if (pts.length >= 2) {
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1]
          const p1 = pts[i]
          const alpha = Math.max(0, p1.life / 0.16)
          ctx.strokeStyle = `rgba(34, 211, 238, ${alpha * 0.55})`
          ctx.lineWidth = 11 * alpha
          ctx.beginPath()
          ctx.moveTo(p0.x, p0.y)
          ctx.lineTo(p1.x, p1.y)
          ctx.stroke()

          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`
          ctx.lineWidth = 3.5 * alpha
          ctx.beginPath()
          ctx.moveTo(p0.x, p0.y)
          ctx.lineTo(p1.x, p1.y)
          ctx.stroke()
        }
      }

      particlesRef.current.render(ctx)
      ctx.restore()
    },
  })

  return (
    <div className="surface-card p-4 sm:p-6 border border-[#1A3A5C] bg-[#0C1324] space-y-4 select-none">
      <GameHudBar
        title={isEs ? 'Duelo de Sables de Luz' : 'Lightsaber Duel'}
        subtitle={
          isEs
            ? 'Corta los diamantes Sith carmesí · Evita los orbes Jedi cian'
            : 'Slash crimson Sith diamonds · Avoid cyan Jedi decoys'
        }
        accentClass="text-[#22D3EE]"
        badgeText="60 FPS"
        earnedThisMinute={earnedThisMinute}
        isPlaying={phase === 'playing'}
        isPaused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        lang={lang}
        rightSlot={
          <div className="inline-flex items-center gap-2">
            <div className="flex items-center gap-0.5" aria-label="Shields">
              {[1, 2, 3].map((n) => (
                <Shield
                  key={n}
                  className={`w-4 h-4 ${
                    n <= lives ? 'text-[#22D3EE] fill-[#22D3EE]' : 'text-[#1E293B]'
                  }`}
                />
              ))}
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 min-h-8 rounded-full bg-[#050811] border border-[#1A3A5C] text-xs font-mono font-bold text-[#F0F7FF] tabular-nums">
              <Timer className="w-3.5 h-3.5 text-[#22D3EE]" />
              {timeLeft}s
            </span>
          </div>
        }
      />

      <div className="relative rounded-[16px] overflow-hidden border border-[#1A3A5C] bg-[#050811] h-[330px] sm:h-[370px] touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (phase !== 'playing' || paused) return
            e.preventDefault()
            simRef.current.pointerDown = true
            const pt = getLocalPoint(e)
            strikeAt(pt.x, pt.y)
          }}
          onPointerMove={(e) => {
            if (phase !== 'playing' || paused || !simRef.current.pointerDown) return
            e.preventDefault()
            const pt = getLocalPoint(e)
            strikeAt(pt.x, pt.y)
          }}
          onPointerUp={() => {
            simRef.current.pointerDown = false
          }}
          onPointerCancel={() => {
            simRef.current.pointerDown = false
          }}
          className="w-full h-full block cursor-crosshair touch-none"
        />

        {phase === 'idle' && (
          <div className="absolute inset-0 bg-[#050811]/88 flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="space-y-1 max-w-xs">
              <h4 className="font-display text-xl font-extrabold text-[#F0F7FF]">
                {isEs ? 'Cámara de Combate Jedi' : 'Jedi Combat Chamber'}
              </h4>
              <p className="text-xs text-[#93B1CC]">
                {isEs
                  ? 'Desliza o toca los diamantes rojos Sith antes de que cierren su anillo. No cortes los círculos azules aliados.'
                  : 'Swipe or tap crimson Sith diamonds before their ring collapses. Do not slash cyan Jedi rings.'}
              </p>
            </div>
            {bestScore > 0 && (
              <p className="text-xs font-mono font-bold text-[#FBBF24] tabular-nums">
                {isEs ? 'Mejor marca:' : 'Best parries:'} {bestScore}
              </p>
            )}
            <button
              type="button"
              onClick={startDuel}
              className="min-h-12 px-6 rounded-[12px] bg-[#22D3EE] hover:bg-[#67E8F9] active:scale-95 text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Encender Sable' : 'Ignite Saber'}</span>
            </button>
          </div>
        )}

        {phase === 'playing' && paused && (
          <div className="absolute inset-0 bg-[#050811]/90 flex flex-col items-center justify-center gap-3 z-10">
            <p className="font-display text-lg font-extrabold text-[#22D3EE]">
              {isEs ? 'Duelo en pausa' : 'Duel Paused'}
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
              <h4 className="font-display text-2xl font-extrabold text-[#F0F7FF]">
                {isEs ? 'Duelo Finalizado' : 'Duel Complete'}
              </h4>
              <p className="text-sm text-[#93B1CC] tabular-nums">
                {isEs ? 'Paradas:' : 'Parries:'}{' '}
                <strong className="text-[#22D3EE]">{score}</strong> ·{' '}
                <strong className="text-[#34D399]">+{sessionCoins} Coins</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={startDuel}
              className="min-h-12 px-6 rounded-[12px] bg-[#22D3EE] hover:bg-[#67E8F9] active:scale-95 text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEs ? 'Nuevo Duelo' : 'Duel Again'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Footer telemetry */}
      <div className="flex items-center justify-between text-xs font-mono px-1">
        <span className="text-[#93B1CC] tabular-nums">
          {isEs ? 'Paradas' : 'Parries'}: <strong className="text-[#22D3EE]">{score}</strong>
        </span>
        <span className="inline-flex items-center gap-1 text-[#FBBF24] font-bold tabular-nums">
          <Flame className="w-3.5 h-3.5" />
          {combo}x
        </span>
        <span className="text-[#34D399] font-bold tabular-nums">+{sessionCoins} Coins</span>
      </div>
    </div>
  )
}
