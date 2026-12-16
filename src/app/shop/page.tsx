import { redirect } from 'next/navigation'
import { getLocale, getUserShellContext } from '@/lib/auth-server'
import { UserPageShell } from '@/components/shell/UserPageShell'
import { ShopView } from '@/components/shop/ShopView'

export default async function ShopPage() {
  const [ctx, lang] = await Promise.all([getUserShellContext(), getLocale()])
  if (!ctx) redirect('/auth')

  return (
    <UserPageShell>
      <ShopView initialCoins={Number(ctx.profile?.fandi_coins || 0)} lang={lang} />
    </UserPageShell>
  )
}
