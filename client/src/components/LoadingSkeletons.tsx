import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LoadingSkeletonProps {
  className?: string
}

export function CardSkeleton({ className }: LoadingSkeletonProps) {
  return (
    <div
      className={cn(
        'glass-card rounded-xl p-4 animate-pulse',
        className
      )}
      role="status"
      aria-label="Loading content"
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 rounded-lg bg-zinc-700/50 p-2 mt-0.5 w-9 h-9" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-zinc-700/50 rounded w-3/4" />
          <div className="h-3 bg-zinc-700/30 rounded w-full" />
          <div className="h-3 bg-zinc-700/30 rounded w-5/6" />
          <div className="flex gap-1.5 mt-2">
            <div className="h-5 bg-zinc-700/30 rounded-full w-16" />
            <div className="h-5 bg-zinc-700/30 rounded-full w-20" />
          </div>
        </div>
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  )
}

export function ListSkeleton({ count = 5, className }: LoadingSkeletonProps & { count?: number }) {
  return (
    <div
      className={cn('space-y-3', className)}
      role="status"
      aria-label="Loading list"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="glass-card rounded-lg p-3 animate-pulse flex items-center gap-3">
          <div className="w-10 h-10 bg-zinc-700/50 rounded-lg" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-zinc-700/50 rounded w-1/3" />
            <div className="h-3 bg-zinc-700/30 rounded w-2/3" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading {count} items...</span>
    </div>
  )
}

export function DetailPanelSkeleton({ className }: LoadingSkeletonProps) {
  return (
    <div
      className={cn('glass w-96 flex-shrink-0 border-l border-zinc-800 flex flex-col animate-pulse', className)}
      role="status"
      aria-label="Loading details"
    >
      {/* Header */}
      <div className="flex items-start gap-3 border-b border-zinc-800 p-4">
        <div className="w-10 h-10 bg-zinc-700/50 rounded-lg" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-zinc-700/50 rounded w-3/4" />
          <div className="h-3 bg-zinc-700/30 rounded w-1/2" />
        </div>
      </div>

      {/* Meta */}
      <div className="border-b border-zinc-800 px-4 py-3 space-y-2">
        <div className="flex gap-2">
          <div className="h-5 bg-zinc-700/30 rounded-full w-16" />
          <div className="h-5 bg-zinc-700/30 rounded-full w-20" />
        </div>
        <div className="h-3 bg-zinc-700/30 rounded w-2/3" />
      </div>

      {/* Content */}
      <div className="flex-1 p-4 space-y-3">
        {Array.from({ length: 10 }).map((_, i) => (
          <div key={i} className="h-3 bg-zinc-700/30 rounded w-full" />
        ))}
      </div>
      <span className="sr-only">Loading details...</span>
    </div>
  )
}

export function PageLoader({ message = 'Loading...' }: { message?: string }) {
  return (
    <div
      className="flex items-center justify-center min-h-[400px]"
      role="status"
      aria-label={message}
    >
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 text-violet-500 animate-spin" aria-hidden="true" />
        <p className="text-sm text-zinc-500">{message}</p>
      </div>
      <span className="sr-only">{message}</span>
    </div>
  )
}

export function TableSkeleton({ rows = 5, cols = 4, className }: LoadingSkeletonProps & { rows?: number; cols?: number }) {
  return (
    <div
      className={cn('space-y-3', className)}
      role="status"
      aria-label="Loading table"
    >
      {/* Header */}
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-4 bg-zinc-700/50 rounded" />
        ))}
      </div>

      {/* Rows */}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="grid gap-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className="h-3 bg-zinc-700/30 rounded" />
          ))}
        </div>
      ))}
      <span className="sr-only">Loading table with {rows} rows...</span>
    </div>
  )
}