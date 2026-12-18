import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { Avatar } from '@/components/Avatar/Avatar'
import type { User } from '@/types/user'
import styles from './ConversationView.module.css'

interface ConversationHeaderProps {
  titleId: string
  correspondent: User
}

export function ConversationHeader({ titleId, correspondent }: Readonly<ConversationHeaderProps>) {
  const titleRef = useRef<HTMLHeadingElement>(null)

  // Opening a conversation moves focus to its title: on mobile the link that was
  // clicked disappears with the list, and screen readers learn where they are.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <header className={styles.header}>
      {/* Mobile only: on desktop the list is already visible next to the conversation. */}
      <Link href="/" className={styles.back} aria-label="Retour aux conversations">
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      <Avatar name={correspondent.nickname} />
      <h2 id={titleId} ref={titleRef} className={styles.title} tabIndex={-1}>
        {correspondent.nickname}
      </h2>
    </header>
  )
}
