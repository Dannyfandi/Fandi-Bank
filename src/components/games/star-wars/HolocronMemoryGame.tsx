'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Award, Brain, Play, RotateCcw } from 'lucide-react'
import { GameHudBar } from '../engine/GameHudBar'
import { gameAudio } from '../engine/gameAudio'
import type { SwGameProps } from './LightsaberDuelGame'

interface HolocronPad {
  id: number
  nameEs: string
  nameEn: string
  color: string
  shape: 'cube' | 'pyramid' | 'octahedron' | 'prism'
}

const HOLOCRONS: HolocronPad[] = [
  { id: 0, nameEs: 'Jedi Azul', nameEn: 'Jedi Blue', color: '#22D3EE', shape: 'cube' },
  { id: 1, nameEs: 'Sith Carmesí', nameEn: 'Sith Crimson', color: '#FB3767', shape: 'pyramid' },
  { id: 2, nameEs: 'Guardián Verde', nameEn: 'Guardian Green', color: '#34D399', shape: 'octahedron' },
  { id: 3, nameEs: 'Consular Dorado', nameEn: 'Consular Gold', color: '#FBBF24', shape: 'prism' },
]

function randomHolocron(): number {
  return Math.floor(Math.random() * 4)
}

function HolocronSvg({
  shape,
  color,
  active,
}: {
  shape: HolocronPad['shape']
  color: string
  active: boolean
}) {
  const stroke = active ? '#FFFFFF' : color
  const fill = active ? `${color}88` : `${color}22`

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14" aria-hidden="true">
      {shape === 'cube' && (
        <g stroke={stroke} strokeWidth="2.5" strokeLinejoin="round">
          <polygon points="32,8 54,20 32,32 10,20" fill={fill} />
          <polygon points="10,20 32,32 32,56 10,44" fill={fill} />
          <polygon points="54,20 32,32 32,56 54,44" fill={fill} />
          <circle cx="32" cy="32" r="5" fill={stroke} />
        </g>
      )}
      {shape === 'pyramid' && (
        <g stroke={stroke} strokeWidth="2.5" strokeLinejoin="round">
          <polygon points="32,8 56,50 8,50" fill={fill} />
          <line x1="32" y1="8" x2="32" y2="50" />
          <polygon points="32,26 42,44 22,44" fill={stroke} opacity={active ? 0.9 : 0.45} />
        </g>
      )}
      {shape === 'octahedron' && (
        <g stroke={stroke} strokeWidth="2.5" strokeLinejoin="round">
          <polygon points="32,6 54,32 32,58 10,32" fill={fill} />
          <line x1="10" y1="32" x2="54" y2="32" />
          <line x1="32" y1="6" x2="32" y2="58" />
          <circle cx="32" cy="32" r="6" fill={stroke} opacity={active ? 0.95 : 0.5} />
        </g>
      )}
      {shape === 'prism' && (
        <g stroke={stroke} strokeWidth="2.5" strokeLinejoin="round">
          <polygon points="32,8 52,22 44,52 20,52 12,22" fill={fill} />
          <polygon points="32,19 42,27 38,42 26,42 22,27" fill={stroke} opacity={active ? 0.9 : 0.4} />
        </g>
      )}
    </svg>
  )
}

