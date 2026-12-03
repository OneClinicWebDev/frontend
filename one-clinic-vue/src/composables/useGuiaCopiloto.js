import { watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export function useGuiaCopiloto() {
  const route = useRoute()
  const router = useRouter()

  let temporizadorBusca = null
  let temporizadorLimpeza = null
  let elementoAtual = null
  let balaoAtual = null

  const limparDestaque = () => {
    if (temporizadorBusca) clearInterval(temporizadorBusca)
    if (temporizadorLimpeza) clearTimeout(temporizadorLimpeza)

    if (elementoAtual) {
      elementoAtual.classList.remove('copiloto-campo-destaque')
      elementoAtual = null
    }

    if (balaoAtual) {
      balaoAtual.remove()
      balaoAtual = null
    }
  }

  const localizarElemento = (termosRaw) => {
    const termos = String(termosRaw || '')
      .split('|')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean)

    if (!termos.length) return null

    const candidatos = document.querySelectorAll(
      '.main-content input, .main-content select, .main-content textarea, .main-content button, .main-content label, .main-content [data-cy], .main-content [role="tab"], .main-content .p-checkbox, .main-content .p-toggleswitch',
    )

    for (const termo of termos) {
      for (const el of candidatos) {
        const attrs = [
          el.getAttribute('data-cy'),
          el.getAttribute('id'),
          el.getAttribute('name'),
          el.getAttribute('for'),
          el.getAttribute('aria-label'),
          el.getAttribute('placeholder'),
          el.textContent,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        if (attrs.includes(termo)) {
          if (el.tagName === 'LABEL' && el.getAttribute('for')) {
            const inputVinculado = document.getElementById(
              el.getAttribute('for'),
            )
            if (inputVinculado) return inputVinculado
          }
          return el
        }
      }
    }

    return null
  }

  const aplicarDestaque = (el, dica) => {
    limparDestaque()

    elementoAtual = el
    el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    el.classList.add('copiloto-campo-destaque')

    if (typeof el.focus === 'function') {
      el.focus({ preventScroll: true })
    }

    if (dica) {
      const rect = el.getBoundingClientRect()
      const balao = document.createElement('div')
      balao.className = 'copiloto-tooltip-guia'
      balao.textContent = dica
      balao.style.top = `${Math.max(12, rect.top + window.scrollY - 46)}px`
      balao.style.left = `${Math.min(
        window.innerWidth - 290,
        Math.max(12, rect.left + window.scrollX),
      )}px`
      document.body.appendChild(balao)
      balaoAtual = balao
    }

    const aoInteragir = () => {
      limparDestaque()
      el.removeEventListener('click', aoInteragir)
      el.removeEventListener('input', aoInteragir)
    }

    el.addEventListener('click', aoInteragir)
    el.addEventListener('input', aoInteragir)

    temporizadorLimpeza = setTimeout(limparDestaque, 9000)
  }

  watch(
    () => route.query.foco,
    (foco) => {
      if (!foco) return

      const dica = String(route.query.dica || '')
      let tentativas = 0

      limparDestaque()
      temporizadorBusca = setInterval(() => {
        tentativas += 1
        const encontrado = localizarElemento(foco)

        if (encontrado) {
          clearInterval(temporizadorBusca)
          aplicarDestaque(encontrado, dica)

          const novaQuery = { ...route.query }
          delete novaQuery.foco
          delete novaQuery.dica
          router.replace({ query: novaQuery }).catch(() => {})
        } else if (tentativas >= 15) {
          clearInterval(temporizadorBusca)
        }
      }, 200)
    },
    { immediate: true },
  )

  onBeforeUnmount(limparDestaque)
}