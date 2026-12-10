import { useState } from 'react'

/** Copia a URL atual, que já carrega tela, período e times. */
export function CopyLink() {
  const [done, setDone] = useState(false)
  return (
    <button
      className={done ? 'ghost icon-btn done' : 'ghost icon-btn'}
      title="Copiar link desta visão (tela, período e times)"
      aria-label={done ? 'Link copiado' : 'Copiar link desta visão'}
      onClick={async () => {
        await navigator.clipboard.writeText(location.href)
        setDone(true)
        setTimeout(() => setDone(false), 2000)
      }}
    >
      {done ? '✓ copiado' : '🔗'}
    </button>
  )
}
