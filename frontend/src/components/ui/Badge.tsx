import type { ReactNode } from 'react'

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'accent'
type BadgeSize = 'sm' | 'md'

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-surface-highlight text-text-secondary border-border-default',
  success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  error: 'bg-red-500/10 text-red-400 border-red-500/20',
  info: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  accent: 'bg-accent/10 text-accent-light border-accent/20',
}

const sizeStyles: Record<BadgeSize, string> = {
  sm: 'px-2 py-0.5 text-[10px]',
  md: 'px-2.5 py-1 text-xs',
}

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  size?: BadgeSize
  className?: string
}

export function Badge({ children, variant = 'default', size = 'sm', className = '' }: BadgeProps) {
  return (
    <span
      className={`
        inline-flex items-center gap-1 rounded-full border font-medium
        ${variantStyles[variant]} ${sizeStyles[size]} ${className}
      `}
    >
      {children}
    </span>
  )
}

// 状态徽章（带圆点）
const statusConfig: Record<string, { variant: BadgeVariant; label: string }> = {
  queued: { variant: 'default', label: '排队中' },
  extracting: { variant: 'warning', label: '解析中' },
  waiting: { variant: 'default', label: '等待中' },
  downloading: { variant: 'info', label: '下载中' },
  processing: { variant: 'accent', label: '处理中' },
  completed: { variant: 'success', label: '已完成' },
  paused: { variant: 'warning', label: '已暂停' },
  cancelled: { variant: 'default', label: '已取消' },
  error: { variant: 'error', label: '失败' },
}

export function StatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || statusConfig.queued
  return (
    <Badge variant={config.variant} size="sm">
      <span className={`w-1.5 h-1.5 rounded-full bg-current opacity-60`} />
      {config.label}
    </Badge>
  )
}
