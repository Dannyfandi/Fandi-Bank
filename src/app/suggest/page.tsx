import { redirect } from 'next/navigation'
import { SuggestForm } from '@/components/SuggestForm'
import { UserPageShell } from '@/components/shell/UserPageShell'
import { getLocale, getUserShellContext } from '@/lib/auth-server'
import { getDictionary } from '@/lib/i18n'

export default async function SuggestPage() {
  const [ctx, lang] = await Promise.all([getUserShellContext(), getLocale()])
  if (!ctx) redirect('/auth')

  const t = getDictionary(lang)

  return (
    <UserPageShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg-primary)]">
            {t.suggest.title}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">{t.suggest.subtitle}</p>
        </div>

        <div className="surface-card p-5 sm:p-6">
          <SuggestForm lang={lang} />
        </div>
      </div>
    </UserPageShell>
  )
}
