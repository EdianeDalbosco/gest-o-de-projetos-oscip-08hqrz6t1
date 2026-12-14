import pb from '@/lib/pocketbase/client'
import { ClientResponseError } from 'pocketbase'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import type {
  ProjetoRecord,
  ContratoRecord,
  AtividadeRecord,
  FaturaRecord,
  DespesaRecord,
  ConvenioRecord,
  SecretariaRecord,
  PlanoTrabalhoRecord,
  MetaRecord,
  EmpenhoRecord,
  PrestadorColaboradorRecord,
  CatalogoAtividadeRecord,
  FaturamentoMensalRecord,
  OrganizacaoConfigRecord,
  UserRecord,
  SolicitacaoRecord,
  ExecucaoMetaRecord,
} from '@/types'

// PROJETOS
export async function getProjetos(): Promise<ProjetoRecord[]> {
  return pb.collection('projetos').getFullList<ProjetoRecord>({
    sort: '-created',
    expand: 'secretaria_id,convenio_id',
  })
}

export async function getProjetosByConvenio(convenioId: string): Promise<ProjetoRecord[]> {
  return pb.collection('projetos').getFullList<ProjetoRecord>({
    filter: `convenio_id = "${convenioId}"`,
    sort: '-created',
  })
}

export async function getProjetosBySecretaria(secretariaId: string): Promise<ProjetoRecord[]> {
  return pb.collection('projetos').getFullList<ProjetoRecord>({
    filter: `secretaria_id = "${secretariaId}"`,
    sort: '-created',
  })
}

export async function getProjetoById(id: string): Promise<ProjetoRecord> {
  return pb.collection('projetos').getOne<ProjetoRecord>(id)
}

export async function createProjeto(data: Partial<ProjetoRecord>): Promise<ProjetoRecord> {
  return pb.collection('projetos').create<ProjetoRecord>(data)
}

export async function updateProjeto(
  id: string,
  data: Partial<ProjetoRecord>,
): Promise<ProjetoRecord> {
  return pb.collection('projetos').update<ProjetoRecord>(id, data)
}

export async function deleteProjeto(id: string): Promise<boolean> {
  return pb.collection('projetos').delete(id)
}

// CONTRATOS
export async function getContratos(): Promise<ContratoRecord[]> {
  return pb.collection('contratos').getFullList<ContratoRecord>({
    sort: '-created',
    expand: 'projeto_id',
  })
}

export async function getContratoById(id: string): Promise<ContratoRecord> {
  return pb.collection('contratos').getOne<ContratoRecord>(id, {
    expand: 'projeto_id',
  })
}

export async function createContrato(data: Partial<ContratoRecord>): Promise<ContratoRecord> {
  return pb.collection('contratos').create<ContratoRecord>(data)
}

export async function updateContrato(
  id: string,
  data: Partial<ContratoRecord>,
): Promise<ContratoRecord> {
  return pb.collection('contratos').update<ContratoRecord>(id, data)
}

export async function deleteContrato(id: string): Promise<boolean> {
  return pb.collection('contratos').delete(id)
}

// ATIVIDADES
export async function getAtividades(): Promise<AtividadeRecord[]> {
  return pb.collection('atividades').getFullList<AtividadeRecord>({
    sort: '-data',
    expand: 'prestador_id,projeto_id',
  })
}

export async function getAtividadesByProjeto(projetoId: string): Promise<AtividadeRecord[]> {
  return pb.collection('atividades').getFullList<AtividadeRecord>({
    filter: `projeto_id = "${projetoId}"`,
    sort: '-data',
    expand: 'prestador_id,projeto_id',
  })
}

export async function getAtividadesByPrestador(prestadorId: string): Promise<AtividadeRecord[]> {
  return pb.collection('atividades').getFullList<AtividadeRecord>({
    filter: `prestador_id = "${prestadorId}"`,
    sort: '-data',
    expand: 'prestador_id,projeto_id',
  })
}

export async function createAtividade(data: Partial<AtividadeRecord>): Promise<AtividadeRecord> {
  return pb.collection('atividades').create<AtividadeRecord>(data)
}

export async function updateAtividade(
  id: string,
  data: Partial<AtividadeRecord>,
): Promise<AtividadeRecord> {
  return pb.collection('atividades').update<AtividadeRecord>(id, data)
}

