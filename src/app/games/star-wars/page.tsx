import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Zap, Shield } from 'lucide-react'
import { getAuthUser, getCurrentProfile, getLocale } from '@/lib/auth-server'
import { StarWarsArena } from '@/components/star-wars/StarWarsArena'

export default async function StarWarsGamePage() {
  const user = await getAuthUser()
  if (!user) redirect('/auth')

  const [profile, lang] = await Promise.all([getCurrentProfile(), getLocale()])
  const isEs = lang === 'es'
  const unlockedChars = Array.isArray(profile?.sf_progress?.sw_unlocked_characters)
    ? profile.sf_progress.sw_unlocked_characters
    : []

  return (
    <div className="min-h-screen bg-[#050811] text-[var(--fg-primary)] relative overflow-x-hidden pb-16">
      {/* Death Star cinematic backdrop + deep tactical scrim */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none bg-cover bg-center opacity-25"
        style={{ backgroundImage: 'url(/sw_bg.jpg)' }}
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none bg-gradient-to-b from-[#050811]/82 via-[#050811]/90 to-[#050811]"
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-6 relative z-10 safe-area-top">
        <header className="surface-card px-4 py-3 flex items-center justify-between gap-3 border-[#1c3a5e]">
          <Link
            href="/games"
            className="min-h-10 px-2.5 -ml-1.5 rounded-[10px] inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#67e8f9] hover:bg-white/5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isEs ? 'Volver a Juegos' : 'Back to Games'}</span>
          </Link>

          <div className="flex items-center gap-2">
            {profile?.role === 'admin' && (
              <Link
                href="/admin/inbox"
                className="hidden sm:inline-flex min-h-9 px-3 rounded-[10px] bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#bfd7ed] items-center gap-1.5 transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>
            )}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#22d3ee]/15 border border-[#22d3ee]/35 text-xs font-bold text-[#67e8f9]">
              <Zap className="w-3.5 h-3.5" />
              <span>Star Wars: Galactic Arena</span>
            </span>
          </div>
        </header>

        <StarWarsArena
          lang={lang}
          initialCoins={profile?.fandi_coins || 0}
          initialVersion={profile?.coin_sync_version || 0}
          initialUnlocked={unlockedChars}
          isAdmin={false}
        />
      </div>
    </div>
  )
}
