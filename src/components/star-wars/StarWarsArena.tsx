'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import {
  Award,
  Brain,
  CheckCircle2,
  Coins,
  Compass,
  Crosshair,
  Loader2,
  Lock,
  Rocket,
  RotateCcw,
  Send,
  Shield,
  Swords,
  Unlock,
  Zap,
} from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import {
  claimThemeRefund,
  resetStarWarsProgress,
  unlockStarWarsAdmin,
  updateStarWarsProgress,
  updateTheme,
} from '@/app/dashboard/actions'
import { gameAudio } from '@/components/games/engine/gameAudio'
import { MAX_COINS_PER_MINUTE, useCoinSession } from '@/components/games/engine/useCoinSession'

const SwGameLoader = () => (
  <div className="surface-card p-10 border border-[#1A3A5C] bg-[#0C1324] flex items-center justify-center gap-2 text-xs font-mono text-[#93B1CC]">
    <Loader2 className="w-5 h-5 animate-spin text-[#22D3EE]" />
    <span>Initializing holo-deck...</span>
  </div>
)

const LightsaberDuelGame = dynamic(
  () => import('@/components/games/star-wars/LightsaberDuelGame').then((m) => m.LightsaberDuelGame),
  { ssr: false, loading: SwGameLoader }
)
const TrenchRunGame = dynamic(
  () => import('@/components/games/star-wars/TrenchRunGame').then((m) => m.TrenchRunGame),
  { ssr: false, loading: SwGameLoader }
)
const FalconFlightGame = dynamic(
  () => import('@/components/games/star-wars/FalconFlightGame').then((m) => m.FalconFlightGame),
  { ssr: false, loading: SwGameLoader }
)
const HolocronMemoryGame = dynamic(
  () => import('@/components/games/star-wars/HolocronMemoryGame').then((m) => m.HolocronMemoryGame),
  { ssr: false, loading: SwGameLoader }
)
const CantinaQuickDrawGame = dynamic(
  () =>
    import('@/components/games/star-wars/CantinaQuickDrawGame').then(
      (m) => m.CantinaQuickDrawGame
    ),
  { ssr: false, loading: SwGameLoader }
)

export interface StarWarsCharacter {
  id: string
  name: string
  titleEs: string
  titleEn: string
  image: string
  color: string
  cost: number
  perkDetailEs: string
  perkDetailEn: string
  unlocked: boolean
  quote: string
}

