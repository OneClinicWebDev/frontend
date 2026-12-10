import { defineStore } from 'pinia'
import { useAuthStore } from '@/store/auth'
import { enviarMensagemAssistente } from '@/services/assistente'

const CHAVE_OCULTO = 'oneclinic_assistente_oculto'
const CHAVE_POSICAO = 'oneclinic_assistente_posicao'

const criarMensagemBoasVindas = () => ({
  id: 'boas-vindas',
  autor: 'ia',
  texto:
    'Olá! Posso consultar dados da clínica, te levar até qualquer tela ou campo e esclarecer dúvidas sobre permissões e fluxos do seu perfil.',
  acao: null,
})

const lerEstadoOculto = () => {
  try {
    return sessionStorage.getItem(CHAVE_OCULTO) === 'true'
  } catch {
    return false
  }
}

const lerPosicaoSalva = () => {
  try {
    const bruto = localStorage.getItem(CHAVE_POSICAO)
    if (!bruto) return null
    const pos = JSON.parse(bruto)
    if (typeof pos?.x === 'number' && typeof pos?.y === 'number') {
      return pos
    }
    return null
  } catch {
    return null
  }
}

const traduzirErroUsuario = (error) => {
  const status = error?.response?.status
  const detalhe = error?.response?.data?.detail

  if (
    typeof detalhe === 'string' &&
    detalhe.trim() &&
    detalhe.length <= 220 &&
    !/traceback|exception|error|sql|select|token|jwt/i.test(detalhe)
  ) {
    return detalhe.trim()
  }

  if (status === 401 || status === 403) {
    return 'Sua sessão ou permissão não permite esta consulta no momento.'
  }

  if (status === 429) {
    return 'Muitas perguntas em sequência. Aguarde alguns segundos e tente novamente.'
  }

  return 'Não foi possível concluir sua solicitação agora. Tente novamente em instantes.'
}

export const useAssistenteStore = defineStore('assistente', {
  state: () => ({
    aberto: false,
    oculto: lerEstadoOculto(),
    posicao: lerPosicaoSalva(),
    carregando: false,
    contextoChave: '',
    mensagens: [criarMensagemBoasVindas()],
  }),

  actions: {
    sincronizarContexto(clinicaId, role, token) {
      const novaChave =
        token && clinicaId ? `${String(clinicaId)}:${String(role || '')}` : ''

      if (this.contextoChave === novaChave) {
        return
      }

      this.contextoChave = novaChave
      this.aberto = false
      this.carregando = false
      this.mensagens = [criarMensagemBoasVindas()]
    },

    abrir() {
      this.oculto = false
      this.aberto = true
    },

    fechar() {
      this.aberto = false
    },

    alternarChat() {
      if (this.aberto) {
        this.fechar()
      } else {
        this.abrir()
      }
    },

    salvarPosicao(x, y) {
      this.posicao = { x, y }
      try {
        localStorage.setItem(CHAVE_POSICAO, JSON.stringify({ x, y }))
      } catch {
        return
      }
    },

    ocultarBotao() {
      this.aberto = false
      this.oculto = true
      try {
        sessionStorage.setItem(CHAVE_OCULTO, 'true')
      } catch {
        return
      }
    },

    mostrarBotao() {
      this.oculto = false
      try {
        sessionStorage.removeItem(CHAVE_OCULTO)
      } catch {
        return
      }
    },

    limparConversa() {
      this.mensagens = [
        {
          id: String(Date.now()),
          autor: 'ia',
          texto: 'Conversa reiniciada. Como posso ajudar agora?',
          acao: null,
        },
      ]
    },

    async executarAcaoNavegacao(acao, router) {
      if (!acao || acao.tipo !== 'NAVEGAR' || !acao.rota) return

      try {
        await router.push({
          path: acao.rota,
          query: acao.query || {},
        })
      } catch {
        return
      }
    },

    async perguntar(texto, router) {
      const auth = useAuthStore()
      this.sincronizarContexto(auth.clinicaAtivaId, auth.role, auth.token)

      const mensagemLimpa = String(texto || '').trim().slice(0, 2000)
      if (!mensagemLimpa || this.carregando) return

      const historicoParaEnvio = this.mensagens
        .filter((m) => m.id !== 'boas-vindas')
        .slice(-8)
        .map((m) => ({ autor: m.autor, texto: String(m.texto || '').slice(0, 2000) }))

      this.mensagens.push({
        id: `u-${Date.now()}`,
        autor: 'usuario',
        texto: mensagemLimpa,
        acao: null,
      })

      this.carregando = true

      try {
        const rotaAtual = router.currentRoute.value.fullPath
        const dados = await enviarMensagemAssistente({
          mensagem: mensagemLimpa,
          rotaAtual,
          historico: historicoParaEnvio,
        })

        this.mensagens.push({
          id: `ia-${Date.now()}`,
          autor: 'ia',
          texto:
            dados?.resposta ||
            'Não foi possível gerar uma resposta agora. Tente novamente.',
          acao: dados?.acao || null,
        })

        if (
          dados?.acao?.tipo === 'NAVEGAR' &&
          dados?.acao?.rota &&
          dados.acao.auto !== false
        ) {
          await this.executarAcaoNavegacao(dados.acao, router)
        }
      } catch (error) {
        this.mensagens.push({
          id: `err-${Date.now()}`,
          autor: 'ia',
          texto: traduzirErroUsuario(error),
          acao: null,
        })
      } finally {
        this.carregando = false
      }
    },
  },
})