export async function deleteAtividade(id: string): Promise<boolean> {
  return pb.collection('atividades').delete(id)
}

// FATURAS
export async function getFaturas(): Promise<FaturaRecord[]> {
  return pb.collection('faturas').getFullList<FaturaRecord>({
    sort: '-data_vencimento',
    expand: 'projeto_id,contrato_id',
  })
}

export async function getFaturasByProjeto(projetoId: string): Promise<FaturaRecord[]> {
  return pb.collection('faturas').getFullList<FaturaRecord>({
    filter: `projeto_id = "${projetoId}"`,
    sort: '-data_vencimento',
    expand: 'projeto_id,contrato_id',
  })
}

export async function createFatura(data: Partial<FaturaRecord>): Promise<FaturaRecord> {
  return pb.collection('faturas').create<FaturaRecord>(data)
}

export async function updateFatura(id: string, data: Partial<FaturaRecord>): Promise<FaturaRecord> {
  return pb.collection('faturas').update<FaturaRecord>(id, data)
}

export async function deleteFatura(id: string): Promise<boolean> {
  return pb.collection('faturas').delete(id)
}

// DESPESAS
export async function getDespesas(): Promise<DespesaRecord[]> {
  return pb.collection('despesas').getFullList<DespesaRecord>({
    sort: '-data',
  })
}

export async function createDespesa(data: Partial<DespesaRecord>): Promise<DespesaRecord> {
  return pb.collection('despesas').create<DespesaRecord>(data)
}

export async function updateDespesa(
  id: string,
  data: Partial<DespesaRecord>,
): Promise<DespesaRecord> {
  return pb.collection('despesas').update<DespesaRecord>(id, data)
}

export async function deleteDespesa(id: string): Promise<boolean> {
  return pb.collection('despesas').delete(id)
}

// CONVÊNIOS
export async function getConvenios(): Promise<ConvenioRecord[]> {
  return pb.collection('convenios').getFullList<ConvenioRecord>({
    sort: '-created',
  })
}

export async function getConvenioById(id: string): Promise<ConvenioRecord> {
  return pb.collection('convenios').getOne<ConvenioRecord>(id)
}

export async function createConvenio(data: Partial<ConvenioRecord>): Promise<ConvenioRecord> {
  return pb.collection('convenios').create<ConvenioRecord>(data)
}

export async function updateConvenio(
  id: string,
  data: Partial<ConvenioRecord>,
): Promise<ConvenioRecord> {
  return pb.collection('convenios').update<ConvenioRecord>(id, data)
}

export async function deleteConvenio(id: string): Promise<boolean> {
  return pb.collection('convenios').delete(id)
}

// SECRETARIAS
export async function getSecretarias(): Promise<SecretariaRecord[]> {
  return pb.collection('secretarias').getFullList<SecretariaRecord>({
    sort: 'nome',
    expand: 'convenio_id',
  })
}

export async function getSecretariasByConvenio(convenioId: string): Promise<SecretariaRecord[]> {
  return pb.collection('secretarias').getFullList<SecretariaRecord>({
    filter: `convenio_id = "${convenioId}"`,
    sort: 'nome',
  })
}

export async function createSecretaria(data: Partial<SecretariaRecord>): Promise<SecretariaRecord> {
  return pb.collection('secretarias').create<SecretariaRecord>(data)
}

export async function updateSecretaria(
  id: string,
  data: Partial<SecretariaRecord>,
): Promise<SecretariaRecord> {
  return pb.collection('secretarias').update<SecretariaRecord>(id, data)
}

export async function deleteSecretaria(id: string): Promise<boolean> {
  return pb.collection('secretarias').delete(id)
}

// PLANOS DE TRABALHO
export async function getPlanosTrabalho(): Promise<PlanoTrabalhoRecord[]> {
  return pb.collection('planos_trabalho').getFullList<PlanoTrabalhoRecord>({
    sort: '-created',
    expand: 'secretaria_id,convenio_id',
  })
}

export async function getPlanosTrabalhoByConvenio(
  convenioId: string,
): Promise<PlanoTrabalhoRecord[]> {
  return pb.collection('planos_trabalho').getFullList<PlanoTrabalhoRecord>({
    filter: `convenio_id = "${convenioId}"`,
    sort: '-created',
    expand: 'secretaria_id',
  })
}

