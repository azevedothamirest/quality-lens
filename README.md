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
npm run build   # build de produção em dist/
```

## Usando seus dados

**CSV:** no Jira, faça uma busca (JQL) e clique em *Exportar → CSV (todos os campos)*. Depois, em *Configuração → Importar CSV ou JSON*.

**API do Jira Cloud:** copie `.env.example` para `.env`, preencha a URL, o e-mail, o [token de API](https://id.atlassian.com/manage-profile/security/api-tokens) e a JQL, e rode:

```bash
npm run sync
```

O script gera `jira-export.json`, que você importa pela mesma tela. O token fica só na sua máquina. Esse caminho também traz o histórico de status, o que habilita o alerta de fila parada em teste.

Fórmulas e regras estão em [docs/metricas.md](docs/metricas.md).

## Stack

React 19 · TypeScript · Vite · Recharts · PapaParse · Vitest

## Licença

[MIT](LICENSE) · feito por [@qa.thami](https://instagram.com/qa.thami)
