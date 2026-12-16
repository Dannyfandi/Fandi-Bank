'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AlertTriangle, Award, Hand, Play, RotateCcw, ShieldCheck } from 'lucide-react'
import { GameHudBar } from '../engine/GameHudBar'
import { gameAudio } from '../engine/gameAudio'
import type { SfGameProps } from './MrFrogMathGame'

interface BaitPrompt {
  id: number
  textEs: string
  textEn: string
  ctaEs: string
  ctaEn: string
  tone: 'gold' | 'crimson' | 'emerald'
}

const BAITS: BaitPrompt[] = [
  {
    id: 1,
    textEs: '¡ALERTA! +500 COINS SI TOCAS AHORA',
    textEn: 'ALERT! +500 COINS IF YOU TAP NOW',
    ctaEs: '¡RECLAMAR!',
    ctaEn: 'CLAIM NOW!',
    tone: 'gold',
  },
  {
    id: 2,
    textEs: 'EL TEMPORIZADOR SE TRANCÓ — TOCA PARA REINICIAR',
    textEn: 'TIMER STUCK — TAP TO FIX',
    ctaEs: 'ARREGLAR',
    ctaEn: 'FIX IT',
    tone: 'crimson',
  },
  {
    id: 3,
    textEs: 'CHARLIE DICE: "SOLO UN TOQUE RÁPIDO..."',
    textEn: 'CHARLIE SAYS: "JUST ONE QUICK TAP..."',
    ctaEs: 'TOCAR BOTÓN',
    ctaEn: 'PUSH BUTTON',
    tone: 'emerald',
  },
  {
    id: 4,
    textEs: '¡YA TERMINÓ! TOCA PARA COBRAR TU PREMIO',
    textEn: 'ALL DONE! TAP TO COLLECT PRIZE',
    ctaEs: 'COBRAR',
    ctaEn: 'COLLECT',
    tone: 'gold',
  },
]

function pickRoundSeconds(): number {
  return 9 + Math.floor(Math.random() * 6) // 9s to 14s
}

function pickRandomBait(): BaitPrompt {
  return BAITS[Math.floor(Math.random() * BAITS.length)]
}

