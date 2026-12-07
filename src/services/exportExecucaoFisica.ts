import type { ExecucaoMetaRecord } from '@/types'
import type { OrganizacaoConfigRecord } from '@/types'
import { statusDerivado, calcularPercentual, rotuloCompetencia } from '@/lib/execucaoFisica'

export interface LinhaExecucaoPdf {
  secretaria: string
  projeto: string
  competencia: string
  meta: string
  alvo: number
  realizada: number
  percentual: number | null
  status: string
}

/** Normaliza um registro (ou linha parcial) para a linha do PDF. */
export function linhaDeRegistro(
  r:
    | ExecucaoMetaRecord
    | (Partial<ExecucaoMetaRecord> & { projetoNome?: string; secretariaNome?: string }),
): LinhaExecucaoPdf {
  const alvo = Number(r.quantidade_alvo) || 0
  const realizada = Number(r.quantidade_realizada) || 0
  const comp = r.competencia || ''
  return {
    secretaria:
      r.expand?.secretaria?.nome || (r as { secretariaNome?: string }).secretariaNome || '—',
    projeto: r.expand?.projeto?.nome || (r as { projetoNome?: string }).projetoNome || '—',
    competencia: comp ? rotuloCompetencia(comp) : '—',
    meta: r.meta || '—',
    alvo,
    realizada,
    percentual: calcularPercentual(alvo, realizada),
    status: statusDerivado(alvo, realizada, comp),
  }
}

const CORES = {
  primario: '#1FAF7A',
  texto: '#1E293B',
  secundario: '#64748B',
  borda: '#E2E8F0',
  zebrado: '#F8FAFC',
}

