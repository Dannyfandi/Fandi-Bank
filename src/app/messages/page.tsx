import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { getLocale, getUserShellContext } from '@/lib/auth-server'
import { UserPageShell } from '@/components/shell/UserPageShell'
import { SupportChatClient } from '@/components/messages/SupportChatClient'

export default async function MessagesPage() {
  const [ctx, lang] = await Promise.all([getUserShellContext(), getLocale()])
  if (!ctx) redirect('/auth')

  let messages: Array<{
    id: string
    sender_id: string
    receiver_id: string
    content: string
    created_at: string
  }> = []
  if (ctx.adminId) {
    const supabase = await createClient()
    const { data } = await supabase
      .from('messages')
      .select('id, sender_id, receiver_id, content, created_at')
      .or(
        `and(sender_id.eq.${ctx.user.id},receiver_id.eq.${ctx.adminId}),and(sender_id.eq.${ctx.adminId},receiver_id.eq.${ctx.user.id})`
      )
      .order('created_at', { ascending: true })
    messages = data || []
  }

  return (
    <UserPageShell>
      <SupportChatClient
        userId={ctx.user.id}
        adminId={ctx.adminId}
        initialMessages={messages}
        lang={lang}
      />
    </UserPageShell>
  )
}
