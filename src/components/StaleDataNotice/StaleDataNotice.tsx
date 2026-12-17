import styles from './StaleDataNotice.module.css'

interface StaleDataNoticeProps {
  onRetry: () => void
  retrying: boolean
}

/** Data is on screen but could not be refreshed: say so without hiding it. */
export function StaleDataNotice({ onRetry, retrying }: Readonly<StaleDataNoticeProps>) {
  return (
    <p className={styles.notice} role="status">
      <span>Impossible d&apos;actualiser pour le moment.</span>
      <button type="button" className={styles.retry} onClick={onRetry} disabled={retrying}>
        {retrying ? 'Nouvelle tentative…' : 'Réessayer'}
      </button>
    </p>
  )
}