function dataExtensoHoje(): string {
  return new Date().toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** PDF / Impressão da listagem de execução física, no padrão institucional do sistema. */
export function imprimirExecucaoFisica(
  linhas: LinhaExecucaoPdf[],
  config: Partial<OrganizacaoConfigRecord> | null,
  filtroDescricao: string,
) {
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

  const linhasHtml = linhas
    .map((l, i) => {
      const pctTxt = l.percentual === null ? '—' : `${l.percentual}%`
      const pctCor =
        l.percentual === null
          ? CORES.secundario
          : l.percentual >= 100
            ? '#16A34A'
            : l.percentual >= 70
              ? '#D97706'
              : '#DC2626'
      return `<tr style="background:${i % 2 === 0 ? '#FFFFFF' : CORES.zebrado}">
        <td style="padding:6px 8px;border-bottom:1px solid ${CORES.borda}">${esc(l.secretaria)}</td>
        <td style="padding:6px 8px;border-bottom:1px solid ${CORES.borda}">${esc(l.projeto)}</td>
        <td style="padding:6px 8px;border-bottom:1px solid ${CORES.borda};white-space:nowrap">${esc(l.competencia)}</td>
        <td style="padding:6px 8px;border-bottom:1px solid ${CORES.borda}">${esc(l.meta)}</td>
        <td style="padding:6px 8px;border-bottom:1px solid ${CORES.borda};text-align:right">${l.alvo || 0}</td>
        <td style="padding:6px 8px;border-bottom:1px solid ${CORES.borda};text-align:right">${l.realizada || 0}</td>
        <td style="padding:6px 8px;border-bottom:1px solid ${CORES.borda};text-align:right;font-weight:bold;color:${pctCor}">${pctTxt}</td>
        <td style="padding:6px 8px;border-bottom:1px solid ${CORES.borda}">${esc(l.status)}</td>
      </tr>`
    })
    .join('')

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Execução Física do Projeto — ${esc(config?.nome_organizacao || '')}</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: ${CORES.texto}; font-size: 11px; margin: 0; }
  .cabecalho { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid ${CORES.primario}; padding-bottom: 10px; margin-bottom: 14px; }
  .org-nome { font-size: 15px; font-weight: bold; }
  .org-cnpj { font-size: 11px; color: ${CORES.secundario}; margin-top: 2px; }
  .titulo { text-align: right; }
  .titulo h1 { font-size: 14px; margin: 0 0 4px 0; color: ${CORES.primario}; }
  .titulo p { margin: 0; font-size: 11px; color: ${CORES.secundario}; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  thead th { background: ${CORES.primario}; color: #fff; padding: 7px 8px; text-align: left; font-size: 11px; }
  thead th.num, td.num { text-align: right; }
  tfoot td { padding: 7px 8px; font-weight: bold; background: #ECFDF5; border-top: 2px solid ${CORES.primario}; }
  .rodape { margin-top: 24px; font-size: 10px; color: ${CORES.secundario}; display: flex; justify-content: space-between; }
  @media print { .sem-impressao { display: none; } }
</style>
</head>
<body>
  <div class="cabecalho">
    <div>
      <div class="org-nome">${esc(config?.nome_organizacao || 'Organização')}</div>
      ${config?.cnpj ? `<div class="org-cnpj">CNPJ: ${esc(config.cnpj)}</div>` : ''}
      ${config?.endereco_completo ? `<div class="org-cnpj">${esc(config.endereco_completo)}</div>` : ''}
    </div>
    <div class="titulo">
      <h1>EXECUÇÃO FÍSICA DO PROJETO — ACOMPANHAMENTO DE METAS MENSAIS</h1>
      <p>${esc(filtroDescricao)}</p>
      <p> Emitido em ${dataExtensoHoje()} </p>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Secretaria</th>
        <th>Projeto</th>
        <th>Competência</th>
        <th>Meta / Atividade</th>
        <th class="num">Alvo</th>
        <th class="num">Realizada</th>
        <th class="num">%</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${linhasHtml || `<tr><td colspan="8" style="padding:16px;text-align:center;color:${CORES.secundario}">Nenhuma meta encontrada para o filtro selecionado.</td></tr>`}
    </tbody>
    ${
      linhas.length > 0
        ? `<tfoot>
      <tr>
        <td colspan="4">TOTAIS</td>
        <td class="num">${totAlvo}</td>
        <td class="num">${totRealizada}</td>
        <td class="num">${pctMedio === null ? '—' : pctMedio + '% (méd.)'}</td>
        <td></td>
      </tr>
    </tfoot>`
        : ''
    }
  </table>

  <div class="rodape">
    <span>Documento gerado pelo sistema OSCIP Gestão</span>
    <span>Total de metas: ${linhas.length}</span>
  </div>

  <div class="sem-impressao" style="margin-top:24px;text-align:center;">
    <button onclick="window.print()" style="padding:10px 22px;font-size:13px;cursor:pointer;background:${CORES.primario};color:#fff;border:none;border-radius:6px;">Imprimir / Salvar PDF</button>
  </div>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 300); };</script>
</body>
</html>`

  const win = window.open('', '_blank')
  if (!win) {
    alert('Permita pop-ups para gerar o PDF.')
    return
  }
  win.document.write(html)
  win.document.close()
}

/** Modelo .xlsx de importação (mesma engine da exportação de atividades). */
export async function baixarModeloExecucaoXlsx() {
  const XLSX = await import('xlsx')
  const modelo = [
    {
      Projeto: 'Termo de Parceria nº 001/2026 — Saúde',
      Secretaria: 'Secretaria Municipal de Saúde',
      'Mês/Competência': '07/2026',
      'Meta/Atividade': 'Consultas médicas especializadas',
      'Quantidade Alvo': 120,
      'Quantidade Realizada': 0,
      Observação: '',
    },
    {
      Projeto: 'Termo de Parceria nº 001/2026 — Saúde',
      Secretaria: 'Secretaria Municipal de Saúde',
      'Mês/Competência': '07/2026',
      'Meta/Atividade': 'Atendimentos odontológicos',
      'Quantidade Alvo': 60,
      'Quantidade Realizada': 45,
      Observação: 'Parcial até 15/07',
    },
  ]
  const ws = XLSX.utils.json_to_sheet(modelo)
  ws['!cols'] = [
    { wch: 40 },
    { wch: 34 },
    { wch: 16 },
    { wch: 44 },
    { wch: 16 },
    { wch: 18 },
    { wch: 30 },
  ]
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Execução Física')
  XLSX.writeFile(wb, 'modelo_execucao_fisica.xlsx')
}
