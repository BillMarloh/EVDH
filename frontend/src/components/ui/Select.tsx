import * as RadixSelect from '@radix-ui/react-select'
import type { ReactNode } from 'react'

interface SelectOption {
  value: string
  label: string
}

interface SelectProps {
  label?: string
  value: string
  onValueChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  className?: string
  icon?: ReactNode
}

export function Select({ label, value, onValueChange, options, placeholder = '选择...', className = '', icon }: SelectProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-xs font-medium text-text-secondary uppercase tracking-wider">
          {label}
        </label>
      )}
      <RadixSelect.Root value={value} onValueChange={onValueChange}>
        <RadixSelect.Trigger
          className={`
            flex items-center justify-between gap-2 w-full
            bg-surface-elevated border border-border-default rounded-xl px-4 py-2.5 text-sm
            text-text-primary
            transition-all duration-200
            hover:border-border-strong
            focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30
            data-[placeholder]:text-text-muted
            ${className}
          `}
        >
          <div className="flex items-center gap-2">
            {icon && <span className="text-text-muted">{icon}</span>}
            <RadixSelect.Value placeholder={placeholder} />
          </div>
          <RadixSelect.Icon>
            <svg className="w-4 h-4 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </RadixSelect.Icon>
        </RadixSelect.Trigger>
        <RadixSelect.Portal>
          <RadixSelect.Content
            className="z-50 bg-surface-elevated border border-border-default rounded-xl p-1 shadow-2xl animate-scale-in"
            position="popper"
            sideOffset={4}
          >
            <RadixSelect.Viewport>
              {options.map((opt) => (
                <RadixSelect.Item
                  key={opt.value}
                  value={opt.value}
                  className={`
                    px-3 py-2 text-sm rounded-lg cursor-pointer outline-none
                    text-text-primary transition-colors duration-100
                    data-[highlighted]:bg-accent/15 data-[highlighted]:text-accent-light
                    data-[state=checked]:text-accent-light
                  `}
                >
                  <RadixSelect.ItemText>{opt.label}</RadixSelect.ItemText>
                </RadixSelect.Item>
              ))}
            </RadixSelect.Viewport>
          </RadixSelect.Content>
        </RadixSelect.Portal>
      </RadixSelect.Root>
    </div>
  )
}
