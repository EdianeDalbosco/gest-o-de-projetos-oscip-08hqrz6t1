import * as XLSX from 'xlsx'
import type { LinhaExecucaoPdf } from './exportExecucaoFisica'
import { DADOS_CONTRATANTE } from '@/lib/modelosContratoPJ'

/**
 * Exportação .xlsx da listagem de execução física, no padrão do relatório
 * de atividades por secretaria (cabeçalho institucional + linha de totais).
 */
export async function exportarExecucaoFisicaExcel(linhas: LinhaExecucaoPdf[]): Promise<void> {
  const wb = XLSX.utils.book_new()

  const dataAtual = new Date()
  const dataFormatada = dataAtual.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
  const horaFormatada = dataAtual.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const totAlvo = linhas.reduce((s, l) => s + (Number(l.alvo) || 0), 0)
  const totRealizada = linhas.reduce((s, l) => s + (Number(l.realizada) || 0), 0)
  const pctMedio =
    linhas.length > 0
      ? Math.round(
          linhas.reduce(
            (s, l) => s + (l.percentual !== null ? Math.min(l.percentual, 100) : 0),
            0,
          ) / linhas.length,
        )
      : null

  const cabecalho: (string | number)[][] = [
    [DADOS_CONTRATANTE.razaoSocial.toUpperCase()],
    ['EXECUÇÃO FÍSICA DO PROJETO — ACOMPANHAMENTO DE METAS MENSAIS'],
    [`Emissão: ${dataFormatada} às ${horaFormatada} | Total de Metas: ${linhas.length}`],
    [],
  ]

  const colunasTabela = [
    'Secretaria',
    'Projeto',
    'Competência',
    'Meta / Atividade',
    'Alvo',
    'Realizada',
    '% Atingido',
    'Status',
  ]

  const linhasDados: (string | number)[][] = linhas.map((l) => [
    l.secretaria,
    l.projeto,
    l.competencia,
    l.meta,
    l.alvo || 0,
    l.realizada || 0,
    l.percentual === null ? '—' : `${l.percentual}%`,
    l.status,
  ])

  const linhaTotalGeral: (string | number)[] = [
    'TOTAIS',
    '',
    '',
    '',
    totAlvo,
    totRealizada,
    pctMedio === null ? '—' : `${pctMedio}% (méd.)`,
    '',
  ]

  const dadosCompletos = [...cabecalho, colunasTabela, ...linhasDados, linhaTotalGeral]
  const ws = XLSX.utils.aoa_to_sheet(dadosCompletos)

  ws['!cols'] = [
    { wch: 34 },
    { wch: 36 },
    { wch: 16 },
    { wch: 50 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
  ]

  XLSX.utils.book_append_sheet(wb, ws, 'Execução Física')

  const ano = dataAtual.getFullYear()
  const mes = String(dataAtual.getMonth() + 1).padStart(2, '0')
  const dia = String(dataAtual.getDate()).padStart(2, '0')
  XLSX.writeFile(wb, `Execucao_Fisica_${ano}-${mes}-${dia}.xlsx`)
}
