import { redirect } from 'next/navigation'
import { updateProfile } from './actions'
import { User, Camera, AlignLeft } from 'lucide-react'
import { SubmitButton } from '@/components/SubmitButton'
import { UserPageShell } from '@/components/shell/UserPageShell'
import { getLocale, getUserShellContext } from '@/lib/auth-server'
import { getDictionary } from '@/lib/i18n'

export default async function ProfilePage() {
  const [ctx, lang] = await Promise.all([getUserShellContext(), getLocale()])
  if (!ctx) redirect('/auth')

  const t = getDictionary(lang)
  const profile = ctx.profile

  return (
    <UserPageShell>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--fg-primary)]">
            {t.profile.title}
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">{t.profile.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Avatar Identity Summary */}
          <aside className="surface-card p-6 flex flex-col items-center text-center space-y-3 h-fit">
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[var(--border-accent)] bg-[var(--bg-elevated)] flex items-center justify-center">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.username || 'Avatar'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-10 h-10 text-[var(--fg-muted)]" />
              )}
            </div>
            <div>
              <h2 className="font-display font-bold text-lg text-[var(--fg-primary)]">
                {profile?.username || 'Usuario'}
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">{profile?.email}</p>
            </div>
            <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent-bright)]">
              {profile?.role || 'user'}
            </span>
            {profile?.description && (
              <p className="text-xs text-[var(--fg-secondary)] leading-relaxed pt-2 border-t border-[var(--border-default)] w-full">
                &ldquo;{profile.description}&rdquo;
              </p>
            )}
          </aside>

          {/* Edit Form */}
          <section className="md:col-span-2 surface-card p-5 sm:p-6">
            <form action={updateProfile} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-avatar"
                  className="text-xs font-semibold text-[var(--fg-secondary)] flex items-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
                  {t.profile.avatarLabel}
                </label>
                <input
                  id="profile-avatar"
                  name="avatarFile"
                  type="file"
                  accept="image/*"
                  className="input-field px-3 py-2.5 text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-[8px] file:border-0 file:text-xs file:font-bold file:bg-[var(--accent-soft)] file:text-[var(--accent-bright)] cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-username"
                  className="text-xs font-semibold text-[var(--fg-secondary)] flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
                  {t.profile.userLabel}
                </label>
                <input
                  id="profile-username"
                  name="username"
                  type="text"
                  defaultValue={profile?.username || ''}
                  required
                  className="input-field px-3.5 py-3 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-desc"
                  className="text-xs font-semibold text-[var(--fg-secondary)] flex items-center gap-1.5"
                >
                  <AlignLeft className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
                  {t.profile.descLabel}
                </label>
                <textarea
                  id="profile-desc"
                  name="description"
                  defaultValue={profile?.description || ''}
                  rows={3}
                  placeholder={t.profile.descPh}
                  className="input-field p-3.5 text-sm resize-none"
                />
              </div>

              <SubmitButton
                loadingText={t.common.saving}
                className="w-full min-h-12 px-4 text-sm btn-primary"
              >
                {t.profile.saveBtn}
              </SubmitButton>
            </form>
          </section>
        </div>
      </div>
    </UserPageShell>
  )
}
