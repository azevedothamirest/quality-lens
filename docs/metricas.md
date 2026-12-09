# Métricas e insights

Código: [`src/core/metrics.ts`](../src/core/metrics.ts) e [`src/core/insights.ts`](../src/core/insights.ts).

## Como cada item é classificado

- **Squad** = prefixo da chave (`GIR-123` → `GIR`). O nome de exibição é configurável.
- **Tipo:** *entrega* (Story, Task…), *bug externo* (Bug, Incidente…) ou *bug interno* (Sub-bug, ou qualquer item com a label `bug-interno`). Tudo é editável em Configuração.
- **Etapa:** backlog, dev, teste, concluído ou cancelado, a partir do nome do status. Status desconhecido conta como dev; cancelados ficam fora de todas as contas.
- **Mês:** item concluído conta no mês em que foi resolvido; item aberto, no mês em que foi criado.

## Fórmulas

| Métrica | Fórmula |
|---|---|
| % Rejeição (retrabalho) | bugs internos ÷ entregas concluídas |
| % Bugs externos | bugs externos ÷ entregas concluídas |
| 1º ciclo de QA | concluídas sem nenhum bug interno ÷ concluídas |
| Sprint completion | (concluídas + ½ em teste) ÷ iniciadas |
| Flow efficiency | concluídas ÷ iniciadas (mesma fórmula em tela e relatório) |
| Score | 100 − rejeição×0,5 − externos×1,5 − críticos externos×3, limitado a 0–100 |
| Score da organização | média dos scores ponderada por entregas; a média simples aparece ao lado e uma diferença ≥ 8 pontos é sinalizada |

"Iniciadas" = em dev + em teste + concluídas. "Crítico" = prioridade Highest/High (Crítica/Alta). Sem entrega concluída, todas as taxas são `n/d`.

Faixas do score: 95+ Excelente · 85+ Bom · 70+ Atenção · 50+ Ruim · abaixo de 50 Crítico.

## Regras de insight

| Regra | Tipo | Dispara quando | Olha para |
|---|---|---|---|
| `streak-rejection` | 🔴 | rejeição acima da meta por ≥ 3 meses consecutivos (buracos quebram a sequência) | histórico |
| `critical-bugs` | 🔴 | ≥ 1 bug externo crítico | período |
| `epic-hotspot` | 🔴 | um épico concentra ≥ 30% dos bugs (mínimo 3) | período |
| `test-aging` | 🔴 | entrega em teste há mais que o limite (padrão 7 dias) | fila atual |
| `bug-variation` | ⚠️/✅ | taxa externa variou ≥ 1 p.p. vs mês anterior (≥ 5 entregas nos dois) | mês |
| `year-trend` | ⚠️/✅ | tendência (regressão linear) ≥ 0,5 p.p./mês | período ≥ 6 meses |
| `above-median` | ⚠️ | rejeição ≥ 2× a mediana e ≥ 10 p.p. acima (mínimo 3 squads) | período |
| `bug-concentration` | ⚠️ | uma squad tem ≥ 40% dos bugs | período |
| `untracked` | ⚠️ | ≥ 30% dos bugs sem pai nem épico | período |
| `first-pass` | ⚠️ | 1º ciclo ≥ 15 p.p. abaixo da média | período |
| `best-score` | ✅ | melhor score dos últimos 6 meses | janela de 6 meses |
| `goal-streak` | ✅ | meta de externos cumprida por ≥ 3 meses seguidos, até agora | janela |
| `zero-critical` | ✅ | nenhum crítico com ≥ 5 entregas | período |

Quando a mesma regra dispara em várias squads, os alertas viram um card só ("3 de 3 squads"). Os insights são ordenados por gravidade e depois por tamanho do problema. O relatório em PDF deixa de fora o `test-aging`, porque ele descreve a fila de agora, não o período.
