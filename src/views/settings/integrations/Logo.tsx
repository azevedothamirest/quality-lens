import type { SourceId } from './catalog'

const LETTER: Record<SourceId, string> = { jira: 'J', trello: 'T', azure: 'A' }

export function Logo({ id }: { id: SourceId }) {
  return <span className={`int-logo int-${id}`} aria-hidden>{LETTER[id]}</span>
}
