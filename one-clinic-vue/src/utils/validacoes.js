export const IDADE_MINIMA_CLIENTE = 13
export const IDADE_MINIMA_COLABORADOR = 16
export const IDADE_MINIMA_ADMIN = 18

const DDDS_VALIDOS = new Set([
  '11','12','13','14','15','16','17','18','19','21','22','24','27','28',
  '31','32','33','34','35','37','38','41','42','43','44','45','46','47','48','49',
  '51','53','54','55','61','62','63','64','65','66','67','68','69',
  '71','73','74','75','77','79','81','82','83','84','85','86','87','88','89',
  '91','92','93','94','95','96','97','98','99',
])

export const apenasDigitos = (valor) => String(valor ?? '').replace(/\D/g, '')

export const limparCnpj = (valor) =>
  String(valor ?? '')
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .slice(0, 14)

export function formatarCnpj(valor) {
  const c = limparCnpj(valor)
  let r = c.slice(0, 2)
  if (c.length > 2) r += `.${c.slice(2, 5)}`
  if (c.length > 5) r += `.${c.slice(5, 8)}`
  if (c.length > 8) r += `/${c.slice(8, 12)}`
  if (c.length > 12) r += `-${c.slice(12, 14)}`
  return r
}

export function formatarCpf(valor) {
  const d = apenasDigitos(valor).slice(0, 11)
  let r = d.slice(0, 3)
  if (d.length > 3) r += `.${d.slice(3, 6)}`
  if (d.length > 6) r += `.${d.slice(6, 9)}`
  if (d.length > 9) r += `-${d.slice(9, 11)}`
  return r
}

