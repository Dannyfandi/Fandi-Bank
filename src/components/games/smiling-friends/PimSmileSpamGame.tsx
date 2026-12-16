'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Award, Play, RotateCcw, Timer } from 'lucide-react'
import { GameHudBar } from '../engine/GameHudBar'
import { gameAudio } from '../engine/gameAudio'
import { ParticleSystem } from '../engine/objectPool'
import { useCanvasLoop } from '../engine/useCanvasLoop'
import type { SfGameProps } from './MrFrogMathGame'

const ROUND_TIME = 10

export function PimSmileSpamGame({
  lang,
  earnedThisMinute,
  onEarnCoins,
  onRoundEnd,
}: SfGameProps) {
  const isEs = lang === 'es'
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  const [phase, setPhase] = useState<'idle' | 'playing' | 'won' | 'lost'>('idle')
  const [paused, setPaused] = useState(false)
  const [roundNum, setRoundNum] = useState(1)
  const [taps, setTaps] = useState(0)
  const [target, setTarget] = useState(28)
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME)
  const [sessionCoins, setSessionCoins] = useState(0)

  const particlesRef = useRef(new ParticleSystem(160))
  const simRef = useRef({
    taps: 0,
    target: 28,
    timeLeft: ROUND_TIME,
    squash: 0, // spring deformation for squash-and-stretch
    squashVel: 0,
    shake: 0,
    pulseAngle: 0,
    roundNum: 1,
    lastUiSync: 0,
    width: 360,
    height: 290,
  })

  const startRound = useCallback((nextRound = 1) => {
    const nextTarget = Math.min(60, 24 + nextRound * 5)
    simRef.current = {
      ...simRef.current,
      taps: 0,
      target: nextTarget,
      timeLeft: ROUND_TIME,
      squash: 0.25,
      squashVel: 0,
      shake: 0,
      roundNum: nextRound,
      lastUiSync: 0,
    }
    particlesRef.current.clear()
    setRoundNum(nextRound)
    setTaps(0)
    setTarget(nextTarget)
    setTimeLeft(ROUND_TIME)
    setPaused(false)
    setPhase('playing')
    gameAudio.sfBoing()
  }, [])

  const registerTap = useCallback(
    (clientX?: number, clientY?: number) => {
      if (phase !== 'playing' || paused) return
      const s = simRef.current
      s.taps += 1
      s.squash = 0.34
      s.squashVel = -3.2
      s.shake = Math.min(6, s.shake + 2)

      let px = s.width / 2
      let py = s.height / 2
      const canvas = canvasRef.current
      if (canvas && clientX !== undefined && clientY !== undefined) {
        const rect = canvas.getBoundingClientRect()
        px = clientX - rect.left
        py = clientY - rect.top
      }

      const progress = Math.min(1, s.taps / s.target)
      particlesRef.current.emitBurst({
        x: px,
        y: py,
        count: 9,
        color: '#FACC15',
        secondaryColor: progress > 0.7 ? '#4ADE80' : '#F472B6',
        speedMin: 80,
        speedMax: 240,
        sizeMin: 3,
        sizeMax: 6.5,
        gravity: 220,
        shape: 'star',
      })
      particlesRef.current.emitRing(s.width / 2, s.height / 2, '#FACC15', 46, 118, 0.28)
      gameAudio.sfPop(s.taps * 9)
      setTaps(s.taps)

      if (s.taps >= s.target) {
        const reward = 12 + Math.min(8, s.roundNum * 2)
        const granted = onEarnCoins(reward, 'sf_smile')
        setSessionCoins((prev) => prev + granted)
        particlesRef.current.emitBurst({
          x: s.width / 2,
          y: s.height / 2,
          count: 34,
          color: '#4ADE80',
          secondaryColor: '#FACC15',
          speedMin: 110,
          speedMax: 320,
          sizeMin: 4,
          sizeMax: 8,
          gravity: 260,
          shape: 'star',
        })
        gameAudio.sfFanfare()
        setPhase('won')
        onRoundEnd()
      }
    },
    [phase, paused, onEarnCoins, onRoundEnd]
  )

  useEffect(() => {
    if (phase !== 'playing' || paused) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault()
        registerTap()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, paused, registerTap])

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
      s.pulseAngle = elapsed * 3.5

      // Spring physics for squash-and-stretch
      const springK = 140
      const damping = 12
      const force = -springK * s.squash - damping * s.squashVel
      s.squashVel += force * dt
      s.squash += s.squashVel * dt
      s.shake = Math.max(0, s.shake - dt * 28)

      s.timeLeft = Math.max(0, s.timeLeft - dt)
      if (elapsed - s.lastUiSync >= 0.08) {
        s.lastUiSync = elapsed
        setTimeLeft(s.timeLeft)
      }

      particlesRef.current.update(dt)

      if (s.timeLeft <= 0 && s.taps < s.target) {
        gameAudio.sfWrong()
        setTimeLeft(0)
        setPhase('lost')
        onRoundEnd()
      }
    },
    render: (ctx, w, h) => {
      const s = simRef.current
      const progress = Math.min(1, s.taps / Math.max(1, s.target))

      // Warm cartoon studio background
      ctx.fillStyle = '#151108'
      ctx.fillRect(0, 0, w, h)

      // Radiating halftone beams
      const cx = w / 2
      const cy = h / 2
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(s.pulseAngle * 0.14)
      ctx.fillStyle = 'rgba(250, 204, 21, 0.05)'
      const rays = 12
      for (let i = 0; i < rays; i++) {
        const a0 = (i / rays) * Math.PI * 2
        const a1 = a0 + Math.PI / rays
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.arc(0, 0, Math.max(w, h), a0, a1)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()

      // Outer circular happiness progress track
      const trackR = Math.min(w, h) * 0.36
      ctx.lineWidth = 10
      ctx.strokeStyle = '#2F2511'
      ctx.beginPath()
      ctx.arc(cx, cy, trackR, 0, Math.PI * 2)
      ctx.stroke()

      // Filled happiness arc
      ctx.strokeStyle = progress >= 0.8 ? '#4ADE80' : '#FACC15'
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.arc(cx, cy, trackR, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2)
      ctx.stroke()

      // Cartoon Pim-inspired Smiling Orb with squash & stretch
      const jitterX = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0
      const jitterY = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0
      const sx = 1 + s.squash * 0.45
      const sy = Math.max(0.65, 1 - s.squash * 0.35)
      const faceR = trackR * 0.72

      ctx.save()
      ctx.translate(cx + jitterX, cy + jitterY)
      ctx.scale(sx, sy)

      // Bold ink drop shadow
      ctx.fillStyle = '#0A0703'
      ctx.beginPath()
      ctx.arc(4, 6, faceR, 0, Math.PI * 2)
      ctx.fill()

      // Main yellow/pink cartoon face
      ctx.fillStyle = progress > 0.85 ? '#4ADE80' : '#FACC15'
      ctx.strokeStyle = '#151108'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(0, 0, faceR, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // Rosy cheeks
      ctx.fillStyle = 'rgba(244, 114, 182, 0.55)'
      ctx.beginPath()
      ctx.ellipse(-faceR * 0.48, faceR * 0.14, faceR * 0.16, faceR * 0.1, 0, 0, Math.PI * 2)
      ctx.ellipse(faceR * 0.48, faceR * 0.14, faceR * 0.16, faceR * 0.1, 0, 0, Math.PI * 2)
      ctx.fill()

      // Expressive eyes
      const eyeOffset = faceR * 0.3
      const eyeY = -faceR * 0.18
      ctx.fillStyle = '#FFFBEB'
      ctx.strokeStyle = '#151108'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(-eyeOffset, eyeY, faceR * 0.16, 0, Math.PI * 2)
      ctx.arc(eyeOffset, eyeY, faceR * 0.19, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      ctx.fillStyle = '#151108'
      ctx.beginPath()
      ctx.arc(-eyeOffset + 2, eyeY, faceR * 0.07, 0, Math.PI * 2)
      ctx.arc(eyeOffset + 2, eyeY, faceR * 0.08, 0, Math.PI * 2)
      ctx.fill()

      // Smile grows wider & happier as progress increases!
      const smileDepth = faceR * (0.12 + progress * 0.38)
      ctx.strokeStyle = '#151108'
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(-faceR * 0.42, faceR * 0.18)
      ctx.quadraticCurveTo(0, faceR * 0.18 + smileDepth, faceR * 0.42, faceR * 0.18)
      ctx.stroke()

      ctx.restore()

      // Pooled comic burst particles
      particlesRef.current.render(ctx)
    },
  })

  return (
    <div className="surface-card p-4 sm:p-6 border-2 border-[#574214] bg-[#221B0D] space-y-4 select-none">
      <GameHudBar
        title={isEs ? 'Frenesí de Sonrisas de Pim' : "Pim's Smile Frenzy"}
        subtitle={
          isEs
            ? 'Toca la pantalla (o Espacio) para llenar el medidor en 10s'
            : 'Tap fast (or press Space) to fill the smile meter in 10s'
        }
        accentClass="text-[#FACC15]"
        badgeText={isEs ? `Ronda ${roundNum}` : `Round ${roundNum}`}
        earnedThisMinute={earnedThisMinute}
        isPlaying={phase === 'playing'}
        isPaused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        lang={lang}
        rightSlot={
          <div className="inline-flex items-center gap-2">
            <span className="px-2.5 min-h-8 inline-flex items-center rounded-full bg-[#151108] border border-[#574214] text-xs font-mono font-extrabold text-[#FACC15] tabular-nums">
              {taps}/{target}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 min-h-8 rounded-full bg-[#151108] border border-[#574214] text-xs font-mono font-extrabold text-[#FFFBEB] tabular-nums">
              <Timer className="w-3.5 h-3.5 text-[#F472B6]" />
              {timeLeft.toFixed(1)}s
            </span>
          </div>
        }
      />

      <div className="relative rounded-[18px] overflow-hidden border-2 border-[#574214] bg-[#151108] h-[300px] sm:h-[330px] touch-manipulation">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (phase === 'playing' && !paused) {
              e.preventDefault()
              registerTap(e.clientX, e.clientY)
            }
          }}
          className="w-full h-full block cursor-pointer touch-none"
        />

        {phase === 'idle' && (
          <div className="absolute inset-0 bg-[#151108]/88 flex flex-col items-center justify-center p-6 text-center space-y-4">
            <div className="space-y-1 max-w-xs">
              <h4 className="font-display text-xl font-extrabold text-[#FFFBEB]">
                {isEs ? '¡Hazlo sonreír!' : 'Make them smile!'}
              </h4>
              <p className="text-xs text-[#D6C79C]">
                {isEs
                  ? 'Toca lo más rápido que puedas antes de que se acabe el reloj. Cada ronda sube la meta y el premio.'
                  : 'Tap as fast as possible before time expires. Each round increases the target and payout.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => startRound(1)}
              className="min-h-12 px-6 rounded-[14px] bg-[#FACC15] hover:bg-[#FDE047] active:scale-95 text-[#151108] font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#92400E]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Iniciar Frenesí' : 'Start Frenzy'}</span>
            </button>
          </div>
        )}

        {phase === 'playing' && paused && (
          <div className="absolute inset-0 bg-[#151108]/90 flex flex-col items-center justify-center gap-3 z-10">
            <p className="font-display text-lg font-extrabold text-[#FACC15]">
              {isEs ? 'Juego en pausa' : 'Paused'}
            </p>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="min-h-11 px-5 rounded-[12px] bg-[#FACC15] text-[#151108] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Continuar' : 'Resume'}</span>
            </button>
          </div>
        )}

        {(phase === 'won' || phase === 'lost') && (
          <div className="absolute inset-0 bg-[#151108]/92 flex flex-col items-center justify-center p-6 text-center space-y-4 z-10">
            <Award
              className={`w-12 h-12 ${phase === 'won' ? 'text-[#4ADE80]' : 'text-[#FB7185]'}`}
            />
            <div className="space-y-1">
              <h4 className="font-display text-2xl font-extrabold text-[#FFFBEB]">
                {phase === 'won'
                  ? isEs
                    ? '¡Sonrisa Lograda!'
                    : 'Mission Smiled!'
                  : isEs
                    ? '¡Se acabó el tiempo!'
                    : 'Out of time!'}
              </h4>
              <p className="text-sm text-[#D6C79C] tabular-nums">
                {taps}/{target} {isEs ? 'toques' : 'taps'} ·{' '}
                <strong className="text-[#FACC15]">+{sessionCoins} Coins</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => startRound(phase === 'won' ? roundNum + 1 : 1)}
              className="min-h-12 px-6 rounded-[14px] bg-[#FACC15] hover:bg-[#FDE047] active:scale-95 text-[#151108] font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#92400E]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                {phase === 'won'
                  ? isEs
                    ? `Siguiente Ronda (${roundNum + 1})`
                    : `Next Round (${roundNum + 1})`
                  : isEs
                    ? 'Reintentar'
                    : 'Try Again'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