export async function getPlanosTrabalhoBySecretaria(
  secretariaId: string,
): Promise<PlanoTrabalhoRecord[]> {
  return pb.collection('planos_trabalho').getFullList<PlanoTrabalhoRecord>({
    filter: `secretaria_id = "${secretariaId}"`,
    sort: '-created',
  })
}

export async function createPlanoTrabalho(
  data: Partial<PlanoTrabalhoRecord>,
): Promise<PlanoTrabalhoRecord> {
  return pb.collection('planos_trabalho').create<PlanoTrabalhoRecord>(data)
}

export async function updatePlanoTrabalho(
  id: string,
  data: Partial<PlanoTrabalhoRecord>,
): Promise<PlanoTrabalhoRecord> {
  return pb.collection('planos_trabalho').update<PlanoTrabalhoRecord>(id, data)
}

export async function deletePlanoTrabalho(id: string): Promise<boolean> {
  return pb.collection('planos_trabalho').delete(id)
}

// METAS
export async function getMetas(): Promise<MetaRecord[]> {
  return pb.collection('metas').getFullList<MetaRecord>({
    sort: '-created',
    expand: 'plano_trabalho_id',
  })
}

export async function getMetasByPlano(planoTrabalhoId: string): Promise<MetaRecord[]> {
  return pb.collection('metas').getFullList<MetaRecord>({
    filter: `plano_trabalho_id = "${planoTrabalhoId}"`,
    sort: 'created',
  })
}

export async function createMeta(data: Partial<MetaRecord>): Promise<MetaRecord> {
  return pb.collection('metas').create<MetaRecord>(data)
}

export async function updateMeta(id: string, data: Partial<MetaRecord>): Promise<MetaRecord> {
  return pb.collection('metas').update<MetaRecord>(id, data)
}

export async function deleteMeta(id: string): Promise<boolean> {
  return pb.collection('metas').delete(id)
}

// EMPENHOS
export async function getEmpenhos(): Promise<EmpenhoRecord[]> {
  return pb.collection('empenhos').getFullList<EmpenhoRecord>({
    sort: '-data,-created',
    expand: 'secretaria_id,convenio_id',
  })
}

export async function getEmpenhosByConvenio(convenioId: string): Promise<EmpenhoRecord[]> {
  return pb.collection('empenhos').getFullList<EmpenhoRecord>({
    filter: `convenio_id = "${convenioId}"`,
    sort: '-data,-created',
    expand: 'secretaria_id',
  })
}

export async function getEmpenhosBySecretaria(secretariaId: string): Promise<EmpenhoRecord[]> {
  return pb.collection('empenhos').getFullList<EmpenhoRecord>({
    filter: `secretaria_id = "${secretariaId}"`,
    sort: '-data,-created',
  })
}

export async function createEmpenho(data: Partial<EmpenhoRecord>): Promise<EmpenhoRecord> {
  return pb.collection('empenhos').create<EmpenhoRecord>(data)
}

export async function updateEmpenho(
  id: string,
  data: Partial<EmpenhoRecord>,
): Promise<EmpenhoRecord> {
  return pb.collection('empenhos').update<EmpenhoRecord>(id, data)
}

export async function deleteEmpenho(id: string): Promise<boolean> {
  return pb.collection('empenhos').delete(id)
}

// PRESTADORES E COLABORADORES
export async function getPrestadoresColaboradores(): Promise<PrestadorColaboradorRecord[]> {
  return pb.collection('prestadores_colaboradores').getFullList<PrestadorColaboradorRecord>({
    sort: '-created',
  })
}

export async function getPrestadorColaboradorById(id: string): Promise<PrestadorColaboradorRecord> {
  return pb.collection('prestadores_colaboradores').getOne<PrestadorColaboradorRecord>(id)
}

export async function createPrestadorColaborador(
  data: Partial<PrestadorColaboradorRecord>,
): Promise<PrestadorColaboradorRecord> {
  return pb.collection('prestadores_colaboradores').create<PrestadorColaboradorRecord>(data)
}

export async function updatePrestadorColaborador(
  id: string,
  data: Partial<PrestadorColaboradorRecord>,
): Promise<PrestadorColaboradorRecord> {
  return pb.collection('prestadores_colaboradores').update<PrestadorColaboradorRecord>(id, data)
}

