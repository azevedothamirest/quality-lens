# Quality Lens 🔎

> A qualidade do seu time, **em foco**.

Painel de qualidade de engenharia para times de QA. Lê as issues do Jira (CSV ou API), transforma em indicadores por time e aponta sozinho onde vale olhar.

**Tudo roda no navegador.** Não tem servidor nem banco: seus dados ficam no `localStorage` da sua máquina.

## O que ele faz

| Tela | O que mostra |
|---|---|
| **Visão geral** | Entregas, % de rejeição, % de bugs externos e nota da organização, com comparação ao período anterior e tendência de 12 meses |
| **Alertas** | Ranking por time e 13 regras automáticas (críticas, de atenção e positivas), cada uma com atalho para os itens que a geraram |
| **Fluxo** | Pipeline a fazer → desenvolvimento → teste → concluído, sprint completion, flow efficiency, 1º ciclo de QA fila de teste parada e tempo em teste (média, pior caso e quanto do ciclo vai para o QA) |
| **Entregas** | Tabela com busca e filtros por etapa e "com bugs" |
| **Ocorrências** | Bugs internos e externos com a origem, tempo de correção por gravidade e por time, e mapa de calor por componente ou épico |
| **Relatórios** | Mensal, trimestral, semestral ou anual, de uma ou várias times, exportado em PDF pela impressão do navegador |
| **Configuração** | Importação, metas, nomes das times e regras de leitura do Jira (tipos, status, etiquetas), tudo pela tela |

Também dá para **apresentar** (tela cheia, passando pelos números, ideal para retrospectivas) e **compartilhar por link**: período e times escolhidos ficam na URL.

## Princípios

- **Números honestos.** Squad sem entrega aparece como `n/d`, nunca como 0% nem 100%. Amostra pequena (menos de 5 entregas) é sinalizada e não concorre a destaque.
- **Uma fórmula só.** Telas, insights e relatório usam o mesmo módulo de cálculo ([`src/core/metrics.ts`](src/core/metrics.ts)).
- **Alertas acionáveis.** Cada alerta traz uma sugestão e um atalho para as issues.
- **Configurável sem código.** Se o seu Jira usa "Homologação" ou um tipo "Bug interno" próprio, é só ajustar na tela.

## Rodando

Requer **Node.js 20+**.

```bash
npm install
npm run dev
```

Abra http://localhost:5173. O app abre com dados de demonstração (times fictícias: Girassol, Orquídea e Lavanda).

```bash
npm test        # testes das regras de negócio (Vitest)
npm run check   # lint + tipos + testes (o mesmo que roda no GitHub)
npm run build   # build de produção em dist/
```

## Usando seus dados

**CSV do Jira:** faça uma busca (JQL), clique em *Exportar → CSV (todos os campos)* e importe em *Ajustes*.

**Integrações diretas:** copie `.env.example` para `.env`, preencha a parte da ferramenta que você usa e rode o comando dela. Ele gera `quality-lens-export.json`, que você importa em *Ajustes → Integrações*.

| Ferramenta | Comando | Como os dados são lidos |
|---|---|---|
| **Jira Cloud** | `npm run sync:jira` | projeto → time; tipo, status e prioridade do Jira; pai/épico → origem; componentes |
| **Trello** | `npm run sync:trello` | quadro → time; coluna → status; etiquetas `bug`, `bug interno`, `alta`, `comp:Nome`, `épico:Nome` |
| **Azure DevOps** | `npm run sync:azure` | caminho de área → time e componente; severidade/prioridade; pai Épico/Feature → épico |

As credenciais ficam só na sua máquina: o navegador nunca vê os tokens. Os três conectores calculam o tempo em teste pelo histórico de status (no Azure, ligue `AZURE_HISTORY=true`).

Fórmulas e regras estão em [docs/metricas.md](docs/metricas.md).

## Como o código está organizado

```
src/core/        regras de negócio puras, cada uma com seus testes
src/state/       dados, ajustes, filtros e URL
src/components/  peças visuais compartilhadas
src/views/       uma pasta por tela
src/app/         casca do app (topo, filtros, rodapé)
scripts/         conectores do Jira, Trello e Azure DevOps
```

Detalhes e convenções em [docs/arquitetura.md](docs/arquitetura.md).

## Stack

React 19 · TypeScript · Vite · Recharts · PapaParse · Vitest · oxlint

## Licença

[MIT](LICENSE) · feito por [@qa.thami](https://instagram.com/qa.thami)
