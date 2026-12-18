import { useId, useState } from 'react'
import { MAX_MESSAGE_LENGTH, validateMessageBody } from '@/domain/message'
import { useSessionDraft } from '@/hooks/useSessionDraft'
import styles from './ConversationView.module.css'

/** The character counter appears near the limit, to stay out of the way. */
const COUNTER_THRESHOLD = MAX_MESSAGE_LENGTH * 0.9

interface MessageComposerProps {
  /** Where the unsent text is kept, e.g. one key per conversation. */
  draftKey: string
  recipientName: string
  /** Rejects when the message could not be sent. */
  onSend: (body: string) => Promise<unknown>
  /** Blocks sending, e.g. while the first message of a conversation is on its way. */
  sendDisabled?: boolean
}

export function MessageComposer({ draftKey, recipientName, onSend, sendDisabled = false }: Readonly<MessageComposerProps>) {
  // Kept when switching conversations or reloading, until it is sent.
  const [draft, setDraft] = useSessionDraft(draftKey)
  const [sendFailed, setSendFailed] = useState(false)
  const counterId = useId()
  const errorId = useId()

  const validation = validateMessageBody(draft)
  const tooLong = !validation.valid && validation.reason === 'too-long'

  const submit = () => {
    if (!validation.valid || sendDisabled) return
    const body = validation.value
    // Cleared at once: the message already shows in the conversation.
    setDraft('')
    setSendFailed(false)
    onSend(body).catch(() => {
      // Never lose what the user wrote. Keep anything typed in the meantime.
      setDraft((current) => (current.trim() ? current : body))
      setSendFailed(true)
    })
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends, Shift+Enter adds a line. Ignore Enter while an IME is composing.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  const describedBy = [sendFailed && errorId, draft.length > COUNTER_THRESHOLD && counterId].filter(Boolean).join(' ')

  return (
    <form
      className={styles.composer}
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      {sendFailed && (
        <p id={errorId} className={styles.composerError} role="alert">
          Votre message n&apos;a pas pu être envoyé. Réessayez.
        </p>
      )}
      <div className={styles.composerRow}>
        <label className="visually-hidden" htmlFor="message-input">
          Message à {recipientName}
        </label>
        <textarea
          id="message-input"
          className={styles.input}
          rows={1}
          placeholder="Écrire un message…"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          aria-invalid={tooLong || undefined}
          aria-describedby={describedBy || undefined}
          autoComplete="off"
        />
        <button type="submit" className={styles.send} disabled={!validation.valid || sendDisabled} aria-label="Envoyer le message">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M3.4 20.4l17.45-7.48a1 1 0 000-1.84L3.4 3.6a1 1 0 00-1.39 1.2L4.5 12l-2.49 7.2a1 1 0 001.39 1.2z" fill="currentColor" />
          </svg>
        </button>
      </div>
      {draft.length > COUNTER_THRESHOLD && (
        <p id={counterId} className={styles.counter} data-over={tooLong || undefined} aria-live="polite">
          {draft.length} / {MAX_MESSAGE_LENGTH} caractères
        </p>
      )}
    </form>
  )
}
