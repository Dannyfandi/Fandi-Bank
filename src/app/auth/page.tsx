'use client'

import { login, signup } from './actions'
import { useState, useEffect, Suspense, useSyncExternalStore } from 'react'
import { useSearchParams } from 'next/navigation'
import { ShieldAlert, Mail, Lock, CheckCircle2, User, Loader2 } from 'lucide-react'
import Image from 'next/image'
import { getDictionary, type Locale } from '@/lib/i18n'
import { LanguageToggle } from '@/components/LanguageToggle'

const subscribeNoop = () => () => {}
function getClientLocale(): Locale {
  if (typeof document === 'undefined') return 'es'
  const match = document.cookie.match(/(^| )NEXT_LOCALE=([^;]+)/)
  return match && match[2] === 'en' ? 'en' : 'es'
}

function AuthForm({
  lang,
  error,
  message,
  created,
}: {
  lang: Locale
  error: string | null
  message: string | null
  created: string | null
}) {
  const [isLogin, setIsLogin] = useState(true)
  const [loading, setLoading] = useState(false)

  const t = getDictionary(lang)

  useEffect(() => {
    if (error || message) {
      const timer = setTimeout(() => {
        window.history.replaceState(null, '', '/auth')
      }, 8000)
      return () => clearTimeout(timer)
    }
  }, [error, message])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    try {
      if (isLogin) await login(formData)
      else await signup(formData)
    } catch {
      // Server action redirect
    }
    setTimeout(() => setLoading(false), 4000)
  }

  const displayMessage = created === '1' ? t.auth.created : message

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 py-6 safe-area-top safe-area-bottom">
      <div className="w-full max-w-md mx-auto flex justify-end">
        <LanguageToggle currentLang={lang} />
      </div>

      <div className="w-full max-w-md mx-auto my-auto py-6 space-y-6">
        {/* Brand Identity */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-20 h-20 relative rounded-full overflow-hidden border border-[var(--border-strong)]">
            <Image src="/logo.png" alt="Fandi Bank" fill className="object-cover" priority />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg-primary)]">
              {isLogin ? t.auth.welcome : t.auth.join}
            </h1>
            <p className="text-sm text-[var(--fg-muted)]">
              {isLogin ? t.auth.descLogin : t.auth.descJoin}
            </p>
          </div>
        </div>

        {/* Inline Alerts */}
        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-[12px] bg-[var(--status-danger-bg)] border border-[var(--status-danger)] flex items-center gap-2.5 text-sm font-semibold text-[var(--status-danger)]"
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {displayMessage && (
          <div
            role="status"
            className="p-3.5 rounded-[12px] bg-[var(--status-success-bg)] border border-[var(--status-success)] flex items-center gap-2.5 text-sm font-semibold text-[var(--status-success)]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{displayMessage}</span>
          </div>
        )}

        {/* Auth Card */}
        <div className="surface-elevated p-6 sm:p-7 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-username"
                  className="text-xs font-semibold text-[var(--fg-secondary)] block"
                >
                  {t.auth.username}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-username"
                    name="username"
                    type="text"
                    required={!isLogin}
                    autoComplete="username"
                    placeholder={t.auth.usernamePlaceholder}
                    className="input-field pl-10 pr-3.5 py-3 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="text-xs font-semibold text-[var(--fg-secondary)] block"
              >
                {t.auth.email}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder={t.auth.emailPlaceholder}
                  className="input-field pl-10 pr-3.5 py-3 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="auth-password"
                className="text-xs font-semibold text-[var(--fg-secondary)] block"
              >
                {t.auth.password}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  required
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  className="input-field pl-10 pr-3.5 py-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-12 px-4 btn-primary text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? t.auth.processing : isLogin ? t.auth.signIn : t.auth.signUp}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-[var(--border-default)] text-center">
            <button
              type="button"
              onClick={() => setIsLogin((prev) => !prev)}
              className="min-h-10 px-3 text-xs font-semibold text-[var(--accent-bright)] hover:underline cursor-pointer"
            >
              {isLogin ? t.auth.switchToUp : t.auth.switchToIn}
            </button>
          </div>
        </div>
      </div>

      <p className="text-center font-mono text-[11px] text-[var(--fg-muted)]">
        © 2026 {t.common.appName} · &ldquo;{t.common.tagline}&rdquo;
      </p>
    </div>
  )
}

function AuthContent() {
  const lang = useSyncExternalStore<Locale>(subscribeNoop, getClientLocale, () => 'es')
  const searchParams = useSearchParams()
  const error = searchParams.get('error')
  const message = searchParams.get('message')
  const created = searchParams.get('created')

  return (
    <AuthForm
      key={created ?? 'default'}
      lang={lang}
      error={error}
      message={message}
      created={created}
    />
  )
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <AuthContent />
    </Suspense>
  )
}
