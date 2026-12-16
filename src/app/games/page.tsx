import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  Coins,
  Smile,
  Zap,
  ArrowRight,
  CheckCircle2,
  Lock,
  Gauge,
  Award,
} from 'lucide-react'
import { getLocale, getUserShellContext } from '@/lib/auth-server'
import { getDictionary } from '@/lib/i18n'
import { UserPageShell } from '@/components/shell/UserPageShell'

export default async function GamesHubPage() {
  const [ctx, lang] = await Promise.all([getUserShellContext(), getLocale()])
  if (!ctx) redirect('/auth')

  const t = getDictionary(lang)
  const progress = ctx.profile?.sf_progress || {}
  const sfUnlocked = Array.isArray(progress.unlocked_mains) ? progress.unlocked_mains.length : 0
  const swUnlocked = Array.isArray(progress.sw_unlocked_characters)
    ? progress.sw_unlocked_characters.length
    : 0
  const coins = Number(ctx.profile?.fandi_coins || 0)

  const worlds = [
    {
      id: 'smiling_friends',
      href: '/games/smiling-friends',
      name: t.games.sfName,
      desc: t.games.sfDesc,
      count: Math.min(6, sfUnlocked),
      themeReady: ctx.unlockedThemes.smilingFriends,
      icon: Smile,
      accentHex: '#FACC15',
      bgImage: '/sf_bg.jpg',
    },
    {
      id: 'star_wars',
      href: '/games/star-wars',
      name: t.games.swName,
      desc: t.games.swDesc,
      count: Math.min(6, swUnlocked),
      themeReady: ctx.unlockedThemes.starWars,
      icon: Zap,
      accentHex: '#22D3EE',
      bgImage: '/sw_bg.jpg',
    },
  ]

  return (
    <UserPageShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg-primary)]">
              {t.games.title}
            </h1>
            <p className="text-sm text-[var(--fg-muted)] max-w-xl">{t.games.subtitle}</p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-default)] text-xs font-semibold text-[var(--fg-secondary)]">
              <Gauge className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
              {t.games.rateCapLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-bright)] tabular-nums">
              <Coins className="w-3.5 h-3.5" />
              {coins.toLocaleString('es-CO')}
            </span>
          </div>
        </div>

        {/* Playable Worlds Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {worlds.map((world) => {
            const Icon = world.icon
            const pct = Math.round((world.count / 6) * 100)
            return (
              <Link
                key={world.id}
                href={world.href}
                className="group surface-elevated overflow-hidden flex flex-col justify-between hover:border-[var(--border-accent)] transition-colors sf-interactive"
              >
                {/* Artwork Header Band */}
                <div className="relative h-36 w-full overflow-hidden bg-[var(--bg-input)] border-b border-[var(--border-default)]">
                  <img
                    src={world.bgImage}
                    alt={world.name}
                    className="w-full h-full object-cover opacity-50 group-hover:opacity-65 transition-opacity"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.82) 100%)',
                    }}
                  />
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 text-[#0B0911]"
                        style={{ backgroundColor: world.accentHex }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <h2 className="font-display text-lg font-extrabold text-white truncate">
                        {world.name}
                      </h2>
                    </div>
                  </div>
                </div>

                {/* Details + Progress */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">
                    {world.desc}
                  </p>

                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-[var(--fg-muted)] tabular-nums">
                          {world.count}/6 {t.games.unlockedCount}
                        </span>
                        <span
                          className="inline-flex items-center gap-1"
                          style={{
                            color: world.themeReady ? 'var(--status-success)' : 'var(--fg-muted)',
                          }}
                        >
                          {world.themeReady ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {t.games.themeUnlocked}
                            </>
                          ) : (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              {t.games.themeLocked}
                            </>
                          )}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[var(--bg-input)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: world.accentHex }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)]">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-muted)]">
                        <Award className="w-3.5 h-3.5 text-[var(--status-warning)]" />
                        {t.games.refundBonus}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-bright)]">
                        {t.games.enterWorld}
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </div>
    </UserPageShell>
  )
}
