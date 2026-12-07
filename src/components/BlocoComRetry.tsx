import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** Nome do bloco para a mensagem de erro local. */
  nome: string
}

interface State {
  erro: Error | null
}

/**
 * Isola um bloco da página: se ele falhar, mostra um erro local com
 * "Tentar novamente" em vez de derrubar a tela inteira (padrão 0.0.52).
 */
export class BlocoComRetry extends Component<Props, State> {
  state: State = { erro: null }

  static getDerivedStateFromError(erro: Error): State {
    return { erro }
  }

  componentDidCatch(erro: Error, info: ErrorInfo) {
    console.error(`[BlocoComRetry:${this.props.nome}]`, erro, info.componentStack)
  }

  render() {
    if (this.state.erro) {
      return (
        <div
          role="alert"
          className="m-4 rounded-lg border border-red-200 bg-red-50 p-6 text-center"
        >
          <AlertTriangle className="mx-auto h-8 w-8 text-red-600" aria-hidden="true" />
          <h2 className="mt-3 text-sm font-semibold text-red-800">
            Ocorreu um erro ao exibir "{this.props.nome}"
          </h2>
          <p className="mt-1 text-xs text-red-700">
            O restante da página continua disponível. Tente novamente.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-4"
            onClick={() => this.setState({ erro: null })}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Tentar novamente
          </Button>
        </div>
      )
    }
    return <div className={cn('contents')}>{this.props.children}</div>
  }
}

/** Erro local de tela inteira (dados não carregaram) com retry. */
export function ErroLocalComRetry({
  mensagem,
  onRetry,
}: {
  mensagem: string
  onRetry: () => void
}) {
  return (
    <div role="alert" className="p-6">
      <div className="mx-auto max-w-md rounded-lg border border-red-200 bg-red-50 p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-red-600" aria-hidden="true" />
        <h2 className="mt-3 text-sm font-semibold text-red-800">{mensagem}</h2>
        <Button size="sm" variant="outline" className="mt-4" onClick={onRetry}>
          <RotateCcw className="mr-2 h-4 w-4" />
          Tentar novamente
        </Button>
      </div>
    </div>
  )
}
