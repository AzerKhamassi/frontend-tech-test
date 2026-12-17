import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import styles from './OfflineBanner.module.css'

/**
 * React Query pauses requests while offline and replays them on reconnect,
 * including messages being sent: the banner tells the user why nothing moves.
 */
export function OfflineBanner() {
  const online = useOnlineStatus()

  return (
    <div role="status" className={online ? 'visually-hidden' : styles.banner}>
      {online ? '' : 'Vous êtes hors ligne. Vos messages partiront dès le retour de la connexion.'}
    </div>
  )
}
