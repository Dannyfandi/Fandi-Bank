'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Award, Crosshair, Flame, Heart, Play, RotateCcw } from 'lucide-react'
import { GameHudBar } from '../engine/GameHudBar'
import { gameAudio } from '../engine/gameAudio'
import type { SwGameProps } from './LightsaberDuelGame'

type CharacterArchetype =
  | 'rodian'
  | 'trooper'
  | 'bounty'
  | 'trandoshan'
  | 'jawa'
  | 'droid'
  | 'bartender'

interface CantinaCharacter {
  archetype: CharacterArchetype
  nameEs: string
  nameEn: string
  isHostile: boolean
}

interface ActiveBooth {
  id: number
  slot: number
  char: CantinaCharacter
  spawnedAt: number
  durationMs: number
  remainingMs: number
}

const HOSTILES: CantinaCharacter[] = [
  { archetype: 'rodian', nameEs: 'Greedo', nameEn: 'Greedo', isHostile: true },
  { archetype: 'trooper', nameEs: 'Soldado Imp.', nameEn: 'Stormtrooper', isHostile: true },
  { archetype: 'bounty', nameEs: 'Cazarrecompensas', nameEn: 'Bounty Hunter', isHostile: true },
  { archetype: 'trandoshan', nameEs: 'Trandoshan', nameEn: 'Trandoshan', isHostile: true },
]

const INNOCENTS: CantinaCharacter[] = [
  { archetype: 'jawa', nameEs: 'Jawa', nameEn: 'Jawa Trader', isHostile: false },
  { archetype: 'droid', nameEs: 'Droide Prot.', nameEn: 'Protocol Droid', isHostile: false },
  { archetype: 'bartender', nameEs: 'Cantinero', nameEn: 'Bartender', isHostile: false },
]

function pickRandomTarget(): CantinaCharacter {
  const isHostile = Math.random() > 0.28
  const pool = isHostile ? HOSTILES : INNOCENTS
  return pool[Math.floor(Math.random() * pool.length)]
}

/** Custom SVG vector silhouettes for Mos Eisley Cantina characters (zero emojis) */
function CantinaSilhouette({ archetype, isHostile }: { archetype: CharacterArchetype; isHostile: boolean }) {
  const accent = isHostile ? '#FB3767' : '#34D399'
  const fill = isHostile ? '#2B1020' : '#0E2924'

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
      {archetype === 'trooper' && (
        <g stroke={accent} strokeWidth="2.2" fill={fill}>
          <path d="M18 32 C18 16 46 16 46 32 L49 46 L15 46 Z" />
          <path d="M22 29 L30 31 L22 33 Z M42 29 L34 31 L42 33 Z" fill={accent} />
          <line x1="25" y1="40" x2="39" y2="40" />
        </g>
      )}
      {archetype === 'bounty' && (
        <g stroke={accent} strokeWidth="2.2" fill={fill}>
          <path d="M18 30 C18 14 46 14 46 30 L46 48 L18 48 Z" />
          {/* T-visor */}
          <path d="M22 28 H42 V32 H34 V44 H30 V32 H22 Z" fill={accent} />
          <line x1="47" y1="24" x2="52" y2="12" />
          <rect x="49" y="10" width="6" height="4" fill={accent} />
        </g>
      )}
      {archetype === 'rodian' && (
        <g stroke={accent} strokeWidth="2.2" fill={fill}>
          <line x1="25" y1="18" x2="21" y2="10" />
          <line x1="39" y1="18" x2="43" y2="10" />
          <circle cx="21" cy="9" r="2.2" fill={accent} />
          <circle cx="43" cy="9" r="2.2" fill={accent} />
          <ellipse cx="32" cy="31" rx="14" ry="15" />
          <ellipse cx="25" cy="29" rx="4.5" ry="5.5" fill={accent} />
          <ellipse cx="39" cy="29" rx="4.5" ry="5.5" fill={accent} />
          <path d="M28 42 Q32 49 36 42" />
        </g>
      )}
      {archetype === 'trandoshan' && (
        <g stroke={accent} strokeWidth="2.2" fill={fill}>
          <polygon points="20,16 44,16 48,36 38,48 26,48 16,36" />
          <polygon points="22,27 29,29 22,31" fill={accent} />
          <polygon points="42,27 35,29 42,31" fill={accent} />
          <path d="M24 39 L28 42 L32 39 L36 42 L40 39" fill="none" />
        </g>
      )}
      {archetype === 'jawa' && (
        <g stroke={accent} strokeWidth="2.2" fill={fill}>
          <path d="M32 10 L50 48 H14 Z" />
          <ellipse cx="32" cy="31" rx="10" ry="8" fill="#050811" />
          <circle cx="28" cy="31" r="2.5" fill="#FBBF24" stroke="none" />
          <circle cx="36" cy="31" r="2.5" fill="#FBBF24" stroke="none" />
        </g>
      )}
      {archetype === 'droid' && (
        <g stroke={accent} strokeWidth="2.2" fill={fill}>
          <ellipse cx="32" cy="31" rx="13" ry="17" />
          <circle cx="26" cy="28" r="3.5" fill={accent} />
          <circle cx="38" cy="28" r="3.5" fill={accent} />
          <rect x="27" y="38" width="10" height="4" rx="2" fill={accent} />
        </g>
      )}
      {archetype === 'bartender' && (
        <g stroke={accent} strokeWidth="2.2" fill={fill}>
          <circle cx="32" cy="24" r="10" />
          <path d="M18 48 C18 38 46 38 46 48 Z" />
          <path d="M44 26 L54 26 L49 34 Z" fill={accent} />
          <line x1="49" y1="34" x2="49" y2="41" />
        </g>
      )}
    </svg>
  )
}

