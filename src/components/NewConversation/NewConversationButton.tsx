import { useId, useRef, useState } from 'react'
import { NewConversationPicker } from './NewConversationPicker'
import styles from './NewConversation.module.css'

/**
 * Opens a modal to start a conversation. The native <dialog> traps focus,
 * closes on Escape and makes the rest of the page inert.
 */
export function NewConversationButton() {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const titleId = useId()

  const openDialog = () => {
    setOpen(true)
    dialogRef.current?.showModal()
  }
  const closeDialog = () => dialogRef.current?.close()

  return (
    <>
      {/* The accessible name starts with the visible text, as WCAG "label in name" asks. */}
      <button
        type="button"
        className={styles.trigger}
        onClick={openDialog}
        aria-haspopup="dialog"
        aria-label="Nouvelle conversation"
      >
        <span aria-hidden="true">+</span> Nouvelle
      </button>
      <dialog // NOSONAR: the click is a mouse shortcut, the keyboard has the native Escape (S6847, S1082)
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        // A click on the backdrop (the dialog element itself) closes it.
        onClick={(event) => event.target === event.currentTarget && closeDialog()}
      >
        {/* Mounted only while open: users are fetched on demand and the search resets. */}
        {open && <NewConversationPicker titleId={titleId} onClose={closeDialog} />}
      </dialog>
    </>
  )
}
