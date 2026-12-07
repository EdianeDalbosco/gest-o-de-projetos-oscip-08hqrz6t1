import { useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Loader2, FileSpreadsheet, Upload, TriangleAlert, CheckCircle2 } from 'lucide-react'
import { createExecucaoMeta } from '@/services/api'
import type { ExecucaoMetaRecord } from '@/types'
import type { LinhaImportacao } from '@/lib/execucaoFisica'
import { baixarModeloExecucaoXlsx } from '@/services/exportExecucaoFisica'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  projetos: Array<{ id: string; nome: string; secretaria_id?: string }>
  secretarias: Array<{ id: string; nome: string }>
  onImportado: () => void
}

interface LinhaPlanilha {
  projetoNome: string
  secretariaNome: string
  competencia: string
  meta: string
  alvo: number | null
  realizada: number | null
  observacao: string
  status: 'Válida' | 'Duplicada' | 'Erro'
  motivo?: string
  projetoId?: string
  secretariaId?: string
}

function normalizar(s: unknown): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

/** Parsing tolerante de número pt-BR ('1.234,5' → 1234.5) ou já numérico. */
export function parseNumeroPtBR(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  const s = String(v)
    .trim()
    .replace(/[^\d.,-]/g, '')
  if (!s) return null
  let t = s
  if (s.includes(',') && s.includes('.')) t = s.replace(/\./g, '').replace(',', '.')
  else if (s.includes(',')) t = s.replace(',', '.')
  const n = parseFloat(t)
  return Number.isFinite(n) ? n : null
}

/** Normaliza a competência para o formato MM/AAAA. */
export function parseCompetencia(v: unknown): string {
  const s = String(v ?? '').trim()
  if (!s) return ''
  // Serial Excel (número ~ 40000+)
  const n = Number(s)
  if (Number.isFinite(n) && n > 20000 && n < 60000) {
    const d = XLSX.SSF.parse_date_code(n)
    if (d) return `${String(d.m).padStart(2, '0')}/${d.y}`
  }
  let m = s.match(/^(\d{1,2})\/(\d{4})$/)
  if (m) return `${String(parseInt(m[1], 10)).padStart(2, '0')}/${m[2]}`
  m = s.match(/^(\d{4})-(\d{1,2})/)
  if (m) return `${String(parseInt(m[2], 10)).padStart(2, '0')}/${m[1]}`
  m = s.match(/^(\d{1,2})\/(\d{2})$/) // MM/AA → MM/20AA
  if (m) return `${String(parseInt(m[1], 10)).padStart(2, '0')}/20${m[2]}`
  const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const mm = s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .match(new RegExp(`(${nomes.join('|')})\\w*\\s*/?\\s*(\\d{4})?`))
  if (mm) {
    const mes = nomes.indexOf(mm[1]) + 1
    const ano = mm[2] ? parseInt(mm[2], 10) : new Date().getFullYear()
    return `${String(mes).padStart(2, '0')}/${ano}`
  }
  return s
}

const CABECALHOS_ESPERADOS = [
  'projeto',
  'secretaria',
  'mescompetencia',
  'metaatividade',
  'quantidadealvo',
  'quantidaderalizada',
  'observacao',
]

function mapearCabecalhos(row: Record<string, unknown>) {
  const chaves: Record<string, string> = {}
  for (const k of Object.keys(row)) {
    chaves[normalizar(k)] = k
  }
  const pegar = (alvos: string[]) => {
    for (const alvo of alvos) {
      if (chaves[alvo]) return chaves[alvo]
    }
    // tolerância parcial: começa com
    for (const chave of Object.keys(chaves)) {
      for (const alvo of alvos) {
        if (chave.startsWith(alvo) || alvo.startsWith(chave)) return chaves[chave]
      }
    }
    return undefined
  }
  return {
    projeto: pegar(['projeto']),
    secretaria: pegar(['secretaria']),
    competencia: pegar(['mescompetencia', 'competencia', 'mes']),
    meta: pegar(['metaatividade', 'meta', 'atividade']),
    alvo: pegar(['quantidadealvo', 'alvo', 'prevista', 'quantidadeprevista']),
    realizada: pegar(['quantidaderalizada', 'realizada']),
    observacao: pegar(['observacao', 'obs']),
  }
}

