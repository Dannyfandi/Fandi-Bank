'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import {
  Award,
  Brain,
  Calculator,
  CheckCircle2,
  Coins,
  Hand,
  Loader2,
  Lock,
  Smile,
  Sparkles,
  Unlock,
  Zap,
} from 'lucide-react'
import { AnimatedNumber } from '@/components/AnimatedNumber'
import {
  claimThemeRefund,
  updateSmilingFriendsProgress,
  updateTheme,
} from '@/app/dashboard/actions'
import { gameAudio } from '@/components/games/engine/gameAudio'
import { MAX_COINS_PER_MINUTE, useCoinSession } from '@/components/games/engine/useCoinSession'

const GameLoader = () => (
  <div className="surface-card p-10 border-2 border-[#574214] bg-[#221B0D] flex items-center justify-center gap-2 text-xs font-mono text-[#D6C79C]">
    <Loader2 className="w-5 h-5 animate-spin text-[#FACC15]" />
    <span>Loading arcade...</span>
  </div>
)

const MrFrogMathGame = dynamic(
  () => import('@/components/games/smiling-friends/MrFrogMathGame').then((m) => m.MrFrogMathGame),
  { ssr: false, loading: GameLoader }
)
const PimSmileSpamGame = dynamic(
  () => import('@/components/games/smiling-friends/PimSmileSpamGame').then((m) => m.PimSmileSpamGame),
  { ssr: false, loading: GameLoader }
)
const CharliePatienceGame = dynamic(
  () =>
    import('@/components/games/smiling-friends/CharliePatienceGame').then(
      (m) => m.CharliePatienceGame
    ),
  { ssr: false, loading: GameLoader }
)
const AllanCheeseReactionGame = dynamic(
  () =>
    import('@/components/games/smiling-friends/AllanCheeseReactionGame').then(
      (m) => m.AllanCheeseReactionGame
    ),
  { ssr: false, loading: GameLoader }
)
const GlepMemoryGame = dynamic(
  () => import('@/components/games/smiling-friends/GlepMemoryGame').then((m) => m.GlepMemoryGame),
  { ssr: false, loading: GameLoader }
)

const MAINS = [
  {
    id: 'mrfrog',
    name: 'Mr. Frog',
    titleEs: 'Celebridad Psicótica',
    titleEn: 'Unstable TV Star',
    url: '/characters/mrfrog.jpg',
    color: '#4ADE80',
    cost: 300,
    quote: 'Hola, soy el Sr. Rana. Este es mi programa. Me como el bicho.',
  },
  {
    id: 'mrboss',
    name: 'Mr. Boss',
    titleEs: 'CEO de Smiling Friends',
    titleEn: 'Smiling Friends CEO',
    url: '/characters/mrboss.jpg',
    color: '#FACC15',
    cost: 500,
    quote: '¡Solo son negocios, muchachos! ¡Todo está bien!',
  },
  {
    id: 'alan',
    name: 'Allan',
    titleEs: 'Amante del Queso',
    titleEn: 'Cheese Enthusiast',
    url: '/characters/alan.png',
    color: '#FB7185',
    cost: 700,
    quote: '¡Solo quería mi maldito queso!',
  },
  {
    id: 'pim',
    name: 'Pim',
    titleEs: 'Optimista Profesional',
    titleEn: 'Professional Optimist',
    url: '/characters/pim.png',
    color: '#F472B6',
    cost: 900,
    quote: '¡Me encantan los niños, Charlie! ¡Me encantan los niños!',
  },
  {
    id: 'charlie',
    name: 'Charlie',
    titleEs: 'Realista Gruñón',
    titleEn: 'Grumpy Realist',
    url: '/characters/charlie.jpg',
    color: '#FB923C',
    cost: 1100,
    quote: 'Pim, creo que este tipo es un caso perdido.',
  },
  {
    id: 'glep',
    name: 'Glep',
    titleEs: 'Pequeño Sabio',
    titleEn: 'Tiny Sage',
    url: '/characters/glep.gif',
    color: '#C084FC',
    cost: 1300,
    quote: 'Gibberish alien sounds *slurp*',
  },
] as const

type MainCharacter = (typeof MAINS)[number]
type SfGameId = 'math' | 'spam' | 'wait' | 'reaction' | 'memory'

interface SfProgressData {
  unlocked_mains?: string[]
  randoms_smiled?: number
  refund_claimed_smiling_friends?: boolean
  [key: string]: unknown
}

