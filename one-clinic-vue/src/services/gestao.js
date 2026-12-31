import api from '@/services/api'

const ler = async (url, params) => {
  const limpos = {}
  Object.entries(params || {}).forEach(([chave, valor]) => {
    if (valor !== '' && valor !== null && valor !== undefined) limpos[chave] = valor
  })
  const resposta = await api.get(url, { params: limpos, cache: false })
  return resposta.data
}

const enviar = async (metodo, url, corpo) => {
  const resposta = await api[metodo](url, corpo)
  return resposta.data
}

export const alertasApi = {
  listar: () => ler('/api/alertas/'),
}

export const estoqueApi = {
  categorias: (params) => ler('/api/estoque/categorias-produto/', { tamanho: 100, ...params }),
  criarCategoria: (corpo) => enviar('post', '/api/estoque/categorias-produto/', corpo),
  produtos: (params) => ler('/api/estoque/produtos/', params),
  produtosLeves: (busca) => ler('/api/estoque/produtos/leves/', { busca }),
  criarProduto: (corpo) => enviar('post', '/api/estoque/produtos/', corpo),
  atualizarProduto: (id, corpo) => enviar('patch', `/api/estoque/produtos/${id}/`, corpo),
  entrada: (id, corpo) => enviar('post', `/api/estoque/produtos/${id}/entrada/`, corpo),
  perda: (id, corpo) => enviar('post', `/api/estoque/produtos/${id}/perda/`, corpo),
  ajuste: (id, corpo) => enviar('post', `/api/estoque/produtos/${id}/ajuste/`, corpo),
  lotes: (id) => ler(`/api/estoque/produtos/${id}/lotes/`),
  movimentacoes: (params) => ler('/api/estoque/movimentacoes/', params),
  kits: (params) => ler('/api/estoque/kits/', params),
  criarKit: (corpo) => enviar('post', '/api/estoque/kits/', corpo),
  atualizarKit: (id, corpo) => enviar('patch', `/api/estoque/kits/${id}/`, corpo),
  consumos: (params) => ler('/api/estoque/consumos/', params),
  ajustarConsumo: (id, corpo) => enviar('post', `/api/estoque/consumos/${id}/ajustar/`, corpo),
  consumoDoAgendamento: (agendamento) => ler('/api/estoque/consumos/por-agendamento/', { agendamento }),
  aplicarKit: (corpo) => enviar('post', '/api/estoque/consumos/aplicar-kit/', corpo),
  regularizarConsumo: (id) => enviar('post', `/api/estoque/consumos/${id}/regularizar/`, {}),
  vendas: (params) => ler('/api/estoque/vendas/', params),
  criarVenda: (corpo) => enviar('post', '/api/estoque/vendas/', corpo),
  cancelarVenda: (id, corpo) => enviar('post', `/api/estoque/vendas/${id}/cancelar/`, corpo),
}

