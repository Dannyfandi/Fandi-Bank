'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Award, Flame, Play, RotateCcw, Zap } from 'lucide-react'
import { GameHudBar } from '../engine/GameHudBar'
import { gameAudio } from '../engine/gameAudio'
import type { SfGameProps } from './MrFrogMathGame'

function nextDelayMs(): number {
  return 1350 + Math.floor(Math.random() * 2300)
}

export function AllanCheeseReactionGame({
  lang,
  earnedThisMinute,
  onEarnCoins,
  onRoundEnd,
}: SfGameProps) {
  const isEs = lang === 'es'
  const [phase, setPhase] = useState<'idle' | 'waiting' | 'go' | 'result' | 'early'>('idle')
  const [reactionMs, setReactionMs] = useState<number | null>(null)
  const [bestMs, setBestMs] = useState<number | null>(null)
  const [streak, setStreak] = useState(0)
  const [lastEarned, setLastEarned] = useState(0)
  const [sessionCoins, setSessionCoins] = useState(0)

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const goAtRef = useRef(0)

  const clearWaitTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const startRound = useCallback(() => {
    clearWaitTimer()
    setReactionMs(null)
    setLastEarned(0)
    setPhase('waiting')

    timerRef.current = setTimeout(() => {
      goAtRef.current = performance.now()
      setPhase('go')
      gameAudio.sfBell()
    }, nextDelayMs())
  }, [clearWaitTimer])

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        clearWaitTimer()
        setPhase((prev) => (prev === 'waiting' || prev === 'go' ? 'idle' : prev))
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearWaitTimer()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [clearWaitTimer])

  const handlePadTap = useCallback(() => {
    if (phase === 'waiting') {
      clearWaitTimer()
      setStreak(0)
      setReactionMs(null)
      setLastEarned(0)
      setPhase('early')
      gameAudio.sfWrong()
      return
    }
    if (phase === 'go') {
      const elapsed = Math.max(1, Math.round(performance.now() - goAtRef.current))
      setReactionMs(elapsed)
      setBestMs((prev) => (prev === null ? elapsed : Math.min(prev, elapsed)))

      const nextStreak = streak + 1
      setStreak(nextStreak)

      let reward = 4
      if (elapsed <= 260) reward = 14
      else if (elapsed <= 380) reward = 10
      else if (elapsed <= 520) reward = 6

      const granted = onEarnCoins(reward, 'sf_reaction')
      setLastEarned(granted)
      setSessionCoins((prev) => prev + granted)
      gameAudio.sfCorrect(elapsed <= 280 ? 8 : 3)
      setPhase('result')
      onRoundEnd()
    }
  }, [phase, clearWaitTimer, streak, onEarnCoins, onRoundEnd])

  // Spacebar support for desktop
  useEffect(() => {
    if (phase !== 'waiting' && phase !== 'go') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault()
        handlePadTap()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, handlePadTap])

  return (
    <div className="surface-card p-4 sm:p-6 border-2 border-[#574214] bg-[#221B0D] space-y-4 select-none">
      <GameHudBar
        title={isEs ? 'Reflejos de Queso de Allan' : "Allan's Cheese Reflex"}
        subtitle={
          isEs
            ? 'Espera la señal verde y atrapa el queso en milisegundos'
            : 'Wait for the green flash and grab the cheese in milliseconds'
        }
        accentClass="text-[#F43F5E]"
        badgeText={bestMs !== null ? `PB ${bestMs}ms` : 'REFLEX'}
        earnedThisMinute={earnedThisMinute}
        lang={lang}
        rightSlot={
          <div className="inline-flex items-center gap-2">
            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FACC15]/15 border border-[#FACC15]/40 text-[11px] font-mono font-extrabold text-[#FACC15] tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                {streak}x
              </span>
            )}
            <span className="px-2.5 min-h-8 inline-flex items-center rounded-full bg-[#151108] border border-[#574214] text-xs font-mono font-extrabold text-[#FACC15] tabular-nums">
              +{sessionCoins} Coins
            </span>
          </div>
        }
      />

      <div className="relative rounded-[18px] bg-[#151108] border-2 border-[#574214] p-5 sm:p-6 min-h-[290px] flex flex-col items-center justify-center">
        {phase === 'idle' && (
          <div className="text-center space-y-4 max-w-sm">
            {/* Custom SVG Cheese Wedge */}
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FACC15]/15 border-2 border-[#FACC15]/50 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
                <polygon
                  points="8,44 56,44 50,18 14,28"
                  fill="#FACC15"
                  stroke="#151108"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <circle cx="24" cy="36" r="4" fill="#B45309" />
                <circle cx="40" cy="34" r="5" fill="#B45309" />
                <circle cx="33" cy="26" r="2.8" fill="#B45309" />
              </svg>
            </div>
            <div className="space-y-1">
              <h4 className="font-display text-xl font-extrabold text-[#FFFBEB]">
                {isEs ? '¡Quieren robar el queso de Allan!' : "Someone's eyeing Allan's cheese!"}
              </h4>
              <p className="text-xs text-[#D6C79C]">
                {isEs
                  ? 'No toques mientras está en rojo. Cuando suene la campana y brille en verde, toca al instante (<260ms = +14 coins).'
                  : 'Hold while red. Tap instantly when the bell rings and turns green (<260ms = +14 coins).'}
              </p>
            </div>
            <button
              type="button"
              onClick={startRound}
              className="min-h-12 px-6 rounded-[14px] bg-[#F43F5E] hover:bg-[#FB7185] active:scale-95 text-white font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#881337]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Preparar Reflejos' : 'Arm Reflex'}</span>
            </button>
          </div>
        )}

        {(phase === 'waiting' || phase === 'go') && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault()
              handlePadTap()
            }}
            className={`w-full min-h-[230px] rounded-[16px] border-2 flex flex-col items-center justify-center gap-3 transition-transform active:scale-[0.98] cursor-pointer touch-manipulation ${
              phase === 'go'
                ? 'bg-[#4ADE80] border-[#151108] text-[#151108] shadow-[0_6px_0_#166534]'
                : 'bg-[#7F1D1D]/65 border-[#FB7185] text-[#FFFBEB]'
            }`}
          >
            {phase === 'go' ? (
              <>
                <Zap className="w-12 h-12 fill-current" />
                <span className="font-display text-3xl sm:text-4xl font-black uppercase tracking-tight">
                  {isEs ? '¡ATRAPA EL QUESO!' : 'GRAB THE CHEESE!'}
                </span>
                <span className="text-xs font-mono font-bold uppercase tracking-widest opacity-80">
                  {isEs ? '¡TOCA AHORA!' : 'TAP NOW!'}
                </span>
              </>
            ) : (
              <>
                <span className="w-4 h-4 rounded-full bg-[#FB7185] animate-ping" />
                <span className="font-display text-2xl font-extrabold uppercase tracking-wide">
                  {isEs ? 'ESPERA EL VERDE...' : 'WAIT FOR GREEN...'}
                </span>
                <span className="text-xs text-[#FECDD3]">
                  {isEs ? 'No te adelantes o pierdes la racha' : 'False starts reset your streak'}
                </span>
              </>
            )}
          </button>
        )}

        {phase === 'early' && (
          <div className="text-center space-y-4 max-w-sm">
            <h4 className="font-display text-2xl font-extrabold text-[#FB7185]">
              {isEs ? '¡Salida en falso!' : 'Too early!'}
            </h4>
            <p className="text-xs text-[#D6C79C]">
              {isEs
                ? 'Tocaste antes de que cambiara a verde. Respira y vuelve a intentar.'
                : 'You tapped before green. Take a breath and go again.'}
            </p>
            <button
              type="button"
              onClick={startRound}
              className="min-h-12 px-6 rounded-[14px] bg-[#F43F5E] hover:bg-[#FB7185] text-white font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#881337]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEs ? 'Reintentar' : 'Retry'}</span>
            </button>
          </div>
        )}

        {phase === 'result' && reactionMs !== null && (
          <div className="text-center space-y-4 max-w-sm">
            <Award className="w-12 h-12 text-[#FACC15] mx-auto" />
            <div className="space-y-1">
              <p className="font-mono text-4xl font-black text-[#4ADE80] tabular-nums">
                {reactionMs} ms
              </p>
              <p className="text-sm font-bold text-[#FFFBEB]">
                {reactionMs <= 260
                  ? isEs
                    ? '¡Reflejos supersónicos!'
                    : 'Lightning reflexes!'
                  : reactionMs <= 380
                    ? isEs
                      ? '¡Muy rápido!'
                      : 'Sharp reflexes!'
                    : isEs
                      ? '¡Buen agarre!'
                      : 'Nice grab!'}
              </p>
              <p className="text-xs font-mono text-[#FACC15] tabular-nums">
                +{lastEarned} Fandi Coins · {isEs ? 'Mejor:' : 'Best:'} {bestMs} ms
              </p>
            </div>
            <button
              type="button"
              onClick={startRound}
              className="min-h-12 px-6 rounded-[14px] bg-[#4ADE80] hover:bg-[#86EFAC] text-[#151108] font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#166534]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEs ? 'Siguiente Intento' : 'Next Try'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