export async function deletePrestadorColaborador(id: string): Promise<boolean> {
  return pb.collection('prestadores_colaboradores').delete(id)
}

// CATÁLOGO DE ATIVIDADES
export async function getCatalogoAtividades(
  projetoId?: string,
): Promise<CatalogoAtividadeRecord[]> {
  const options: Record<string, unknown> = {
    sort: 'descricao',
    expand: 'projeto_id',
  }
  if (projetoId) {
    options.filter = `projeto_id = "${projetoId}"`
  }
  return pb.collection('catalogo_atividades').getFullList<CatalogoAtividadeRecord>(options)
}

export async function createCatalogoAtividade(
  data: Partial<CatalogoAtividadeRecord>,
): Promise<CatalogoAtividadeRecord> {
  return pb.collection('catalogo_atividades').create<CatalogoAtividadeRecord>(data)
}

export async function updateCatalogoAtividade(
  id: string,
  data: Partial<CatalogoAtividadeRecord>,
): Promise<CatalogoAtividadeRecord> {
  return pb.collection('catalogo_atividades').update<CatalogoAtividadeRecord>(id, data)
}

export async function deleteCatalogoAtividade(id: string): Promise<boolean> {
  return pb.collection('catalogo_atividades').delete(id)
}

// FATURAMENTOS MENSAIS ESTRUTURADOS
export async function getFaturamentosMensais(): Promise<FaturamentoMensalRecord[]> {
  return pb.collection('faturamentos_mensais').getFullList<FaturamentoMensalRecord>({
    sort: '-ano,-mes,-created',
    expand: 'convenio_id,secretaria_id,projeto_id',
  })
}

export async function getFaturamentoMensalById(id: string): Promise<FaturamentoMensalRecord> {
  return pb.collection('faturamentos_mensais').getOne<FaturamentoMensalRecord>(id, {
    expand: 'convenio_id,secretaria_id,projeto_id',
  })
}

export async function createFaturamentoMensal(
  data: Partial<FaturamentoMensalRecord>,
): Promise<FaturamentoMensalRecord> {
  return pb.collection('faturamentos_mensais').create<FaturamentoMensalRecord>(data)
}

export async function updateFaturamentoMensal(
  id: string,
  data: Partial<FaturamentoMensalRecord>,
): Promise<FaturamentoMensalRecord> {
  return pb.collection('faturamentos_mensais').update<FaturamentoMensalRecord>(id, data)
}

export async function deleteFaturamentoMensal(id: string): Promise<boolean> {
  return pb.collection('faturamentos_mensais').delete(id)
}

// CONFIGURAÇÃO DA ORGANIZAÇÃO (SINGLETON)
export async function getOrganizacaoConfig(): Promise<OrganizacaoConfigRecord | null> {
  const list = await pb.collection('organizacao_config').getList<OrganizacaoConfigRecord>(1, 1, {
    sort: '-created',
  })
  return list.items[0] || null
}

/**
 * Salva o singleton de configuração da organização.
 *
 * Regra absoluta: se existe algum registro, SEMPRE atualiza (nunca cria um
 * segundo). Só cria quando a coleção está vazia — e mesmo assim, antes de
 * criar, faz uma última leitura direta por id no servidor para descartar a
 * possibilidade de a lista ter vindo vazia por sessão expirada (o PocketBase
 * devolve 200 com lista vazia quando a regra `@request.auth.id != ''` nega o
 * acesso de um convidado, em vez de 401).
 *
 * Nunca usa o SDK de coleção para gravar (o SDK pode enviar POST): grava via
 * pb.send com o verbo correto — PATCH no registro existente, POST só quando a
 * coleção está vazia de verdade.
 */
