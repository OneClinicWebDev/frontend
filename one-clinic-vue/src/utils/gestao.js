export const LIMITE_VALOR = 500000
export const LIMITE_QUANTIDADE = 999999

export const formatarMoeda = (valor) =>
  Number(valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const formatarQuantidade = (valor) =>
  Number(valor ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 3 })

export const formatarDataIso = (valor) => {
  if (!valor) return '—'
  const [ano, mes, dia] = String(valor).slice(0, 10).split('-')
  if (!ano || !mes || !dia) return '—'
  return `${dia}/${mes}/${ano}`
}

export const lerNumero = (texto) => {
  const limpo = String(texto ?? '').trim().replace(/\s/g, '')
  if (!limpo) return NaN
  const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo
  if (!/^-?\d+(\.\d+)?$/.test(normalizado)) return NaN
  return Number(normalizado)
}

export const paraApi = (numero, casas = 2) => Number(numero).toFixed(casas)

export const casasDecimais = (texto) => {
  const limpo = String(texto ?? '').trim()
  const separador = limpo.includes(',') ? ',' : '.'
  const partes = limpo.split(separador)
  return partes.length > 1 ? partes[1].length : 0
}

export const erroValor = (texto, opcoes = {}) => {
  const { rotulo = 'o valor', minimo = 0.01, maximo = LIMITE_VALOR, casas = 2, obrigatorio = true } = opcoes
  if (String(texto ?? '').trim() === '') {
    return obrigatorio ? `Informe ${rotulo}.` : ''
  }
  const numero = lerNumero(texto)
  if (Number.isNaN(numero)) return `Use apenas números em ${rotulo}.`
  if (casasDecimais(texto) > casas) {
    return casas === 0
      ? `Use um número inteiro em ${rotulo}.`
      : `Use no máximo ${casas} casas decimais em ${rotulo}.`
  }
  if (numero < minimo) {
    return minimo > 0 ? `${rotulo[0].toUpperCase()}${rotulo.slice(1)} deve ser de pelo menos ${String(minimo).replace('.', ',')}.` : `${rotulo[0].toUpperCase()}${rotulo.slice(1)} não pode ser negativo.`
  }
  if (numero > maximo) {
    return `${rotulo[0].toUpperCase()}${rotulo.slice(1)} deve ser de no máximo ${maximo.toLocaleString('pt-BR')}.`
  }
  return ''
}

export const erroQuantidade = (texto, rotulo = 'a quantidade', minimo = 0.001, maximo = LIMITE_QUANTIDADE) =>
  erroValor(texto, { rotulo, minimo, maximo, casas: 3 })

export const normalizarTexto = (valor) => String(valor ?? '').replace(/\s+/g, ' ').trim()

export const erroTexto = (valor, rotulo, minimo, maximo, obrigatorio = true) => {
  const texto = normalizarTexto(valor)
  if (!texto) return obrigatorio ? `Informe ${rotulo}.` : ''
  if (texto.length < minimo) return `${rotulo[0].toUpperCase()}${rotulo.slice(1)} deve ter ao menos ${minimo} caracteres.`
  if (texto.length > maximo) return `${rotulo[0].toUpperCase()}${rotulo.slice(1)} deve ter até ${maximo} caracteres.`
  return ''
}

export const mensagemErro = (error, padrao = 'Não foi possível concluir. Tente novamente.') => {
  const data = error?.response?.data
  if (!data) {
    return error?.response ? padrao : 'Sem conexão com o servidor. Verifique a internet e tente novamente.'
  }
  if (typeof data === 'string') return padrao
  if (typeof data.detail === 'string') return data.detail
  const primeira = Object.values(data)
    .flat(Infinity)
    .find((valor) => typeof valor === 'string')
  return primeira || padrao
}

export const mensagemErroBlob = async (error, padrao = 'Não foi possível gerar o extrato. Tente novamente.') => {
  const dados = error?.response?.data
  if (dados instanceof Blob) {
    try {
      const json = JSON.parse(await dados.text())
      if (typeof json.detail === 'string') return json.detail
    } catch {
      return error?.response?.status === 429 ? 'Muitas solicitações em pouco tempo. Aguarde um minuto e tente de novo.' : padrao
    }
  }
  if (error?.response?.status === 429) return 'Muitas solicitações em pouco tempo. Aguarde um minuto e tente de novo.'
  return mensagemErro(error, padrao)
}

export const obterLista = (dados) => (Array.isArray(dados) ? dados : dados?.results || [])

export const UNIDADES = [
  { value: 'UN', label: 'Unidade (UN)' },
  { value: 'ML', label: 'Mililitro (ML)' },
  { value: 'G', label: 'Grama (G)' },
  { value: 'KG', label: 'Quilo (KG)' },
  { value: 'L', label: 'Litro (L)' },
  { value: 'CX', label: 'Caixa (CX)' },
  { value: 'AMP', label: 'Ampola (AMP)' },
  { value: 'FR', label: 'Frasco (FR)' },
  { value: 'PAR', label: 'Par (PAR)' },
]

export const TIPOS_PRODUTO = [
  { value: 'USO', label: 'Uso nos atendimentos' },
  { value: 'VENDA', label: 'Venda ao cliente' },
  { value: 'AMBOS', label: 'Uso e venda' },
]

export const rotuloTipoProduto = (valor) =>
  TIPOS_PRODUTO.find((t) => t.value === valor)?.label || valor

