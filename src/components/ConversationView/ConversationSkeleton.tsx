import { LoadingStatus, Skeleton } from '@/components/Skeleton/Skeleton'
import styles from './ConversationView.module.css'

/** Bubbles of varied widths on both sides, so loading looks like a conversation. Each width is unique: it is the key. */
const BUBBLES = [
  { mine: false, width: '55%' },
  { mine: false, width: '35%' },
  { mine: true, width: '45%' },
  { mine: false, width: '60%' },
  { mine: true, width: '30%' },
  { mine: true, width: '50%' },
]

/** `announce` is false when a parent skeleton already tells screen readers what is loading. */
export function MessagesSkeleton({ announce = true }: Readonly<{ announce?: boolean }>) {
  return (
    <>
      {announce && <LoadingStatus label="Chargement des messages…" />}
      <div className={styles.messageList} aria-hidden="true">
        <Skeleton className={styles.daySkeleton} width={96} height={22} round />
        {BUBBLES.map(({ mine, width }) => (
          <div key={width} className={styles.bubbleSkeleton} data-author={mine ? 'me' : 'them'}>
            <Skeleton width={width} height={38} round />
            <Skeleton width={36} height={10} />
          </div>
        ))}
      </div>
    </>
  )
}

/** The whole conversation pane while the conversation itself is loading. */
export function ConversationSkeleton() {
  return (
    <div className={styles.conversation}>
      <LoadingStatus label="Chargement de la conversation…" />
      <div className={styles.header} aria-hidden="true">
        <Skeleton width={44} height={44} round />
        <Skeleton width={140} height={18} />
      </div>
      <div className={styles.messages}>
        <MessagesSkeleton announce={false} />
      </div>
      <div className={styles.composer} aria-hidden="true">
        <div className={styles.composerRow}>
          <Skeleton className={styles.inputSkeleton} width="auto" height={44} round />
          <Skeleton width={44} height={44} round />
        </div>
      </div>
    </div>
  )
}
