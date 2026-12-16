'use client'

import { useFormStatus } from 'react-dom'
import { Loader2 } from 'lucide-react'
import { type ButtonHTMLAttributes, type ReactNode } from 'react'

interface SubmitButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  loadingText?: string
  fallbackLoading?: boolean
}

export function SubmitButton({
  children,
  loadingText,
  fallbackLoading,
  className = '',
  disabled,
  ...props
}: SubmitButtonProps) {
  const { pending } = useFormStatus()
  const isLoading = Boolean(pending || fallbackLoading)

  return (
    <button
      {...props}
      disabled={disabled || isLoading}
      className={`relative inline-flex items-center justify-center gap-2 min-h-11 transition-transform duration-150 ${className} ${
        isLoading ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      <span className={`inline-flex items-center justify-center gap-2 ${isLoading ? 'opacity-0' : 'opacity-100'}`}>
        {children}
      </span>
      {isLoading && (
        <span className="absolute inset-0 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          {loadingText && <span className="text-xs font-bold">{loadingText}</span>}
        </span>
      )}
    </button>
  )
}
