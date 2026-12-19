'use client'

import { login, signup, requestPasswordReset } from './actions'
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

type AuthMode = 'login' | 'signup' | 'forgot'

function AuthForm({
  lang,
  error,
  message,
  created,
  initialMode,
}: {
  lang: Locale
  error: string | null
  message: string | null
  created: string | null
  initialMode: AuthMode
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [localSuccess, setLocalSuccess] = useState<string | null>(null)

  const t = getDictionary(lang)

  useEffect(() => {
    if (error || message) {
      const timer = setTimeout(() => {
        window.history.replaceState(null, '', '/auth')
      }, 8000)
      return () => clearTimeout(timer)
    }
  }, [error, message])

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode)
    setLocalError(null)
    setLocalSuccess(null)
    if (error || message) {
      window.history.replaceState(null, '', '/auth')
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLocalError(null)
    setLocalSuccess(null)
    setLoading(true)

    if (mode === 'forgot') {
      try {
        const res = await requestPasswordReset(email)
        if (res.ok) {
          setLocalSuccess(t.auth.resetEmailSent)
        } else if (res.errorCode === 'INVALID_EMAIL') {
          setLocalError(t.auth.invalidEmail)
        } else if (res.errorCode === 'RATE_LIMITED') {
          setLocalError(t.auth.rateLimited)
        } else {
          setLocalError(res.errorMessage || t.auth.invalidEmail)
        }
      } catch {
        setLocalError(t.auth.rateLimited)
      } finally {
        setLoading(false)
      }
      return
    }

    const formData = new FormData(e.currentTarget)
    try {
      if (mode === 'login') await login(formData)
      else await signup(formData)
    } catch {
      // Server action redirect
    }
    setTimeout(() => setLoading(false), 4000)
  }

  const displayError = mode === 'forgot' ? localError : localError || error
  const displayMessage =
    mode === 'forgot'
      ? localSuccess
      : localSuccess || (created === '1' ? t.auth.created : message)

  const heading =
    mode === 'forgot'
      ? t.auth.forgotTitle
      : mode === 'login'
        ? t.auth.welcome
        : t.auth.join

  const subtitle =
    mode === 'forgot'
      ? t.auth.forgotDesc
      : mode === 'login'
        ? t.auth.descLogin
        : t.auth.descJoin

  const submitLabel = loading
    ? mode === 'forgot'
      ? t.auth.sendingResetLink
      : t.auth.processing
    : mode === 'forgot'
      ? t.auth.sendResetLink
      : mode === 'login'
        ? t.auth.signIn
        : t.auth.signUp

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
              {heading}
            </h1>
            <p className="text-sm text-[var(--fg-muted)]">{subtitle}</p>
          </div>
        </div>

        {/* Inline Alerts */}
        {displayError && (
          <div
            role="alert"
            className="p-3.5 rounded-[12px] bg-[var(--status-danger-bg)] border border-[var(--status-danger)] flex items-center gap-2.5 text-sm font-semibold text-[var(--status-danger)]"
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{displayError}</span>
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
            {mode === 'signup' && (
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
                    required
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
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder={t.auth.emailPlaceholder}
                  className="input-field pl-10 pr-3.5 py-3 text-sm"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="auth-password"
                    className="text-xs font-semibold text-[var(--fg-secondary)] block"
                  >
                    {t.auth.password}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold text-[var(--accent-bright)] hover:underline py-1 -my-1 cursor-pointer"
                    >
                      {t.auth.forgotPassword}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-password"
                    name="password"
                    type="password"
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    placeholder="••••••••"
                    className="input-field pl-10 pr-3.5 py-3 text-sm"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-12 px-4 btn-primary text-sm flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitLabel}</span>
            </button>
          </form>

          <div className="pt-2 border-t border-[var(--border-default)] text-center">
            {mode === 'forgot' ? (
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="min-h-10 px-3 text-xs font-semibold text-[var(--accent-bright)] hover:underline cursor-pointer"
              >
                {t.auth.backToLogin}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                className="min-h-10 px-3 text-xs font-semibold text-[var(--accent-bright)] hover:underline cursor-pointer"
              >
                {mode === 'login' ? t.auth.switchToUp : t.auth.switchToIn}
              </button>
            )}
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
  const initialMode: AuthMode = searchParams.get('mode') === 'forgot' ? 'forgot' : 'login'

  return (
    <AuthForm
      key={`${created ?? 'default'}-${initialMode}`}
      lang={lang}
      error={error}
      message={message}
      created={created}
      initialMode={initialMode}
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
