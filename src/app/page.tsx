import { redirect } from 'next/navigation'
import { getAuthUser, getCurrentProfile } from '@/lib/auth-server'

export default async function IndexPage() {
  const user = await getAuthUser()
  if (!user) redirect('/auth')

  const profile = await getCurrentProfile()
  if (profile?.role === 'admin') redirect('/admin')

  redirect('/dashboard')
}
