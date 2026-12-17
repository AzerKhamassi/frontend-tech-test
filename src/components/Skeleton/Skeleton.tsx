import type { CSSProperties } from 'react'
import styles from './Skeleton.module.css'

interface SkeletonProps {
  width?: CSSProperties['width']
  height?: CSSProperties['height']
  /** Fully rounded: avatars, pills. */
  round?: boolean
  className?: string
}

/** A shimmering placeholder block. Always decorative: pair it with a LoadingStatus. */
export function Skeleton({ width = '100%', height = 14, round = false, className }: Readonly<SkeletonProps>) {
  return (
    <span
      className={[styles.skeleton, className].filter(Boolean).join(' ')}
      data-round={round || undefined}
      style={{ width, height }}
      aria-hidden="true"
    />
  )
}

/** What screen readers hear while skeletons are shown. */
export function LoadingStatus({ label }: Readonly<{ label: string }>) {
  return (
    <p role="status" className="visually-hidden">
      {label}
    </p>
  )
}