export function CantinaQuickDrawGame({
  lang,
  earnedThisMinute,
  onEarnCoins,
  onRoundEnd,
}: SwGameProps) {
  const isEs = lang === 'es'
  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle')
  const [paused, setPaused] = useState(false)
  const [lives, setLives] = useState(3)
  const [neutralized, setNeutralized] = useState(0)
  const [streak, setStreak] = useState(0)
  const [highScore, setHighScore] = useState(0)
  const [avgReflexMs, setAvgReflexMs] = useState<number | null>(null)
  const [sessionCoins, setSessionCoins] = useState(0)
  const [booths, setBooths] = useState<ActiveBooth[]>([])
  const [flashSlot, setFlashSlot] = useState<{ slot: number; kind: 'hit' | 'miss' } | null>(null)

  const idCounterRef = useRef(0)
  const boothsRef = useRef<ActiveBooth[]>([])
  const statsRef = useRef({
    lives: 3,
    neutralized: 0,
    streak: 0,
    totalReflexMs: 0,
    spawnCooldownMs: 500,
    running: false,
  })

  const endGame = useCallback(() => {
    statsRef.current.running = false
    boothsRef.current = []
    setBooths([])
    setPaused(false)
    setHighScore((prev) => Math.max(prev, statsRef.current.neutralized))
    setPhase('over')
    onRoundEnd()
  }, [onRoundEnd])

  const startGame = useCallback(() => {
    boothsRef.current = []
    statsRef.current = {
      lives: 3,
      neutralized: 0,
      streak: 0,
      totalReflexMs: 0,
      spawnCooldownMs: 420,
      running: true,
    }
    setBooths([])
    setLives(3)
    setNeutralized(0)
    setStreak(0)
    setAvgReflexMs(null)
    setSessionCoins(0)
    setFlashSlot(null)
    setPaused(false)
    setPhase('playing')
    gameAudio.swBlaster()
  }, [])

  // Smooth 60fps RAF loop managing booth timers & spawns with auto-pause on tab hide
  useEffect(() => {
    if (phase !== 'playing' || paused) return

    let rafId: number | null = null
    let prev = performance.now()
    let lastUi = 0

    const onVisibility = () => {
      if (document.hidden) setPaused(true)
    }
    document.addEventListener('visibilitychange', onVisibility)

    const tick = (now: number) => {
      const s = statsRef.current
      if (!s.running) return

      const dtMs = Math.min(now - prev, 100)
      prev = now

      // Spawn new booth target
      s.spawnCooldownMs -= dtMs
      if (s.spawnCooldownMs <= 0) {
        const nextDelay = Math.max(360, 880 - s.neutralized * 13)
        s.spawnCooldownMs = nextDelay

        const occupied = new Set(boothsRef.current.map((b) => b.slot))
        const freeSlots = [0, 1, 2, 3, 4, 5].filter((idx) => !occupied.has(idx))
        if (freeSlots.length > 0) {
          const slot = freeSlots[Math.floor(Math.random() * freeSlots.length)]
          const durationMs = Math.max(520, 1550 - s.neutralized * 22)
          idCounterRef.current += 1
          boothsRef.current = [
            ...boothsRef.current,
            {
              id: idCounterRef.current,
              slot,
              char: pickRandomTarget(),
              spawnedAt: now,
              durationMs,
              remainingMs: durationMs,
            },
          ]
        }
      }

      // Tick active booth timers
      let lostLives = 0
      const survivors: ActiveBooth[] = []
      for (const b of boothsRef.current) {
        const nextRem = b.remainingMs - dtMs
        if (nextRem <= 0) {
          if (b.char.isHostile) {
            lostLives += 1
          }
        } else {
          survivors.push({ ...b, remainingMs: nextRem })
        }
      }
      boothsRef.current = survivors

      if (lostLives > 0) {
        s.streak = 0
        s.lives = Math.max(0, s.lives - lostLives)
        setStreak(0)
        setLives(s.lives)
        gameAudio.swSaberClash()
        if (s.lives <= 0) {
          endGame()
          return
        }
      }

      if (now - lastUi >= 40) {
        lastUi = now
        setBooths([...boothsRef.current])
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [phase, paused, endGame])

  const shootSlot = useCallback(
    (slotIdx: number) => {
      const s = statsRef.current
      if (!s.running || paused) return
      const target = boothsRef.current.find((b) => b.slot === slotIdx)
      if (!target) return

      boothsRef.current = boothsRef.current.filter((b) => b.id !== target.id)
      setBooths([...boothsRef.current])

      gameAudio.swBlaster()

      if (target.char.isHostile) {
        const reflex = Math.max(50, Math.round(target.durationMs - target.remainingMs))
        s.neutralized += 1
        s.streak += 1
        s.totalReflexMs += reflex
        setNeutralized(s.neutralized)
        setStreak(s.streak)
        setAvgReflexMs(Math.round(s.totalReflexMs / s.neutralized))
        setFlashSlot({ slot: slotIdx, kind: 'hit' })

        if (s.neutralized % 4 === 0) {
          const granted = onEarnCoins(2, 'sw_cantina')
          if (granted > 0) setSessionCoins((prev) => prev + granted)
          gameAudio.swKyberChime(820)
        }
      } else {
        s.streak = 0
        s.lives = Math.max(0, s.lives - 1)
        setStreak(0)
        setLives(s.lives)
        setFlashSlot({ slot: slotIdx, kind: 'miss' })
        gameAudio.swSaberClash()
        if (s.lives <= 0) {
          endGame()
          return
        }
      }

      setTimeout(() => {
        setFlashSlot((curr) => (curr?.slot === slotIdx ? null : curr))
      }, 180)
    },
    [paused, onEarnCoins, endGame]
  )

  useEffect(() => {
    if (phase !== 'playing' || paused) return
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = ['1', '2', '3', '4', '5', '6'].indexOf(e.key)
      if (idx !== -1) {
        e.preventDefault()
        shootSlot(idx)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, paused, shootSlot])

  return (
    <div className="surface-card p-4 sm:p-6 border border-[#1A3A5C] bg-[#0C1324] space-y-4 select-none">
      <GameHudBar
        title={isEs ? 'Tiro Rápido en la Cantina Mos Eisley' : 'Mos Eisley Quick-Draw Cantina'}
        subtitle={
          isEs
            ? 'Neutraliza hostiles rojos · No dispares a aliados verdes · Teclas 1–6'
            : 'Neutralize red hostiles · Hold fire on green friendlies · Keys 1–6'
        }
        accentClass="text-[#FBBF24]"
        badgeText={avgReflexMs ? `${avgReflexMs}ms` : 'ENDLESS'}
        earnedThisMinute={earnedThisMinute}
        isPlaying={phase === 'playing'}
        isPaused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        lang={lang}
        rightSlot={
          <div className="inline-flex items-center gap-2">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3].map((n) => (
                <Heart
                  key={n}
                  className={`w-4 h-4 ${
                    n <= lives ? 'text-[#FB3767] fill-[#FB3767]' : 'text-[#1E293B]'
                  }`}
                />
              ))}
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 min-h-8 rounded-full bg-[#050811] border border-[#1A3A5C] text-xs font-mono font-bold text-[#FBBF24] tabular-nums">
              <Crosshair className="w-3.5 h-3.5" />
              {neutralized}
            </span>
          </div>
        }
      />

      <div className="relative rounded-[16px] bg-[#050811] border border-[#1A3A5C] p-3 sm:p-4 min-h-[340px] grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 overflow-hidden">
        {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
          const active = booths.find((b) => b.slot === slotIdx)
          const pct = active ? Math.max(0, (active.remainingMs / active.durationMs) * 100) : 0
          const flash = flashSlot?.slot === slotIdx ? flashSlot.kind : null

          return (
            <div
              key={slotIdx}
              className={`relative rounded-[14px] border min-h-[125px] sm:min-h-[145px] overflow-hidden flex flex-col items-center justify-center transition-colors ${
                flash === 'hit'
                  ? 'bg-[#34D399]/20 border-[#34D399]'
                  : flash === 'miss'
                    ? 'bg-[#FB3767]/25 border-[#FB3767]'
                    : 'bg-[#0C1324] border-[#1A3A5C]'
              }`}
            >
              {/* Booth number tag */}
              <span className="absolute top-1.5 left-2 text-[10px] font-mono font-bold text-[#93B1CC]/50">
                0{slotIdx + 1}
              </span>

              {active && (
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault()
                    shootSlot(slotIdx)
                  }}
                  className={`w-full h-full p-2.5 flex flex-col items-center justify-center gap-1.5 cursor-crosshair touch-manipulation border-2 rounded-[14px] transition-transform active:scale-95 ${
                    active.char.isHostile
                      ? 'bg-[#FB3767]/15 border-[#FB3767]'
                      : 'bg-[#34D399]/12 border-[#34D399]'
                  }`}
                >
                  <CantinaSilhouette
                    archetype={active.char.archetype}
                    isHostile={active.char.isHostile}
                  />
                  <span
                    className={`text-[10px] font-mono font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      active.char.isHostile
                        ? 'bg-[#FB3767] text-white'
                        : 'bg-[#34D399] text-[#050811]'
                    }`}
                  >
                    {isEs ? active.char.nameEs : active.char.nameEn}
                  </span>

                  {/* Per-booth smooth countdown bar */}
                  <div className="absolute inset-x-2 bottom-1.5 h-1 rounded-full bg-black/50 overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: active.char.isHostile ? '#FB3767' : '#34D399',
                      }}
                    />
                  </div>
                </button>
              )}
            </div>
          )
        })}

        {phase === 'idle' && (
          <div className="absolute inset-0 bg-[#050811]/90 flex flex-col items-center justify-center p-6 text-center space-y-4 z-10">
            <div className="space-y-1 max-w-xs">
              <h4 className="font-display text-xl font-extrabold text-[#F0F7FF]">
                {isEs ? 'Duelo en Mos Eisley' : 'Mos Eisley Shootout'}
              </h4>
              <p className="text-xs text-[#93B1CC]">
                {isEs
                  ? 'Dispara solo a objetivos marcados en rojo (Greedo, Troopers, Cazarrecompensas). Respeta a los civiles verdes.'
                  : 'Fire only on red hostiles (Greedo, Troopers, Bounty Hunters). Hold fire on green friendlies.'}
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="min-h-12 px-6 rounded-[12px] bg-[#FBBF24] hover:bg-[#FDE047] active:scale-95 text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isEs ? 'Desenfundar Blaster' : 'Draw Blaster'}</span>
            </button>
          </div>
        )}

        {phase === 'playing' && paused && (
          <div className="absolute inset-0 bg-[#050811]/92 flex flex-col items-center justify-center gap-3 z-10">
            <p className="font-display text-lg font-extrabold text-[#FBBF24]">
              {isEs ? 'Cantina en pausa' : 'Cantina Paused'}
            </p>
            <button
              type="button"
              onClick={() => setPaused(false)}
              className="min-h-11 px-5 rounded-[12px] bg-[#FBBF24] text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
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
                {isEs ? 'Fin del Tiroteo' : 'Shootout Over'}
              </h4>
              <p className="text-sm text-[#93B1CC] tabular-nums">
                {neutralized} {isEs ? 'neutralizados' : 'neutralized'}
                {avgReflexMs ? ` · ${avgReflexMs}ms avg` : ''} ·{' '}
                <strong className="text-[#34D399]">+{sessionCoins} Coins</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="min-h-12 px-6 rounded-[12px] bg-[#FBBF24] hover:bg-[#FDE047] active:scale-95 text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isEs ? 'Volver a disparar' : 'Play Again'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs font-mono px-1">
        <span className="inline-flex items-center gap-1 text-[#FBBF24] font-bold tabular-nums">
          <Flame className="w-3.5 h-3.5" />
          {streak}x
        </span>
        <span className="text-[#93B1CC] tabular-nums">
          {isEs ? 'Récord' : 'Best'}: <strong className="text-[#F0F7FF]">{highScore}</strong>
        </span>
        <span className="text-[#34D399] font-bold tabular-nums">+{sessionCoins} Coins</span>
      </div>
    </div>
  )
}