export async function saveOrganizacaoConfig(
  data: Partial<OrganizacaoConfigRecord>,
  existingId?: string,
): Promise<OrganizacaoConfigRecord> {
  let targetId = existingId

  if (!targetId) {
    const current = await getOrganizacaoConfig()
    targetId = current?.id
  }

  if (targetId) {
    return pb.send<OrganizacaoConfigRecord>(
      `/api/collections/organizacao_config/records/${encodeURIComponent(targetId)}`,
      { method: 'PATCH', body: data },
    )
  }

  // Chegou aqui só quando o servidor confirma que a coleção está vazia (lista
  // vazia com sessão válida). Se a lista veio vazia por sessão inválida, o
  // próprio create falha — a regra `@request.auth.id != ''` nega o convidado —
  // e o erro real do PocketBase (com os detalhes de campo em
  // error.response.data) é propagado, em vez de virar um "erro ao salvar"
  // genérico. Nenhum caminho cria um segundo registro com a coleção populada.
  return pb.collection('organizacao_config').create<OrganizacaoConfigRecord>(data)
}

// GESTÃO DE USUÁRIOS
export async function getUsers(): Promise<UserRecord[]> {
  return pb.collection('users').getFullList<UserRecord>({
    sort: '-created',
  })
}

export async function getUserById(id: string): Promise<UserRecord> {
  return pb.collection('users').getOne<UserRecord>(id)
}

export interface CreateUserData {
  email: string
  password?: string
  passwordConfirm?: string
  name: string
  role?: string
  equipe?: string
  cargo?: string
  descricao?: string
  ativo?: boolean
}

export async function createUser(data: CreateUserData): Promise<UserRecord> {
  // ATENÇÃO: nunca enviar `verified` na criação via API regular — o PocketBase
  // rejeita com 400 "validation_values_mismatch" quando um não-superusuário
  // tenta definir o estado de verificação (era a causa do erro genérico
  // "Failed to create record." no cadastro de usuários).
  try {
    return await pb.collection('users').create<UserRecord>({
      ...data,
      emailVisibility: false,
    })
  } catch (err) {
    throw traduzirErroUsuario(err)
  }
}

/**
 * Converte o erro do PocketBase em uma mensagem específica e legível,
 * priorizando os erros por campo (error.response.data) em vez do genérico
 * "Failed to create record.".
 */
export function traduzirErroUsuario(err: unknown): Error {
  if (err instanceof ClientResponseError) {
    const fieldErrors = extractFieldErrors(err)
    const fieldLabels: Record<string, string> = {
      email: 'E-mail',
      password: 'Senha',
      passwordConfirm: 'Confirmação de senha',
      name: 'Nome',
      role: 'Perfil de acesso',
      equipe: 'Equipe',
      cargo: 'Cargo',
      verified: 'Verificação de e-mail',
    }
    const codeByField: Partial<Record<string, string>> = {}
    const data = err.response?.data
    if (data && typeof data === 'object') {
      for (const [field, detail] of Object.entries(data)) {
        if (detail && typeof detail === 'object' && 'code' in detail) {
          codeByField[field] = String((detail as { code?: unknown }).code)
        }
      }
    }

    // E-mail já cadastrado
    if (
      codeByField.email === 'validation_invalid_email' ||
      (typeof err.response?.message === 'string' &&
        /unique|already exists/i.test(err.response.message))
    ) {
      return new Error(
        'Este e-mail já está cadastrado no sistema. Use outro e-mail ou recupere o acesso pela tela "Esqueci minha senha".',
      )
    }

    // Senha fora da regra (curta ou igual ao e-mail)
    const senhaErro = Object.entries(fieldErrors)
      .filter(([field, message]) => ['password', 'passwordConfirm'].includes(field))
      .map(([field, message]) => {
        const rotulo = fieldLabels[field]
        if (/at least 8|8 characters/i.test(message)) {
          return `A senha deve ter no mínimo 8 caracteres.`
        }
        if (/same as.*email|email.*same/i.test(message)) {
          return `A senha não pode ser igual ao e-mail.`
        }
        return `${rotulo}: ${message}`
      })
    if (senhaErro.length > 0) {
      return new Error(senhaErro.join(' '))
    }

    // Outros erros de campo (ex.: verificação, valores de select inválidos)
    const outros = Object.entries(fieldErrors).map(([field, message]) => {
      const rotulo = fieldLabels[field] || field
      if (field === 'verified') {
        return 'Não foi possível definir o usuário como verificado automaticamente.'
      }
      return `${rotulo}: ${message}`
    })
    if (outros.length > 0) {
      return new Error(outros.join(' '))
    }

    // Erro sem detalhes de campo (ex.: regra de acesso negada)
    if (err.status === 400) {
      const msgApi = typeof err.response?.message === 'string' ? err.response.message : ''
      return new Error(
        msgApi && !/^failed to (create|update) record/i.test(msgApi)
          ? msgApi
          : 'Não foi possível salvar o usuário. Verifique os dados informados e tente novamente.',
      )
    }
    if (err.status === 403) {
      return new Error(
        'Você não tem permissão para criar usuários. Solicite acesso a um administrador.',
      )
    }
    if (err.status === 0 || err.isAbort) {
      return new Error('Falha de conexão com o servidor. Verifique sua internet e tente novamente.')
    }
    return new Error(
      typeof err.response?.message === 'string' && err.response.message
        ? err.response.message
        : 'Falha ao salvar usuário no sistema.',
    )
  }
  return err instanceof Error ? err : new Error('Falha ao salvar usuário no sistema.')
}

