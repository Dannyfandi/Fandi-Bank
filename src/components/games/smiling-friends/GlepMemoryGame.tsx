'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Award, Brain, Play, RotateCcw } from 'lucide-react'
import { GameHudBar } from '../engine/GameHudBar'
import { gameAudio } from '../engine/gameAudio'
import type { SfGameProps } from './MrFrogMathGame'

interface MemoryPad {
  id: number
  label: string
  color: string
  activeBg: string
  shape: 'circle' | 'triangle' | 'square' | 'diamond'
}

const PADS: MemoryPad[] = [
  { id: 0, label: 'Pim', color: '#F472B6', activeBg: '#FBCFE8', shape: 'circle' },
  { id: 1, label: 'Charlie', color: '#FACC15', activeBg: '#FEF08A', shape: 'triangle' },
  { id: 2, label: 'Allan', color: '#FB7185', activeBg: '#FECDD3', shape: 'square' },
  { id: 3, label: 'Glep', color: '#4ADE80', activeBg: '#BBF7D0', shape: 'diamond' },
]

function randomPad(): number {
  return Math.floor(Math.random() * 4)
}

function PadShapeGlyph({ shape, active }: { shape: MemoryPad['shape']; active: boolean }) {
  const stroke = active ? '#151108' : '#FFFBEB'
  return (
    <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
      {shape === 'circle' && (
        <circle cx="20" cy="20" r="12" fill="none" stroke={stroke} strokeWidth="3.5" />
      )}
      {shape === 'triangle' && (
        <polygon
          points="20,7 33,31 7,31"
          fill="none"
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      )}
      {shape === 'square' && (
        <rect x="9" y="9" width="22" height="22" rx="4" fill="none" stroke={stroke} strokeWidth="3.5" />
      )}
      {shape === 'diamond' && (
        <polygon
          points="20,6 34,20 20,34 6,20"
          fill="none"
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

export function GlepMemoryGame({
  lang,
  earnedThisMinute,
  onEarnCoins,
  onRoundEnd,
}: SfGameProps) {
  const isEs = lang === 'es'
  const [phase, setPhase] = useState<'idle' | 'showing' | 'input' | 'over'>('idle')
  const [sequence, setSequence] = useState<number[]>([])
  const [userStep, setUserStep] = useState(0)
  const [litPad, setLitPad] = useState<number | null>(null)
  const [stage, setStage] = useState(1)
  const [bestStage, setBestStage] = useState(1)
  const [sessionCoins, setSessionCoins] = useState(0)

  const runTokenRef = useRef(0)

  const playSequence = useCallback(async (seq: number[], token: number) => {
    setPhase('showing')
    setUserStep(0)
    const stepMs = Math.max(240, 440 - seq.length * 14)
    const gapMs = Math.max(110, 180 - seq.length * 5)

    await new Promise((r) => setTimeout(r, 420))
    for (let i = 0; i < seq.length; i++) {
      if (runTokenRef.current !== token) return
      const padId = seq[i]
      setLitPad(padId)
      gameAudio.sfMemoryTone(padId)
      await new Promise((r) => setTimeout(r, stepMs))
      if (runTokenRef.current !== token) return
      setLitPad(null)
      await new Promise((r) => setTimeout(r, gapMs))
    }
    if (runTokenRef.current === token) {
      setPhase('input')
    }
  }, [])

  const startGame = useCallback(() => {
    runTokenRef.current += 1
    const token = runTokenRef.current
    const initial = [randomPad()]
    setSequence(initial)
    setStage(1)
    setSessionCoins(0)
    setLitPad(null)
    void playSequence(initial, token)
  }, [playSequence])

  useEffect(() => {
    return () => {
      runTokenRef.current += 1
    }
  }, [])

  const handlePadPress = useCallback(
    (padId: number) => {
      if (phase !== 'input') return
      setLitPad(padId)
      gameAudio.sfMemoryTone(padId)
      setTimeout(() => {
        setLitPad((curr) => (curr === padId ? null : curr))
      }, 170)

      if (sequence[userStep] === padId) {
        const nextStep = userStep + 1
        if (nextStep === sequence.length) {
          const nextStage = stage + 1
          setStage(nextStage)
          setBestStage((prev) => Math.max(prev, nextStage))
          const granted = onEarnCoins(4, 'sf_memory')
          setSessionCoins((prev) => prev + granted)

          const token = runTokenRef.current
          const nextSeq = [...sequence, randomPad()]
          setSequence(nextSeq)
          setPhase('showing')
          setTimeout(() => {
            if (runTokenRef.current === token) {
              void playSequence(nextSeq, token)
            }
          }, 520)
        } else {
          setUserStep(nextStep)
        }
      } else {
        runTokenRef.current += 1
        gameAudio.sfWrong()
        setPhase('over')
        onRoundEnd()
      }
    },
    [phase, sequence, userStep, stage, onEarnCoins, playSequence, onRoundEnd]
  )

  useEffect(() => {
    if (phase !== 'input') return
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = ['1', '2', '3', '4'].indexOf(e.key)
      if (idx !== -1) {
        e.preventDefault()
        handlePadPress(idx)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, handlePadPress])

  return (
    <div className="surface-card p-4 sm:p-6 border-2 border-[#574214] bg-[#221B0D] space-y-4 select-none">
      <GameHudBar
        title={isEs ? 'Secuencia de Memoria de Glep' : "Glep's Memory Sequence"}
        subtitle={
          isEs
            ? 'Memoriza el ritmo y repite las formas · +4 coins por nivel'
            : 'Watch the pattern and repeat shapes · +4 coins per stage'
        }
        accentClass="text-[#C084FC]"
        badgeText={`${isEs ? 'Nivel' : 'Stage'} ${stage}`}
        earnedThisMinute={earnedThisMinute}
        lang={lang}
        rightSlot={
          <span className="px-2.5 min-h-8 inline-flex items-center rounded-full bg-[#151108] border border-[#574214] text-xs font-mono font-extrabold text-[#FACC15] tabular-nums">
            +{sessionCoins} Coins
          </span>
        }
      />

      <div className="relative rounded-[18px] bg-[#151108] border-2 border-[#574214] p-5 sm:p-6 min-h-[300px] flex flex-col items-center justify-center">
        {phase === 'idle' && (
          <div className="text-center space-y-4 max-w-sm">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#C084FC]/15 border-2 border-[#C084FC]/50 flex items-center justify-center text-[#C084FC]">
              <Brain className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="font-display text-xl font-extrabold text-[#FFFBEB]">
                {isEs ? '¿Puedes seguirle el ritmo a Glep?' : 'Can you keep up with Glep?'}
              </h4>
              <p className="text-xs text-[#D6C79C]">
                {isEs
                  ? 'Observa la secuencia de colores, formas y tonos musicales, y repítela sin fallar. Teclas 1–4 en PC.'
                  : 'Watch the sequence of colors, shapes, and tones, then repeat it. Keys 1–4 on desktop.'}
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="min-h-12 px-6 rounded-[14px] bg-[#C084FC] hover:bg-[#D8B4FE] active:scale-95 text-[#151108] font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#581C87]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Iniciar Memoria' : 'Start Memory'}</span>
            </button>
          </div>
        )}

        {(phase === 'showing' || phase === 'input') && (
          <div className="w-full max-w-[290px] space-y-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <span
                className={`font-bold uppercase tracking-wider ${
                  phase === 'showing' ? 'text-[#FACC15]' : 'text-[#4ADE80]'
                }`}
              >
                {phase === 'showing'
                  ? isEs
                    ? 'Observa...'
                    : 'Watch...'
                  : isEs
                    ? '¡Tu turno!'
                    : 'Your turn!'}
              </span>
              <span className="text-[#D6C79C] tabular-nums">
                {userStep}/{sequence.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 aspect-square">
              {PADS.map((pad, idx) => {
                const isLit = litPad === pad.id
                return (
                  <button
                    key={pad.id}
                    type="button"
                    disabled={phase !== 'input'}
                    onPointerDown={(e) => {
                      if (phase === 'input') {
                        e.preventDefault()
                        handlePadPress(pad.id)
                      }
                    }}
                    className={`rounded-[16px] border-2 flex flex-col items-center justify-center gap-1.5 transition-transform duration-100 cursor-pointer touch-manipulation ${
                      isLit ? 'scale-95 border-white' : 'border-[#151108] hover:brightness-110'
                    }`}
                    style={{
                      backgroundColor: isLit ? pad.activeBg : `${pad.color}38`,
                      boxShadow: isLit
                        ? `0 0 26px ${pad.color}`
                        : '0 4px 0 rgba(10, 7, 3, 0.9)',
                    }}
                  >
                    <PadShapeGlyph shape={pad.shape} active={isLit} />
                    <span
                      className={`text-[11px] font-display font-extrabold uppercase tracking-wider ${
                        isLit ? 'text-[#151108]' : 'text-[#FFFBEB]'
                      }`}
                    >
                      {idx + 1} · {pad.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {phase === 'over' && (
          <div className="text-center space-y-4 max-w-sm">
            <Award className="w-12 h-12 text-[#C084FC] mx-auto" />
            <div className="space-y-1">
              <h4 className="font-display text-2xl font-extrabold text-[#FFFBEB]">
                {isEs ? `Nivel ${stage} alcanzado` : `Reached Stage ${stage}`}
              </h4>
              <p className="text-sm text-[#D6C79C] tabular-nums">
                {isEs ? 'Récord:' : 'Best:'} {bestStage} ·{' '}
                <strong className="text-[#FACC15]">+{sessionCoins} Fandi Coins</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="min-h-12 px-6 rounded-[14px] bg-[#C084FC] hover:bg-[#D8B4FE] active:scale-95 text-[#151108] font-extrabold text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer border-2 border-[#151108] shadow-[0_4px_0_#581C87]"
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
