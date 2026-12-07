import type { ExecucaoMetaRecord, ExecucaoStatusDerivado } from '@/types'

/**
 * Converte 'MM/AAAA' em um número comparável (AAAA*12 + M). Aceita variações
 * tolerantes ('7/2026', '07/2026'), datas ISO e texto livre — devolve null
 * quando não dá para interpretar.
 */
export function competenciaParaChave(comp?: string | null): number | null {
  if (!comp) return null
  const texto = String(comp).trim()
  let m: RegExpMatchArray | null

  // MM/AAAA ou M/AAAA
  m = texto.match(/^(\d{1,2})\/(\d{4})$/)
  if (m) {
    const mes = parseInt(m[1], 10)
    const ano = parseInt(m[2], 10)
    if (mes >= 1 && mes <= 12) return ano * 12 + (mes - 1)
    return null
  }

  // YYYY-MM (ISO-ish)
  m = texto.match(/^(\d{4})-(\d{1,2})/)
  if (m) {
    const ano = parseInt(m[1], 10)
    const mes = parseInt(m[2], 10)
    if (mes >= 1 && mes <= 12) return ano * 12 + (mes - 1)
    return null
  }

  // Nome do mês em pt-BR ('Julho/2026', 'jul 2026'...)
  const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  m = texto.toLowerCase().match(new RegExp(`(${nomes.join('|')})\\w*\\s*/?\\s*(\\d{4})?`))
  if (m) {
    const mes = nomes.indexOf(m[1])
    const ano = m[2] ? parseInt(m[2], 10) : new Date().getFullYear()
    return ano * 12 + mes
  }

  return null
}

/** Chave da competência corrente (mês atual). */
export function competenciaAtual(): string {
  const hoje = new Date()
  return `${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`
}

/** Chave da competência anterior à informada (ou à corrente). */
export function competenciaAnterior(comp?: string): string {
  const chave =
    (comp ? competenciaParaChave(comp) : null) ?? competenciaParaChave(competenciaAtual())
  if (chave === null) return competenciaAtual()
  const anteriorChave = chave - 1
  const a2 = Math.floor(anteriorChave / 12)
  const m2 = anteriorChave % 12
  return `${String(m2 + 1).padStart(2, '0')}/${a2}`
}

/** O mês desta competência já encerrou? (comparado com o mês corrente) */
export function competenciaJaPassou(comp?: string | null): boolean {
  const chave = competenciaParaChave(comp)
  if (chave === null) return false
  return chave < competenciaParaChave(competenciaAtual())
}

/** Percentual atingido (0–100, pode passar de 100), tolerante a dados incompletos. */
export function calcularPercentual(alvo?: number | null, realizada?: number | null): number | null {
  const a = Number(alvo)
  const r = Number(realizada) || 0
  if (!Number.isFinite(a) || a <= 0) return null
  return Math.round((r / a) * 100)
}

/** Status derivado da meta, a partir de alvo/realizada e do mês de referência. */
export function statusDerivado(
  alvo?: number | null,
  realizada?: number | null,
  competencia?: string | null,
): ExecucaoStatusDerivado {
  const r = Number(realizada) || 0
  const pct = calcularPercentual(alvo, r)
  if (pct !== null && pct >= 100) return 'Atingida'
  if (r <= 0) return competenciaJaPassou(competencia) ? 'Atrasada' : 'Não iniciada'
  return competenciaJaPassou(competencia) ? 'Atrasada' : 'Em andamento'
}

/** Cor da barra de progresso: verde; âmbar entre 70–99%; vermelho abaixo de 70%. */
export function corProgresso(pct: number | null): string {
  if (pct === null) return 'bg-slate-300'
  if (pct >= 100) return 'bg-emerald-500'
  if (pct >= 70) return 'bg-amber-500'
  return 'bg-red-500'
}

/** Classes do badge de status derivado. */
export function classesStatusExecucao(status: ExecucaoStatusDerivado): string {
  switch (status) {
    case 'Atingida':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    case 'Em andamento':
      return 'bg-amber-50 text-amber-700 border-amber-200'
    case 'Atrasada':
      return 'bg-red-50 text-red-700 border-red-200 font-semibold'
    case 'Não iniciada':
      return 'bg-slate-100 text-slate-600 border-slate-200'
  }
}

/** Rótulo amigável da competência: '07/2026' → 'Julho/2026' quando possível. */
export function rotuloCompetencia(comp?: string | null): string {
  const chave = competenciaParaChave(comp)
  if (chave === null) return comp || '—'
  const nomes = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ]
  return `${nomes[chave % 12]}/${Math.floor(chave / 12)}`
}

/** Tipo de linha da prévia de importação. */
export type LinhaStatus = 'Válida' | 'Duplicada' | 'Erro'

export interface LinhaImportacao {
  projeto: string
  secretaria: string
  competencia: string
  meta: string
  quantidade_alvo: number | null
  quantidade_realizada: number | null
  observacao: string
  status: LinhaStatus
  motivo?: string
  projetoId?: string
  secretariaId?: string
}

export function toLinhaImportacao(r: ExecucaoMetaRecord): LinhaImportacao {
  return {
    projeto: r.expand?.projeto?.nome || '',
    secretaria: r.expand?.secretaria?.nome || '',
    competencia: r.competencia || '',
    meta: r.meta || '',
    quantidade_alvo: r.quantidade_alvo ?? null,
    quantidade_realizada: r.quantidade_realizada ?? null,
    observacao: r.observacao || '',
    status: 'Válida',
  }
}
