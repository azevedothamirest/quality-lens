# 📘 Guia de uso: do zero ao primeiro relatório

Este guia explica **passo a passo** como uma empresa pode usar o Quality Lens com os próprios dados, **sem expor nada**. Não é preciso saber programar: é só seguir na ordem.

> [!TIP]
> Quer só ver como é? Abra a [demo online](https://azevedothamirest.github.io/quality-lens/). Ela usa times fictícios (Girassol, Orquídea e Lavanda) e não precisa de instalação.

## Sumário

1. [Antes de começar: como a privacidade funciona](#1-antes-de-começar-como-a-privacidade-funciona)
2. [Checklist para aprovar o uso na empresa](#2-checklist-para-aprovar-o-uso-na-empresa)
3. [Instalar](#3-instalar)
4. [Trazer os dados da empresa](#4-trazer-os-dados-da-empresa)
5. [Ensinar o app a ler os dados](#5-ensinar-o-app-a-ler-os-dados)
6. [Nomes dos times e metas](#6-nomes-dos-times-e-metas)
7. [Conferir se os números fazem sentido](#7-conferir-se-os-números-fazem-sentido)
8. [Uso no dia a dia](#8-uso-no-dia-a-dia)
9. [Compartilhar resultados com segurança](#9-compartilhar-resultados-com-segurança)
10. [Encerrar o uso: apagar tudo](#10-encerrar-o-uso-apagar-tudo)
11. [Problemas comuns](#11-problemas-comuns)
12. [Perguntas frequentes](#12-perguntas-frequentes)

---

## 1. Antes de começar: como a privacidade funciona

O Quality Lens foi feito para que **os dados nunca saiam do computador de quem usa**.

```mermaid
flowchart LR
    A["🏢 Jira / Azure / Trello<br/>da empresa"] -- "CSV ou conector<br/>(só leitura)" --> B["💻 Computador<br/>de quem usa"]
    B --> C["🌐 Navegador<br/>(Quality Lens)"]
    C -. "❌ nada é enviado" .-> D["Internet / servidores / GitHub"]
```

| Pergunta | Resposta |
|---|---|
| Existe servidor ou banco de dados? | **Não.** O app roda inteiro no navegador. |
| Onde ficam os dados importados? | No armazenamento local do navegador (`localStorage`), **só naquele computador e naquele navegador**. |
| O app envia algo para a internet? | **Não.** Não tem análise de uso, rastreamento nem envio de dados. |
| E o link "copiar link"? | Leva só o **período** e os **times escolhidos** (ex.: `?periodo=2026-Q1&times=GIR`). Nunca leva issues nem números. |
| Onde ficam os tokens de acesso? | No arquivo `.env`, **só no seu computador**. O navegador nunca vê os tokens. |
| Os dados podem ir parar no GitHub por engano? | O `.gitignore` bloqueia `.env`, CSV, planilhas, PDFs e arquivos de exportação. Mesmo assim, siga as regras da seção 9. |

> [!IMPORTANT]
> A única forma de os dados saírem do computador é **alguém compartilhar** um print, PDF ou arquivo. Por isso o app mostra o aviso **"🔒 dados reais, não compartilhe"** no topo sempre que há dados reais carregados.

---

## 2. Checklist para aprovar o uso na empresa

Antes de usar dados reais, combine com a sua liderança ou com o time de segurança. Leve esta lista pronta:

- [ ] **O que é:** painel de indicadores de qualidade (retrabalho, bugs em produção, fluxo) que roda **localmente**, sem servidor.
- [ ] **Dados usados:** chave, tipo, título, status, prioridade, datas, item pai/épico, componentes, sprint e versão das issues. **Não guarda** comentários, descrições, anexos nem dados de pessoas (responsável, relator ou quem mudou o status).
- [ ] **Acesso:** CSV exportado manualmente (**não precisa de token**) ou token de API **só de leitura**.
- [ ] **Armazenamento:** só no navegador do computador da empresa; botão para apagar tudo.
- [ ] **Código aberto:** licença MIT, dá para auditar em <https://github.com/azevedothamirest/quality-lens>.
- [ ] **Onde vai rodar:** no **computador da empresa**, com o projeto instalado localmente (seção 3).

> [!TIP]
> Se a empresa não permitir tokens de API, use **só o CSV** (seção 4, opção A). Ele funciona com todas as telas.

---

## 3. Instalar

Faça isso **no computador da empresa**. Leva uns 5 minutos.

### 3.1 Instalar o Node.js (uma vez só)

1. Acesse <https://nodejs.org> e baixe a versão **LTS** (20 ou mais nova).
2. Instale com as opções padrão.
3. Abra o **Terminal** (Mac) ou o **Prompt de Comando / PowerShell** (Windows) e confira:

   ```bash
   node --version
   ```

   Deve aparecer algo como `v22.x.x`. Se aparecer erro, reinicie o computador e tente de novo.

> [!NOTE]
> Se o computador for gerenciado pela TI e você não puder instalar programas, peça o Node.js LTS para a TI. Ele é uma ferramenta comum de desenvolvimento.

### 3.2 Baixar o Quality Lens

**Com Git:**

```bash
git clone https://github.com/azevedothamirest/quality-lens.git
cd quality-lens
```

**Sem Git:** no [repositório](https://github.com/azevedothamirest/quality-lens), clique em **Code → Download ZIP**, descompacte e abra o Terminal dentro da pasta.

### 3.3 Instalar e abrir

```bash
npm install
npm run dev
```

Abra <http://localhost:5173> no navegador. Você vai ver o painel com a **demonstração** (selo amarelo "demonstração" no topo).

> [!TIP]
> Para abrir de novo outro dia: abra o Terminal na pasta do projeto e rode só `npm run dev`. Os dados e ajustes continuam salvos no navegador.

### 3.4 Separar uma pasta para os arquivos da empresa

Crie uma pasta **fora** do projeto para guardar CSVs, exports e PDFs. Por exemplo:

```text
Documentos/
├── quality-lens/          ← o projeto (código)
└── quality-lens-dados/    ← arquivos da empresa (CSV, export, PDFs)
```

Assim nada da empresa fica perto do código.

---

## 4. Trazer os dados da empresa

Escolha **uma** das opções.

### Opção A: CSV do Jira (mais simples, sem token) ⭐ recomendada para começar

1. No Jira, vá em **Filtros → Pesquisa avançada** (busca por JQL).
2. Busque os projetos dos times dos últimos 12 meses:

   ```text
   project in (ABC, XYZ) AND updated >= -365d
   ```

3. Clique em **Exportar → Exportar CSV (todos os campos)**.
4. Salve o arquivo na pasta `quality-lens-dados/`.
5. No Quality Lens: **⚙ Ajustes → Dados e integrações → Importar CSV ou JSON** e escolha o arquivo.
6. Vai aparecer "X itens importados", e o aviso **"🔒 dados reais, não compartilhe"** surge no topo.

> [!NOTE]
> O CSV aceita colunas em português ou inglês (`Chave`/`Issue key`, `Status`/`Situação`, `Sprint`, `Fix version` etc.). Outras ferramentas também funcionam, desde que o CSV tenha ao menos chave, tipo, status e data de criação.

### Opção B: conector direto (Jira Cloud, Trello ou Azure DevOps)

Use quando quiser atualizar com um comando, sem exportar na mão. Também traz o **tempo em teste**, calculado pelo histórico de status.

**Passo 1. Criar o `.env`**

```bash
cp .env.example .env
```

(No Windows: `copy .env.example .env`.) Abra o `.env` num editor de texto e preencha **só a parte da sua ferramenta**.

**Passo 2. Gerar o token (só leitura)**

<details>
<summary><b>Jira Cloud</b></summary>

1. Acesse <https://id.atlassian.com/manage-profile/security/api-tokens> → **Criar token de API**.
2. Dê um nome ("Quality Lens") e, se a opção existir, uma **validade curta** (ex.: 30 dias).
3. No `.env`:

   ```ini
   JIRA_BASE_URL=https://sua-empresa.atlassian.net
   JIRA_EMAIL=seu.email@empresa.com
   JIRA_API_TOKEN=cole-o-token-aqui
   JIRA_JQL=project in (ABC, XYZ) AND updated >= -365d
   ```

4. Opcionais: `JIRA_EPIC_FIELD` (campo de épico em projetos antigos) e `JIRA_SPRINT_FIELD` (padrão `customfield_10020`).

O token herda as suas permissões. Ele só **lê**: o Quality Lens nunca altera nada no Jira.
</details>

<details>
<summary><b>Trello</b></summary>

1. Em <https://trello.com/power-ups/admin>, crie um Power-Up para obter a **chave (key)** e gere um **token** com permissão **read**.
2. No `.env`:

   ```ini
   TRELLO_KEY=sua-chave
   TRELLO_TOKEN=seu-token
   TRELLO_BOARDS=idDoQuadro1:ABC,idDoQuadro2:XYZ
   ```

   O id do quadro está na URL: `trello.com/b/`**`idDoQuadro`**`/nome`. O prefixo (ABC) vira o código do time.

3. Etiquetas que o app entende: `bug`, `bug interno`, `alta`, `comp:Nome`, `épico:Nome`, `sprint:Nome`, `versão:Nome`.
</details>

<details>
<summary><b>Azure DevOps</b></summary>

1. Em **User settings → Personal access tokens → New token**, escolha o escopo **Work Items: Read** e uma validade curta.
2. No `.env`:

   ```ini
   AZURE_ORG=sua-organizacao
   AZURE_PROJECT=SeuProjeto
   AZURE_PAT=cole-o-token-aqui
   AZURE_TEAMS=SeuProjeto\TimeA:ABC,SeuProjeto\TimeB:XYZ
   AZURE_HISTORY=true
   ```

   `AZURE_TEAMS` liga o caminho de área ao código do time. `AZURE_HISTORY=true` calcula o tempo em teste (fica mais lento).
</details>

**Passo 3. Rodar o conector, salvando fora do projeto**

```bash
QL_OUTPUT=../quality-lens-dados/export.json npm run sync:jira
```

(Troque `jira` por `trello` ou `azure`. No Windows PowerShell: `$env:QL_OUTPUT="..\quality-lens-dados\export.json"; npm run sync:jira`.)

**Passo 4. Importar:** em **⚙ Ajustes → Importar CSV ou JSON**, escolha o `export.json`.

> [!WARNING]
> **Nunca** compartilhe, cole em chat ou faça commit do `.env`. Ele já está no `.gitignore`. Quando terminar de usar, **revogue o token** na ferramenta.

---

## 5. Ensinar o app a ler os dados

Cada empresa chama as coisas de um jeito. Vá em **⚙ Ajustes → Leitura dos dados**:

| O que ajustar | Exemplo | Por quê |
|---|---|---|
| **Status "em teste"** | `Em QA`, `Homologação`, `Testing` | Para o Fluxo e o tempo em teste |
| **Status "concluído"** | `Done`, `Pronto`, `Em produção` | Para contar entregas |
| **Status "cancelado"** | `Cancelado`, `Won't do` | Para tirar da conta |
| **Tipos de entrega** | `História`, `Tarefa`, `Story` | O que conta como entrega |
| **Tipos de bug interno** | `Sub-bug`, `Bug de QA` | Bugs achados **antes** de ir para produção (viram retrabalho) |
| **Tipos de bug em produção** | `Bug`, `Incidente` | Bugs que **escaparam** para os clientes |
| **Etiquetas de bug interno** | `bug-interno`, `achado-qa` | Quando a empresa marca por etiqueta em vez de tipo |

> [!TIP]
> Não sabe os nomes exatos? Abra o CSV numa planilha e veja os valores das colunas **Status** e **Tipo de item**. Qualquer status que não for mapeado é tratado como "em desenvolvimento".

---

## 6. Nomes dos times e metas

Em **⚙ Ajustes → Metas e times**:

1. **Nomes:** troque os códigos (`ABC`) pelos nomes dos times (`Pagamentos`, `Onboarding`…). O código vem do prefixo da chave (`ABC-123` → `ABC`).
2. **Metas gerais:** os padrões (retrabalho até 20%, bugs em produção até 10%, 1º ciclo de pelo menos 80%) são só ponto de partida.
3. **Metas por time:** clique em **Metas** ao lado de um time para dar metas próprias. O que ficar vazio usa a meta geral.
4. Clique em **Salvar configuração**.

> [!IMPORTANT]
> **Combine as metas com os times.** Meta imposta vira briga com o número. Meta combinada vira conversa sobre melhoria.

---

## 7. Conferir se os números fazem sentido

Antes de mostrar para alguém, confira:

- [ ] **Entregas → Fluxo:** tem itens em "Em teste" e "Concluído"? Se tudo estiver em "Em desenvolvimento", falta mapear status (seção 5).
- [ ] **Painel → Visão geral:** o número de entregas do mês bate com o que o time lembra?
- [ ] **Qualidade → Ocorrências:** os bugs estão separados em internos e em produção? Se não, ajuste os tipos (seção 5).
- [ ] **Clique em qualquer número:** você vê a lista de itens por trás e confirma um a um.
- [ ] **`n/d` em algum lugar?** Significa "sem base" (por exemplo, nenhuma entrega no período). Não é erro.

---

## 8. Uso no dia a dia

| Quando | O que fazer | Onde |
|---|---|---|
| **Primeira semana** | Ver por onde começar | Painel → **Primeiros passos** |
| **Toda semana** | Olhar alertas e fila de teste parada | Qualidade → **Alertas**; Entregas → **Fluxo** |
| **Fim de sprint** | Ver o retrabalho da sprint | Entregas → **Sprints e versões** |
| **Fim do mês** | Gerar o relatório em PDF | Relatórios → **Relatório do período** → Gerar PDF |
| **Retrospectiva** | Mostrar em tela cheia | Relatórios → **Apresentar** |
| **Planejamento** | Ver para onde os indicadores vão | Painel → **Tendência** |
| **Depois de uma mudança** | Comparar antes e depois | Relatórios → **Comparar períodos** |
| **Algo explica um pico** | Anotar um marco | ⚙ Ajustes → **Marcos** |

**Atualizar os dados:** exporte o CSV de novo (ou rode o conector) e importe. Os ajustes, metas e marcos continuam salvos.

---

## 9. Compartilhar resultados com segurança

| ✅ Pode | ❌ Não pode |
|---|---|
| Mandar PDF/print **pelos canais internos** da empresa | Postar prints com dados reais em redes sociais ou portfólio |
| Compartilhar o **link** do app com colegas (ele não leva dados) | Enviar o CSV, o `export.json` ou o `.env` para fora |
| Apresentar na retro com o **modo apresentação** | Guardar arquivos da empresa dentro da pasta do projeto |
| Mostrar o projeto em portfólio **com a demonstração** | Fazer commit de qualquer arquivo de dados |

> [!NOTE]
> Um colega que abre o seu link **não vê os seus dados**: vê os dados que estiverem no navegador dele (ou a demonstração). Para ver os mesmos números, ele precisa importar o mesmo arquivo.

**Antes de mandar qualquer print, confira:**
- [ ] O destinatário é da empresa?
- [ ] O canal é interno (e-mail, chat ou drive corporativo)?
- [ ] O print mostra só o necessário?

---

## 10. Encerrar o uso: apagar tudo

Ao sair da empresa, trocar de computador ou terminar um projeto:

1. **No app:** ⚙ Ajustes → Dados e integrações → **Apagar meus dados** → confirmar. Isso remove dados, nomes dos times, metas e marcos deste navegador.
2. **Arquivos:** apague a pasta `quality-lens-dados/` e o arquivo `.env`.
3. **Tokens:** revogue o token na ferramenta (Jira, Trello ou Azure).
4. **Outros navegadores:** se você usou o app em mais de um navegador, repita o passo 1 em cada um.

---

## 11. Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| `npm: command not found` | Node.js não instalado | Seção 3.1 |
| "Arquivo inválido" ao importar | CSV sem as colunas mínimas ou JSON corrompido | Exporte com **todos os campos**; gere o export de novo |
| Tudo aparece em "Em desenvolvimento" | Status não mapeados | Seção 5 |
| Nenhum bug interno | Tipo ou etiqueta de bug interno não configurado | Seção 5 |
| "Sprints e versões" vazio | Itens sem sprint/versão, ou campo de sprint diferente | Confira `JIRA_SPRINT_FIELD`; no CSV, exporte com a coluna Sprint |
| Conector dá erro 401/403 | Token errado, expirado ou sem permissão | Gere um token novo e confira o e-mail e a URL |
| Tempo em teste vazio | O CSV não tem histórico de status | Use o conector (no Azure, `AZURE_HISTORY=true`) |
| Times com nome estranho (códigos) | Nomes não configurados | Seção 6 |

---

## 12. Perguntas frequentes

**Preciso de servidor ou de alguém da TI para hospedar?**
Não. Roda no seu computador com `npm run dev`.

**Vários QAs podem usar?**
Sim. Cada pessoa instala e importa no próprio computador. Os dados não são compartilhados entre navegadores.

**Posso usar a demo online com dados reais?**
Tecnicamente os dados também ficariam só no seu navegador. Mesmo assim, prefira a instalação local no computador da empresa: fica mais fácil de explicar e aprovar com a segurança.

**O app guarda dados pessoais?**
Não. Ele não guarda responsável, relator, comentários, descrições nem anexos, só os campos da seção 2. O histórico de status que o conector busca vem com o autor de cada mudança, mas o app usa só as datas e descarta o resto.

**Quanto custa?**
Nada. É código aberto (licença MIT).

**Como as métricas são calculadas?**
Veja [docs/metricas.md](metricas.md).
