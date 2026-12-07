import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Loader2 } from 'lucide-react'
import { createExecucaoMeta, updateExecucaoMeta } from '@/services/api'
import type { ExecucaoMetaRecord, ProjetoRecord } from '@/types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** registro em edição; null = nova meta */
  meta: ExecucaoMetaRecord | null
  projetos: ProjetoRecord[]
  /** competência pré-selecionada (vinda do filtro da tela) */
  competenciaInicial?: string
  /** projeto pré-selecionado (vindo da aba do detalhe do projeto) */
  projetoFixoId?: string
  onSalvo: () => void
}

function mesAtual(): string {
  const d = new Date()
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

const MESES = [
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

export function ModalExecucaoMeta({
  open,
  onOpenChange,
  meta,
  projetos,
  competenciaInicial,
  projetoFixoId,
  onSalvo,
}: Props) {
  const [projetoId, setProjetoId] = useState('')
  const [competencia, setCompetencia] = useState(mesAtual())
  const [metaTexto, setMetaTexto] = useState('')
  const [alvo, setAlvo] = useState('')
  const [realizada, setRealizada] = useState('')
  const [observacao, setObservacao] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [ano, setAno] = useState(String(new Date().getFullYear()))
  const [mes, setMes] = useState(String(new Date().getMonth() + 1).padStart(2, '0'))

  // Sincroniza os campos quando o modal abre
  useEffect(() => {
    if (!open) return
    setErro(null)
    if (meta) {
      setProjetoId(meta.projeto || '')
      const chave = (meta.competencia || '').match(/^(\d{1,2})\/(\d{4})$/)
      setMes(
        chave
          ? String(parseInt(chave[1], 10)).padStart(2, '0')
          : String(new Date().getMonth() + 1).padStart(2, '0'),
      )
      setAno(chave ? chave[2] : String(new Date().getFullYear()))
      setMetaTexto(meta.meta || '')
      setAlvo(
        meta.quantidade_alvo !== undefined && meta.quantidade_alvo !== null
          ? String(meta.quantidade_alvo)
          : '',
      )
      setRealizada(
        meta.quantidade_realizada !== undefined && meta.quantidade_realizada !== null
          ? String(meta.quantidade_realizada)
          : '',
      )
      setObservacao(meta.observacao || '')
    } else {
      const chave = (competenciaInicial || '').match(/^(\d{1,2})\/(\d{4})$/)
      setMes(
        chave
          ? String(parseInt(chave[1], 10)).padStart(2, '0')
          : String(new Date().getMonth() + 1).padStart(2, '0'),
      )
      setAno(chave ? chave[2] : String(new Date().getFullYear()))
      setProjetoId(projetoFixoId || '')
      setMetaTexto('')
      setAlvo('')
      setRealizada('')
      setObservacao('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, meta])

  const competenciaFinal = `${mes}/${ano}`

  async function salvar() {
    if (!projetoId) {
      setErro('Selecione o projeto.')
      return
    }
    if (!metaTexto.trim()) {
      setErro('Informe a descrição da meta/atividade.')
      return
    }
    setSalvando(true)
    setErro(null)
    try {
      const dados = {
        projeto: projetoId,
        competencia: competenciaFinal,
        meta: metaTexto.trim(),
        quantidade_alvo: alvo.trim() === '' ? undefined : Number(alvo.replace(',', '.')),
        quantidade_realizada:
          realizada.trim() === '' ? undefined : Number(realizada.replace(',', '.')),
        observacao: observacao.trim() || undefined,
      }
      if (meta) {
        await updateExecucaoMeta(meta.id, dados)
      } else {
        await createExecucaoMeta(dados)
      }
      onOpenChange(false)
      onSalvo()
    } catch (e) {
      console.error(e)
      setErro('Erro ao salvar a meta. Verifique os dados e tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{meta ? 'Editar Meta Mensal' : 'Nova Meta Mensal'}</DialogTitle>
          <DialogDescription>
            Cadastre a meta ou atividade do mês e, no acompanhamento, a quantidade realizada.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="exec-meta-projeto">Projeto / Plano de Trabalho</Label>
            <Select value={projetoId} onValueChange={setProjetoId}>
              <SelectTrigger id="exec-meta-projeto" disabled={!!projetoFixoId}>
                <SelectValue placeholder="Selecione o projeto" />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {projetos.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="exec-meta-mes">Mês de Referência</Label>
              <Select value={mes} onValueChange={setMes}>
                <SelectTrigger id="exec-meta-mes">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {MESES.map((nome, i) => (
                    <SelectItem key={i + 1} value={String(i + 1).padStart(2, '0')}>
                      {nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exec-meta-ano">Ano</Label>
              <Input
                id="exec-meta-ano"
                type="number"
                inputMode="numeric"
                value={ano}
                onChange={(e) => setAno(e.target.value)}
                min={2000}
                max={2100}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exec-meta-descricao">Meta / Atividade</Label>
            <Textarea
              id="exec-meta-descricao"
              value={metaTexto}
              onChange={(e) => setMetaTexto(e.target.value)}
              placeholder="Ex.: Consultas médicas especializadas — linha de cuidado"
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="exec-meta-alvo">Quantidade Alvo (Prevista)</Label>
              <Input
                id="exec-meta-alvo"
                type="number"
                inputMode="decimal"
                value={alvo}
                onChange={(e) => setAlvo(e.target.value)}
                placeholder="0"
                min={0}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exec-meta-realizada">Quantidade Realizada no Mês</Label>
              <Input
                id="exec-meta-realizada"
                type="number"
                inputMode="decimal"
                value={realizada}
                onChange={(e) => setRealizada(e.target.value)}
                placeholder="0"
                min={0}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="exec-meta-observacao">Observação (opcional)</Label>
            <Textarea
              id="exec-meta-observacao"
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              rows={2}
              placeholder="Anotações sobre o acompanhamento do mês"
            />
          </div>

          {erro && <p className="text-sm text-red-600">{erro}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={salvando}>
            Cancelar
          </Button>
          <Button onClick={salvar} disabled={salvando}>
            {salvando && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
