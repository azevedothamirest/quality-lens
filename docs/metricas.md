# Métricas e insights

Código: [`src/core/metrics.ts`](../src/core/metrics.ts) e [`src/core/insights.ts`](../src/core/insights.ts).

## Como cada item é classificado

- **Squad** = prefixo da chave (`GIR-123` → `GIR`). O nome de exibição é configurável.
- **Tipo:** *entrega* (Story, Task…), *bug externo* (Bug, Incidente…) ou *bug interno* (Sub-bug, ou qualquer item com a etiqueta `bug-interno`). Tudo é editável em Configuração.
- **Etapa:** a fazer, desenvolvimento, teste, concluído ou cancelado, a partir do nome do status. Status desconhecido conta como em desenvolvimento; cancelados ficam fora de todas as contas.
- **Mês:** item concluído conta no mês em que foi resolvido; item aberto, no mês em que foi criado.

## Fórmulas

| Métrica | Fórmula |
|---|---|
| % Rejeição (retrabalho) | bugs internos ÷ entregas concluídas |
| % Bugs externos | bugs externos ÷ entregas concluídas |
| 1º ciclo de QA | concluídas sem nenhum bug interno ÷ concluídas |
| Taxa de conclusão | (concluídas + ½ em teste) ÷ iniciadas |
| Eficiência do fluxo | concluídas ÷ iniciadas (mesma fórmula em tela e relatório) |
| Nota | 100 − rejeição×0,5 − externos×1,5 − críticos externos×3, limitado a 0–100 |
| Nota da organização | média dos scores ponderada por entregas; a média simples aparece ao lado e uma diferença ≥ 8 pontos é sinalizada |

"Iniciadas" = em desenvolvimento + em teste + concluídas. "Crítico" = prioridade Highest/High (Crítica/Alta). Sem entrega concluída, todas as taxas são `n/d`.

Faixas da nota: 95+ Excelente · 85+ Bom · 70+ Atenção · 50+ Ruim · abaixo de 50 Crítico.

## Tempos

| Métrica | Como é calculada |
|---|---|
| Tempo de correção | dias da abertura à resolução de cada bug resolvido no período; mostra mediana, média, “90% até” e o mais lento |
| Tempo em teste | dias somados em status de teste por entrega concluída (vem do histórico do Jira ou da coluna “Dias em teste” do CSV) |
| Parte do ciclo em teste | tempo em teste ÷ tempo total da criação à conclusão; acima de 40% o gargalo tende a estar no QA |

## Metas por time

Cada time pode ter metas próprias (Ajustes → Times → Metas). O que ficar vazio usa a meta geral. Os alertas de sequência, fila parada e meta batida usam as metas de cada time.

## Regras de alerta

| Regra | Tipo | Dispara quando | Olha para |
|---|---|---|---|
| `streak-rejection` | 🔴 | rejeição acima da meta por ≥ 3 meses consecutivos (buracos quebram a sequência) | histórico |
| `critical-bugs` | 🔴 | ≥ 1 bug externo crítico | período |
| `epic-hotspot` | 🔴 | um épico concentra ≥ 30% dos bugs (mínimo 3) | período |
| `test-aging` | 🔴 | entrega em teste há mais que o limite (padrão 7 dias) | fila atual |
| `bug-variation` | ⚠️/✅ | taxa externa variou ≥ 1 p.p. vs mês anterior (≥ 5 entregas nos dois) | mês |
| `year-trend` | ⚠️/✅ | tendência (regressão linear) ≥ 0,5 p.p./mês | período ≥ 6 meses |
| `above-median` | ⚠️ | rejeição ≥ 2× a mediana e ≥ 10 p.p. acima (mínimo 3 times) | período |
| `bug-concentration` | ⚠️ | uma time tem ≥ 40% dos bugs | período |
| `untracked` | ⚠️ | ≥ 30% dos bugs sem pai nem épico | período |
| `first-pass` | ⚠️ | 1º ciclo ≥ 15 p.p. abaixo da média | período |
| `best-score` | ✅ | melhor score dos últimos 6 meses | janela de 6 meses |
| `goal-streak` | ✅ | meta de externos cumprida por ≥ 3 meses seguidos, até agora | janela |
| `zero-critical` | ✅ | nenhum crítico com ≥ 5 entregas | período |

Quando a mesma regra dispara em várias times, os alertas viram um card só ("3 de 3 times"). Os alertas são ordenados por gravidade e depois por tamanho do problema. O relatório em PDF deixa de fora o `test-aging`, porque ele descreve a fila de agora, não o período.
