'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Award, Flame, Play, RotateCcw, Timer } from 'lucide-react'
import { GameHudBar } from '../engine/GameHudBar'
import { gameAudio } from '../engine/gameAudio'

export interface SfGameProps {
  lang: 'es' | 'en'
  earnedThisMinute: number
  onEarnCoins: (amount: number, gameId: string) => number
  onRoundEnd: () => void
}

interface MathQuestion {
  a: number
  b: number
  op: '+' | '-' | '×'
  answer: number
  choices: number[]
}

const ROUND_DURATION_SEC = 25

function buildMathQuestion(streak: number): MathQuestion {
  const tier = streak >= 10 ? 2 : streak >= 5 ? 1 : 0
  let a = 0
  let b = 0
  let op: '+' | '-' | '×' = '+'
  let answer = 0

  if (tier === 2 && Math.random() < 0.35) {
    op = '×'
    a = Math.floor(Math.random() * 8) + 3
    b = Math.floor(Math.random() * 7) + 2
    answer = a * b
  } else {
    op = Math.random() > 0.45 ? '+' : '-'
    const maxA = tier === 0 ? 28 : tier === 1 ? 55 : 85
    const maxB = tier === 0 ? 18 : tier === 1 ? 35 : 48
    a = Math.floor(Math.random() * maxA) + 8
    b = Math.floor(Math.random() * maxB) + 3
    if (op === '-' && b > a) {
      const tmp = a
      a = b
      b = tmp
    }
    answer = op === '+' ? a + b : a - b
  }

  const distractors = new Set<number>([answer])
  const offsets = [-10, -4, -3, -2, -1, 1, 2, 3, 4, 5, 10]
  let guard = 0
  while (distractors.size < 4 && guard < 40) {
    guard += 1
    const delta = offsets[Math.floor(Math.random() * offsets.length)]
    const candidate = answer + delta
    if (candidate >= 0 && candidate !== answer) {
      distractors.add(candidate)
    }
  }
  while (distractors.size < 4) {
    distractors.add(answer + distractors.size + 1)
  }

  const choices = Array.from(distractors).sort(() => Math.random() - 0.5)
  return { a, b, op, answer, choices }
}

const INITIAL_Q: MathQuestion = {
  a: 14,
  b: 9,
  op: '+',
  answer: 23,
  choices: [21, 23, 25, 33],
}