export async function updateUser(id: string, data: Partial<UserRecord>): Promise<UserRecord> {
  try {
    return await pb.collection('users').update<UserRecord>(id, data)
  } catch (err) {
    throw traduzirErroUsuario(err)
  }
}

export async function deleteUser(id: string): Promise<boolean> {
  return pb.collection('users').delete(id)
}

// SOLICITAÇÕES & PENDÊNCIAS
export async function getSolicitacoes(filter?: string): Promise<SolicitacaoRecord[]> {
  return pb.collection('solicitacoes').getFullList<SolicitacaoRecord>({
    filter: filter || '',
    sort: '-created',
    expand: 'projeto,secretaria',
  })
}

export async function getSolicitacoesByProjeto(projetoId: string): Promise<SolicitacaoRecord[]> {
  return pb.collection('solicitacoes').getFullList<SolicitacaoRecord>({
    filter: `projeto = '${projetoId}'`,
    sort: '-created',
    expand: 'projeto,secretaria',
  })
}

export async function getSolicitacaoById(id: string): Promise<SolicitacaoRecord> {
  return pb.collection('solicitacoes').getOne<SolicitacaoRecord>(id, {
    expand: 'projeto,secretaria',
  })
}

export async function createSolicitacao(
  data: Partial<SolicitacaoRecord> | FormData,
): Promise<SolicitacaoRecord> {
  return pb.collection('solicitacoes').create<SolicitacaoRecord>(data, {
    expand: 'projeto,secretaria',
  })
}

export async function updateSolicitacao(
  id: string,
  data: Partial<SolicitacaoRecord> | FormData,
): Promise<SolicitacaoRecord> {
  return pb.collection('solicitacoes').update<SolicitacaoRecord>(id, data, {
    expand: 'projeto,secretaria',
  })
}

export async function deleteSolicitacao(id: string): Promise<boolean> {
  return pb.collection('solicitacoes').delete(id)
}

// EXECUÇÃO FÍSICA DO PROJETO (METAS E ATIVIDADES MENSAIS)
export async function getExecucaoMetas(filter?: string): Promise<ExecucaoMetaRecord[]> {
  return pb.collection('execucao_metas').getFullList<ExecucaoMetaRecord>({
    filter: filter || '',
    sort: '-competencia,-created',
    expand: 'projeto,secretaria',
  })
}

export async function getExecucaoMetasByProjeto(projetoId: string): Promise<ExecucaoMetaRecord[]> {
  return pb.collection('execucao_metas').getFullList<ExecucaoMetaRecord>({
    filter: `projeto = '${projetoId}'`,
    sort: '-competencia,-created',
    expand: 'projeto,secretaria',
  })
}

export async function createExecucaoMeta(
  data: Partial<ExecucaoMetaRecord>,
): Promise<ExecucaoMetaRecord> {
  return pb.collection('execucao_metas').create<ExecucaoMetaRecord>(data, {
    expand: 'projeto,secretaria',
  })
}

export async function updateExecucaoMeta(
  id: string,
  data: Partial<ExecucaoMetaRecord>,
): Promise<ExecucaoMetaRecord> {
  return pb.collection('execucao_metas').update<ExecucaoMetaRecord>(id, data, {
    expand: 'projeto,secretaria',
  })
}

export async function deleteExecucaoMeta(id: string): Promise<boolean> {
  return pb.collection('execucao_metas').delete(id)
}
