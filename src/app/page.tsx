import { redirect } from 'next/navigation'
import { getAuthUser, getCurrentProfile } from '@/lib/auth-server'

export default async function IndexPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const code = typeof params.code === 'string' ? params.code : null
  const tokenHash = typeof params.token_hash === 'string' ? params.token_hash : null
  const type = typeof params.type === 'string' ? params.type : null

  if (code || (tokenHash && type)) {
    const qs = new URLSearchParams()
    if (code) qs.set('code', code)
    if (tokenHash) qs.set('token_hash', tokenHash)
    if (type) qs.set('type', type)
    if (type === 'recovery') qs.set('next', '/auth/reset-password')
    redirect(`/auth/callback?${qs.toString()}`)
  }

  const user = await getAuthUser()
  if (!user) redirect('/auth')

  const profile = await getCurrentProfile()
  if (profile?.role === 'admin') redirect('/admin')

  redirect('/dashboard')
}
