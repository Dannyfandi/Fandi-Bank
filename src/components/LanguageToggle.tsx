'use client'

import type { Locale } from '@/lib/i18n'

function applyLocaleCookie(lang: Locale) {
  document.cookie = `NEXT_LOCALE=${lang}; path=/; max-age=31536000; SameSite=Lax`
  window.location.reload()
}

export function LanguageToggle({ currentLang = 'es' }: { currentLang?: Locale }) {
  const switchLanguage = (lang: Locale) => {
    if (lang === currentLang) return
    applyLocaleCookie(lang)
  }

  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex items-center p-0.5 rounded-[10px] bg-[var(--bg-input)] border border-[var(--border-default)]"
    >
      {(['es', 'en'] as Locale[]).map((code) => {
        const active = currentLang === code
        return (
          <button
            key={code}
            type="button"
            onClick={() => switchLanguage(code)}
            aria-pressed={active}
            className={`px-2.5 min-h-8 rounded-[8px] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              active
                ? 'bg-[var(--accent)] text-[var(--fg-on-accent)]'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg-primary)]'
            }`}
          >
            {code}
          </button>
        )
      })}
    </div>
  )
}
