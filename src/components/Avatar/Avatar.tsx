import styles from './Avatar.module.css'

/** Dark enough for white text (contrast above 4.5:1). */
const COLORS = ['#b8420b', '#b42318', '#6d28d9', '#1d4ed8', '#047857', '#be185d', '#0f766e', '#4338ca']

function colorFor(name: string): string {
  let hash = 0
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return COLORS[Math.abs(hash) % COLORS.length]
}

function getInitial(name: string): string {
  return Array.from(name.trim())[0]?.toUpperCase() ?? '?'
}

interface AvatarProps {
  name: string
  size?: 'md' | 'lg'
}

/** Decorative: the name is always written next to it. */
export function Avatar({ name, size = 'md' }: Readonly<AvatarProps>) {
  return (
    <span className={styles.avatar} data-size={size} style={{ backgroundColor: colorFor(name) }} aria-hidden="true">
      {getInitial(name)}
    </span>
  )
}