const INITIAL_CHARACTERS: StarWarsCharacter[] = [
  {
    id: 'luke',
    name: 'Luke Skywalker',
    titleEs: 'Caballero Jedi',
    titleEn: 'Jedi Knight',
    image: '/star-wars/luke.png?v=2',
    color: '#34D399',
    cost: 250,
    perkDetailEs: 'Iluminación esmeralda en el HUD y encendido de sable al seleccionar.',
    perkDetailEn: 'Emerald saber accent and lightsaber ignition SFX on selection.',
    unlocked: false,
    quote: 'Soy un Jedi, como mi padre antes que yo.',
  },
  {
    id: 'vader',
    name: 'Darth Vader',
    titleEs: 'Lord Sith',
    titleEn: 'Sith Lord',
    image: '/star-wars/vader.png?v=2',
    color: '#FB3767',
    cost: 450,
    perkDetailEs: 'Bordes carmesí Sith y sonido mecánico de respiración al tocar.',
    perkDetailEn: 'Crimson Sith trim with mechanical breathing SFX.',
    unlocked: false,
    quote: 'Subestimas el poder del Lado Oscuro.',
  },
  {
    id: 'yoda',
    name: 'Master Yoda',
    titleEs: 'Gran Maestro',
    titleEn: 'Grand Master',
    image: '/star-wars/yoda.png?v=2',
    color: '#22D3EE',
    cost: 650,
    perkDetailEs: 'Widget interactivo de sabiduría Jedi y tranquilidad financiera.',
    perkDetailEn: 'Interactive Jedi wisdom generator for financial peace of mind.',
    unlocked: false,
    quote: 'Hazlo o no lo hagas, pero no lo intentes.',
  },
  {
    id: 'ahsoka',
    name: 'Ahsoka Tano',
    titleEs: 'Fulcrum',
    titleEn: 'Fulcrum',
    image: '/star-wars/ahsoka.png?v=2',
    color: '#F0F7FF',
    cost: 850,
    perkDetailEs: 'Armonía de doble sable blanco y agilidad táctica en el banco.',
    perkDetailEn: 'Dual white saber harmony and crisp tactical navigation.',
    unlocked: false,
    quote: 'No soy una Jedi.',
  },
  {
    id: 'rez',
    name: 'Commander Rex',
    titleEs: 'Capitán Clon',
    titleEn: 'Clone Captain',
    image: '/star-wars/rex.png?v=2',
    color: '#60A5FA',
    cost: 1100,
    perkDetailEs: 'Acción Blaster Fast-Pay con efecto sonoro táctico de disparo.',
    perkDetailEn: 'Fast-Pay Blaster demo trigger with tactical laser SFX.',
    unlocked: false,
    quote: 'La experiencia supera a la suerte.',
  },
  {
    id: 'obiwan',
    name: 'Obi-Wan Kenobi',
    titleEs: 'Maestro Jedi',
    titleEn: 'Jedi Master',
    image: '/star-wars/obiwan.png?v=2',
    color: '#FBBF24',
    cost: 1400,
    perkDetailEs: 'Dominio del Terreno Alto y claridad estratégica permanente.',
    perkDetailEn: 'High Ground mastery and permanent tactical HUD clarity.',
    unlocked: false,
    quote: 'La Fuerza estará contigo, siempre.',
  },
]

const YODA_WISDOMS = [
  'Hazlo o no lo hagas, pero no lo intentes.',
  'Paga tus deudas primero, la paz mental llegará.',
  'Paciencia debes tener, joven padawan.',
  'Una deuda saldada es una carga liberada hacia la luz.',
  'El miedo a la pérdida es un camino hacia el lado oscuro.',
]

type SwGameId = 'duel' | 'trench' | 'falcon' | 'holocron' | 'cantina'