export function ModalImportarExecucaoMetas({
  open,
  onOpenChange,
  projetos,
  secretarias,
  onImportado,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [carregando, setCarregando] = useState(false)
  const [linhas, setLinhas] = useState<LinhaPlanilha[]>([])
  const [gravando, setGravando] = useState(false)
  const [resumo, setResumo] = useState<{ ok: number; dup: number; erro: number } | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  const reset = () => {
    setLinhas([])
    setResumo(null)
    setErro(null)
  }

  const fechar = (o: boolean) => {
    if (!o) reset()
    onOpenChange(o)
  }

  async function processarArquivo(file: File) {
    setCarregando(true)
    setErro(null)
    setResumo(null)
    try {
      const buf = await file.arrayBuffer()
      const wb = XLSX.read(buf, { type: 'array', cellDates: false })
      const ws = wb.Sheets[wb.SheetNames[0]]
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' })
      const mapeados: LinhaPlanilha[] = json
        .map((row) => {
          const c = mapearCabecalhos(row)
          const projetoNome = String(row[c.projeto as string] ?? '').trim()
          const secretariaNome = String(row[c.secretaria as string] ?? '').trim()
          const competencia = parseCompetencia(row[c.competencia as string])
          const meta = String(row[c.meta as string] ?? '').trim()
          const alvo = parseNumeroPtBR(row[c.alvo as string])
          const realizada = parseNumeroPtBR(row[c.realizada as string])
          const observacao = String(row[c.observacao as string] ?? '').trim()
          return {
            projetoNome,
            secretariaNome,
            competencia,
            meta,
            alvo,
            realizada,
            observacao,
            status: 'Válida' as const,
            motivo: undefined,
          }
        })
        .filter((l) => l.projetoNome || l.meta)

      if (mapeados.length === 0) {
        setErro(
          'Não foi possível ler nenhuma linha. Verifique se a planilha tem os cabeçalhos: Projeto, Secretaria, Mês/Competência, Meta/Atividade, Quantidade Alvo, Quantidade Realizada, Observação.',
        )
        setLinhas([])
        return
      }

      const projetoPorNome = new Map(projetos.map((p) => [normalizar(p.nome), p.id]))
      const secretariaPorNome = new Map(secretarias.map((s) => [normalizar(s.nome), s.id]))

      const vistas = new Set<string>()
      const avaliadas = mapeados.map((l) => {
        const projetoId = projetoPorNome.get(normalizar(l.projetoNome))
        const secretariaId = secretariaPorNome.get(normalizar(l.secretariaNome))
        if (!projetoId) {
          return {
            ...l,
            status: 'Erro' as const,
            motivo: `Projeto "${l.projetoNome}" não encontrado`,
          }
        }
        if (!l.competencia) {
          return {
            ...l,
            status: 'Erro' as const,
            motivo: 'Competência inválida ou vazia',
            projetoId,
          }
        }
        if (!l.meta) {
          return { ...l, status: 'Erro' as const, motivo: 'Meta/Atividade vazia', projetoId }
        }
        const chave = `${projetoId}|${l.competencia}|${normalizar(l.meta)}`
        if (vistas.has(chave)) {
          return { ...l, status: 'Duplicada' as const, motivo: 'Repetida na planilha', projetoId }
        }
        vistas.add(chave)
        return { ...l, projetoId, secretariaId }
      })

      // Duplicatas contra o que já existe no banco
      const existentes = await import('@/services/api').then((m) => m.getExecucaoMetas())
      const chavesExistentes = new Set(
        existentes.map(
          (e) => `${e.projeto}|${e.competencia}|${(e.meta || '').toLowerCase().trim()}`,
        ),
      )
      for (const l of avaliadas) {
        if (l.status !== 'Válida' || !l.projetoId) continue
        const chave = `${l.projetoId}|${l.competencia}|${l.meta.toLowerCase().trim()}`
        if (chavesExistentes.has(chave)) {
          l.status = 'Duplicada'
          l.motivo = 'Já cadastrada no sistema'
        }
      }

      setLinhas(avaliadas)
    } catch (e) {
      console.error(e)
      setErro('Erro ao ler o arquivo. Verifique se é um .xlsx válido.')
    } finally {
      setCarregando(false)
    }
  }

  async function confirmarImportacao() {
    const validas = linhas.filter((l) => l.status === 'Válida' && l.projetoId)
    if (validas.length === 0) return
    setGravando(true)
    setErro(null)
    let ok = 0
    let dup = 0
    let erroCount = 0
    for (const l of validas) {
      try {
        await createExecucaoMeta({
          projeto: l.projetoId as string,
          secretaria: l.secretariaId,
          competencia: l.competencia,
          meta: l.meta,
          quantidade_alvo: l.alvo ?? undefined,
          quantidade_realizada: l.realizada ?? undefined,
          observacao: l.observacao || undefined,
        } as unknown as Partial<ExecucaoMetaRecord>)
        ok++
      } catch (e) {
        console.error('Erro ao gravar linha', l, e)
        erroCount++
      }
    }
    void dup
    setResumo({ ok, dup: linhas.filter((l) => l.status === 'Duplicada').length, erro: erroCount })
    setGravando(false)
    onImportado()
  }

  const totalValidas = linhas.filter((l) => l.status === 'Válida').length
  const totalDup = linhas.filter((l) => l.status === 'Duplicada').length
  const totalErros = linhas.filter((l) => l.status === 'Erro').length

  return (
    <Dialog open={open} onOpenChange={fechar}>
      <DialogContent className="max-w-4xl max-h-[85dvh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Importar Metas de Execução Física</DialogTitle>
          <DialogDescription>
            Planilha .xlsx com colunas: Projeto, Secretaria, Mês/Competência, Meta/Atividade,
            Quantidade Alvo, Quantidade Realizada e Observação. A prévia marca cada linha antes de
            gravar.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2 py-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileRef.current?.click()}
            disabled={carregando || gravando}
          >
            {carregando ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Upload className="h-4 w-4 mr-2" />
            )}
            Selecionar Planilha
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) processarArquivo(f)
              e.target.value = ''
            }}
          />
          <Button variant="ghost" size="sm" onClick={baixarModeloExecucaoXlsx} disabled={gravando}>
            <FileSpreadsheet className="h-4 w-4 mr-2" />
            Baixar Modelo
          </Button>
        </div>

        {erro && (
          <Alert variant="destructive">
            <TriangleAlert className="h-4 w-4" />
            <AlertTitle>Erro</AlertTitle>
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        )}

        {resumo && (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Importação concluída</AlertTitle>
            <AlertDescription>
              Cadastradas: {resumo.ok} · Duplicadas ignoradas: {resumo.dup} · Erros: {resumo.erro}
            </AlertDescription>
          </Alert>
        )}

        {linhas.length > 0 && (
          <>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Badge
                variant="outline"
                className="bg-emerald-50 text-emerald-700 border-emerald-200"
              >
                {totalValidas} válidas
              </Badge>
              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                {totalDup} duplicadas
              </Badge>
              <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                {totalErros} com erro
              </Badge>
            </div>
            <ScrollArea className="flex-1 min-h-0 border rounded-md">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                  <tr className="text-left">
                    <th className="p-2 font-medium">Status</th>
                    <th className="p-2 font-medium">Projeto</th>
                    <th className="p-2 font-medium">Secretaria</th>
                    <th className="p-2 font-medium">Competência</th>
                    <th className="p-2 font-medium">Meta/Atividade</th>
                    <th className="p-2 font-medium text-right">Alvo</th>
                    <th className="p-2 font-medium text-right">Realizada</th>
                    <th className="p-2 font-medium">Observação</th>
                  </tr>
                </thead>
                <tbody>
                  {linhas.map((l, i) => (
                    <tr key={i} className="border-t">
                      <td className="p-2">
                        <Badge
                          variant="outline"
                          className={
                            l.status === 'Válida'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : l.status === 'Duplicada'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-red-50 text-red-700 border-red-200'
                          }
                        >
                          {l.status}
                        </Badge>
                        {l.motivo && (
                          <div className="text-[10px] text-muted-foreground mt-1">{l.motivo}</div>
                        )}
                      </td>
                      <td className="p-2">
                        {l.projetoNome || <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="p-2">
                        {l.secretariaNome || <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="p-2 whitespace-nowrap">{l.competencia || '—'}</td>
                      <td className="p-2">{l.meta || '—'}</td>
                      <td className="p-2 text-right">{l.alvo ?? '—'}</td>
                      <td className="p-2 text-right">{l.realizada ?? '—'}</td>
                      <td className="p-2">{l.observacao || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
          </>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => fechar(false)} disabled={gravando}>
            Fechar
          </Button>
          <Button onClick={confirmarImportacao} disabled={totalValidas === 0 || gravando}>
            {gravando ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
            Importar {totalValidas > 0 ? `${totalValidas} linha(s)` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
