/** As integrações disponíveis e o passo a passo de cada uma (o código delas fica em scripts/providers). */
export type SourceId = 'jira' | 'trello' | 'azure'

export interface Integration {
  id: SourceId
  name: string
  tagline: string
  steps: string[]
  env: { name: string; hint: string; optional?: boolean }[]
  mapping: string[]
}

export const INTEGRATIONS: Integration[] = [
  {
    id: 'jira',
    name: 'Jira',
    tagline: 'Jira Cloud via API, com histórico de status',
    steps: [
      'Crie um token de API em id.atlassian.com → Segurança → Tokens de API.',
      'Copie o arquivo .env.example para .env e preencha a parte do Jira.',
      'Monte a JQL com os projetos que quer acompanhar.',
    ],
    env: [
      { name: 'JIRA_BASE_URL', hint: 'https://sua-empresa.atlassian.net' },
      { name: 'JIRA_EMAIL', hint: 'e-mail da sua conta' },
      { name: 'JIRA_API_TOKEN', hint: 'o token criado no passo 1' },
      { name: 'JIRA_JQL', hint: 'project in (GIR, ORQ) AND updated >= -365d' },
      { name: 'JIRA_EPIC_FIELD', hint: 'só no Jira com “Epic Link” clássico', optional: true },
    ],
    mapping: ['Projeto → time (prefixo da chave)', 'Tipo, status e prioridade do próprio Jira', 'Pai e épico → origem do bug', 'Componentes → mapa de calor'],
  },
  {
    id: 'trello',
    name: 'Trello',
    tagline: 'Um quadro por time, cartões viram itens',
    steps: [
      'Pegue sua chave de API em trello.com/power-ups/admin e gere um token de leitura.',
      'Abra cada quadro: o id está na URL (trello.com/b/ID/nome).',
      'Copie o .env.example para .env e preencha a parte do Trello.',
    ],
    env: [
      { name: 'TRELLO_KEY', hint: 'chave de API' },
      { name: 'TRELLO_TOKEN', hint: 'token de leitura' },
      { name: 'TRELLO_BOARDS', hint: 'idDoQuadro:GIR,outroId:ORQ' },
      { name: 'TRELLO_DONE_LISTS', hint: 'colunas que contam como concluído', optional: true },
    ],
    mapping: ['Quadro → time', 'Coluna → status', 'Etiquetas “bug” / “bug interno” → tipo; “alta”, “crítica”… → prioridade', '“comp:Nome” → componente · “épico:Nome” → épico'],
  },
  {
    id: 'azure',
    name: 'Azure DevOps',
    tagline: 'Azure Boards via API, com bugs, histórias e tarefas',
    steps: [
      'Crie um token de acesso pessoal (PAT) com leitura em Work Items.',
      'Copie o .env.example para .env e preencha a parte do Azure.',
      'Opcional: ligue caminhos de área a prefixos de time em AZURE_TEAMS.',
    ],
    env: [
      { name: 'AZURE_ORG', hint: 'dev.azure.com/ORGANIZAÇÃO' },
      { name: 'AZURE_PROJECT', hint: 'nome do projeto' },
      { name: 'AZURE_PAT', hint: 'token de acesso pessoal' },
      { name: 'AZURE_TEAMS', hint: 'Projeto\\Time:GIR,Projeto\\Outro:ORQ', optional: true },
      { name: 'AZURE_HISTORY', hint: 'true para calcular tempo em teste (mais lento)', optional: true },
    ],
    mapping: ['Caminho de área → time e componente', 'Severidade (bugs) ou prioridade → gravidade', 'Pai do tipo Épico/Feature → épico; outro pai → origem', 'Tags → etiquetas'],
  },
]