export function CharliePatienceGame({
  lang,
  earnedThisMinute,
  onEarnCoins,
  onRoundEnd,
}: SfGameProps) {
  const isEs = lang === 'es'
  const [phase, setPhase] = useState<'idle' | 'playing' | 'won' | 'failed'>('idle')
  const [paused, setPaused] = useState(false)
  const [totalDuration, setTotalDuration] = useState(11)
  const [timeLeft, setTimeLeft] = useState(11)
  const [streak, setStreak] = useState(0)
  const [sessionCoins, setSessionCoins] = useState(0)
  const [activeBait, setActiveBait] = useState<BaitPrompt | null>(null)

  const timeRef = useRef(11)
  const nextBaitAtRef = useRef(7.5)

  const startRound = useCallback(() => {
    const dur = pickRoundSeconds()
    timeRef.current = dur
    nextBaitAtRef.current = dur - 2.5
    setTotalDuration(dur)
    setTimeLeft(dur)
    setActiveBait(null)
    setPaused(false)
    setPhase('playing')
    gameAudio.sfBoing()
  }, [])

  const failTemptation = useCallback(() => {
    if (phase !== 'playing' || paused) return
    setStreak(0)
    setActiveBait(null)
    setPhase('failed')
    gameAudio.sfWrong()
    onRoundEnd()
  }, [phase, paused, onRoundEnd])

  useEffect(() => {
    if (phase !== 'playing' || paused) return

    let rafId: number | null = null
    let prev = performance.now()

    const onVisibility = () => {
      if (document.hidden) setPaused(true)
    }
    document.addEventListener('visibilitychange', onVisibility)

    const tick = (now: number) => {
      const dt = Math.min((now - prev) / 1000, 0.1)
      prev = now
      timeRef.current = Math.max(0, timeRef.current - dt)
      setTimeLeft(timeRef.current)

      // Trigger animated psychological distractions mid-countdown
      if (timeRef.current > 1.2 && timeRef.current <= nextBaitAtRef.current) {
        nextBaitAtRef.current = timeRef.current - (2.6 + Math.random() * 1.4)
        setActiveBait(pickRandomBait())
        gameAudio.sfTemptation()
      }

      if (timeRef.current <= 0) {
        const nextStreak = streak + 1
        setStreak(nextStreak)
        const reward = 14 + Math.min(6, nextStreak * 2)
        const granted = onEarnCoins(reward, 'sf_patience')
        setSessionCoins((prevCoins) => prevCoins + granted)
        setActiveBait(null)
        setPhase('won')
        gameAudio.sfFanfare()
        onRoundEnd()
        return
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [phase, paused, streak, onEarnCoins, onRoundEnd])

  const progress = Math.max(0, Math.min(1, 1 - timeLeft / Math.max(1, totalDuration)))
  const radius = 58
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - progress)

  return (
    <div className="surface-card p-4 sm:p-6 border-2 border-[#574214] bg-[#221B0D] space-y-4 select-none">
      <GameHudBar
        title={isEs ? 'Prueba de Paciencia de Charlie' : "Charlie's Patience Test"}
        subtitle={
          isEs
            ? 'No toques el botón ni las distracciones hasta llegar a 0.0s'
            : 'Resist pushing the button or fake baits until 0.0s'
        }
        accentClass="text-[#FB923C]"
        badgeText={streak > 0 ? `${isEs ? 'Racha' : 'Streak'} ${streak}` : 'ZEN'}
        earnedThisMinute={earnedThisMinute}
        isPlaying={phase === 'playing'}
        isPaused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        lang={lang}
        rightSlot={
          <span className="px-2.5 min-h-8 inline-flex items-center rounded-full bg-[#151108] border border-[#574214] text-xs font-mono font-extrabold text-[#FACC15] tabular-nums">
            +{sessionCoins} Coins
          </span>
        }
      />

      <div className="relative rounded-[18px] bg-[#151108] border-2 border-[#574214] p-5 sm:p-7 min-h-[300px] flex flex-col items-center justify-center overflow-hidden">
        {phase === 'idle' && (
          <div className="text-center space-y-4 max-w-sm">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FB923C]/15 border-2 border-[#FB923C]/50 flex items-center justify-center text-[#FB923C]">
              <Hand className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="font-display text-xl font-extrabold text-[#FFFBEB]">
                {isEs ? 'NO presiones el botón.' : 'Do NOT push the button.'}
              </h4>
              <p className="text-xs text-[#D6C79C]">
                {isEs
                  ? 'Quédate quieto entre 9 y 14 segundos mientras el show intenta engañarte con falsas alertas.'
                  : 'Hold still for 9–14 seconds while fake popups try to bait you into tapping.'}
              </p>
            </div>
            <button
              type="button"
              onClick={startRound}
              className="min-h-12 px-6 rounded-[14px] bg-[#FB923C] hover:bg-[#FDBA74] active:scale-95 text-[#151108] font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#9A3412]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Comenzar Prueba' : 'Start Test'}</span>
            </button>
          </div>
        )}

        {phase === 'playing' && (
          <div className="w-full max-w-sm flex flex-col items-center gap-5 relative">
            {/* Circular Countdown Ring */}
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#2F2511"
                  strokeWidth="10"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="#FB923C"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-3xl font-black text-[#FFFBEB] tabular-nums">
                  {timeLeft.toFixed(1)}s
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#D6C79C]">
                  {isEs ? 'Manos quietas' : 'Hands off'}
                </span>
              </div>
            </div>

            {/* The Big Red Temptation Button */}
            <button
              type="button"
              onClick={failTemptation}
              className="w-full min-h-14 px-5 rounded-[16px] bg-[#EF4444] hover:bg-[#F87171] active:translate-y-1 text-white font-display font-extrabold text-sm uppercase tracking-wider border-2 border-[#151108] shadow-[0_5px_0_#7F1D1D] transition-transform cursor-pointer"
            >
              {activeBait
                ? isEs
                  ? activeBait.ctaEs
                  : activeBait.ctaEn
                : isEs
                  ? 'NO PRESIONAR ESTE BOTÓN'
                  : 'DO NOT PRESS THIS BUTTON'}
            </button>

            {/* Fake Distraction Toast Bait */}
            {activeBait && (
              <button
                type="button"
                onClick={failTemptation}
                className={`w-full px-3.5 py-2.5 rounded-[12px] border-2 text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer animate-pulse ${
                  activeBait.tone === 'gold'
                    ? 'bg-[#FACC15]/20 border-[#FACC15] text-[#FACC15]'
                    : activeBait.tone === 'emerald'
                      ? 'bg-[#4ADE80]/20 border-[#4ADE80] text-[#4ADE80]'
                      : 'bg-[#FB7185]/20 border-[#FB7185] text-[#FB7185]'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{isEs ? activeBait.textEs : activeBait.textEn}</span>
              </button>
            )}

            {paused && (
              <div className="absolute inset-0 rounded-[16px] bg-[#151108]/92 flex flex-col items-center justify-center gap-3 z-10">
                <p className="font-display text-lg font-extrabold text-[#FACC15]">
                  {isEs ? 'Juego en pausa' : 'Paused'}
                </p>
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="min-h-11 px-5 rounded-[12px] bg-[#FB923C] text-[#151108] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{isEs ? 'Continuar' : 'Resume'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {phase === 'won' && (
          <div className="text-center space-y-4 max-w-sm">
            <ShieldCheck className="w-12 h-12 text-[#4ADE80] mx-auto" />
            <div className="space-y-1">
              <h4 className="font-display text-2xl font-extrabold text-[#4ADE80]">
                {isEs ? '¡Paciencia de Acero!' : 'Nerves of Steel!'}
              </h4>
              <p className="text-sm text-[#D6C79C] tabular-nums">
                {isEs ? 'Resististe' : 'Held for'} {totalDuration}s ·{' '}
                <strong className="text-[#FACC15]">+{sessionCoins} Coins</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={startRound}
              className="min-h-12 px-6 rounded-[14px] bg-[#4ADE80] hover:bg-[#86EFAC] active:scale-95 text-[#151108] font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#166534]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEs ? 'Otra Ronda' : 'Another Round'}</span>
            </button>
          </div>
        )}

        {phase === 'failed' && (
          <div className="text-center space-y-4 max-w-sm">
            <Award className="w-12 h-12 text-[#FB7185] mx-auto" />
            <div className="space-y-1">
              <h4 className="font-display text-2xl font-extrabold text-[#FB7185]">
                {isEs ? '¡Caíste en la trampa!' : 'You fell for the bait!'}
              </h4>
              <p className="text-xs text-[#D6C79C] tabular-nums">
                {isEs
                  ? `Faltaban solo ${timeLeft.toFixed(1)}s. ¡No toques nada la próxima vez!`
                  : `Only ${timeLeft.toFixed(1)}s left! Don't tap anything next time.`}
              </p>
            </div>
            <button
              type="button"
              onClick={startRound}
              className="min-h-12 px-6 rounded-[14px] bg-[#FB923C] hover:bg-[#FDBA74] active:scale-95 text-[#151108] font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#9A3412]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEs ? 'Intentar de nuevo' : 'Try Again'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