export function HolocronMemoryGame({
  lang,
  earnedThisMinute,
  onEarnCoins,
  onRoundEnd,
}: SwGameProps) {
  const isEs = lang === 'es'
  const [phase, setPhase] = useState<'idle' | 'showing' | 'input' | 'over' | 'won'>('idle')
  const [sequence, setSequence] = useState<number[]>([])
  const [userStep, setUserStep] = useState(0)
  const [litIndex, setLitIndex] = useState<number | null>(null)
  const [stage, setStage] = useState(1)
  const [highScore, setHighScore] = useState(1)
  const [sessionCoins, setSessionCoins] = useState(0)

  const runTokenRef = useRef(0)

  const playSequence = useCallback(async (seq: number[], token: number) => {
    setPhase('showing')
    setUserStep(0)
    const stepMs = Math.max(230, 460 - Math.min(seq.length * 6, 200))
    const gapMs = Math.max(105, 190 - Math.min(seq.length * 4, 80))

    await new Promise((r) => setTimeout(r, 420))
    for (let i = 0; i < seq.length; i++) {
      if (runTokenRef.current !== token) return
      const idx = seq[i]
      setLitIndex(idx)
      gameAudio.swHolocronTone(idx)
      await new Promise((r) => setTimeout(r, stepMs))
      if (runTokenRef.current !== token) return
      setLitIndex(null)
      await new Promise((r) => setTimeout(r, gapMs))
    }
    if (runTokenRef.current === token) {
      setPhase('input')
    }
  }, [])

  const startGame = useCallback(() => {
    runTokenRef.current += 1
    const token = runTokenRef.current
    const initial = [randomHolocron()]
    setSequence(initial)
    setStage(1)
    setSessionCoins(0)
    setLitIndex(null)
    void playSequence(initial, token)
  }, [playSequence])

  useEffect(() => {
    return () => {
      runTokenRef.current += 1
    }
  }, [])

  const handleTap = useCallback(
    (idx: number) => {
      if (phase !== 'input') return
      setLitIndex(idx)
      gameAudio.swHolocronTone(idx)
      setTimeout(() => {
        setLitIndex((curr) => (curr === idx ? null : curr))
      }, 170)

      if (sequence[userStep] === idx) {
        const nextStep = userStep + 1
        if (nextStep === sequence.length) {
          const nextStage = stage + 1
          setStage(nextStage)
          setHighScore((prev) => Math.max(prev, nextStage))

          if (nextStage % 2 === 0) {
            const granted = onEarnCoins(3, 'sw_holocron')
            if (granted > 0) setSessionCoins((prev) => prev + granted)
          }

          if (nextStage >= 100) {
            runTokenRef.current += 1
            gameAudio.swKyberChime(880)
            setPhase('won')
            onRoundEnd()
            return
          }

          const token = runTokenRef.current
          const nextSeq = [...sequence, randomHolocron()]
          setSequence(nextSeq)
          setPhase('showing')
          setTimeout(() => {
            if (runTokenRef.current === token) {
              void playSequence(nextSeq, token)
            }
          }, 560)
        } else {
          setUserStep(nextStep)
        }
      } else {
        runTokenRef.current += 1
        gameAudio.swSaberClash()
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
        handleTap(idx)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, handleTap])

  return (
    <div className="surface-card p-4 sm:p-6 border border-[#1A3A5C] bg-[#0C1324] space-y-4 select-none">
      <GameHudBar
        title={isEs ? 'Matriz de Holocrones Kyber' : 'Kyber Holocron Matrix'}
        subtitle={
          isEs
            ? 'Progresión hasta Nivel 100 · +3 coins cada 2 niveles · Teclas 1–4'
            : 'Progress up to Level 100 · +3 coins every 2 stages · Keys 1–4'
        }
        accentClass="text-[#FBBF24]"
        badgeText={`${stage}/100`}
        earnedThisMinute={earnedThisMinute}
        lang={lang}
        rightSlot={
          <span className="px-2.5 min-h-8 inline-flex items-center rounded-full bg-[#050811] border border-[#1A3A5C] text-xs font-mono font-bold text-[#34D399] tabular-nums">
            +{sessionCoins} Coins
          </span>
        }
      />

      <div className="relative rounded-[16px] bg-[#050811] border border-[#1A3A5C] p-5 sm:p-6 min-h-[320px] flex flex-col items-center justify-center">
        {phase === 'idle' && (
          <div className="text-center space-y-4 max-w-sm">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FBBF24]/15 border border-[#FBBF24]/40 flex items-center justify-center text-[#FBBF24]">
              <Brain className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="font-display text-xl font-extrabold text-[#F0F7FF]">
                {isEs ? 'Sintoniza los 4 Holocrones' : 'Attune the 4 Holocrons'}
              </h4>
              <p className="text-xs text-[#93B1CC]">
                {isEs
                  ? 'Memoriza las frecuencias armónicas Kyber y repite la secuencia. Alcanza el nivel 100 para el rango Gran Maestro.'
                  : 'Memorize the harmonic Kyber tones and repeat the pattern. Reach Level 100 for Grand Master rank.'}
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="min-h-12 px-6 rounded-[12px] bg-[#FBBF24] hover:bg-[#FDE047] active:scale-95 text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Iniciar Prueba' : 'Begin Attunement'}</span>
            </button>
          </div>
        )}

        {(phase === 'showing' || phase === 'input') && (
          <div className="w-full max-w-[300px] space-y-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <span
                className={`font-bold uppercase tracking-wider ${
                  phase === 'showing' ? 'text-[#FBBF24]' : 'text-[#22D3EE]'
                }`}
              >
                {phase === 'showing'
                  ? isEs
                    ? 'Sincronizando...'
                    : 'Transmitting...'
                  : isEs
                    ? 'Tu turno'
                    : 'Your turn'}
              </span>
              <span className="text-[#93B1CC] tabular-nums">
                {userStep}/{sequence.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 aspect-square">
              {HOLOCRONS.map((h, idx) => {
                const active = litIndex === h.id
                return (
                  <button
                    key={h.id}
                    type="button"
                    disabled={phase !== 'input'}
                    onPointerDown={(e) => {
                      if (phase === 'input') {
                        e.preventDefault()
                        handleTap(h.id)
                      }
                    }}
                    className={`rounded-[16px] border-2 flex flex-col items-center justify-center gap-1.5 transition-transform duration-100 cursor-pointer touch-manipulation ${
                      active ? 'scale-95 border-white' : 'bg-[#0C1324] border-[#1A3A5C] hover:border-white/35'
                    }`}
                    style={{
                      boxShadow: active ? `0 0 28px ${h.color}99` : undefined,
                      backgroundColor: active ? `${h.color}30` : undefined,
                    }}
                  >
                    <HolocronSvg shape={h.shape} color={h.color} active={active} />
                    <span
                      className="text-[10px] font-mono font-bold uppercase tracking-wider"
                      style={{ color: active ? '#FFFFFF' : h.color }}
                    >
                      {idx + 1} · {isEs ? h.nameEs : h.nameEn}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {(phase === 'over' || phase === 'won') && (
          <div className="text-center space-y-4 max-w-sm">
            <Award className="w-12 h-12 text-[#FBBF24] mx-auto" />
            <div className="space-y-1">
              <h4 className="font-display text-2xl font-extrabold text-[#F0F7FF]">
                {phase === 'won'
                  ? isEs
                    ? '¡Gran Maestro Jedi (100/100)!'
                    : 'Jedi Grand Master (100/100)!'
                  : isEs
                    ? `Nivel ${stage} alcanzado`
                    : `Reached Level ${stage}`}
              </h4>
              <p className="text-sm text-[#93B1CC] tabular-nums">
                {isEs ? 'Mejor:' : 'Best:'} {highScore}/100 ·{' '}
                <strong className="text-[#34D399]">+{sessionCoins} Coins</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="min-h-12 px-6 rounded-[12px] bg-[#FBBF24] hover:bg-[#FDE047] active:scale-95 text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEs ? 'Reintentar' : 'Try Again'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
