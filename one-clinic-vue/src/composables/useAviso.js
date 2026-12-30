import { ref, onBeforeUnmount } from 'vue'

export function useAviso() {
  const aviso = ref({ show: false, message: '', type: 'success' })
  let temporizador = null

  const avisar = (mensagem, tipo = 'success') => {
    clearTimeout(temporizador)
    aviso.value = { show: true, message: mensagem, type: tipo }
    temporizador = setTimeout(() => {
      aviso.value.show = false
    }, 5000)
  }

  onBeforeUnmount(() => clearTimeout(temporizador))

  return { aviso, avisar }
}
