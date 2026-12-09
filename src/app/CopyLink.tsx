import { useState } from 'react'

/** Copia a URL atual, que já carrega tela, período e times. */
export function CopyLink() {
  const [done, setDone] = useState(false)
  return (
    <button className="ghost small" onClick={async () => {
      await navigator.clipboard.writeText(location.href)
      setDone(true)
      setTimeout(() => setDone(false), 2000)
    }}>{done ? 'Link copiado ✓' : 'Copiar link desta visão'}</button>
  )
}
