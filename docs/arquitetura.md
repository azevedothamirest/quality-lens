# Arquitetura

O Quality Lens roda inteiro no navegador. Não tem servidor: os dados ficam no `localStorage`, e as integrações são comandos que você roda na sua máquina e geram um arquivo para importar.

```
src/
├── core/         regras de negócio, sem React (testadas com Vitest)
├── state/        estado global: dados, ajustes, filtros, URL, tema
├── hooks/        hooks reutilizáveis (paginação, impressão)
├── components/   peças visuais usadas por várias telas
├── views/        uma pasta por tela
├── app/          casca: topo, filtros, rodapé, troca de tela
└── styles/       CSS por camada (cores → base → estrutura → peças → telas)
scripts/
├── sync.mjs      comando `npm run sync:<ferramenta>`
└── providers/    um conector por ferramenta (Jira, Trello, Azure DevOps)
```

## As camadas e quem pode importar quem

```
core  ←  state  ←  hooks / components  ←  views  ←  app
```

Cada camada só importa das que estão à esquerda dela.

- **`core/`** é TypeScript puro: recebe dados e devolve números. Não importa React nem nada de fora de `core/`. É aqui que mora tudo o que precisa estar certo, por isso cada arquivo tem o seu `.test.ts` ao lado.
  - `classify.ts`: transforma um item cru (`RawIssue`) em item classificado (`Issue`), com etapa, tipo, prioridade e time.
  - `period.ts`: meses, trimestres, semestres e anos.
  - `metrics.ts`: rejeição, bugs externos, 1º ciclo, nota de qualidade.
  - `insights.ts`: as regras dos alertas automáticos.
  - `timing.ts`: tempo de correção, tempo em teste, mapa de calor.
  - `csv.ts` e `importFile.ts`: leitura dos arquivos importados.
  - `demo.ts`: os dados de demonstração (sempre iguais, para os testes não variarem).
  - `testing.ts`: atalhos para montar itens nos testes.
- **`state/`** guarda os dados e os filtros. As telas usam `useStore()` (tudo) ou `useScoped()` (só os itens dos times selecionados). A URL (`#tela?periodo=…&times=…`) é lida e escrita aqui, em `url.ts`, e tudo o que vai para o `localStorage` passa por `storage.ts`.
- **`components/`** são peças sem regra de negócio própria: `Card`, `Kpi`, `Modal`, `IssueTable`, `Pager`… Importe sempre pelo índice: `import { Card, Modal } from '../../components'`. Os textos exibidos para valores internos (como "Em teste" e "Crítica") ficam em `labels.ts`.
- **`views/`** são as telas. Cada pasta tem a tela principal e as peças que só ela usa.

## Convenções

- **Nomes na interface em português**; no código, nomes em inglês curtos (`delivered`, `rejection`).
- **Exports nomeados**, sem `export default`. Um componente por arquivo, com o nome do arquivo igual ao do componente.
- **Popups** usam `<Modal>`. Ele fecha com Esc, clique fora ou o botão ✕, e entrega `close` para o rodapé.
- **Listas** usam `usePaged(lista)`, com no máximo 10 itens por página. Ao imprimir, a lista sai completa.
- **Cálculos** ficam em `core/` e ganham teste. A tela só chama a função e mostra o resultado.
- **`null` significa "sem dado"** e aparece como `n/d`. Nunca vira 0.

## Antes de enviar uma mudança

```bash
npm run check   # lint + tipos + testes
```

O GitHub roda a mesma verificação (e o build) a cada envio para `main` e em cada pull request.

## Testes de ponta a ponta

`e2e/` tem os testes do Playwright (`npm run test:e2e`). Eles sobem o build com `vite preview`, rodam em dois perfis (computador e celular) e passam cada tela pelo axe (WCAG 2.1 AA). Use papéis e nomes acessíveis nos seletores (`getByRole`), não classes: se o teste não acha o elemento pelo nome, um leitor de tela também não acha.
