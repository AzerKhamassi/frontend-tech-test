import styles from '@/components/ErrorState/ErrorState.module.css'

interface CrashFallbackProps {
  onRetry: () => void
}

/** Shown by an ErrorBoundary. Says nothing technical, offers a way out. */
export function CrashFallback({ onRetry }: Readonly<CrashFallbackProps>) {
  return (
    <div className={styles.error} role="alert">
      <p className={styles.title}>Oups, quelque chose s&apos;est mal passé</p>
      <p className={styles.description}>
        Cet affichage a rencontré un problème. Réessayez, ou rechargez la page si cela continue.
      </p>
      <button type="button" className={styles.retry} onClick={onRetry}>
        Réessayer
      </button>
    </div>
  )
}

/** For an ErrorBoundary's `fallback`: "Réessayer" re-renders what crashed. Defined once, at module level. */
export const renderCrashFallback = (reset: () => void) => <CrashFallback onRetry={reset} />
