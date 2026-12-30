import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import type { Detail } from '../content/types'

interface Props {
  modal: Detail | 'contact' | null
  onClose: () => void
  children: ReactNode
}

export function DetailDialog({ modal, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const close = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    if (modal && dialog.current && !dialog.current.open) {
      dialog.current.showModal()
      close.current?.focus()
    }
  }, [modal])

  return (
    <dialog
      ref={dialog}
      className="detail-dialog"
      aria-labelledby="dialog-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return
        const bounds = event.currentTarget.getBoundingClientRect()
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) {
          event.currentTarget.close()
        }
      }}
    >
      <button ref={close} className="dialog-close" type="button" aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
      {modal === 'contact' ? (
        <>
          <small className="accent">Contact</small>
          <h3 id="dialog-title">Get in touch</h3>
          {children}
        </>
      ) : modal && (
        <>
          <small className="accent">{modal.category}</small>
          <h3 id="dialog-title">{modal.title}</h3>
          <p className="detail-copy">{modal.paragraphs.join('\n\n')}</p>
          {modal.links?.map(({ label, href }) => (
            <a key={href} className="btn" href={href} download={href.startsWith('/') && href.endsWith('.pdf') ? true : undefined}>{label}</a>
          ))}
        </>
      )}
    </dialog>
  )
}
