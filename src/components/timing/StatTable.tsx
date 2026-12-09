import { fmtDays, type stats } from '../../core/timing'

/** Linha de estatísticas de tempo: quantidade, média, mediana, 90% e máximo. */
export function StatRow({ label, s }: { label: string; s: ReturnType<typeof stats> }) {
  return (
    <tr>
      <td><strong>{label}</strong></td>
      <td>{s.count}</td>
      <td>{fmtDays(s.avg)}</td>
      <td>{fmtDays(s.median)}</td>
      <td>{fmtDays(s.p90)}</td>
      <td className="muted">{fmtDays(s.max)}</td>
    </tr>
  )
}

/** Cabeçalho da tabela de tempos; `first` é o rótulo da 1ª coluna. */
export const StatHead = ({ first }: { first: string }) => (
  <thead className="mono"><tr><th>{first}</th><th>Bugs</th><th>Média</th><th>Mediana</th><th title="90% dos bugs foram corrigidos até aqui">90% até</th><th>Mais lento</th></tr></thead>
)

