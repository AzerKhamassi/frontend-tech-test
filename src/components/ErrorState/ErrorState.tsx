import { getErrorMessage } from './getErrorMessage'
import styles from './ErrorState.module.css'

interface ErrorStateProps {
  error: unknown
  onRetry?: () => void
  /** True while a retry is in flight. */
  retrying?: boolean
}

export function ErrorState({ error, onRetry, retrying = false }: Readonly<ErrorStateProps>) {
  const { title, description } = getErrorMessage(error)

  return (
    <div className={styles.error} role="alert">
      <p className={styles.title}>{title}</p>
      <p className={styles.description}>{description}</p>
      {onRetry && (
        <button type="button" className={styles.retry} onClick={onRetry} disabled={retrying}>
          {retrying ? 'Nouvelle tentative…' : 'Réessayer'}
        </button>
      )}
    </div>
  )
}