export const TIPOS_MOVIMENTACAO = [
  { value: 'ENTRADA', label: 'Entrada' },
  { value: 'SAIDA_USO', label: 'Uso em atendimento' },
  { value: 'SAIDA_VENDA', label: 'Venda' },
  { value: 'AJUSTE_POSITIVO', label: 'Ajuste (+)' },
  { value: 'AJUSTE_NEGATIVO', label: 'Ajuste (−)' },
  { value: 'PERDA', label: 'Perda' },
  { value: 'DEVOLUCAO_USO', label: 'Devolução de uso' },
  { value: 'DEVOLUCAO_VENDA', label: 'Devolução de venda' },
]

export const rotuloMovimentacao = (valor) =>
  TIPOS_MOVIMENTACAO.find((t) => t.value === valor)?.label || valor

export const MOMENTOS_BAIXA = [
  { value: 'CONCLUIR', label: 'Ao concluir o atendimento' },
  { value: 'MANUAL', label: 'Somente manualmente' },
  { value: 'VENDA_PACOTE', label: 'Na venda do pacote' },
]

export const rotuloMomento = (valor) =>
  MOMENTOS_BAIXA.find((t) => t.value === valor)?.label || valor

export const STATUS_CONSUMO = {
  APLICADO: 'Aplicado',
  PENDENTE: 'Baixa pendente',
  DEVOLVIDO: 'Devolvido',
}

export const STATUS_COBRANCA = {
  ABERTA: 'Aberta',
  PARCIAL: 'Parcial',
  PAGA: 'Paga',
  CANCELADA: 'Cancelada',
}

export const ORIGENS_COBRANCA = {
  PACOTE: 'Pacote',
  VENDA: 'Venda de produtos',
  ATENDIMENTO: 'Atendimento',
  AVULSA: 'Avulsa',
}

export const STATUS_DESPESA = {
  ABERTA: 'Em aberto',
  PAGA: 'Paga',
  CANCELADA: 'Cancelada',
}

export const RECORRENCIAS = [
  { value: 'NENHUMA', label: 'Sem recorrência' },
  { value: 'MENSAL', label: 'Mensal' },
  { value: 'ANUAL', label: 'Anual' },
]

export const TIPOS_FORMA = [
  { value: 'DINHEIRO', label: 'Dinheiro' },
  { value: 'PIX', label: 'PIX' },
  { value: 'DEBITO', label: 'Cartão de débito' },
  { value: 'CREDITO', label: 'Cartão de crédito' },
  { value: 'BOLETO', label: 'Boleto' },
  { value: 'TRANSFERENCIA', label: 'Transferência' },
  { value: 'CREDITO_CLIENTE', label: 'Crédito do cliente' },
]

export const TIPOS_CONTA = [
  { value: 'CAIXA', label: 'Caixa' },
  { value: 'BANCO', label: 'Banco' },
]

export const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

export const hojeIso = () => {
  const d = new Date()
  const mes = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mes}-${dia}`
}

export const primeiroDiaMesIso = () => `${hojeIso().slice(0, 8)}01`

export const somarDiasIso = (iso, dias) => {
  const [a, m, d] = iso.split('-').map(Number)
  const data = new Date(a, m - 1, d + dias)
  const mm = String(data.getMonth() + 1).padStart(2, '0')
  const dd = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${mm}-${dd}`
}

export const novaCondicao = () => ({
  parcelas: 1,
  vencimento: hojeIso(),
  receber: false,
  forma: '',
  conta: '',
  valor: '',
  parcelasCartao: 1,
})

export const arredondar = (numero) => Math.round(Number(numero) * 100) / 100

export const erroCondicao = (cond, total, formas, rotulo) => {
  const minimo = somarDiasIso(hojeIso(), -365)
  const maximo = somarDiasIso(hojeIso(), 730)
  if (!cond.vencimento) return `${rotulo}: informe o primeiro vencimento.`
  if (cond.vencimento < minimo || cond.vencimento > maximo) {
    return `${rotulo}: use um vencimento entre 12 meses atrás e 24 meses à frente.`
  }
  if (!cond.receber) return ''
  if (!cond.forma) return `${rotulo}: escolha a forma de pagamento do recebimento.`
  if (!cond.conta) return `${rotulo}: escolha a conta que vai receber.`
  const erro = erroValor(cond.valor, { rotulo: 'o valor recebido' })
  if (erro) return `${rotulo}: ${erro}`
  if (lerNumero(cond.valor) > arredondar(total)) return `${rotulo}: o valor recebido não pode ser maior que o total.`
  const forma = formas.find((f) => f.id === cond.forma)
  if (forma && forma.tipo !== 'CREDITO' && Number(cond.parcelasCartao) > 1) return `${rotulo}: parcelas de cartão só valem para crédito.`
  return ''
}

export const montarCondicao = (cond, formas) => {
  const saida = { parcelas: Number(cond.parcelas), primeiro_vencimento: cond.vencimento, pagamentos: [] }
  if (cond.receber) {
    const forma = formas.find((f) => f.id === cond.forma)
    saida.pagamentos.push({
      forma: cond.forma,
      conta: cond.conta,
      valor: paraApi(lerNumero(cond.valor), 2),
      parcelas_cartao: forma && forma.tipo === 'CREDITO' ? Number(cond.parcelasCartao) : 1,
    })
  }
  return saida
}

export const baixarArquivo = (blob, nome) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
