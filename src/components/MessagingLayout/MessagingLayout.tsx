import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import logo from '@/assets/lbc-logo.webp'
import { OfflineBanner } from '@/components/OfflineBanner/OfflineBanner'
import styles from './MessagingLayout.module.css'

interface MessagingLayoutProps {
  list: ReactNode
  detail: ReactNode
  /** On mobile only one pane fits: the one shown. On desktop both are visible. */
  activePane: 'list' | 'detail'
}

export function MessagingLayout({ list, detail, activePane }: Readonly<MessagingLayoutProps>) {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link href="/" className={styles.logoLink}>
          <Image src={logo} alt="leboncoin, retour aux conversations" height={32} priority />
        </Link>
      </header>
      <OfflineBanner />
      <div className={styles.panes} data-active-pane={activePane}>
        <div className={styles.listPane}>{list}</div>
        <main className={styles.detailPane}>{detail}</main>
      </div>
    </div>
  )
}
