import { redirect } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
import { UserPageShell } from '@/components/shell/UserPageShell'
import { getLocale, getUserShellContext } from '@/lib/auth-server'
import { getDictionary } from '@/lib/i18n'

export default async function FAQPage() {
  const [ctx, lang] = await Promise.all([getUserShellContext(), getLocale()])
  if (!ctx) redirect('/auth')

  const t = getDictionary(lang)

  return (
    <UserPageShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg-primary)]">
            {t.faq.title}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">{t.faq.subtitle}</p>
        </div>

        <div className="surface-card divide-y divide-[var(--border-default)] overflow-hidden">
          {t.faq.items.map((item, idx) => (
            <details key={idx} open={idx === 0} className="group">
              <summary className="cursor-pointer list-none px-5 py-4 flex items-center justify-between gap-4 hover:bg-[var(--bg-elevated)] transition-colors select-none">
                <h2 className="font-display font-bold text-sm sm:text-base text-[var(--fg-primary)]">
                  {item.q}
                </h2>
                <ChevronDown className="w-4 h-4 text-[var(--fg-muted)] shrink-0 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="px-5 pb-4 text-sm text-[var(--fg-secondary)] leading-relaxed max-w-[68ch]">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </UserPageShell>
  )
}