export function StarWarsArena({
  lang = 'es',
  initialCoins = 0,
  initialUnlocked = [],
  isAdmin = false,
}: {
  lang?: 'es' | 'en'
  initialCoins?: number
  initialVersion?: number
  initialUnlocked?: string[]
  isAdmin?: boolean
}) {
  const isEs = lang === 'es'
  const coinSession = useCoinSession(initialCoins, 'sw')

  const [characters, setCharacters] = useState<StarWarsCharacter[]>(() => {
    const unlockedSet = new Set(initialUnlocked || [])
    return INITIAL_CHARACTERS.map((c) => ({
      ...c,
      unlocked: unlockedSet.has(c.id) || (c.id === 'rez' && unlockedSet.has('rex')),
    }))
  })
  const [activeGame, setActiveGame] = useState<SwGameId>('duel')
  const [selectedCharacter, setSelectedCharacter] = useState<StarWarsCharacter>(characters[0])
  const [yodaWisdom, setYodaWisdom] = useState(YODA_WISDOMS[0])
  const [fastPaySuccess, setFastPaySuccess] = useState(false)
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({})
  const [unlockBusy, setUnlockBusy] = useState(false)
  const [refundNotice, setRefundNotice] = useState(false)

  const unlockedCount = characters.filter((c) => c.unlocked).length
  const allUnlocked = unlockedCount === 6

  const handleSelectGame = (next: SwGameId) => {
    if (next === activeGame) return
    void coinSession.flushNow()
    setActiveGame(next)
    gameAudio.swThrusterShift()
  }

  const handleUnlockWithCoins = async (charId: string) => {
    const target = characters.find((c) => c.id === charId)
    if (!target || target.unlocked || unlockBusy) return
    if (coinSession.coins < target.cost) return

    setUnlockBusy(true)
    try {
      const spendRes = await coinSession.spendCoins(target.cost)
      if (!spendRes.success) return

      const updated = characters.map((c) => (c.id === charId ? { ...c, unlocked: true } : c))
      setCharacters(updated)
      const nextSelected = updated.find((c) => c.id === charId)
      if (nextSelected) setSelectedCharacter(nextSelected)
      gameAudio.swKyberChime(880)

      await updateStarWarsProgress(charId)

      if (updated.every((c) => c.unlocked)) {
        await updateTheme('star_wars')
        const refundRes = await claimThemeRefund('star_wars')
        if (refundRes.success && typeof refundRes.coins === 'number') {
          coinSession.setSyncedCoins(refundRes.coins)
          setRefundNotice(true)
        }
      }
    } finally {
      setUnlockBusy(false)
    }
  }

  const handleUnlockAll = async () => {
    if (!isAdmin) return
    const updated = characters.map((c) => ({ ...c, unlocked: true }))
    setCharacters(updated)
    setSelectedCharacter(updated[0])
    gameAudio.swSaberIgnite()
    await unlockStarWarsAdmin()
  }

  const handleResetCharacters = async () => {
    if (!isAdmin) return
    const reset = INITIAL_CHARACTERS.map((c) => ({ ...c, unlocked: false }))
    setCharacters(reset)
    setSelectedCharacter(reset[0])
    await resetStarWarsProgress()
  }

  const handleCharacterClick = (c: StarWarsCharacter) => {
    setSelectedCharacter(c)
    if (c.unlocked) {
      if (c.id === 'vader') gameAudio.swVaderBreath()
      else if (c.id === 'luke') gameAudio.swSaberIgnite()
      else if (c.id === 'rez') gameAudio.swBlaster()
      else gameAudio.swKyberChime(660)
    } else {
      gameAudio.swThrusterShift()
    }
  }

  const getNewYodaWisdom = () => {
    gameAudio.swKyberChime(550)
    const next = YODA_WISDOMS[Math.floor(Math.random() * YODA_WISDOMS.length)]
    setYodaWisdom(next)
  }

  const handleFastPayDemo = () => {
    gameAudio.swBlaster()
    setFastPaySuccess(true)
    setTimeout(() => setFastPaySuccess(false), 2400)
  }

  const gameTabs: Array<{
    id: SwGameId
    labelEs: string
    labelEn: string
    icon: typeof Swords
  }> = [
    { id: 'duel', labelEs: 'Duelo Sable', labelEn: 'Saber Duel', icon: Swords },
    { id: 'trench', labelEs: 'Trinchera', labelEn: 'Trench Run', icon: Rocket },
    { id: 'falcon', labelEs: 'Halcón', labelEn: 'Falcon Flight', icon: Compass },
    { id: 'holocron', labelEs: 'Holocrones', labelEn: 'Holocrons', icon: Brain },
    { id: 'cantina', labelEs: 'Cantina', labelEn: 'Cantina Draw', icon: Crosshair },
  ]

  const selectedIndex = characters.findIndex((c) => c.id === selectedCharacter.id)

  return (
    <div className="space-y-6 select-none">
      {/* 1. Tactical Holo-HUD Header */}
      <section className="surface-card p-5 sm:p-6 border border-[#1A3A5C] bg-[#0C1324] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              {isAdmin && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#34D399]/15 border border-[#34D399]/40 text-[10px] font-mono font-bold uppercase tracking-widest text-[#34D399]">
                  <Shield className="w-3 h-3" />
                  <span>Admin Sandbox</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#22D3EE]/12 border border-[#22D3EE]/35 text-[10px] font-mono font-bold uppercase tracking-widest text-[#22D3EE]">
                <Zap className="w-3 h-3" />
                <span>Galactic Arena · 60 FPS</span>
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#F0F7FF]">
              Star Wars: Galactic Arena
            </h1>
            <p className="text-xs sm:text-sm text-[#93B1CC] max-w-xl">
              {isEs
                ? 'Domina los 5 simuladores tácticos, gana Fandi Coins y revela los 6 hologramas clasificados para desbloquear el tema Star Wars (+200 coins de bono).'
                : 'Master all 5 tactical simulators, earn Fandi Coins, and reveal all 6 classified holograms to unlock the Star Wars theme (+200 coin bonus).'}
            </p>
          </div>

          {/* Coins + Sliding Rate Gauge */}
          <div className="p-4 rounded-[14px] bg-[#050811] border border-[#1A3A5C] flex items-center gap-3.5 shrink-0">
            <div className="w-11 h-11 rounded-[12px] bg-[#22D3EE]/15 border border-[#22D3EE]/35 flex items-center justify-center text-[#22D3EE] shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#93B1CC]">
                {isEs ? 'Tus Fandi Coins' : 'Your Fandi Coins'}
              </p>
              <p className="font-display text-2xl font-extrabold text-[#22D3EE] tabular-nums leading-tight">
                <AnimatedNumber value={coinSession.coins} formatAsCurrency={false} />
              </p>
              <p
                className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                  coinSession.isCapped ? 'text-[#FBBF24] font-bold' : 'text-[#93B1CC]/80'
                }`}
              >
                {coinSession.earnedThisMinute}/{MAX_COINS_PER_MINUTE} coins/min
                {coinSession.syncing ? ' · sync...' : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Vault Progress */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#93B1CC]">
              {isEs ? 'Hologramas Desclasificados' : 'Declassified Holograms'}
            </span>
            <span className="font-bold text-[#22D3EE] tabular-nums">{unlockedCount}/6</span>
          </div>
          <div className="h-2 rounded-full bg-[#050811] border border-[#1A3A5C] overflow-hidden">
            <div
              className="h-full bg-[#22D3EE] transition-all duration-300"
              style={{ width: `${(unlockedCount / 6) * 100}%` }}
            />
          </div>
        </div>

        {allUnlocked && (
          <div className="p-4 rounded-[14px] bg-[#22D3EE]/10 border border-[#22D3EE]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#22D3EE] shrink-0" />
              <div>
                <p className="font-display font-extrabold text-sm text-[#F0F7FF]">
                  {isEs
                    ? '¡Tema Global Star Wars Desbloqueado!'
                    : 'Global Star Wars Theme Unlocked!'}
                </p>
                <p className="text-xs text-[#93B1CC]">
                  {refundNotice
                    ? isEs
                      ? 'Se acreditaron +200 Fandi Coins de reembolso.'
                      : '+200 Fandi Coins refund credited!'
                    : isEs
                      ? 'Actívalo en todo el banco desde aquí o desde tu Perfil.'
                      : 'Activate across the whole bank from here or Profile.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateTheme('star_wars')}
              className="min-h-11 px-4 rounded-[10px] bg-[#22D3EE] hover:bg-[#67E8F9] text-[#050811] font-extrabold text-xs uppercase tracking-wider shrink-0 cursor-pointer"
            >
              {isEs ? 'Aplicar Tema' : 'Apply Theme'}
            </button>
          </div>
        )}
      </section>

      {/* 2. Galactic Arcade Selector + Lazy-Loaded Game Stage */}
      <section className="space-y-3">
        <div
          role="tablist"
          aria-label={isEs ? 'Simuladores Star Wars' : 'Star Wars simulators'}
          className="grid grid-cols-2 sm:grid-cols-5 gap-2"
        >
          {gameTabs.map((tab) => {
            const Icon = tab.icon
            const active = activeGame === tab.id
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => handleSelectGame(tab.id)}
                className={`min-h-12 px-3 rounded-[12px] border font-display font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#22D3EE] text-[#050811] border-[#67E8F9]'
                    : 'bg-[#0C1324] text-[#93B1CC] border-[#1A3A5C] hover:text-[#F0F7FF] hover:border-[#22D3EE]/50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{isEs ? tab.labelEs : tab.labelEn}</span>
              </button>
            )
          })}
        </div>

        {activeGame === 'duel' && (
          <LightsaberDuelGame
            lang={lang}
            earnedThisMinute={coinSession.earnedThisMinute}
            onEarnCoins={coinSession.earnCoins}
            onRoundEnd={coinSession.flushNow}
          />
        )}
        {activeGame === 'trench' && (
          <TrenchRunGame
            lang={lang}
            earnedThisMinute={coinSession.earnedThisMinute}
            onEarnCoins={coinSession.earnCoins}
            onRoundEnd={coinSession.flushNow}
          />
        )}
        {activeGame === 'falcon' && (
          <FalconFlightGame
            lang={lang}
            earnedThisMinute={coinSession.earnedThisMinute}
            onEarnCoins={coinSession.earnCoins}
            onRoundEnd={coinSession.flushNow}
          />
        )}
        {activeGame === 'holocron' && (
          <HolocronMemoryGame
            lang={lang}
            earnedThisMinute={coinSession.earnedThisMinute}
            onEarnCoins={coinSession.earnCoins}
            onRoundEnd={coinSession.flushNow}
          />
        )}
        {activeGame === 'cantina' && (
          <CantinaQuickDrawGame
            lang={lang}
            earnedThisMinute={coinSession.earnedThisMinute}
            onEarnCoins={coinSession.earnCoins}
            onRoundEnd={coinSession.flushNow}
          />
        )}
      </section>

      {/* 3. Classified Hologram Vault */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm sm:text-base font-extrabold uppercase tracking-wider text-[#F0F7FF] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#FBBF24]" />
            <span>
              {isEs ? 'Bóveda de Hologramas' : 'Hologram Vault'} ({unlockedCount}/6)
            </span>
          </h2>

          {isAdmin && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUnlockAll}
                className="min-h-9 px-3 rounded-[10px] bg-[#22D3EE]/15 hover:bg-[#22D3EE]/25 text-[#22D3EE] border border-[#22D3EE]/35 text-[11px] font-mono font-bold uppercase cursor-pointer"
              >
                {isEs ? 'Desbloquear Todos' : 'Unlock All'}
              </button>
              <button
                type="button"
                onClick={handleResetCharacters}
                className="min-h-9 px-3 rounded-[10px] bg-[#FB3767]/15 hover:bg-[#FB3767]/25 text-[#FB3767] border border-[#FB3767]/35 text-[11px] font-mono font-bold uppercase inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {characters.map((c, idx) => {
            const isSelected = selectedCharacter.id === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => handleCharacterClick(c)}
                className={`p-3 rounded-[14px] border text-center flex flex-col items-center gap-2 transition-transform active:scale-95 cursor-pointer ${
                  isSelected
                    ? 'bg-[#121D35] border-[#22D3EE]'
                    : 'bg-[#0C1324] border-[#1A3A5C] hover:border-[#22D3EE]/50'
                }`}
              >
                <div className="w-14 h-14 rounded-[12px] overflow-hidden border border-[#1A3A5C] bg-[#050811] flex items-center justify-center">
                  {c.unlocked && !imgErrors[c.id] ? (
                    <img
                      src={c.image}
                      alt={c.name}
                      onError={() => setImgErrors((prev) => ({ ...prev, [c.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Lock className="w-5 h-5 text-[#93B1CC]/60" />
                  )}
                </div>
                <div className="w-full min-w-0">
                  <p className="text-xs font-display font-bold text-[#F0F7FF] truncate">
                    {c.unlocked ? c.name : `${isEs ? 'Holograma' : 'Hologram'} #${idx + 1}`}
                  </p>
                  <p
                    className={`text-[11px] font-mono font-bold tabular-nums ${
                      c.unlocked ? 'text-[#34D399]' : 'text-[#22D3EE]'
                    }`}
                  >
                    {c.unlocked ? (isEs ? 'Activo' : 'Active') : `${c.cost} Coins`}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Selected Hologram Detail Card */}
        <div className="surface-card p-4 sm:p-5 border border-[#1A3A5C] bg-[#0C1324] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-16 h-16 rounded-[14px] overflow-hidden border border-[#1A3A5C] bg-[#050811] flex items-center justify-center shrink-0">
                {selectedCharacter.unlocked && !imgErrors[selectedCharacter.id] ? (
                  <img
                    src={selectedCharacter.image}
                    alt={selectedCharacter.name}
                    onError={() =>
                      setImgErrors((prev) => ({ ...prev, [selectedCharacter.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Lock className="w-6 h-6 text-[#93B1CC]/60" />
                )}
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display font-extrabold text-base text-[#F0F7FF]">
                    {selectedCharacter.unlocked
                      ? selectedCharacter.name
                      : `${isEs ? 'Holograma Clasificado' : 'Classified Hologram'} #${selectedIndex + 1}`}
                  </h3>
                  {selectedCharacter.unlocked && (
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-white/5 border border-white/10"
                      style={{ color: selectedCharacter.color }}
                    >
                      {isEs ? selectedCharacter.titleEs : selectedCharacter.titleEn}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#93B1CC]">
                  {selectedCharacter.unlocked
                    ? isEs
                      ? selectedCharacter.perkDetailEs
                      : selectedCharacter.perkDetailEn
                    : isEs
                      ? `Desbloquea este holograma por ${selectedCharacter.cost} Fandi Coins para revelar su identidad y habilidad.`
                      : `Unlock this hologram for ${selectedCharacter.cost} Fandi Coins to reveal its identity and perk.`}
                </p>
                {selectedCharacter.unlocked && (
                  <p className="text-[11px] italic text-[#93B1CC]/80">
                    &ldquo;{selectedCharacter.quote}&rdquo;
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {!selectedCharacter.unlocked ? (
                <button
                  type="button"
                  disabled={unlockBusy || coinSession.coins < selectedCharacter.cost}
                  onClick={() => handleUnlockWithCoins(selectedCharacter.id)}
                  className="w-full sm:w-auto min-h-12 px-5 rounded-[12px] bg-[#22D3EE] hover:bg-[#67E8F9] disabled:bg-[#121D35] disabled:text-[#93B1CC]/50 text-[#050811] font-extrabold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Unlock className="w-4 h-4" />
                  <span>
                    {isEs ? 'Desbloquear' : 'Unlock'} ({selectedCharacter.cost})
                  </span>
                </button>
              ) : (
                <>
                  {selectedCharacter.id === 'yoda' && (
                    <button
                      type="button"
                      onClick={getNewYodaWisdom}
                      className="min-h-10 px-3.5 rounded-[10px] bg-[#22D3EE]/15 hover:bg-[#22D3EE]/25 text-[#22D3EE] border border-[#22D3EE]/35 text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Brain className="w-4 h-4" />
                      <span>{isEs ? 'Consejo Jedi' : 'Jedi Wisdom'}</span>
                    </button>
                  )}
                  {selectedCharacter.id === 'rez' && (
                    <button
                      type="button"
                      onClick={handleFastPayDemo}
                      className="min-h-10 px-3.5 rounded-[10px] bg-[#60A5FA]/15 hover:bg-[#60A5FA]/25 text-[#60A5FA] border border-[#60A5FA]/35 text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>Fast-Pay Blaster</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {selectedCharacter.id === 'yoda' && selectedCharacter.unlocked && (
            <div className="p-3.5 rounded-[12px] bg-[#050811] border border-[#22D3EE]/35 text-center">
              <p className="text-xs text-[#67E8F9] italic">&ldquo;{yodaWisdom}&rdquo;</p>
            </div>
          )}

          {fastPaySuccess && (
            <div className="p-3 rounded-[12px] bg-[#34D399]/15 border border-[#34D399]/40 text-center text-xs font-mono font-bold text-[#34D399]">
              {isEs
                ? 'Disparo táctico Fast-Pay Blaster confirmado.'
                : 'Tactical Fast-Pay Blaster confirmed.'}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
