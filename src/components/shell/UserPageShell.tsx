import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { getLocale, getThemeLogo, getUserShellContext } from '@/lib/auth-server'
import { UserShell } from './UserShell'

export async function UserPageShell({ children }: { children: ReactNode }) {
  const [ctx, lang] = await Promise.all([getUserShellContext(), getLocale()])

  if (!ctx) {
    redirect('/auth')
  }

  return (
    <UserShell
      lang={lang}
      theme={ctx.theme}
      logoSrc={getThemeLogo(ctx.theme)}
      username={ctx.profile?.username || ctx.user.email?.split('@')[0] || 'Usuario'}
      email={ctx.profile?.email || ctx.user.email || ''}
      avatarUrl={ctx.profile?.avatar_url || null}
      role={ctx.profile?.role || 'user'}
      score={ctx.score}
      pendingEventCount={ctx.pendingEventCount}
      unlockedThemes={ctx.unlockedThemes}
      friends={ctx.acceptedFriends}
    >
      {children}
    </UserShell>
  )
}
