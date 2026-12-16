import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Smile, Shield } from 'lucide-react'
import { getAuthUser, getCurrentProfile, getLocale } from '@/lib/auth-server'
import { SmilingFriendsHub } from '@/components/smiling-friends/SmilingFriendsHub'

export default async function SmilingFriendsPage() {
  const user = await getAuthUser()
  if (!user) redirect('/auth')

  const [profile, lang] = await Promise.all([getCurrentProfile(), getLocale()])
  const isEs = lang === 'es'

  return (
    <div className="min-h-screen bg-[#151108] text-[var(--fg-primary)] relative overflow-x-hidden pb-16">
      {/* Crisp artwork backdrop with dark scrim (zero heavy full-viewport blur filter) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none bg-cover bg-center opacity-20"
        style={{ backgroundImage: 'url(/sf_bg.jpg)' }}
      />
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none bg-gradient-to-b from-[#151108]/85 via-[#151108]/92 to-[#151108]"
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-6 relative z-10 safe-area-top">
        <header className="surface-card px-4 py-3 flex items-center justify-between gap-3 border-[#574316]">
          <Link
            href="/games"
            className="min-h-10 px-2.5 -ml-1.5 rounded-[10px] inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#fde047] hover:bg-white/5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isEs ? 'Volver a Juegos' : 'Back to Games'}</span>
          </Link>

          <div className="flex items-center gap-2">
            {profile?.role === 'admin' && (
              <Link
                href="/admin/inbox"
                className="hidden sm:inline-flex min-h-9 px-3 rounded-[10px] bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#efe2ba] items-center gap-1.5 transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>
            )}
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#facc15]/15 border border-[#facc15]/35 text-xs font-bold text-[#fde047]">
              <Smile className="w-3.5 h-3.5" />
              <span>Smiling Friends Labs</span>
            </span>
          </div>
        </header>

        <SmilingFriendsHub
          lang={lang}
          initialProgress={profile?.sf_progress}
          initialCoins={profile?.fandi_coins || 0}
          initialVersion={profile?.coin_sync_version || 0}
        />
      </div>
    </div>
  )
}
