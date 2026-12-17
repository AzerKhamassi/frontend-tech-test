import { useId } from 'react'
import { useRouter } from 'next/router'
import { Skeleton } from '@/components/Skeleton/Skeleton'
import { useLoggedUserId } from '@/hooks/useLoggedUserId'
import { useUsers } from '@/hooks/useUsers'
import { setLoggedUserId } from '@/lib/loggedUser'
import styles from './UserSwitcher.module.css'

/**
 * Demo only: there is no login in this exercise, so this picks who the app
 * acts as, to try both sides of a conversation. Real authentication would
 * replace it (see lib/loggedUser.ts).
 */
export function UserSwitcher() {
  const userId = useLoggedUserId()
  const users = useUsers()
  const router = useRouter()
  const selectId = useId()

  // Errors are shown by the list itself; the switcher just waits.
  if (!users.data) {
    return (
      <div className={styles.switcher} aria-hidden="true">
        <Skeleton width={150} height={14} />
      </div>
    )
  }

  const sortedUsers = [...users.data].sort((a, b) => a.nickname.localeCompare(b.nickname, 'fr'))

  const switchTo = (nextUserId: number) => {
    setLoggedUserId(nextUserId)
    // The open conversation may not be the new user's: start from their list.
    if (router.pathname !== '/') void router.push('/')
  }

  return (
    <div className={styles.switcher}>
      <label htmlFor={selectId} className={styles.label}>
        Connecté en tant que <span className={styles.badge}>démo</span>
      </label>
      <select
        id={selectId}
        className={styles.select}
        value={userId}
        onChange={(event) => switchTo(Number(event.target.value))}
      >
        {sortedUsers.map((user) => (
          <option key={user.id} value={user.id}>
            {user.nickname}
          </option>
        ))}
      </select>
    </div>
  )
}
