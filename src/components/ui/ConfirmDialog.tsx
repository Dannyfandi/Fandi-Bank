'use client'

import { AlertTriangle, Loader2 } from 'lucide-react'
import { Sheet } from './Sheet'

interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  loading?: boolean
  tone?: 'danger' | 'primary'
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel,
  cancelLabel,
  loading = false,
  tone = 'danger',
}: ConfirmDialogProps) {
  return (
    <Sheet
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title={title}
      icon={
        tone === 'danger' ? (
          <AlertTriangle className="w-5 h-5 text-[var(--status-danger)]" />
        ) : undefined
      }
      maxWidthClass="sm:max-w-md"
    >
      <div className="space-y-5">
        <p className="text-sm text-[var(--fg-secondary)] leading-relaxed">{body}</p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="flex-1 min-h-12 px-4 text-sm btn-secondary"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`flex-1 min-h-12 px-4 text-sm flex items-center justify-center gap-2 ${
              tone === 'danger' ? 'btn-danger' : 'btn-primary'
            }`}
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </Sheet>
  )
}
