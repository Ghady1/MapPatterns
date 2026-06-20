'use client'

import { useId } from 'react'
import type { PatternType } from '@/lib/types'
import { cn } from '@/lib/utils'

interface PatternSwatchProps {
  pattern: PatternType
  className?: string
  color?: string
}

export function PatternSwatch({ pattern, className, color = '#ffffff' }: PatternSwatchProps) {
  const patternId = useId().replace(/:/g, '')

  return (
    <svg
      viewBox="0 0 64 40"
      aria-hidden="true"
      className={cn('h-8 w-12 rounded border border-border bg-white', className)}
    >
      <defs>
        <pattern id={`${patternId}-h`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 5H10" stroke="black" strokeWidth="2" />
        </pattern>
        <pattern id={`${patternId}-v`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M5 0V10" stroke="black" strokeWidth="2" />
        </pattern>
        <pattern id={`${patternId}-df`} width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M-3 12L12 -3M3 15L15 3" stroke="black" strokeWidth="2" />
        </pattern>
        <pattern id={`${patternId}-db`} width="12" height="12" patternUnits="userSpaceOnUse">
          <path d="M-3 0L12 15M3 -3L15 9" stroke="black" strokeWidth="2" />
        </pattern>
        <pattern id={`${patternId}-grid`} width="14" height="14" patternUnits="userSpaceOnUse">
          <path d="M0 7H14M7 0V14" stroke="black" strokeWidth="1.6" />
        </pattern>
        <pattern id={`${patternId}-x`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M-4 16L16 -4M0 20L20 0M-4 0L16 20M0 -4L20 16" stroke="black" strokeWidth="1.4" />
        </pattern>
        <pattern id={`${patternId}-fine`} width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.35" fill="black" />
        </pattern>
        <pattern id={`${patternId}-sparse`} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="7" r="2.4" fill="black" />
        </pattern>
        <pattern id={`${patternId}-dash`} width="18" height="10" patternUnits="userSpaceOnUse">
          <path d="M1 5H11" stroke="black" strokeWidth="2" strokeLinecap="round" />
        </pattern>
        <pattern id={`${patternId}-bricks`} width="18" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 0H18M0 6H18M0 12H18M0 0V6M9 6V12M18 0V6" stroke="black" strokeWidth="1.4" />
        </pattern>
        <pattern id={`${patternId}-checker`} width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M0 0H5V5H0ZM5 5H10V10H5Z" fill="black" />
        </pattern>
        <pattern id={`${patternId}-zigzag`} width="14" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 8L4 4L8 8L12 4L16 8" fill="none" stroke="black" strokeWidth="2" />
        </pattern>
      </defs>
      <rect width="64" height="40" fill={color} />
      <rect width="64" height="40" fill={getPatternFill(pattern, patternId)} />
    </svg>
  )
}

function getPatternFill(pattern: PatternType, id: string) {
  if (pattern === 'solid') return '#9ca3af'
  if (pattern === 'horizontal_lines') return `url(#${id}-h)`
  if (pattern === 'vertical_lines') return `url(#${id}-v)`
  if (pattern === 'diagonal_lines_forward') return `url(#${id}-df)`
  if (pattern === 'diagonal_lines_backward') return `url(#${id}-db)`
  if (pattern === 'crosshatch_grid') return `url(#${id}-grid)`
  if (pattern === 'diagonal_crosshatch') return `url(#${id}-x)`
  if (pattern === 'fine_dots') return `url(#${id}-fine)`
  if (pattern === 'sparse_dots') return `url(#${id}-sparse)`
  if (pattern === 'dashes') return `url(#${id}-dash)`
  if (pattern === 'bricks') return `url(#${id}-bricks)`
  if (pattern === 'checkerboard') return `url(#${id}-checker)`
  return `url(#${id}-zigzag)`
}
