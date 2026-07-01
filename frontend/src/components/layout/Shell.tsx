import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'

interface ShellProps {
  children: ReactNode
}

export function Shell({ children }: ShellProps) {
  return (
    <div className="flex h-screen bg-surface-base noise-overlay relative">
      <Sidebar />
      <main className="flex-1 overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[1280px] mx-auto px-8 py-6">
            {children}
          </div>
        </div>
      </main>
    </div>
  )
}
