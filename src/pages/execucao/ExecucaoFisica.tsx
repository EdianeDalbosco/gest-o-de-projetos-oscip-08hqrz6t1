import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Loader2,
  Plus,
  Upload,
  Printer,
  FileSpreadsheet,
  Pencil,
  Trash2,
  Target,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Percent,
  Download,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/AuthContext'
import {
  getExecucaoMetas,
  getProjetos,
  getSecretarias,
  deleteExecucaoMeta,
  getCatalogoAtividades,
  getOrganizacaoConfig,
} from '@/services/api'
import type {
  ExecucaoMetaRecord,
  OrganizacaoConfigRecord,
  ProjetoRecord,
  SecretariaRecord,
} from '@/types'
import {
  calcularPercentual,
  competenciaAtual,
  classesStatusExecucao,
  statusDerivado,
  rotuloCompetencia,
} from '@/lib/execucaoFisica'
import {
  linhaDeRegistro,
  imprimirExecucaoFisica,
  baixarModeloExecucaoXlsx,
} from '@/services/exportExecucaoFisica'
import { ModalExecucaoMeta } from '@/components/ModalExecucaoMeta'
import { ModalImportarExecucaoMetas } from '@/components/ModalImportarExecucaoMetas'
import { exportarExecucaoFisicaExcel } from '@/services/exportExecucaoExcel'
import { BlocoComRetry, ErroLocalComRetry } from '@/components/BlocoComRetry'

interface Indicadores {
  metasMes: number
  realizadas: number
  emAndamento: number
  atrasadas: number
  pctMedio: number | null
}

