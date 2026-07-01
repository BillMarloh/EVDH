interface ProgressProps {
  value: number       // 0-100
  variant?: 'default' | 'success' | 'error' | 'accent'
  size?: 'sm' | 'md' | 'lg'
  animated?: boolean
  className?: string
}

const variantColors: Record<string, string> = {
  default: 'from-blue-500 via-blue-400 to-cyan-400',
  success: 'from-emerald-500 via-emerald-400 to-teal-400',
  error: 'from-red-500 via-red-400 to-rose-400',
  accent: 'from-accent via-accent-light to-fuchsia-400',
}

const sizes: Record<string, string> = {
  sm: 'h-1',
  md: 'h-1.5',
  lg: 'h-2.5',
}

export function Progress({ value, variant = 'default', size = 'md', animated = true, className = '' }: ProgressProps) {
  const clampedValue = Math.max(0, Math.min(100, value))
  const gradient = variantColors[variant] || variantColors.default

  return (
    <div className={`w-full bg-surface-highlight rounded-full overflow-hidden ${sizes[size]} ${className}`}>
      <div
        className={`
          h-full rounded-full transition-all duration-500 ease-out
          bg-gradient-to-r ${gradient}
          ${animated ? 'bg-[length:200%_100%] animate-shimmer' : ''}
        `}
        style={{ width: `${clampedValue}%` }}
      />
    </div>
  )
}
