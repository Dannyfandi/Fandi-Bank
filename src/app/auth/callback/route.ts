import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/utils/supabase/server'

function getSafeNextPath(raw: string | null, fallback: string): string {
  if (!raw) return fallback
  if (raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\')) {
    return raw
  }
  return fallback
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const forwardedHost = request.headers.get('x-forwarded-host')
  const isLocalEnv = process.env.NODE_ENV === 'development'
  const baseOrigin =
    !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : origin

  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type') as EmailOtpType | null
  const isRecovery = type === 'recovery'
  const nextPath = getSafeNextPath(
    searchParams.get('next'),
    isRecovery ? '/auth/reset-password' : '/dashboard'
  )

  const supabase = await createClient()

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      type,
      token_hash: tokenHash,
    })
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, baseOrigin))
    }
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, baseOrigin))
    }
  }

  const errorDestination =
    isRecovery || nextPath === '/auth/reset-password'
      ? '/auth/reset-password?error=expired'
      : '/auth?error=Invalid%20or%20expired%20link'

  return NextResponse.redirect(new URL(errorDestination, baseOrigin))
}
