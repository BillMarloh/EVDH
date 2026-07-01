import { InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
  icon?: React.ReactNode
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, icon, className = '', ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label className="text-xs font-medium text-text-secondary uppercase tracking-wider">
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={`
              w-full bg-surface-elevated border rounded-xl px-4 py-2.5 text-sm
              text-text-primary placeholder:text-text-muted
              transition-all duration-200
              hover:border-border-strong
              focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
              disabled:opacity-40 disabled:cursor-not-allowed
              ${icon ? 'pl-10' : ''}
              ${error ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/30' : 'border-border-default'}
              ${className}
            `}
            {...props}
          />
        </div>
        {hint && !error && <span className="text-xs text-text-muted">{hint}</span>}
        {error && <span className="text-xs text-red-400">{error}</span>}
      </div>
    )
  }
)

Input.displayName = 'Input'

// Textarea
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, className = '', ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label className="text-xs font-medium text-text-secondary uppercase tracking-wider">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          className={`
            w-full bg-surface-elevated border border-border-default rounded-xl px-4 py-2.5 text-sm
            text-text-primary placeholder:text-text-muted resize-none
            transition-all duration-200 font-mono
            hover:border-border-strong
            focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
            ${className}
          `}
          {...props}
        />
      </div>
    )
  }
)

Textarea.displayName = 'Textarea'
