'use client'

import { useState } from 'react'
import { MapPin, Image as ImageIcon, Users, Check, AlertCircle } from 'lucide-react'
import { createEvent, updateEvent } from '@/app/admin/actions'
import { SubmitButton } from '@/components/SubmitButton'
import type { Locale } from '@/lib/i18n'

export interface AdminEventUser {
  id: string
  username: string | null
  email: string | null
}

export interface EditableEvent {
  id: string
  title: string
  event_date: string
  location: string | null
}

interface AdminCreateEventFormProps {
  users: AdminEventUser[]
  lang: Locale
  mode?: 'create' | 'edit'
  event?: EditableEvent
  initialUserIds?: string[]
  onSuccess?: () => void
}

function getBogotaDateParts(isoDate?: string): { date: string; time: string } {
  if (!isoDate) return { date: '', time: '19:00' }
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return { date: '', time: '19:00' }
  const bogota = new Date(d.getTime() - 5 * 60 * 60 * 1000)
  const iso = bogota.toISOString()
  return {
    date: iso.split('T')[0],
    time: iso.split('T')[1].slice(0, 5),
  }
}

export function AdminCreateEventForm({
  users,
  lang,
  mode = 'create',
  event,
  initialUserIds = [],
  onSuccess,
}: AdminCreateEventFormProps) {
  const isEs = lang === 'es'
  const [selectedUsers, setSelectedUsers] = useState<string[]>(initialUserIds)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const { date: defaultDate, time: defaultTime } = getBogotaDateParts(event?.event_date)

  const toggleUser = (id: string) => {
    setSelectedUsers((prev) =>
      prev.includes(id) ? prev.filter((u) => u !== id) : [...prev, id]
    )
  }

  const allSelected = users.length > 0 && selectedUsers.length === users.length
  const toggleAll = () => {
    if (allSelected) {
      setSelectedUsers([])
    } else {
      setSelectedUsers(users.map((u) => u.id))
    }
  }

  const handleAction = async (fd: FormData) => {
    setErrorMsg(null)
    try {
      if (mode === 'edit') {
        await updateEvent(fd)
      } else {
        await createEvent(fd)
      }
      onSuccess?.()
    } catch (e: unknown) {
      setErrorMsg(
        e instanceof Error
          ? e.message
          : isEs
            ? 'No se pudo guardar el evento.'
            : 'Failed to save event.'
      )
    }
  }

  return (
    <form action={handleAction} encType="multipart/form-data" className="space-y-4">
      {mode === 'edit' && event && <input type="hidden" name="eventId" value={event.id} />}
      <input type="hidden" name="userIds" value={JSON.stringify(selectedUsers)} />

      {errorMsg && (
        <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-[12px] bg-[var(--status-danger-bg)] text-[var(--status-danger)] text-xs font-semibold">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
          {isEs ? 'Nombre del evento' : 'Event name'}
        </label>
        <input
          name="title"
          type="text"
          required
          defaultValue={event?.title || ''}
          placeholder={isEs ? 'Ej. Fiesta Mojo Dojo' : 'e.g. Mojo Dojo Party'}
          className="w-full min-h-11 px-3.5 py-2.5 input-field text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
            {isEs ? 'Fecha' : 'Date'}
          </label>
          <input
            name="date"
            type="date"
            required
            defaultValue={defaultDate}
            className="w-full min-h-11 px-3 py-2.5 input-field text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
            {isEs ? 'Hora (Bogotá)' : 'Time (Bogotá)'}
          </label>
          <input
            name="time"
            type="time"
            required
            defaultValue={defaultTime}
            className="w-full min-h-11 px-3 py-2.5 input-field text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {isEs ? 'Ubicación' : 'Location'}
          </label>
          <input
            name="location"
            type="text"
            defaultValue={event?.location || 'Mojo Dojo Casa House'}
            className="w-full min-h-11 px-3.5 py-2.5 input-field text-sm"
          />
        </div>
        <div>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)] mb-1.5">
            <ImageIcon className="w-3.5 h-3.5" />
            {mode === 'edit'
              ? isEs
                ? 'Nuevo póster (opcional)'
                : 'New poster (optional)'
              : isEs
              ? 'Póster (opcional)'
              : 'Poster (optional)'}
          </label>
          <input
            type="file"
            accept="image/*"
            name="posterFile"
            className="w-full min-h-11 px-3 py-2 input-field text-xs file:mr-3 file:py-1 file:px-2.5 file:rounded-[8px] file:border-0 file:text-xs file:font-semibold file:bg-[var(--accent-soft)] file:text-[var(--accent-bright)]"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-secondary)]">
            <Users className="w-3.5 h-3.5" />
            {isEs ? 'Invitar usuarios' : 'Invite users'} ({selectedUsers.length})
          </label>
          {users.length > 0 && (
            <button
              type="button"
              onClick={toggleAll}
              className="text-xs font-semibold text-[var(--accent-bright)] hover:underline cursor-pointer"
            >
              {allSelected
                ? isEs
                  ? 'Limpiar'
                  : 'Clear'
                : isEs
                ? 'Seleccionar todos'
                : 'Select all'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1 custom-scrollbar">
          {users.map((u) => {
            const active = selectedUsers.includes(u.id)
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => toggleUser(u.id)}
                className={`min-h-10 px-3 py-2 rounded-[10px] text-xs font-semibold border transition-colors flex items-center justify-between gap-1.5 text-left cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-soft)] border-[var(--border-accent)] text-[var(--accent-bright)]'
                    : 'bg-[var(--bg-input)] border-[var(--border-default)] text-[var(--fg-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span className="truncate">{u.username || u.email}</span>
                {active && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            )
          })}
        </div>
      </div>

      <SubmitButton
        loadingText={isEs ? 'Guardando...' : 'Saving...'}
        className="w-full min-h-12 px-4 btn-primary text-sm"
      >
        {mode === 'edit'
          ? isEs
            ? 'Guardar cambios'
            : 'Save changes'
          : isEs
          ? 'Crear evento oficial'
          : 'Create official event'}
      </SubmitButton>
    </form>
  )
}
