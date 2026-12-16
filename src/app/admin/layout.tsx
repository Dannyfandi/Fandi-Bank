import type { ReactNode } from 'react'
import { getAdminShellContext } from '@/lib/admin-server'
import { AdminShell } from '@/components/shell/AdminShell'

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const ctx = await getAdminShellContext()

  return (
    <AdminShell
      lang={ctx.lang}
      theme={ctx.theme}
      logoSrc={ctx.logoSrc}
      username={ctx.profile.username || ctx.profile.email || 'Admin'}
      email={ctx.profile.email || ''}
      avatarUrl={ctx.profile.avatar_url || null}
      pendingCount={ctx.pendingCount}
      unlockedThemes={ctx.unlockedThemes}
      users={ctx.users}
    >
      {children}
    </AdminShell>
  )
}