export function SmilingFriendsHub({
  lang,
  initialProgress,
  initialCoins = 0,
}: {
  lang: 'en' | 'es'
  initialProgress?: SfProgressData | null
  initialCoins?: number
  initialVersion?: number
}) {
  const isEs = lang === 'es'
  const coinSession = useCoinSession(initialCoins, 'sf')

  const [unlockedMains, setUnlockedMains] = useState<string[]>(
    Array.isArray(initialProgress?.unlocked_mains) ? initialProgress.unlocked_mains : []
  )
  const [selectedCharacter, setSelectedCharacter] = useState<MainCharacter>(MAINS[0])
  const [activeGame, setActiveGame] = useState<SfGameId>('math')
  const [unlockBusy, setUnlockBusy] = useState(false)
  const [refundNotice, setRefundNotice] = useState(false)

  const unlockedCount = unlockedMains.length
  const allUnlocked = unlockedCount >= 6

  const handleSelectGame = (next: SfGameId) => {
    if (next === activeGame) return
    void coinSession.flushNow()
    setActiveGame(next)
    gameAudio.sfPop(140)
  }

  const handleUnlockCharacter = async (char: MainCharacter) => {
    if (unlockBusy || unlockedMains.includes(char.id)) return
    if (coinSession.coins < char.cost) return

    setUnlockBusy(true)
    try {
      const spendRes = await coinSession.spendCoins(char.cost)
      if (!spendRes.success) return

      const updated = [...unlockedMains, char.id]
      setUnlockedMains(updated)
      setSelectedCharacter(char)
      gameAudio.sfFanfare()

      const fd = new FormData()
      fd.set('newlyUnlocked', char.id)
      fd.set('randomsSmiled', String(updated.length))
      await updateSmilingFriendsProgress(fd)

      if (updated.length >= 6) {
        await updateTheme('smiling_friends')
        const refundRes = await claimThemeRefund('smiling_friends')
        if (refundRes.success && typeof refundRes.coins === 'number') {
          coinSession.setSyncedCoins(refundRes.coins)
          setRefundNotice(true)
        }
      }
    } finally {
      setUnlockBusy(false)
    }
  }

  const gameTabs: Array<{
    id: SfGameId
    labelEs: string
    labelEn: string
    icon: typeof Calculator
  }> = [
    { id: 'math', labelEs: 'Cálculo Mr. Frog', labelEn: 'Mr. Frog Math', icon: Calculator },
    { id: 'spam', labelEs: 'Sonrisas Pim', labelEn: 'Pim Smiles', icon: Smile },
    { id: 'wait', labelEs: 'Paciencia Charlie', labelEn: 'Charlie Patience', icon: Hand },
    { id: 'reaction', labelEs: 'Queso Allan', labelEn: 'Allan Reflex', icon: Zap },
    { id: 'memory', labelEs: 'Memoria Glep', labelEn: 'Glep Memory', icon: Brain },
  ]

  const selectedUnlocked = unlockedMains.includes(selectedCharacter.id)

  return (
    <div className="space-y-6 select-none">
      {/* 1. Cartoon Studio Header Card */}
      <section className="surface-card p-5 sm:p-6 border-2 border-[#574214] bg-[#221B0D] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FACC15]/15 border border-[#FACC15]/40 text-[10px] font-mono font-extrabold uppercase tracking-widest text-[#FACC15]">
              <Sparkles className="w-3 h-3" />
              <span>Smiling Friends HQ · Arcade v2</span>
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#FFFBEB]">
              {isEs ? 'Smiling Friends Labs' : 'Smiling Friends Labs'}
            </h1>
            <p className="text-xs sm:text-sm text-[#D6C79C] max-w-xl">
              {isEs
                ? 'Juega los 5 mini-juegos reconstruidos, reúne Fandi Coins y desbloquea los 6 personajes ocultos para activar el tema global (+200 coins de bono).'
                : 'Play all 5 rebuilt arcade games, earn Fandi Coins, and unlock all 6 mystery characters to unlock the global theme (+200 coin bonus).'}
            </p>
          </div>

          {/* Coins & Sliding Cap Counter */}
          <div className="p-4 rounded-[16px] bg-[#151108] border-2 border-[#574214] flex items-center gap-3.5 shrink-0">
            <div className="w-11 h-11 rounded-[12px] bg-[#FACC15]/15 border border-[#FACC15]/40 flex items-center justify-center text-[#FACC15] shrink-0">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#D6C79C]">
                {isEs ? 'Tus Fandi Coins' : 'Your Fandi Coins'}
              </p>
              <p className="font-display text-2xl font-extrabold text-[#FACC15] tabular-nums leading-tight">
                <AnimatedNumber value={coinSession.coins} formatAsCurrency={false} />
              </p>
              <p
                className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                  coinSession.isCapped ? 'text-[#FB923C] font-bold' : 'text-[#D6C79C]/80'
                }`}
              >
                {coinSession.earnedThisMinute}/{MAX_COINS_PER_MINUTE}{' '}
                {isEs ? 'coins/min' : 'coins/min'}
                {coinSession.syncing ? ' · sync...' : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#D6C79C]">
              {isEs ? 'Colección de Personajes' : 'Character Collection'}
            </span>
            <span className="font-bold text-[#FACC15] tabular-nums">{unlockedCount}/6</span>
          </div>
          <div className="h-2.5 rounded-full bg-[#151108] border border-[#574214] overflow-hidden">
            <div
              className="h-full bg-[#FACC15] transition-all duration-300"
              style={{ width: `${(unlockedCount / 6) * 100}%` }}
            />
          </div>
        </div>

        {allUnlocked && (
          <div className="p-4 rounded-[14px] bg-[#4ADE80]/12 border-2 border-[#4ADE80]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#4ADE80] shrink-0" />
              <div>
                <p className="font-display font-extrabold text-sm text-[#FFFBEB]">
                  {isEs
                    ? '¡Tema Global Smiling Friends Desbloqueado!'
                    : 'Global Smiling Friends Theme Unlocked!'}
                </p>
                <p className="text-xs text-[#D6C79C]">
                  {refundNotice
                    ? isEs
                      ? 'Se acreditaron +200 Fandi Coins de reembolso.'
                      : '+200 Fandi Coins refund credited!'
                    : isEs
                      ? 'Aplícalo en cualquier momento desde tu Perfil o aquí mismo.'
                      : 'Apply it anytime from your Profile or right here.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => updateTheme('smiling_friends')}
              className="min-h-11 px-4 rounded-[12px] bg-[#FACC15] hover:bg-[#FDE047] text-[#151108] font-extrabold text-xs uppercase tracking-wider shrink-0 cursor-pointer border-2 border-[#151108]"
            >
              {isEs ? 'Aplicar Tema' : 'Apply Theme'}
            </button>
          </div>
        )}
      </section>

      {/* 2. Active Arcade Game Stage (Dynamic Lazy Chunks) */}
      <section className="space-y-3">
        <div
          role="tablist"
          aria-label={isEs ? 'Selector de mini-juegos' : 'Mini-game selector'}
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
                className={`min-h-12 px-3 rounded-[12px] border-2 font-display font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FACC15] text-[#151108] border-[#151108] shadow-[0_3px_0_#92400E]'
                    : 'bg-[#221B0D] text-[#D6C79C] border-[#574214] hover:text-[#FFFBEB] hover:border-[#FACC15]/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{isEs ? tab.labelEs : tab.labelEn}</span>
              </button>
            )
          })}
        </div>

        {activeGame === 'math' && (
          <MrFrogMathGame
            lang={lang}
            earnedThisMinute={coinSession.earnedThisMinute}
            onEarnCoins={coinSession.earnCoins}
            onRoundEnd={coinSession.flushNow}
          />
        )}
        {activeGame === 'spam' && (
          <PimSmileSpamGame
            lang={lang}
            earnedThisMinute={coinSession.earnedThisMinute}
            onEarnCoins={coinSession.earnCoins}
            onRoundEnd={coinSession.flushNow}
          />
        )}
        {activeGame === 'wait' && (
          <CharliePatienceGame
            lang={lang}
            earnedThisMinute={coinSession.earnedThisMinute}
            onEarnCoins={coinSession.earnCoins}
            onRoundEnd={coinSession.flushNow}
          />
        )}
        {activeGame === 'reaction' && (
          <AllanCheeseReactionGame
            lang={lang}
            earnedThisMinute={coinSession.earnedThisMinute}
            onEarnCoins={coinSession.earnCoins}
            onRoundEnd={coinSession.flushNow}
          />
        )}
        {activeGame === 'memory' && (
          <GlepMemoryGame
            lang={lang}
            earnedThisMinute={coinSession.earnedThisMinute}
            onEarnCoins={coinSession.earnCoins}
            onRoundEnd={coinSession.flushNow}
          />
        )}
      </section>

      {/* 3. Mystery Character Collection Vault (Hidden Until Unlocked) */}
      <section className="space-y-3">
        <h2 className="font-display text-sm sm:text-base font-extrabold uppercase tracking-wider text-[#FFFBEB] flex items-center gap-2">
          <Award className="w-4 h-4 text-[#FACC15]" />
          <span>
            {isEs ? 'Bóveda de Personajes' : 'Character Vault'} ({unlockedCount}/6)
          </span>
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {MAINS.map((char, idx) => {
            const isUnlocked = unlockedMains.includes(char.id)
            const isSelected = selectedCharacter.id === char.id
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => {
                  setSelectedCharacter(char)
                  gameAudio.sfPop(isUnlocked ? 200 : 40)
                }}
                className={`p-3 rounded-[16px] border-2 text-center flex flex-col items-center gap-2 transition-transform active:scale-95 cursor-pointer ${
                  isSelected
                    ? 'bg-[#2F2511] border-[#FACC15]'
                    : 'bg-[#221B0D] border-[#574214] hover:border-[#FACC15]/50'
                }`}
              >
                <div className="w-14 h-14 rounded-[12px] overflow-hidden border border-[#574214] bg-[#151108] flex items-center justify-center relative">
                  {isUnlocked ? (
                    <img
                      src={char.url}
                      alt={char.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Lock className="w-5 h-5 text-[#D6C79C]/60" />
                  )}
                </div>
                <div className="min-w-0 w-full">
                  <p className="text-xs font-display font-extrabold text-[#FFFBEB] truncate">
                    {isUnlocked ? char.name : `${isEs ? 'Misterio' : 'Mystery'} #${idx + 1}`}
                  </p>
                  <p
                    className={`text-[11px] font-mono font-bold tabular-nums ${
                      isUnlocked ? 'text-[#4ADE80]' : 'text-[#FACC15]'
                    }`}
                  >
                    {isUnlocked ? (isEs ? 'Desbloqueado' : 'Unlocked') : `${char.cost} Coins`}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        {/* Selected Character Inspector Card */}
        <div className="surface-card p-4 sm:p-5 border-2 border-[#574214] bg-[#221B0D] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-[14px] overflow-hidden border-2 border-[#574214] bg-[#151108] flex items-center justify-center shrink-0">
              {selectedUnlocked ? (
                <img
                  src={selectedCharacter.url}
                  alt={selectedCharacter.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Lock className="w-6 h-6 text-[#D6C79C]/60" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display font-extrabold text-base text-[#FFFBEB]">
                  {selectedUnlocked
                    ? selectedCharacter.name
                    : `${isEs ? 'Personaje Oculto' : 'Hidden Character'} #${MAINS.findIndex((m) => m.id === selectedCharacter.id) + 1}`}
                </h3>
                {selectedUnlocked && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#4ADE80]/15 text-[#4ADE80]">
                    {isEs ? selectedCharacter.titleEs : selectedCharacter.titleEn}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#D6C79C]">
                {selectedUnlocked
                  ? `“${selectedCharacter.quote}”`
                  : isEs
                    ? `Desbloquea este personaje por ${selectedCharacter.cost} Fandi Coins para revelar su identidad.`
                    : `Unlock this character for ${selectedCharacter.cost} Fandi Coins to reveal their identity.`}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {!selectedUnlocked ? (
              <button
                type="button"
                disabled={unlockBusy || coinSession.coins < selectedCharacter.cost}
                onClick={() => handleUnlockCharacter(selectedCharacter)}
                className="w-full sm:w-auto min-h-12 px-5 rounded-[12px] bg-[#FACC15] hover:bg-[#FDE047] disabled:bg-[#2F2511] disabled:text-[#D6C79C]/50 text-[#151108] font-extrabold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed border-2 border-[#151108]"
              >
                <Unlock className="w-4 h-4" />
                <span>
                  {isEs ? 'Desbloquear' : 'Unlock'} ({selectedCharacter.cost})
                </span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] bg-[#4ADE80]/15 text-[#4ADE80] text-xs font-mono font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{isEs ? 'En tu colección' : 'Collected'}</span>
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
