'use client'

import { useEffect } from 'react'

/**
 * Intercepts Supabase implicit password-recovery hash tokens (such as links
 * sent from the Supabase Dashboard that redirect to the Site URL root) and
 * routes the user straight to /auth/reset-password with the hash intact.
 */
export function AuthRecoveryListener() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.location.pathname === '/auth/reset-password') return

    const rawHash = window.location.hash
    if (!rawHash || rawHash.length <= 1) return

    const params = new URLSearchParams(rawHash.slice(1))
    const type = params.get('type')
    const error = params.get('error')
    const errorCode = params.get('error_code')
    const errorDesc = params.get('error_description')?.toLowerCase() ?? ''

    const isRecoveryHash = type === 'recovery'
    const isExpiredRecoveryHash =
      Boolean(error) &&
      (errorCode === 'otp_expired' ||
        errorDesc.includes('expired') ||
        errorDesc.includes('invalid'))

    if (isRecoveryHash || isExpiredRecoveryHash) {
      window.location.replace(`/auth/reset-password${rawHash}`)
    }
  }, [])

  return null
}