export function MrFrogMathGame({
  lang,
  earnedThisMinute,
  onEarnCoins,
  onRoundEnd,
}: SfGameProps) {
  const isEs = lang === 'es'
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle')
  const [paused, setPaused] = useState(false)
  const [question, setQuestion] = useState<MathQuestion>(INITIAL_Q)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [bestScore, setBestScore] = useState(0)
  const [sessionCoins, setSessionCoins] = useState(0)
  const [timeLeft, setTimeLeft] = useState(ROUND_DURATION_SEC)
  const [feedback, setFeedback] = useState<{ kind: 'hit' | 'miss'; label: string; id: number } | null>(null)

  const timeRef = useRef(ROUND_DURATION_SEC)
  const feedbackIdRef = useRef(0)
  const scoreRef = useRef(0)

  const finishRound = useCallback(() => {
    setPhase('over')
    setPaused(false)
    setBestScore((prev) => Math.max(prev, scoreRef.current))
    gameAudio.sfFanfare()
    onRoundEnd()
  }, [onRoundEnd])

  const startRound = useCallback(() => {
    timeRef.current = ROUND_DURATION_SEC
    scoreRef.current = 0
    setTimeLeft(ROUND_DURATION_SEC)
    setScore(0)
    setStreak(0)
    setSessionCoins(0)
    setFeedback(null)
    setPaused(false)
    setQuestion(buildMathQuestion(0))
    setPhase('playing')
    gameAudio.sfBoing()
  }, [])

  // Smooth 60fps RAF timer with auto-pause on tab hide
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
      if (timeRef.current <= 0) {
        finishRound()
        return
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [phase, paused, finishRound])

  const handleChoice = useCallback(
    (val: number) => {
      if (phase !== 'playing' || paused) return
      feedbackIdRef.current += 1

      if (val === question.answer) {
        const nextStreak = streak + 1
        const nextScore = score + 1
        scoreRef.current = nextScore
        setScore(nextScore)
        setStreak(nextStreak)

        const reward = nextStreak > 0 && nextStreak % 5 === 0 ? 4 : 2
        const granted = onEarnCoins(reward, 'sf_math')
        setSessionCoins((prev) => prev + granted)
        // Small time bonus on 5-streak
        if (nextStreak % 5 === 0) {
          timeRef.current = Math.min(ROUND_DURATION_SEC, timeRef.current + 1.5)
        }
        gameAudio.sfCorrect(nextStreak)
        setFeedback({
          kind: 'hit',
          label: granted > 0 ? `+${granted} Coins` : isEs ? '¡Correcto!' : 'Correct!',
          id: feedbackIdRef.current,
        })
        setQuestion(buildMathQuestion(nextStreak))
      } else {
        setStreak(0)
        timeRef.current = Math.max(0, timeRef.current - 2)
        setTimeLeft(timeRef.current)
        gameAudio.sfWrong()
        setFeedback({
          kind: 'miss',
          label: '-2.0s',
          id: feedbackIdRef.current,
        })
        if (timeRef.current <= 0) {
          finishRound()
        }
      }
    },
    [phase, paused, question.answer, streak, score, onEarnCoins, isEs, finishRound]
  )

  // Keyboard shortcuts 1-4 for fast desktop play
  useEffect(() => {
    if (phase !== 'playing' || paused) return
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = ['1', '2', '3', '4'].indexOf(e.key)
      if (idx !== -1 && question.choices[idx] !== undefined) {
        e.preventDefault()
        handleChoice(question.choices[idx])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, paused, question.choices, handleChoice])

  const progressPct = Math.max(0, Math.min(100, (timeLeft / ROUND_DURATION_SEC) * 100))
  const urgent = timeLeft <= 5 && phase === 'playing'

  return (
    <div className="surface-card p-4 sm:p-6 border-2 border-[#574214] bg-[#221B0D] space-y-4 select-none">
      <GameHudBar
        title={isEs ? 'El Show de Cálculo de Mr. Frog' : 'The Mr. Frog Math Show'}
        subtitle={
          isEs
            ? 'Responde rápido · Racha de 5 da bono +4 coins y +1.5s'
            : 'Answer fast · 5-streak awards +4 coins & +1.5s bonus'
        }
        accentClass="text-[#4ADE80]"
        badgeText="TV LIVE"
        earnedThisMinute={earnedThisMinute}
        isPlaying={phase === 'playing'}
        isPaused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        lang={lang}
        rightSlot={
          <div className="inline-flex items-center gap-2">
            {streak >= 2 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FACC15]/15 border border-[#FACC15]/40 text-[11px] font-mono font-extrabold text-[#FACC15] tabular-nums">
                <Flame className="w-3.5 h-3.5" />
                {streak}x
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 px-2.5 min-h-8 rounded-full text-xs font-mono font-extrabold tabular-nums border ${
                urgent
                  ? 'bg-[#FB7185]/20 text-[#FB7185] border-[#FB7185]/50'
                  : 'bg-[#151108] text-[#FFFBEB] border-[#574214]'
              }`}
            >
              <Timer className="w-3.5 h-3.5" />
              {timeLeft.toFixed(1)}s
            </span>
          </div>
        }
      />

      {/* Smooth 60fps Timer Bar */}
      <div className="h-2.5 w-full rounded-full bg-[#151108] border border-[#574214] overflow-hidden">
        <div
          className="h-full transition-colors duration-150"
          style={{
            width: `${progressPct}%`,
            backgroundColor: urgent ? '#FB7185' : streak >= 5 ? '#FACC15' : '#4ADE80',
          }}
        />
      </div>

      {/* TV Chalkboard Stage */}
      <div className="relative rounded-[18px] bg-[#151108] border-2 border-[#574214] p-5 sm:p-7 min-h-[290px] flex flex-col items-center justify-center overflow-hidden">
        {/* Subtle studio scanline accent */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#4ADE80] via-[#FACC15] to-[#4ADE80] opacity-70"
        />

        {phase === 'idle' && (
          <div className="text-center space-y-4 max-w-sm">
            {/* Custom SVG Mr. Frog Chalkboard Crest */}
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#4ADE80]/15 border-2 border-[#4ADE80]/50 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-11 h-11" aria-hidden="true">
                <ellipse cx="32" cy="37" rx="22" ry="18" fill="#4ADE80" stroke="#151108" strokeWidth="3" />
                <circle cx="22" cy="20" r="8" fill="#4ADE80" stroke="#151108" strokeWidth="3" />
                <circle cx="42" cy="20" r="8" fill="#4ADE80" stroke="#151108" strokeWidth="3" />
                <circle cx="22" cy="20" r="3.5" fill="#FFFBEB" />
                <circle cx="42" cy="20" r="3.5" fill="#FFFBEB" />
                <circle cx="23" cy="20" r="1.8" fill="#151108" />
                <circle cx="43" cy="20" r="1.8" fill="#151108" />
                <path d="M18 39 Q32 50 46 39" fill="none" stroke="#151108" strokeWidth="3.2" strokeLinecap="round" />
              </svg>
            </div>
            <div className="space-y-1">
              <h4 className="font-display text-xl font-extrabold text-[#FFFBEB]">
                {isEs ? '¡Hola! Hora de sumar rápido.' : 'Hello! Time for quick math.'}
              </h4>
              <p className="text-xs text-[#D6C79C]">
                {isEs
                  ? 'Resuelve operaciones en 25 segundos. Cada error resta 2 segundos. Teclas 1–4 en PC.'
                  : 'Solve equations in 25 seconds. Wrong answers cost 2s. Use keys 1–4 on desktop.'}
              </p>
            </div>
            {bestScore > 0 && (
              <p className="text-xs font-mono font-bold text-[#FACC15]">
                {isEs ? 'Mejor marca:' : 'Best score:'} {bestScore}
              </p>
            )}
            <button
              type="button"
              onClick={startRound}
              className="min-h-12 px-6 rounded-[14px] bg-[#4ADE80] hover:bg-[#86EFAC] active:scale-95 text-[#151108] font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 transition-transform cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#166534]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Empezar Show' : 'Start Show'}</span>
            </button>
          </div>
        )}

        {phase === 'playing' && (
          <div className="w-full max-w-md space-y-5 relative">
            {/* Score + Feedback header */}
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[#D6C79C]">
                {isEs ? 'Aciertos' : 'Score'}:{' '}
                <strong className="text-[#FFFBEB] text-sm tabular-nums">{score}</strong>
              </span>
              {feedback && (
                <span
                  key={feedback.id}
                  className={`px-2.5 py-0.5 rounded-full font-extrabold text-xs animate-bounce ${
                    feedback.kind === 'hit'
                      ? 'bg-[#4ADE80]/20 text-[#4ADE80]'
                      : 'bg-[#FB7185]/20 text-[#FB7185]'
                  }`}
                >
                  {feedback.label}
                </span>
              )}
              <span className="text-[#FACC15] font-bold tabular-nums">+{sessionCoins} Coins</span>
            </div>

            {/* Chalkboard Equation */}
            <div className="py-5 px-4 rounded-[16px] bg-[#1D2B1F] border-2 border-[#4ADE80]/40 text-center shadow-inner">
              <p className="font-mono text-4xl sm:text-5xl font-black tracking-tight text-[#FFFBEB] tabular-nums">
                {question.a} <span className="text-[#FACC15]">{question.op}</span> {question.b}{' '}
                <span className="text-[#4ADE80]">= ?</span>
              </p>
            </div>

            {/* 4 Tactile Choices (≥56px touch targets) */}
            <div className="grid grid-cols-2 gap-3">
              {question.choices.map((choice, idx) => (
                <button
                  key={`${question.a}-${question.b}-${question.op}-${choice}`}
                  type="button"
                  onClick={() => handleChoice(choice)}
                  className="min-h-14 px-4 rounded-[14px] bg-[#2F2511] hover:bg-[#3F3217] active:scale-95 border-2 border-[#574214] hover:border-[#FACC15] text-[#FFFBEB] font-mono text-2xl font-black tabular-nums transition-all cursor-pointer flex items-center justify-between shadow-[0_3px_0_#0D0A04]"
                >
                  <span className="text-[11px] font-bold text-[#D6C79C]/60">{idx + 1}</span>
                  <span>{choice}</span>
                  <span className="w-3" aria-hidden="true" />
                </button>
              ))}
            </div>

            {paused && (
              <div className="absolute inset-0 rounded-[16px] bg-[#151108]/92 flex flex-col items-center justify-center gap-3 z-10">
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
          </div>
        )}

        {phase === 'over' && (
          <div className="text-center space-y-4 max-w-sm">
            <Award className="w-12 h-12 text-[#FACC15] mx-auto" />
            <div className="space-y-1">
              <h4 className="font-display text-2xl font-extrabold text-[#FFFBEB]">
                {isEs ? '¡Corte comercial!' : 'Time is up!'}
              </h4>
              <p className="text-sm text-[#D6C79C] tabular-nums">
                {isEs ? 'Aciertos:' : 'Correct:'}{' '}
                <strong className="text-[#4ADE80]">{score}</strong> ·{' '}
                <strong className="text-[#FACC15]">+{sessionCoins} Fandi Coins</strong>
              </p>
              <p className="text-xs font-mono text-[#D6C79C]/80 tabular-nums">
                {isEs ? 'Récord de sesión:' : 'Session best:'} {bestScore}
              </p>
            </div>
            <button
              type="button"
              onClick={startRound}
              className="min-h-12 px-6 rounded-[14px] bg-[#4ADE80] hover:bg-[#86EFAC] active:scale-95 text-[#151108] font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#166534]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEs ? 'Jugar de nuevo' : 'Play Again'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
