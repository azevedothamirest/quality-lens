import type { ReactNode } from 'react'

/** Cabeçalho curto das telas internas: nome, uma linha do que a tela mostra e o contexto (período). */
export function PageHeader({ title, description, context }: { title: string; description: string; context?: ReactNode }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {context && <span className="page-context">{context}</span>}
    </header>
  )
}
