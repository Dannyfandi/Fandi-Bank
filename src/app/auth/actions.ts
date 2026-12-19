'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { createClient as createSupabaseClient } from '@supabase/supabase-js'

import { createClient } from '@/utils/supabase/server'

function resolveOrigin(host: string | null, proto: string | null): string {
  const envSite = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (envSite && /^https?:\/\//i.test(envSite)) {
    return envSite.replace(/\/+$/, '')
  }
  if (host) {
    const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1')
    const scheme = proto || (isLocal ? 'http' : 'https')
    return `${scheme}://${host}`.replace(/\/+$/, '')
  }
  return 'https://fandi-bank.vercel.app'
}

export async function login(formData: FormData) {
  const supabase = await createClient()

  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  const { error } = await supabase.auth.signInWithPassword(data)

  if (error) {
    return redirect(`/auth?error=${encodeURIComponent(error.message)}`)
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const username = (formData.get('username') as string) || ''

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username: username,
      },
    },
  })

  if (error) {
    return redirect(`/auth?error=${encodeURIComponent(error.message)}`)
  }

  redirect('/auth?message=Account%20created!&created=1')
}

export async function requestPasswordReset(
  emailRaw: string
): Promise<{ ok: boolean; errorCode?: 'INVALID_EMAIL' | 'RATE_LIMITED' | 'UNKNOWN'; errorMessage?: string }> {
  const email = emailRaw.trim()
  if (!email || !email.includes('@')) {
    return { ok: false, errorCode: 'INVALID_EMAIL' }
  }

  const headerList = await headers()
  const host = headerList.get('x-forwarded-host') || headerList.get('host')
  const proto = headerList.get('x-forwarded-proto')
  const origin = resolveOrigin(host, proto)

  // Implicit flow avoids requiring a browser-bound PKCE code_verifier cookie,
  // so links work even when requested in a PWA/browser and opened in Gmail on iOS.
  const supabase = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        flowType: 'implicit',
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  )

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/reset-password`,
  })

  if (error) {
    const lower = error.message.toLowerCase()
    if (lower.includes('rate limit') || error.status === 429) {
      return { ok: false, errorCode: 'RATE_LIMITED' }
    }
    return { ok: false, errorCode: 'UNKNOWN', errorMessage: error.message }
  }

  return { ok: true }
}
