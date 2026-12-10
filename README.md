<div align="center">

<a href="https://azevedothamirest.github.io/quality-lens/"><img src="docs/img/banner.svg" alt="Quality Lens: a qualidade do seu time, em foco" width="100%"></a>

<br>

<a href="https://azevedothamirest.github.io/quality-lens/"><img src="https://img.shields.io/badge/%E2%96%B6%20%20Ver%20a%20demo%20online-a78bfa?style=for-the-badge&labelColor=0a0a0a" alt="Ver a demo online" height="38"></a>

<br><br>

[![Verificação](https://img.shields.io/github/actions/workflow/status/azevedothamirest/quality-lens/ci.yml?branch=main&label=testes&style=flat-square&labelColor=0a0a0a&color=22d760)](https://github.com/azevedothamirest/quality-lens/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-a78bfa?style=flat-square&labelColor=0a0a0a&logo=react&logoColor=a78bfa)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-a78bfa?style=flat-square&labelColor=0a0a0a&logo=typescript&logoColor=a78bfa)
![Vite](https://img.shields.io/badge/Vite-build-a78bfa?style=flat-square&labelColor=0a0a0a&logo=vite&logoColor=a78bfa)
![Sem servidor](https://img.shields.io/badge/servidor-n%C3%A3o%20precisa-22d760?style=flat-square&labelColor=0a0a0a)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-22d760?style=flat-square&labelColor=0a0a0a)](LICENSE)

<br>

**Painel de qualidade de engenharia para times de QA.**<br>
Lê as issues do Jira, Trello ou Azure DevOps, transforma em indicadores por time<br>e aponta sozinho onde vale olhar.

<br>

[O que faz](#-o-que-faz) &nbsp;·&nbsp;
[Princípios](#-princípios) &nbsp;·&nbsp;
[Começar](#-começar) &nbsp;·&nbsp;
[**Guia de uso**](docs/guia-de-uso.md) &nbsp;·&nbsp;
[Seus dados](#-usando-seus-dados) &nbsp;·&nbsp;
[Métricas](docs/metricas.md) &nbsp;·&nbsp;
[Arquitetura](docs/arquitetura.md)

</div>

---

> [!NOTE]
> **Tudo roda no navegador.** Não tem servidor nem banco de dados: seus dados ficam no `localStorage` da sua máquina.

## ✨ O que faz

O app é dividido em **4 tópicos**, cada um com suas sub-áreas:

### 📊 Painel
| Tela | O que mostra |
|---|---|
| **Visão geral** | Entregas, retrabalho, bugs em produção e nota da organização, comparados ao período anterior, com 12 meses de histórico e marcos anotados |
| **Tendência** | Para onde cada indicador vai se o ritmo dos últimos 6 meses continuar: *"nesse ritmo, bate a meta em março"*, com a projeção tracejada no gráfico |
| **Primeiros passos** | Roteiro para quem chegou agora: o time que mais precisa de ajuda, o indicador mais longe da meta, o alerta mais grave e combinar metas. Dá para marcar o que já viu |

### 🎯 Qualidade
| Tela | O que mostra |
|---|---|
| **Alertas** | **13 regras automáticas** (críticas, de atenção e positivas), cada uma com sugestão e atalho para os itens que a geraram |
| **Ocorrências** | Bugs internos e em produção, tempo de correção por gravidade e por time, mapa de calor por componente ou épico |
| **Times** | Ranking pela nota de qualidade e cada métrica contra a meta do time |

### 📦 Entregas
| Tela | O que mostra |
|---|---|
| **Fluxo** | A fazer → desenvolvimento → teste → concluído, eficiência do fluxo, aprovação no 1º ciclo, fila de teste parada e tempo em teste |
| **Entregas** | Tabela com busca e filtros por etapa e "com bugs" |
| **Sprints e versões** | A mesma leitura de qualidade recortada por sprint ou por versão lançada |

### 📑 Relatórios
| Tela | O que mostra |
|---|---|
| **Relatório do período** | Mensal, trimestral, semestral ou anual, de um ou vários times, em **PDF com capa e cores da marca** |
| **Comparar períodos** | Dois períodos lado a lado, indicador por indicador, com o que melhorou e o que piorou |

E ainda:
- 🗓️ **Filtro de período compacto**: escolha o ano e depois o mês, trimestre ou semestre daquele ano.
- 🎬 **Modo apresentação**: tela cheia passando pelos números, ideal para retrospectivas.
- 🔗 **Compartilhar por link**: o período e os times escolhidos ficam na URL.
- 🌗 **Tema claro e escuro**, com contraste acima de 4,5:1 nos dois, e layout para celular.
- ⚙️ **Ajustes pela tela**: importação, integrações, metas gerais e por time, nomes dos times, regras de leitura e marcos.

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

> [!TIP]
> **Vai usar com os dados da sua empresa?** Siga o [📘 Guia de uso](docs/guia-de-uso.md): instalação, Jira/Trello/Azure, configuração e privacidade, passo a passo.

Requer **Node.js 20+**.

```bash
npm install
npm run dev
```

Abra <http://localhost:5173>. O app abre com **dados de demonstração** (times fictícios: Girassol, Orquídea e Lavanda).

| Comando | O que faz |
|---|---|
| `npm test` | Testes das regras de negócio (Vitest) |
| `npm run test:e2e` | Testes de ponta a ponta e de acessibilidade (Playwright + axe), no computador e no celular |
| `npm run check` | Lint + tipos + testes, o mesmo que roda no GitHub |
| `npm run build` | Build de produção em `dist/` |

## 🧪 Qualidade do próprio projeto

Um painel de QA precisa ser testado como um produto de verdade:

| Camada | Ferramenta | O que cobre |
|---|---|---|
| **Regras de negócio** | Vitest | Fórmulas, alertas, tendência, sprints, importação de CSV e dos conectores |
| **Ponta a ponta** | Playwright | Navegação, filtros, links compartilhados, popups, importação, apresentação e as telas novas, no **computador e no celular** |
| **Acessibilidade** | axe-core | Todas as telas, tema claro e popups contra **WCAG 2.1 AA** (contraste, rótulos, teclado) |

Tudo roda no GitHub a cada envio. Quando um teste de ponta a ponta falha, o relatório do Playwright fica disponível para download na execução.

## 📥 Usando seus dados

**CSV do Jira:** faça uma busca (JQL), clique em *Exportar → CSV (todos os campos)* e importe em *Ajustes*.

**Integrações diretas:** copie `.env.example` para `.env`, preencha a parte da ferramenta que você usa e rode o comando dela. Ele gera o `quality-lens-export.json`, que você importa em *Ajustes → Integrações*.

| Ferramenta | Comando | Como os dados são lidos |
|---|---|---|
| <img src="https://cdn.simpleicons.org/jira/2684FF" width="14"> **Jira Cloud** | `npm run sync:jira` | projeto → time; tipo, status e prioridade do Jira; pai/épico → origem; componentes; sprint e *Fix version* |
| <img src="https://cdn.simpleicons.org/trello/0052CC" width="14"> **Trello** | `npm run sync:trello` | quadro → time; coluna → status; etiquetas `bug`, `bug interno`, `alta`, `comp:Nome`, `épico:Nome`, `sprint:Nome`, `versão:Nome` |
| <img src="https://cdn.simpleicons.org/azuredevops/0078D7" width="14"> **Azure DevOps** | `npm run sync:azure` | caminho de área → time e componente; severidade/prioridade; pai Épico/Feature → épico; iteração → sprint |

> [!IMPORTANT]
> As credenciais ficam só na sua máquina: o navegador nunca vê os tokens. Os três conectores calculam o tempo em teste pelo histórico de status (no Azure, ligue `AZURE_HISTORY=true`).

### 🔒 Seus dados não saem da sua máquina

- **Sem servidor:** o que você importa fica só no navegador; o link compartilhado leva apenas o período e os times.
- **Aviso no topo:** com dados reais carregados, aparece *"🔒 dados reais, não compartilhe"*, para lembrar antes de um print ou PDF.
- **Apagar meus dados:** em *Ajustes*, um botão apaga dados, nomes dos times, metas e marcos deste navegador.
- **Nada vai para o Git:** `.env`, CSV, planilhas, PDFs e arquivos de exportação estão no `.gitignore`.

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

React 19 · TypeScript · Vite · Recharts · PapaParse · Vitest · Playwright · axe-core · oxlint

---

<div align="center">

Feito por [Thamires Azevedo](https://azevedothamirest.github.io) · QA Sênior · [@qa.thami](https://www.instagram.com/qa.thami/)

<sub>Licença [MIT](LICENSE)</sub>

</div>
