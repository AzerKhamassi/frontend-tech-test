import type { ReactNode } from 'react'
import styles from './EmptyState.module.css'

interface EmptyStateProps {
  title: string
  /**
   * A heading when the empty state is the main content of the screen (a page
   * that is not found, nothing selected), so it is reachable by heading.
   * Plain text when it sits inside other content, like the message history.
   */
  titleAs?: 'h1' | 'h2' | 'p'
  description?: ReactNode
  action?: ReactNode
}

export function EmptyState({ title, titleAs: Title = 'p', description, action }: Readonly<EmptyStateProps>) {
  return (
    <div className={styles.empty}>
      <Title className={styles.title}>{title}</Title>
      {description && <p className={styles.description}>{description}</p>}
      {action}
    </div>
  )
}