export function ExecucaoFisica() {
  const { toast } = useToast()
  const { user } = useAuth()
  const podeEditar = user?.role === 'admin' || user?.role === 'gestor' || user?.role === 'operador'

  const [carregando, setCarregando] = useState(true)
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null)
  const [metas, setMetas] = useState<ExecucaoMetaRecord[]>([])
  const [projetos, setProjetos] = useState<ProjetoRecord[]>([])
  const [secretarias, setSecretarias] = useState<SecretariaRecord[]>([])
  const [catalogo, setCatalogo] = useState<Array<{ id: string; descricao: string }>>([])
  const [config, setConfig] = useState<Partial<OrganizacaoConfigRecord> | null>(null)

  const [competenciaFiltro, setCompetenciaFiltro] = useState<string>('todas')
  const [projetoFiltro, setProjetoFiltro] = useState<string>('todos')
  const [busca, setBusca] = useState('')

  const [modalNova, setModalNova] = useState(false)
  const [metaEditando, setMetaEditando] = useState<ExecucaoMetaRecord | null>(null)
  const [importadorAberto, setImportadorAberto] = useState(false)
  const [excluindoId, setExcluindoId] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErroCarregamento(null)
    try {
      const [ms, ps, ss, cfg] = await Promise.all([
        getExecucaoMetas(),
        getProjetos().catch(() => [] as ProjetoRecord[]),
        getSecretarias().catch(() => [] as SecretariaRecord[]),
        getOrganizacaoConfig().catch(() => null),
      ])
      setMetas(Array.isArray(ms) ? ms : [])
      setProjetos(Array.isArray(ps) ? ps : [])
      setSecretarias(Array.isArray(ss) ? ss : [])
      setConfig(cfg || null)
      try {
        const cat = await getCatalogoAtividades()
        setCatalogo(Array.isArray(cat) ? cat : [])
      } catch {
        setCatalogo([])
      }
    } catch (e) {
      console.error(e)
      setErroCarregamento('Não foi possível carregar os dados de execução física.')
      setMetas([])
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const competenciasDisponiveis = useMemo(() => {
    const set = new Set<string>()
    for (const m of metas) {
      if (m.competencia) set.add(m.competencia)
    }
    set.add(competenciaAtual())
    return Array.from(set).sort((a, b) => {
      const pa = a.split('/')
      const pb = b.split('/')
      return (
        (Number(pb[1]) || 0) - (Number(pa[1]) || 0) || (Number(pb[0]) || 0) - (Number(pa[0]) || 0)
      )
    })
  }, [metas])

  const nomeSecretaria = useCallback(
    (m: ExecucaoMetaRecord) =>
      m.expand?.secretaria?.nome ||
      secretarias.find((s) => s.id === m.secretaria)?.nome ||
      projetos.find((p) => p.id === m.projeto)?.expand?.secretaria_id?.nome ||
      '—',
    [secretarias, projetos],
  )

  const nomeProjeto = useCallback(
    (m: ExecucaoMetaRecord) =>
      m.expand?.projeto?.nome || projetos.find((p) => p.id === m.projeto)?.nome || '—',
    [projetos],
  )

  const linhasFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return metas
      .filter((m) => {
        if (competenciaFiltro !== 'todas' && (m.competencia || '') !== competenciaFiltro)
          return false
        if (projetoFiltro !== 'todos' && m.projeto !== projetoFiltro) return false
        if (termo) {
          const alvo =
            `${m.meta || ''} ${nomeProjeto(m)} ${nomeSecretaria(m)} ${m.observacao || ''}`.toLowerCase()
          if (!alvo.includes(termo)) return false
        }
        return true
      })
      .map((m) => {
        const alvo = Number(m.quantidade_alvo) || 0
        const realizada = Number(m.quantidade_realizada) || 0
        return {
          rec: m,
          alvo,
          realizada,
          percentual: calcularPercentual(alvo, realizada),
          status: statusDerivado(alvo, realizada, m.competencia),
          projetoNome: nomeProjeto(m),
          secretariaNome: nomeSecretaria(m),
        }
      })
      .sort((a, b) => {
        const pa = (a.rec.competencia || '').split('/')
        const pb = (b.rec.competencia || '').split('/')
        const cmp =
          (Number(pb[1]) || 0) - (Number(pa[1]) || 0) || (Number(pb[0]) || 0) - (Number(pa[0]) || 0)
        if (cmp !== 0) return cmp
        return (a.projetoNome || '').localeCompare(b.projetoNome || '')
      })
  }, [metas, competenciaFiltro, projetoFiltro, busca, nomeProjeto, nomeSecretaria])

  const indicadores: Indicadores = useMemo(() => {
    const compAtual = competenciaAtual()
    const doMes = linhasFiltradas.filter((l) => (l.rec.competencia || '') === compAtual)
    const base =
      competenciaFiltro === 'todas' ? (doMes.length > 0 ? doMes : linhasFiltradas) : linhasFiltradas
    void base
    const escopo =
      competenciaFiltro === 'todas' ? (doMes.length > 0 ? doMes : linhasFiltradas) : linhasFiltradas
    const pctMedio =
      escopo.length > 0
        ? Math.round(
            escopo.reduce(
              (s, l) => s + (l.percentual !== null ? Math.min(l.percentual, 100) : 0),
              0,
            ) / escopo.length,
          )
        : null
    return {
      metasMes: escopo.length,
      realizadas: escopo.filter((l) => l.status === 'Atingida').length,
      emAndamento: escopo.filter((l) => l.status === 'Em andamento').length,
      atrasadas: escopo.filter((l) => l.status === 'Atrasada').length,
      pctMedio,
    }
  }, [linhasFiltradas, competenciaFiltro])

  async function handleExcluir(m: ExecucaoMetaRecord) {
    if (!window.confirm('Excluir esta meta do acompanhamento?')) return
    setExcluindoId(m.id)
    try {
      await deleteExecucaoMeta(m.id)
      toast({ title: 'Meta excluída', description: 'O registro foi removido do acompanhamento.' })
      carregar()
    } catch (e) {
      console.error(e)
      toast({
        title: 'Erro ao excluir',
        description: 'Não foi possível excluir a meta. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setExcluindoId(null)
    }
  }

  function handleImprimir() {
    const filtroTxt =
      [
        competenciaFiltro !== 'todas'
          ? `Competência: ${rotuloCompetencia(competenciaFiltro)}`
          : null,
        projetoFiltro !== 'todos'
          ? `Projeto: ${projetos.find((p) => p.id === projetoFiltro)?.nome || ''}`
          : null,
      ]
        .filter(Boolean)
        .join(' · ') || 'Todas as competências'
    imprimirExecucaoFisica(
      linhasFiltradas.map((l) =>
        linhaDeRegistro({
          ...l.rec,
          projetoNome: l.projetoNome,
          secretariaNome: l.secretariaNome,
        }),
      ),
      config,
      filtroTxt,
    )
  }

  const [exportandoExcel, setExportandoExcel] = useState(false)
  async function handleExportarExcel() {
    setExportandoExcel(true)
    try {
      await exportarExecucaoFisicaExcel(
        linhasFiltradas.map((l) =>
          linhaDeRegistro({
            ...l.rec,
            projetoNome: l.projetoNome,
            secretariaNome: l.secretariaNome,
          }),
        ),
      )
    } finally {
      setExportandoExcel(false)
    }
  }

  if (carregando && metas.length === 0 && !erroCarregamento) {
    return (
      <div className="flex items-center justify-center h-dvh">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (erroCarregamento && metas.length === 0) {
    return <ErroLocalComRetry mensagem={erroCarregamento} onRetry={carregar} />
  }

  return (
    <BlocoComRetry nome="Execução Física do Projeto">
      <div className="space-y-6 p-4 md:p-6">
        {/* Cabeçalho */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Execução Física do Projeto</h1>
            <p className="text-sm text-muted-foreground">
              Cadastro e acompanhamento das metas e atividades mensais dos planos de trabalho.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setImportadorAberto(true)}
              disabled={!podeEditar}
            >
              <Upload className="h-4 w-4 mr-2" />
              Importar Planilha
            </Button>
            <Button variant="outline" size="sm" onClick={handleImprimir}>
              <Printer className="h-4 w-4 mr-2" />
              PDF / Imprimir
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  {exportandoExcel ? 'Exportando…' : 'Exportar Excel'}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleExportarExcel}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Listagem filtrada (.xlsx)
                </DropdownMenuItem>
                <DropdownMenuItem onClick={baixarModeloExecucaoXlsx}>
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Modelo de importação
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {podeEditar && (
              <Button
                size="sm"
                onClick={() => {
                  setMetaEditando(null)
                  setModalNova(true)
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                Nova Meta
              </Button>
            )}
          </div>
        </div>

        {/* Indicadores */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {[
            {
              titulo: 'Metas do Mês',
              valor: indicadores.metasMes,
              icone: Target,
              cor: 'text-sky-600',
            },
            {
              titulo: 'Realizadas',
              valor: indicadores.realizadas,
              icone: CheckCircle2,
              cor: 'text-emerald-600',
            },
            {
              titulo: 'Em Andamento',
              valor: indicadores.emAndamento,
              icone: Clock,
              cor: 'text-amber-600',
            },
            {
              titulo: 'Atrasadas',
              valor: indicadores.atrasadas,
              icone: AlertTriangle,
              cor: 'text-red-600',
            },
            {
              titulo: '% Médio de Execução',
              valor: indicadores.pctMedio === null ? '—' : `${indicadores.pctMedio}%`,
              icone: Percent,
              cor: 'text-primary',
            },
          ].map((ind) => (
            <Card key={ind.titulo}>
              <CardContent className="p-4 flex items-center gap-3">
                <ind.icone className={`h-5 w-5 ${ind.cor} shrink-0`} />
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground truncate">
                    {ind.titulo}
                  </p>
                  <p className="text-xl font-bold leading-tight">{ind.valor}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Filtros */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Filtros</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="filtro-competencia">Mês de Referência</Label>
              <Select value={competenciaFiltro} onValueChange={setCompetenciaFiltro}>
                <SelectTrigger id="filtro-competencia">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  <SelectItem value="todas">Todas as competências</SelectItem>
                  {competenciasDisponiveis.map((c) => (
                    <SelectItem key={c} value={c}>
                      {rotuloCompetencia(c)} {c === competenciaAtual() ? '(mês atual)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="filtro-projeto">Projeto</Label>
              <Select value={projetoFiltro} onValueChange={setProjetoFiltro}>
                <SelectTrigger id="filtro-projeto">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  <SelectItem value="todos">Todos os projetos</SelectItem>
                  {projetos.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="filtro-busca">Buscar</Label>
              <Input
                id="filtro-busca"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Meta, observação…"
              />
            </div>
          </CardContent>
        </Card>

        {/* Listagem */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Secretaria</TableHead>
                    <TableHead>Projeto</TableHead>
                    <TableHead>Competência</TableHead>
                    <TableHead>Meta / Atividade</TableHead>
                    <TableHead className="text-right">Alvo</TableHead>
                    <TableHead className="text-right">Realizada</TableHead>
                    <TableHead className="w-[180px]">Progresso</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {linhasFiltradas.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center text-muted-foreground py-10">
                        Nenhuma meta encontrada para os filtros selecionados.
                      </TableCell>
                    </TableRow>
                  ) : (
                    linhasFiltradas.map((l) => {
                      const pct = l.percentual
                      return (
                        <TableRow key={l.rec.id}>
                          <TableCell
                            className="text-xs max-w-[180px] truncate"
                            title={l.secretariaNome}
                          >
                            {l.secretariaNome}
                          </TableCell>
                          <TableCell
                            className="text-xs max-w-[220px] truncate"
                            title={l.projetoNome}
                          >
                            {l.projetoNome}
                          </TableCell>
                          <TableCell className="text-xs whitespace-nowrap">
                            {rotuloCompetencia(l.rec.competencia)}
                          </TableCell>
                          <TableCell className="text-xs max-w-[280px]">
                            <div className="truncate" title={l.rec.meta}>
                              {l.rec.meta}
                            </div>
                            {l.rec.observacao && (
                              <div
                                className="text-[10px] text-muted-foreground truncate"
                                title={l.rec.observacao}
                              >
                                {l.rec.observacao}
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="text-xs text-right">{l.alvo || 0}</TableCell>
                          <TableCell className="text-xs text-right">
                            {podeEditar ? (
                              <input
                                type="number"
                                inputMode="decimal"
                                min={0}
                                aria-label={`Realizada: ${l.rec.meta}`}
                                className="w-20 rounded-md border px-2 py-1 text-right text-xs bg-background"
                                defaultValue={l.realizada}
                                onBlur={async (e) => {
                                  const v =
                                    e.target.value === ''
                                      ? 0
                                      : Number(e.target.value.replace(',', '.'))
                                  if (v === l.realizada) return
                                  try {
                                    await import('@/services/api').then((m) =>
                                      m.updateExecucaoMeta(l.rec.id, { quantidade_realizada: v }),
                                    )
                                    toast({ title: 'Realizada atualizada' })
                                    carregar()
                                  } catch (err) {
                                    console.error(err)
                                    toast({
                                      title: 'Erro ao atualizar',
                                      description: 'Tente novamente.',
                                      variant: 'destructive',
                                    })
                                  }
                                }}
                              />
                            ) : (
                              <span>{l.realizada}</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress
                                value={pct === null ? 0 : Math.min(pct, 100)}
                                className="h-2 flex-1 [&>div]:bg-transparent"
                                aria-label={`Progresso ${pct === null ? '—' : pct + '%'}`}
                                indicatorClassName={
                                  pct === null
                                    ? 'bg-slate-300'
                                    : pct >= 100
                                      ? 'bg-emerald-500'
                                      : pct >= 70
                                        ? 'bg-amber-500'
                                        : 'bg-red-500'
                                }
                              />
                              <span
                                className={`text-xs font-semibold w-11 text-right ${
                                  pct === null
                                    ? 'text-muted-foreground'
                                    : pct >= 100
                                      ? 'text-emerald-600'
                                      : pct >= 70
                                        ? 'text-amber-600'
                                        : 'text-red-600'
                                }`}
                              >
                                {pct === null ? '—' : `${pct}%`}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={classesStatusExecucao(l.status)}>
                              {l.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              {podeEditar && (
                                <>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    aria-label="Editar meta"
                                    onClick={() => {
                                      setMetaEditando(l.rec)
                                      setModalNova(true)
                                    }}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-red-600 hover:text-red-700"
                                    aria-label="Excluir meta"
                                    onClick={() => handleExcluir(l.rec)}
                                    disabled={excluindoId === l.rec.id}
                                  >
                                    {excluindoId === l.rec.id ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Trash2 className="h-3.5 w-3.5" />
                                    )}
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground">
          {linhasFiltradas.length} meta(s) exibida(s). O status é derivado automaticamente: Atingida
          (≥100%), Em andamento (mês corrente), Atrasada (mês já passou sem atingir 100%) ou Não
          iniciada (sem quantidade realizada).
        </p>
      </div>

      <ModalExecucaoMeta
        open={modalNova}
        onOpenChange={setModalNova}
        meta={metaEditando}
        projetos={projetos}
        competenciaInicial={competenciaFiltro !== 'todas' ? competenciaFiltro : undefined}
        onSalvo={() => {
          toast({
            title: metaEditando ? 'Meta atualizada' : 'Meta cadastrada',
            description: 'O acompanhamento foi atualizado.',
          })
          carregar()
        }}
      />

      <ModalImportarExecucaoMetas
        open={importadorAberto}
        onOpenChange={setImportadorAberto}
        projetos={projetos.map((p) => ({ id: p.id, nome: p.nome, secretaria_id: p.secretaria_id }))}
        secretarias={secretarias.map((s) => ({ id: s.id, nome: s.nome }))}
        onImportado={carregar}
      />
    </BlocoComRetry>
  )
}
