import { useEffect, useState, type ReactNode } from 'react'

interface ModalProps {
  title: ReactNode
  /** Texto curto logo abaixo do título. */
  intro?: ReactNode
  size?: 'md' | 'sm'
  onClose: () => void
  children: ReactNode
  /** Recebe `close` para que botões como "Cancelar" fechem pelo próprio popup. */
  footer?: (close: () => void) => ReactNode
}

/** Popup nativo (<dialog>): foco preso, Esc fecha, clique fora fecha. */
export function Modal({ title, intro, size = 'md', onClose, children, footer }: ModalProps) {
  // O elemento fica em estado (ref de callback) para que `close` possa ir ao rodapé.
  const [dialog, setDialog] = useState<HTMLDialogElement | null>(null)
  useEffect(() => { dialog?.showModal() }, [dialog])
  // Fechar passa pelo próprio <dialog>, que dispara onClose (igual ao Esc).
  const close = () => dialog?.close()
  return (
    <dialog ref={setDialog} className={size === 'sm' ? 'modal modal-sm' : 'modal'} onClose={onClose} onClick={e => e.target === e.currentTarget && close()}>
      <header>
        <h2>{title}</h2>
        <button className="ghost" onClick={close} aria-label="Fechar janela">✕</button>
      </header>
      {intro && <p className="muted small">{intro}</p>}
      {children}
      {footer && <footer>{footer(close)}</footer>}
    </dialog>
  )
}
