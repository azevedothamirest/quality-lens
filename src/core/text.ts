/** Textos com número, sempre com a concordância certa ("1 bug", "2 bugs", "0 bugs"). */

/** Número no formato brasileiro (vírgula decimal). */
export const fmtNumber = (v: number, digits = 0) => v.toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: digits })

/** Escolhe a forma da palavra (ou do verbo) para a quantidade: `agree(n, 'piorou', 'pioraram')`. */
export const agree = (n: number, one: string, many: string) => (Math.abs(n) === 1 ? one : many)

/** Quantidade + palavra concordando: `plural(1, 'bug')` → "1 bug"; `plural(3, 'mês', 'meses')` → "3 meses". */
export const plural = (n: number, one: string, many = `${one}s`) => `${fmtNumber(n)} ${agree(n, one, many)}`