export const financeiroApi = {
  caixaDia: (data) => ler('/api/financeiro/caixa-dia/', { data }),
  resumo: (de, ate) => ler('/api/financeiro/resumo/', { de, ate }),
  formas: (params) => ler('/api/financeiro/formas-pagamento/', params),
  criarForma: (corpo) => enviar('post', '/api/financeiro/formas-pagamento/', corpo),
  atualizarForma: (id, corpo) => enviar('patch', `/api/financeiro/formas-pagamento/${id}/`, corpo),
  contas: (params) => ler('/api/financeiro/contas/', params),
  criarConta: (corpo) => enviar('post', '/api/financeiro/contas/', corpo),
  atualizarConta: (id, corpo) => enviar('patch', `/api/financeiro/contas/${id}/`, corpo),
  categorias: (params) => ler('/api/financeiro/categorias/', { tamanho: 100, ...params }),
  criarCategoria: (corpo) => enviar('post', '/api/financeiro/categorias/', corpo),
  atualizarCategoria: (id, corpo) => enviar('patch', `/api/financeiro/categorias/${id}/`, corpo),
  cobrancas: (params) => ler('/api/financeiro/cobrancas/', params),
  cobranca: (id) => ler(`/api/financeiro/cobrancas/${id}/`),
  criarCobranca: (corpo) => enviar('post', '/api/financeiro/cobrancas/', corpo),
  pagarCobranca: (id, corpo) => enviar('post', `/api/financeiro/cobrancas/${id}/pagar/`, corpo),
  cancelarCobranca: (id, corpo) => enviar('post', `/api/financeiro/cobrancas/${id}/cancelar/`, corpo),
  pagamentos: (params) => ler('/api/financeiro/pagamentos/', params),
  estornarPagamento: (id, corpo) => enviar('post', `/api/financeiro/pagamentos/${id}/estornar/`, corpo),
  despesas: (params) => ler('/api/financeiro/despesas/', params),
  criarDespesa: (corpo) => enviar('post', '/api/financeiro/despesas/', corpo),
  atualizarDespesa: (id, corpo) => enviar('patch', `/api/financeiro/despesas/${id}/`, corpo),
  pagarDespesa: (id, corpo) => enviar('post', `/api/financeiro/despesas/${id}/pagar/`, corpo),
  estornarDespesa: (id, corpo) => enviar('post', `/api/financeiro/despesas/${id}/estornar/`, corpo),
  cancelarDespesa: (id, corpo) => enviar('post', `/api/financeiro/despesas/${id}/cancelar/`, corpo),
  fechamentos: (params) => ler('/api/financeiro/fechamentos/', params),
  fecharMes: (corpo) => enviar('post', '/api/financeiro/fechamentos/fechar/', corpo),
  creditos: (params) => ler('/api/financeiro/creditos/', params),
}

export const faturaApi = {
  listar: (params) => ler('/api/financeiro/faturas/', params),
  obter: (id) => ler(`/api/financeiro/faturas/${id}/`),
  criar: (corpo) => enviar('post', '/api/financeiro/faturas/', corpo),
  aCobrar: (params) => ler('/api/financeiro/faturas/a-cobrar/', params),
}

const lerArquivo = async (url, params) => {
  const limpos = {}
  Object.entries(params || {}).forEach(([chave, valor]) => {
    if (valor !== '' && valor !== null && valor !== undefined && !(Array.isArray(valor) && !valor.length)) {
      limpos[chave] = Array.isArray(valor) ? valor.join(',') : valor
    }
  })
  const resposta = await api.get(url, { params: limpos, responseType: 'blob', cache: false })
  const disposicao = resposta.headers?.['content-disposition'] || ''
  const encontrado = /filename="?([^";]+)"?/i.exec(disposicao)
  return { blob: resposta.data, nome: encontrado ? encontrado[1] : `relatorio.${limpos.formato || 'pdf'}` }
}

export const relatorioApi = {
  tipos: () => ler('/api/financeiro/relatorios/'),
  ver: (tipo, params) => {
    const limpos = {}
    Object.entries(params || {}).forEach(([chave, valor]) => {
      if (valor !== '' && valor !== null && valor !== undefined && !(Array.isArray(valor) && !valor.length)) {
        limpos[chave] = Array.isArray(valor) ? valor.join(',') : valor
      }
    })
    return ler(`/api/financeiro/relatorios/${tipo}/`, { ...limpos, formato: 'json' })
  },
  exportar: (tipo, params, formato) => lerArquivo(`/api/financeiro/relatorios/${tipo}/`, { ...params, formato }),
}

export const extratoApi = {
  gerar: async (tipo, params) => {
    const limpos = {}
    Object.entries(params || {}).forEach(([chave, valor]) => {
      if (valor !== '' && valor !== null && valor !== undefined) limpos[chave] = valor
    })
    const resposta = await api.get(`/api/financeiro/extratos/${tipo}/`, {
      params: limpos,
      responseType: 'blob',
      cache: false,
    })
    const disposicao = resposta.headers?.['content-disposition'] || ''
    const encontrado = /filename="?([^";]+)"?/i.exec(disposicao)
    return { blob: resposta.data, nome: encontrado ? encontrado[1] : `extrato.${limpos.formato || 'pdf'}` }
  },
}
