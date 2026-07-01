import * as RadixSwitch from '@radix-ui/react-switch'

interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  label?: string
  disabled?: boolean
}

export function Switch({ checked, onCheckedChange, label, disabled }: SwitchProps) {
  return (
    <div className="flex items-center gap-3">
      {label && (
        <span className="text-sm text-text-secondary select-none">{label}</span>
      )}
      <RadixSwitch.Root
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className={`
          relative w-10 h-5 rounded-full transition-all duration-200
          bg-border-strong
          data-[state=checked]:bg-accent
          focus:outline-none focus:ring-2 focus:ring-accent/30
          disabled:opacity-40 disabled:cursor-not-allowed
        `}
      >
        <RadixSwitch.Thumb
          className={`
            block w-3.5 h-3.5 rounded-full bg-white shadow-sm
            translate-x-0.5 transition-transform duration-200
            data-[state=checked]:translate-x-[22px]
          `}
        />
      </RadixSwitch.Root>
    </div>
  )
}
