import * as RadixTabs from '@radix-ui/react-tabs'
import type { ReactNode } from 'react'

interface TabsProps {
  value: string
  onValueChange: (value: string) => void
  children: ReactNode
  className?: string
}

export function Tabs({ value, onValueChange, children, className = '' }: TabsProps) {
  return (
    <RadixTabs.Root value={value} onValueChange={onValueChange} className={className}>
      {children}
    </RadixTabs.Root>
  )
}

export function TabList({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <RadixTabs.List
      className={`flex gap-1 p-1 bg-surface-elevated rounded-xl border border-border-subtle ${className}`}
    >
      {children}
    </RadixTabs.List>
  )
}

export function Tab({ value, children }: { value: string; children: ReactNode }) {
  return (
    <RadixTabs.Trigger
      value={value}
      className={`
        flex-1 px-4 py-2 text-sm font-medium rounded-lg
        text-text-secondary transition-all duration-200
        data-[state=active]:text-text-primary data-[state=active]:bg-surface-highlight
        data-[state=active]:shadow-sm
        hover:text-text-primary
      `}
    >
      {children}
    </RadixTabs.Trigger>
  )
}

export function TabPanel({ value, children, className = '' }: { value: string; children: ReactNode; className?: string }) {
  return (
    <RadixTabs.Content value={value} className={`pt-4 animate-fade-in ${className}`}>
      {children}
    </RadixTabs.Content>
  )
}
