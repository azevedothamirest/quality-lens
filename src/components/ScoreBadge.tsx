import { scoreBand } from '../core/metrics'

export function ScoreBadge({ score }: { score: number | null }) {
  const b = scoreBand(score)
  return <span className={`badge bg-${b.tone}`} title={b.label}>{score ?? 'n/d'}</span>
}