export function formatarTelefone(valor) {
  const d = apenasDigitos(valor).slice(0, 11)
  if (d.length <= 2) return d ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export function cpfValido(valor) {
  const cpf = apenasDigitos(valor)
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false
  for (const tamanho of [9, 10]) {
    let soma = 0
    for (let i = 0; i < tamanho; i += 1) soma += Number(cpf[i]) * (tamanho + 1 - i)
    const digito = ((soma * 10) % 11) % 10
    if (digito !== Number(cpf[tamanho])) return false
  }
  return true
}

export function cnpjValido(valor) {
  const cnpj = limparCnpj(valor)
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(cnpj)) return false
  if (/^(.)\1+$/.test(cnpj)) return false
  const calcular = (base, pesos) => {
    const soma = [...base].reduce(
      (total, ch, i) => total + (ch.charCodeAt(0) - 48) * pesos[i],
      0,
    )
    const resto = soma % 11
    return resto < 2 ? 0 : 11 - resto
  }
  const p1 = calcular(cnpj.slice(0, 12), [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
  const p2 = calcular(cnpj.slice(0, 12) + p1, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
  return Number(cnpj[12]) === p1 && Number(cnpj[13]) === p2
}

export function erroCpf(valor) {
  if (!apenasDigitos(valor)) return 'Informe o CPF.'
  if (!cpfValido(valor)) return 'CPF inválido. Confira os 11 números digitados.'
  return ''
}

export function erroCnpj(valor) {
  if (!limparCnpj(valor)) return 'Informe o CNPJ.'
  if (!cnpjValido(valor)) return 'CNPJ inválido. Confira os 14 caracteres digitados.'
  return ''
}

export function erroTelefone(valor, obrigatorio = true) {
  const d = apenasDigitos(valor)
  if (!d) return obrigatorio ? 'Informe o telefone com DDD.' : ''
  if (d.length !== 10 && d.length !== 11) return 'Telefone deve ter DDD e 8 ou 9 dígitos.'
  if (!DDDS_VALIDOS.has(d.slice(0, 2))) return 'DDD inválido. Confira os dois primeiros números.'
  const numero = d.slice(2)
  if (numero.length === 9 && numero[0] !== '9') return 'Celular com 9 dígitos deve começar com 9.'
  if (numero.length === 8 && !'2345'.includes(numero[0])) return 'Telefone fixo deve começar com 2, 3, 4 ou 5.'
  if (/^(\d)\1+$/.test(numero)) return 'Número de telefone inválido.'
  return ''
}

export function erroNomePessoa(valor) {
  const nome = String(valor ?? '').replace(/\s+/g, ' ').trim()
  if (!nome) return 'Informe o nome completo.'
  if (nome.length < 3) return 'O nome deve ter pelo menos 3 caracteres.'
  if (nome.length > 150) return 'O nome deve ter no máximo 150 caracteres.'
  if (!/^[\p{L}]+(?:['-][\p{L}]+)*(?: [\p{L}]+(?:['-][\p{L}]+)*)*$/u.test(nome)) {
    return 'Use apenas letras e espaços. Apóstrofo e hífen só entre letras.'
  }
  const palavras = nome.split(' ').filter((p) => p.replace(/[^\p{L}]/gu, '').length >= 2)
  if (palavras.length < 2) return 'Informe nome e sobrenome.'
  if (/(.)\1{3,}/iu.test(nome)) return 'O nome contém letras repetidas demais.'
  return ''
}

export function normalizarNome(valor) {
  return String(valor ?? '').replace(/\s+/g, ' ').trim()
}

export function erroTextoComLetras(valor, rotulo, minimo, maximo) {
  const texto = String(valor ?? '').replace(/\s+/g, ' ').trim()
  if (!texto) return `Informe ${rotulo}.`
  if (texto.length < minimo) return `${rotulo[0].toUpperCase()}${rotulo.slice(1)} deve ter pelo menos ${minimo} caracteres.`
  if (texto.length > maximo) return `${rotulo[0].toUpperCase()}${rotulo.slice(1)} deve ter no máximo ${maximo} caracteres.`
  if (/[<>]/.test(texto)) return `${rotulo[0].toUpperCase()}${rotulo.slice(1)} contém caracteres não permitidos.`
  if (!/\p{L}/u.test(texto)) return `${rotulo[0].toUpperCase()}${rotulo.slice(1)} deve conter letras.`
  if (/(.)\1{4,}/iu.test(texto)) return `${rotulo[0].toUpperCase()}${rotulo.slice(1)} contém caracteres repetidos demais.`
  return ''
}

export const erroRazaoSocial = (v) => erroTextoComLetras(v, 'a razão social', 3, 150)
export const erroNomeFantasia = (v) => erroTextoComLetras(v, 'o nome fantasia', 2, 100)

export function hojeIso() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dia = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${dia}`
}

export function dataMinimaParaIdade(idade) {
  const d = new Date()
  return `${d.getFullYear() - idade}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function erroDataNascimento(valor, idadeMinima) {
  if (!valor) return 'Informe a data de nascimento.'
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor)
  if (!m) return 'Data de nascimento inválida.'
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const data = new Date(ano, mes - 1, dia)
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) {
    return 'Data de nascimento inválida.'
  }
  if (valor < '1900-01-01') return 'Informe uma data a partir de 01/01/1900.'
  if (valor === '1900-01-01') return 'Informe a data de nascimento real.'
  if (valor > hojeIso()) return 'A data de nascimento não pode ser no futuro.'
  if (valor > dataMinimaParaIdade(idadeMinima)) {
    return `A idade mínima é ${idadeMinima} anos.`
  }
  return ''
}

export function pendenciasSenha(valor) {
  const senha = String(valor ?? '')
  const faltas = []
  if (senha.length < 8) faltas.push('pelo menos 8 caracteres')
  if (!/\p{L}/u.test(senha)) faltas.push('uma letra')
  if (!/\d/.test(senha)) faltas.push('um número')
  if (!/[^\p{L}\d]/u.test(senha)) faltas.push('um caractere especial (ex.: ! @ # $)')
  return faltas
}

export function erroSenhaNova(valor) {
  const senha = String(valor ?? '')
  if (!senha) return 'Informe a senha.'
  if (senha.length > 128) return 'A senha deve ter no máximo 128 caracteres.'
  const faltas = pendenciasSenha(senha)
  if (faltas.length) return `A senha precisa ter: ${faltas.join(', ')}.`
  return ''
}

export function erroConfirmacao(senha, confirmacao) {
  if (!confirmacao) return 'Confirme a senha.'
  if (senha !== confirmacao) return 'A confirmação não é igual à senha.'
  return ''
}

export function senhaFraca(valor) {
  return pendenciasSenha(valor).length > 0
}
