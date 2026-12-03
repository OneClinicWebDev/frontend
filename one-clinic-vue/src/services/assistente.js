import api from '@/services/api'
import { useAuthStore } from '@/store/auth'

export const enviarMensagemAssistente = async ({
  mensagem,
  rotaAtual,
  historico,
}) => {
  const auth = useAuthStore()
  const clinicaId =
    auth.clinicaAtivaId || localStorage.getItem('clinica_ativa_id') || ''

  const resposta = await api.post(
    '/api/assistente/chat/',
    {
      mensagem,
      rota_atual: rotaAtual,
      historico,
      clinica_id: clinicaId,
    },
    {
      headers: clinicaId ? { 'X-Clinica-ID': clinicaId } : {},
    },
  )

  return resposta.data
}