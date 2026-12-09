<div align="center">

<img src="public/favicon.svg" alt="" width="72">

# Quality Lens

### A qualidade do seu time, em foco.

**Painel de qualidade de engenharia para times de QA.<br>Lê as issues do Jira, Trello ou Azure DevOps, transforma em indicadores por time e aponta sozinho onde vale olhar.**

[![CI](https://github.com/azevedothamirest/quality-lens/actions/workflows/ci.yml/badge.svg)](https://github.com/azevedothamirest/quality-lens/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React%2019-1C1C1C?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?logo=vitest&logoColor=white)
![Sem servidor](https://img.shields.io/badge/servidor-n%C3%A3o%20precisa-2ea44f)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-yellow)](LICENSE)

### [▶ Ver a demo online](https://azevedothamirest.github.io/quality-lens/)

[O que faz](#-o-que-faz) ·
[Princípios](#-princípios) ·
[Começar](#-começar) ·
[Seus dados](#-usando-seus-dados) ·
[Métricas](docs/metricas.md) ·
[Arquitetura](docs/arquitetura.md)

</div>

---

> [!NOTE]
> **Tudo roda no navegador.** Não tem servidor nem banco de dados: seus dados ficam no `localStorage` da sua máquina.

## ✨ O que faz

| | Tela | O que mostra |
|---|---|---|
| 📈 | **Visão geral** | Entregas, % de rejeição, % de bugs externos e nota da organização, comparados ao período anterior, com tendência de 12 meses |
| 🚨 | **Alertas** | Ranking por time e **13 regras automáticas** (críticas, de atenção e positivas), cada uma com atalho para os itens que a geraram |
| 🔄 | **Fluxo** | Pipeline a fazer → desenvolvimento → teste → concluído, sprint completion, flow efficiency, 1º ciclo de QA, fila de teste parada e tempo em teste (média, pior caso e quanto do ciclo vai para o QA) |
| 📦 | **Entregas** | Tabela com busca e filtros por etapa e "com bugs" |
| 🐞 | **Ocorrências** | Bugs internos e externos com a origem, tempo de correção por gravidade e por time, e mapa de calor por componente ou épico |
| 📑 | **Relatórios** | Mensal, trimestral, semestral ou anual, de um ou vários times, exportado em PDF pela impressão do navegador |
| ⚙️ | **Configuração** | Importação, metas, nomes dos times e regras de leitura do Jira (tipos, status, etiquetas), tudo pela tela |

E ainda:
- 🎬 **Modo apresentação**: tela cheia passando pelos números, ideal para retrospectivas.
- 🔗 **Compartilhar por link**: o período e os times escolhidos ficam na URL.

## ⚙️ Como funciona

```mermaid
flowchart LR
    A["📄 CSV do Jira"] --> D
    B["🔌 Conectores<br/>Jira · Trello · Azure DevOps"] --> C["📦 quality-lens-export.json"] --> D["🔎 Quality Lens<br/>no navegador"]
    D --> E["📈 Indicadores<br/>por time"]
    D --> F["🚨 Alertas<br/>automáticos"]
    D --> G["📑 Relatórios<br/>em PDF"]
```

## 🧭 Princípios

| | |
|---|---|
| ⚖️ **Números honestos** | Time sem entrega aparece como `n/d`, nunca como 0% nem 100%. Amostra pequena (menos de 5 entregas) é sinalizada e não concorre a destaque |
| 🧮 **Uma fórmula só** | Telas, alertas e relatórios usam o mesmo módulo de cálculo ([`src/core/metrics.ts`](src/core/metrics.ts)) |
| 🎯 **Alertas acionáveis** | Cada alerta traz uma sugestão e um atalho para as issues |
| 🛠️ **Configurável sem código** | Se o seu Jira usa "Homologação" ou um tipo "Bug interno" próprio, é só ajustar na tela |

## 🚀 Começar

Requer **Node.js 20+**.

```bash
npm install
npm run dev
```

Abra <http://localhost:5173>. O app abre com **dados de demonstração** (times fictícios: Girassol, Orquídea e Lavanda).

| Comando | O que faz |
|---|---|
| `npm test` | Testes das regras de negócio (Vitest) |
| `npm run check` | Lint + tipos + testes, o mesmo que roda no GitHub |
| `npm run build` | Build de produção em `dist/` |

## 📥 Usando seus dados

**CSV do Jira:** faça uma busca (JQL), clique em *Exportar → CSV (todos os campos)* e importe em *Ajustes*.

**Integrações diretas:** copie `.env.example` para `.env`, preencha a parte da ferramenta que você usa e rode o comando dela. Ele gera o `quality-lens-export.json`, que você importa em *Ajustes → Integrações*.

| Ferramenta | Comando | Como os dados são lidos |
|---|---|---|
| <img src="https://cdn.simpleicons.org/jira/2684FF" width="14"> **Jira Cloud** | `npm run sync:jira` | projeto → time; tipo, status e prioridade do Jira; pai/épico → origem; componentes |
| <img src="https://cdn.simpleicons.org/trello/0052CC" width="14"> **Trello** | `npm run sync:trello` | quadro → time; coluna → status; etiquetas `bug`, `bug interno`, `alta`, `comp:Nome`, `épico:Nome` |
| <img src="https://cdn.simpleicons.org/azuredevops/0078D7" width="14"> **Azure DevOps** | `npm run sync:azure` | caminho de área → time e componente; severidade/prioridade; pai Épico/Feature → épico |

> [!IMPORTANT]
> As credenciais ficam só na sua máquina: o navegador nunca vê os tokens. Os três conectores calculam o tempo em teste pelo histórico de status (no Azure, ligue `AZURE_HISTORY=true`).

Fórmulas e regras em detalhe: [docs/metricas.md](docs/metricas.md).

## 🗂️ Como o código está organizado

```text
quality-lens/
├── src/
│   ├── core/         ← regras de negócio puras, cada uma com seus testes
│   ├── state/        ← dados, ajustes, filtros e URL
│   ├── components/   ← peças visuais compartilhadas
│   ├── views/        ← uma pasta por tela
│   └── app/          ← casca do app (topo, filtros, rodapé)
└── scripts/          ← conectores do Jira, Trello e Azure DevOps
```

Detalhes e convenções em [docs/arquitetura.md](docs/arquitetura.md).

## 🧰 Stack

React 19 · TypeScript · Vite · Recharts · PapaParse · Vitest · oxlint

---

<div align="center">

Feito por [Thamires Azevedo](https://azevedothamirest.github.io) · QA Sênior · [@qa.thami](https://www.instagram.com/qa.thami/)

<sub>Licença [MIT](LICENSE)</sub>

</div>
