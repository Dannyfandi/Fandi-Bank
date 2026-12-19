'use client'

import { useState, useEffect, useRef, Suspense, useSyncExternalStore } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Lock,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { getDictionary, type Locale } from '@/lib/i18n'
import { LanguageToggle } from '@/components/LanguageToggle'

const subscribeNoop = () => () => {}
function getClientLocale(): Locale {
  if (typeof document === 'undefined') return 'es'
  const match = document.cookie.match(/(^| )NEXT_LOCALE=([^;]+)/)
  return match && match[2] === 'en' ? 'en' : 'es'
}

type RecoveryStatus = 'verifying' | 'ready' | 'success' | 'invalid'

function ResetPasswordContent() {
  const lang = useSyncExternalStore<Locale>(subscribeNoop, getClientLocale, () => 'es')
  const t = getDictionary(lang)
  const redirectTimerRef = useRef<number | null>(null)

  const [status, setStatus] = useState<RecoveryStatus>('verifying')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    // Read URL fragments and query params before creating the Supabase client
    // so tokens are captured even if auto-detection clears the hash.
    const rawHash = window.location.hash
    const hashParams = rawHash.length > 1 ? new URLSearchParams(rawHash.slice(1)) : null
    const queryParams = new URLSearchParams(window.location.search)

    const hashError = hashParams?.get('error')
    const queryError = queryParams.get('error')
    const accessToken = hashParams?.get('access_token')
    const refreshToken = hashParams?.get('refresh_token')
    const code = queryParams.get('code')
    const tokenHash = queryParams.get('token_hash')
    const otpType = queryParams.get('type')

    const supabase = createClient()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return
      if ((event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') && session) {
        setStatus((prev) => (prev === 'success' ? prev : 'ready'))
      }
    })

    async function verifyRecovery() {
      await Promise.resolve()
      if (cancelled) return

      if (hashError || queryError) {
        window.history.replaceState(null, '', '/auth/reset-password')
        if (!cancelled) setStatus('invalid')
        return
      }

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        window.history.replaceState(null, '', '/auth/reset-password')
        if (!cancelled) setStatus(error ? 'invalid' : 'ready')
        return
      }

      if (tokenHash && otpType === 'recovery') {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: 'recovery',
        })
        window.history.replaceState(null, '', '/auth/reset-password')
        if (!cancelled) setStatus(error ? 'invalid' : 'ready')
        return
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        window.history.replaceState(null, '', '/auth/reset-password')
        if (!cancelled) setStatus(error ? 'invalid' : 'ready')
        return
      }

      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!cancelled) {
        setStatus(user ? 'ready' : 'invalid')
      }
    }

    void verifyRecovery()

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErrorMsg(null)

    if (password.length < 6) {
      setErrorMsg(t.auth.passwordTooShort)
      return
    }

    if (password !== confirmPassword) {
      setErrorMsg(t.auth.passwordMismatch)
      return
    }

    setSubmitting(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password })

      if (error) {
        const lower = error.message.toLowerCase()
        if (lower.includes('different from the old password')) {
          setErrorMsg(t.auth.passwordSameAsOld)
        } else if (lower.includes('at least') && lower.includes('character')) {
          setErrorMsg(t.auth.passwordTooShort)
        } else {
          setErrorMsg(error.message)
        }
        setSubmitting(false)
        return
      }

      setStatus('success')
      setSubmitting(false)
      redirectTimerRef.current = window.setTimeout(() => {
        window.location.assign('/')
      }, 1500)
    } catch {
      setErrorMsg(t.auth.invalidLinkDesc)
      setSubmitting(false)
    }
  }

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
              {status === 'success'
                ? t.auth.passwordUpdatedTitle
                : status === 'invalid'
                  ? t.auth.invalidLinkTitle
                  : t.auth.resetTitle}
            </h1>
            <p className="text-sm text-[var(--fg-muted)]">
              {status === 'success'
                ? t.auth.passwordUpdatedDesc
                : status === 'invalid'
                  ? t.auth.invalidLinkDesc
                  : t.auth.resetDesc}
            </p>
          </div>
        </div>

        {/* Inline Error Alert */}
        {errorMsg && status === 'ready' && (
          <div
            role="alert"
            className="p-3.5 rounded-[12px] bg-[var(--status-danger-bg)] border border-[var(--status-danger)] flex items-center gap-2.5 text-sm font-semibold text-[var(--status-danger)]"
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Main Card */}
        <div className="surface-elevated p-6 sm:p-7 space-y-5">
          {status === 'verifying' && (
            <div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-7 h-7 text-[var(--accent-bright)] animate-spin" />
              <p className="text-sm font-medium text-[var(--fg-secondary)]">
                {t.auth.verifyingLink}
              </p>
            </div>
          )}

          {status === 'ready' && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="reset-password"
                  className="text-xs font-semibold text-[var(--fg-secondary)] block"
                >
                  {t.auth.newPassword}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reset-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pl-10 pr-11 py-3 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[var(--fg-muted)] hover:text-[var(--fg-primary)] transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-[var(--fg-muted)]">{t.auth.passwordHint}</p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="reset-password-confirm"
                  className="text-xs font-semibold text-[var(--fg-secondary)] block"
                >
                  {t.auth.confirmPassword}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--fg-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reset-password-confirm"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="input-field pl-10 pr-3.5 py-3 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-12 px-4 btn-primary text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? t.auth.savingPassword : t.auth.saveNewPassword}</span>
              </button>
            </form>
          )}

          {status === 'success' && (
            <div className="py-3 flex flex-col items-center text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[var(--status-success-bg)] border border-[var(--status-success)] flex items-center justify-center text-[var(--status-success)]">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <Link
                href="/"
                className="w-full min-h-12 px-4 btn-primary text-sm flex items-center justify-center gap-2"
              >
                <span>{t.auth.goToDashboard}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          {status === 'invalid' && (
            <div className="space-y-4">
              <div
                role="alert"
                className="p-3.5 rounded-[12px] bg-[var(--status-danger-bg)] border border-[var(--status-danger)] flex items-center gap-2.5 text-sm font-semibold text-[var(--status-danger)]"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{t.auth.invalidLinkDesc}</span>
              </div>

              <Link
                href="/auth?mode=forgot"
                className="w-full min-h-12 px-4 btn-primary text-sm flex items-center justify-center gap-2"
              >
                <span>{t.auth.requestNewLink}</span>
              </Link>

              <div className="pt-2 border-t border-[var(--border-default)] text-center">
                <Link
                  href="/auth"
                  className="inline-flex items-center justify-center min-h-10 px-3 text-xs font-semibold text-[var(--accent-bright)] hover:underline"
                >
                  {t.auth.backToLogin}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="text-center font-mono text-[11px] text-[var(--fg-muted)]">
        © 2026 {t.common.appName} · &ldquo;{t.common.tagline}&rdquo;
      </p>
    </div>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <ResetPasswordContent />
    </Suspense>
  )
}
