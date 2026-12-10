<script setup>
import { ref, computed, nextTick, watch, onMounted, onBeforeUnmount } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/store/auth";
import { useAssistenteStore } from "@/store/assistente";
import { useGuiaCopiloto } from "@/composables/useGuiaCopiloto";

useGuiaCopiloto();

const router = useRouter();
const auth = useAuthStore();
const assistente = useAssistenteStore();

watch(
  () => [
    auth.clinicaAtivaId ?? auth.clinicaAtiva?.clinica_id ?? auth.clinicaAtiva?.id,
    auth.role,
    auth.token,
  ],
  ([clinicaId, role, token]) => {
    assistente.sincronizarContexto(clinicaId, role, token);
  },
  { immediate: true }
);

const entrada = ref("");
const containerMensagens = ref(null);

const TAMANHO_BOTAO = 56;
const MARGEM_TELA = 16;

const posX = ref(0);
const posY = ref(0);
const arrastando = ref(false);

let inicioPonteiroX = 0;
let inicioPonteiroY = 0;
let inicioCaixaX = 0;
let inicioCaixaY = 0;
let moveuNaInteracao = false;

const limitarNaTela = (x, y) => {
  const maxX = Math.max(MARGEM_TELA, window.innerWidth - TAMANHO_BOTAO - MARGEM_TELA);
  const maxY = Math.max(MARGEM_TELA, window.innerHeight - TAMANHO_BOTAO - MARGEM_TELA);
  return {
    x: Math.min(Math.max(MARGEM_TELA, x), maxX),
    y: Math.min(Math.max(MARGEM_TELA, y), maxY),
  };
};

const inicializarPosicao = () => {
  if (assistente.posicao) {
    const ajustada = limitarNaTela(assistente.posicao.x, assistente.posicao.y);
    posX.value = ajustada.x;
    posY.value = ajustada.y;
  } else {
    const padrao = limitarNaTela(
      window.innerWidth - TAMANHO_BOTAO - 24,
      window.innerHeight - TAMANHO_BOTAO - 24
    );
    posX.value = padrao.x;
    posY.value = padrao.y;
  }
};

const aoRedimensionar = () => {
  const ajustada = limitarNaTela(posX.value, posY.value);
  posX.value = ajustada.x;
  posY.value = ajustada.y;
};

onMounted(() => {
  inicializarPosicao();
  window.addEventListener("resize", aoRedimensionar);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", aoRedimensionar);
  window.removeEventListener("pointermove", aoMoverPonteiro);
  window.removeEventListener("pointerup", aoSoltarPonteiro);
});

const aoMoverPonteiro = (evento) => {
  const deltaX = evento.clientX - inicioPonteiroX;
  const deltaY = evento.clientY - inicioPonteiroY;

  if (!moveuNaInteracao && Math.hypot(deltaX, deltaY) > 6) {
    moveuNaInteracao = true;
    arrastando.value = true;
  }

  if (moveuNaInteracao) {
    const limitada = limitarNaTela(inicioCaixaX + deltaX, inicioCaixaY + deltaY);
    posX.value = limitada.x;
    posY.value = limitada.y;
  }
};

const aoSoltarPonteiro = () => {
  window.removeEventListener("pointermove", aoMoverPonteiro);
  window.removeEventListener("pointerup", aoSoltarPonteiro);

  if (moveuNaInteracao) {
    assistente.salvarPosicao(posX.value, posY.value);
    setTimeout(() => {
      arrastando.value = false;
    }, 30);
  } else {
    arrastando.value = false;
    assistente.alternarChat();
  }
};

const iniciarArraste = (evento) => {
  if (evento.button !== undefined && evento.button !== 0) return;

  inicioPonteiroX = evento.clientX;
  inicioPonteiroY = evento.clientY;
  inicioCaixaX = posX.value;
  inicioCaixaY = posY.value;
  moveuNaInteracao = false;

  window.addEventListener("pointermove", aoMoverPonteiro, { passive: true });
  window.addEventListener("pointerup", aoSoltarPonteiro);
};

const estiloJanela = computed(() => {
  if (typeof window === "undefined") return {};

  const ehMobile = window.innerWidth <= 640;
  if (ehMobile) {
    return {
      left: "12px",
      right: "12px",
      bottom: "84px",
      width: "auto",
      transformOrigin: "bottom center",
    };
  }

  const larguraJanela = 430;
  const alturaJanela = Math.min(580, window.innerHeight - 110);

  const abrirParaEsquerda = posX.value + TAMANHO_BOTAO / 2 > window.innerWidth / 2;
  const abrirParaCima = posY.value + TAMANHO_BOTAO / 2 > window.innerHeight / 2;

  let left = abrirParaEsquerda ? posX.value + TAMANHO_BOTAO - larguraJanela : posX.value;

  left = Math.min(
    Math.max(16, left),
    Math.max(16, window.innerWidth - larguraJanela - 16)
  );

  let top = abrirParaCima
    ? posY.value - alturaJanela - 14
    : posY.value + TAMANHO_BOTAO + 14;

  top = Math.min(Math.max(16, top), Math.max(16, window.innerHeight - alturaJanela - 16));

  return {
    left: `${left}px`,
    top: `${top}px`,
    width: `${larguraJanela}px`,
    height: `${alturaJanela}px`,
    transformOrigin: `${abrirParaEsquerda ? "right" : "left"} ${
      abrirParaCima ? "bottom" : "top"
    }`,
  };
});

const sugestoesPorRole = computed(() => {
  const role = auth.role;

  if (role === "ADMIN") {
    return [
      "Agenda de hoje",
      "Resumo financeiro do mês",
      "Liberar edição de agenda para profissionais",
    ];
  }

  if (role === "SECRETARIO") {
    return [
      "Atendimentos de hoje",
      "Como cadastrar um cliente?",
      "Eu consigo ver o financeiro?",
    ];
  }

  return [
    "Meus atendimentos hoje",
    "Eu consigo editar minha agenda?",
    "Por que não consigo excluir um agendamento?",
  ];
});

const formatarTextoSeguro = (texto) => {
  const escapado = String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  return escapado.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
};

const rolarParaFim = async () => {
  await nextTick();
  if (containerMensagens.value) {
    containerMensagens.value.scrollTop = containerMensagens.value.scrollHeight;
  }
};

watch(
  () => assistente.mensagens.length,
  () => rolarParaFim()
);

watch(
  () => assistente.aberto,
  (aberto) => {
    if (aberto) rolarParaFim();
  }
);

const enviar = async (textoOpcional = null) => {
  const texto = textoOpcional ?? entrada.value;
  if (!String(texto || "").trim()) return;

  if (!textoOpcional) {
    entrada.value = "";
  }

  await assistente.perguntar(texto, router);
};
</script>

<template>
  <div class="copiloto-layer">
    <Transition name="copiloto-fade">
      <button
        v-if="assistente.oculto && !assistente.aberto"
        type="button"
        class="copiloto-aba-restaurar"
        title="Mostrar Copiloto OneClinic"
        aria-label="Mostrar Copiloto OneClinic"
        @click="assistente.mostrarBotao()"
      >
        <i class="pi pi-comments" />
      </button>
    </Transition>

    <Transition name="copiloto-modal">
      <section
        v-if="assistente.aberto"
        class="copiloto-janela"
        :style="estiloJanela"
        aria-label="Copiloto OneClinic"
      >
        <header class="copiloto-header">
          <div class="copiloto-header-info">
            <span class="copiloto-avatar">
              <i class="pi pi-bolt" />
            </span>
            <div>
              <h3 class="copiloto-titulo">Copiloto OneClinic</h3>
              <span class="copiloto-subtitulo">
                {{ auth.clinicaAtiva?.clinica_nome || "Clínica" }} - {{ auth.role }}
              </span>
            </div>
          </div>

          <div class="copiloto-header-acoes">
            <button
              type="button"
              class="copiloto-icon-btn"
              title="Limpar conversa"
              aria-label="Limpar conversa"
              @click="assistente.limparConversa()"
            >
              <i class="pi pi-trash" />
            </button>
            <button
              type="button"
              class="copiloto-icon-btn"
              title="Fechar chat"
              aria-label="Fechar chat"
              @click="assistente.fechar()"
            >
              <i class="pi pi-times" />
            </button>
          </div>
        </header>

        <div ref="containerMensagens" class="copiloto-mensagens">
          <TransitionGroup name="copiloto-msg">
            <div
              v-for="msg in assistente.mensagens"
              :key="msg.id"
              :class="['copiloto-balao', `copiloto-balao--${msg.autor}`]"
            >
              <div class="copiloto-texto" v-html="formatarTextoSeguro(msg.texto)" />

              <button
                v-if="msg.acao?.tipo === 'NAVEGAR'"
                type="button"
                class="copiloto-btn-navegar"
                @click="assistente.executarAcaoNavegacao(msg.acao, router)"
              >
                <span>Ir para {{ msg.acao.titulo }}</span>
                <i class="pi pi-arrow-right" />
              </button>
            </div>
          </TransitionGroup>

          <div v-if="assistente.carregando" class="copiloto-balao copiloto-balao--ia">
            <div class="copiloto-onda" aria-label="Consultando">
              <span />
              <span />
              <span />
            </div>
          </div>
        </div>

        <div class="copiloto-sugestoes">
          <button
            v-for="sugestao in sugestoesPorRole"
            :key="sugestao"
            type="button"
            class="copiloto-chip"
            :disabled="assistente.carregando"
            @click="enviar(sugestao)"
          >
            {{ sugestao }}
          </button>
        </div>

        <form class="copiloto-form" @submit.prevent="enviar()">
          <input
            v-model="entrada"
            type="text"
            class="copiloto-input"
            maxlength="2000"
            placeholder="Pergunte algo ou peça para abrir um campo..."
            :disabled="assistente.carregando"
          />
          <button
            type="submit"
            class="copiloto-enviar"
            aria-label="Enviar mensagem"
            :disabled="assistente.carregando || !entrada.trim()"
          >
            <i class="pi pi-send" />
          </button>
        </form>
        <p v-if="entrada.length >= 1600" class="copiloto-contador" role="status">
          {{ entrada.length }}/2000
          <span v-if="entrada.length >= 2000"> · limite de caracteres atingido</span>
        </p>
      </section>
    </Transition>

    <div
      v-if="!assistente.oculto"
      class="copiloto-fab-container"
      :class="{ 'is-arrastando': arrastando }"
      :style="{ left: `${posX}px`, top: `${posY}px` }"
    >
      <button
        v-if="!assistente.aberto"
        type="button"
        class="copiloto-fab-fechar"
        title="Ocultar assistente"
        aria-label="Ocultar assistente"
        @pointerdown.stop
        @click.stop="assistente.ocultarBotao()"
      >
        <i class="pi pi-times" />
      </button>

      <button
        type="button"
        class="copiloto-fab"
        :title="assistente.aberto ? 'Fechar assistente' : 'Abrir ou arrastar assistente'"
        :aria-label="assistente.aberto ? 'Fechar assistente' : 'Abrir assistente'"
        @pointerdown="iniciarArraste"
      >
        <span class="copiloto-fab-halo" />
        <i
          :class="assistente.aberto ? 'pi pi-times' : 'pi pi-comments'"
          class="copiloto-fab-icone"
        />
      </button>
    </div>
  </div>
</template>

<style scoped>
.copiloto-layer {
  font-family: "Inter", sans-serif;
}

.copiloto-fab-container {
  position: fixed;
  z-index: 1200;
  width: 56px;
  height: 56px;
  user-select: none;
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
}

.copiloto-fab-container.is-arrastando {
  transition: none;
  transform: scale(1.08);
}

.copiloto-fab {
  position: relative;
  width: 56px;
  height: 56px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  color: #f8fafc;
  font-size: 1.22rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: grab;
  touch-action: none;
  box-shadow: 0 12px 28px rgba(15, 23, 42, 0.3);
  transition: box-shadow 0.25s ease, transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.copiloto-fab-container.is-arrastando .copiloto-fab {
  cursor: grabbing;
  box-shadow: 0 18px 36px rgba(15, 23, 42, 0.42);
}

.copiloto-fab:hover {
  box-shadow: 0 16px 34px rgba(15, 23, 42, 0.38);
}

.copiloto-fab-halo {
  position: absolute;
  inset: -3px;
  border-radius: 999px;
  border: 1.5px solid rgba(250, 204, 21, 0.35);
  opacity: 0;
  transform: scale(0.92);
  transition: opacity 0.25s ease, transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
}

.copiloto-fab:hover .copiloto-fab-halo {
  opacity: 1;
  transform: scale(1.04);
}

.copiloto-fab-icone {
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}

.copiloto-fab-fechar {
  position: absolute;
  top: -5px;
  right: -5px;
  z-index: 2;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 2px solid #ffffff;
  background: #334155;
  color: #f8fafc;
  font-size: 0.62rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transform: scale(0.8);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.24);
  transition: opacity 0.18s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
    background 0.16s ease;
}

.copiloto-fab-container:hover .copiloto-fab-fechar,
.copiloto-fab-fechar:focus-visible {
  opacity: 1;
  transform: scale(1);
}

.copiloto-fab-fechar:hover {
  background: #dc2626;
}

@media (hover: none) {
  .copiloto-fab-fechar {
    opacity: 1;
    transform: scale(1);
  }
}

.copiloto-aba-restaurar {
  position: fixed;
  right: 0;
  bottom: 28px;
  z-index: 1200;
  width: 28px;
  height: 40px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-right: none;
  border-radius: 12px 0 0 12px;
  background: rgba(15, 23, 42, 0.78);
  color: #facc15;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  backdrop-filter: blur(8px);
  transition: width 0.2s cubic-bezier(0.22, 1, 0.36, 1), background 0.2s ease;
}

.copiloto-aba-restaurar:hover {
  width: 36px;
  background: #0f172a;
}

.copiloto-janela {
  position: fixed;
  z-index: 1199;
  max-height: calc(100vh - 96px);
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 18px;
  box-shadow: 0 24px 54px rgba(15, 23, 42, 0.24);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

@media (max-width: 640px) {
  .copiloto-janela {
    height: min(74vh, 560px);
    max-height: calc(100dvh - 96px);
  }
}

.copiloto-header {
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  color: #f8fafc;
  padding: 14px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.copiloto-header-info {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.copiloto-avatar {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.12);
  color: #facc15;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.95rem;
}

.copiloto-titulo {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.25;
}

.copiloto-subtitulo {
  display: block;
  font-size: 0.73rem;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.copiloto-header-acoes {
  display: flex;
  align-items: center;
  gap: 4px;
}

.copiloto-icon-btn {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: #cbd5e1;
  font-size: 0.85rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.16s ease, color 0.16s ease;
}

.copiloto-icon-btn:hover {
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
}

.copiloto-mensagens {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: #f8fafc;
}

.copiloto-balao {
  max-width: 92%;
  padding: 11px 14px;
  border-radius: 14px;
  font-size: 0.9rem;
  line-height: 1.55;
  white-space: pre-line;
  word-break: break-word;
}

.copiloto-balao--usuario {
  align-self: flex-end;
  max-width: 82%;
  background: #0f172a;
  color: #ffffff;
  border-bottom-right-radius: 4px;
}

.copiloto-balao--ia {
  align-self: flex-start;
  background: #ffffff;
  color: #1e293b;
  border: 1px solid #e2e8f0;
  border-bottom-left-radius: 4px;
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.04);
}

.copiloto-btn-navegar {
  margin-top: 10px;
  padding: 7px 12px;
  border-radius: 9px;
  border: 1px solid #cbd5e1;
  background: #f1f5f9;
  color: #0f172a;
  font-size: 0.8rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background 0.16s ease, transform 0.16s ease;
}

.copiloto-btn-navegar:hover {
  background: #e2e8f0;
  transform: translateX(2px);
}

.copiloto-onda {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 2px;
}

.copiloto-onda span {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #64748b;
  animation: copiloto-salto 1.1s infinite ease-in-out;
}

.copiloto-onda span:nth-child(2) {
  animation-delay: 0.16s;
}

.copiloto-onda span:nth-child(3) {
  animation-delay: 0.32s;
}

@keyframes copiloto-salto {
  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: 0.45;
  }
  40% {
    transform: translateY(-5px);
    opacity: 1;
  }
}

.copiloto-sugestoes {
  padding: 9px 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  background: #ffffff;
  border-top: 1px solid #f1f5f9;
}

.copiloto-chip {
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  border-radius: 999px;
  padding: 5px 11px;
  font-size: 0.76rem;
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, transform 0.16s ease;
}

.copiloto-chip:hover:not(:disabled) {
  background: #f1f5f9;
  border-color: #cbd5e1;
  transform: translateY(-1px);
}

.copiloto-chip:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.copiloto-form {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 14px;
  background: #ffffff;
  border-top: 1px solid #e2e8f0;
}

.copiloto-input {
  flex: 1;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid #cbd5e1;
  font-size: 0.88rem;
  color: #0f172a;
  outline: none;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.copiloto-contador {
  margin: 0;
  padding: 0 14px 8px;
  text-align: right;
  font-size: 0.72rem;
  color: #64748b;
  background: #ffffff;
}

.copiloto-input:focus {
  border-color: #0f172a;
  box-shadow: 0 0 0 3px rgba(15, 23, 42, 0.08);
}

.copiloto-enviar {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  border: none;
  background: #0f172a;
  color: #ffffff;
  font-size: 0.88rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.copiloto-enviar:hover:not(:disabled) {
  opacity: 0.92;
  transform: scale(1.03);
}

.copiloto-enviar:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.copiloto-modal-enter-active {
  transition: opacity 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.copiloto-modal-leave-active {
  transition: opacity 0.18s ease, transform 0.2s ease;
}

.copiloto-modal-enter-from,
.copiloto-modal-leave-to {
  opacity: 0;
  transform: translateY(12px) scale(0.94);
}

.copiloto-msg-enter-active {
  transition: opacity 0.22s ease, transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.copiloto-msg-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.copiloto-fade-enter-active,
.copiloto-fade-leave-active {
  transition: opacity 0.2s ease;
}

.copiloto-fade-enter-from,
.copiloto-fade-leave-to {
  opacity: 0;
}
</style>

<style>
.copiloto-campo-destaque {
  outline: 2.5px solid #facc15 !important;
  outline-offset: 4px !important;
  border-radius: 8px;
  box-shadow: 0 0 0 6px rgba(250, 204, 21, 0.25) !important;
  animation: copiloto-pulso-campo 1.6s infinite ease-in-out;
}

.copiloto-tooltip-guia {
  position: absolute;
  z-index: 1250;
  max-width: 270px;
  padding: 8px 12px;
  border-radius: 10px;
  background: #0f172a;
  color: #f8fafc;
  font-family: "Inter", sans-serif;
  font-size: 0.78rem;
  line-height: 1.4;
  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.32);
  pointer-events: none;
  animation: copiloto-pulso-campo 1.6s infinite ease-in-out;
}

@keyframes copiloto-pulso-campo {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-2px);
  }
}
</style>
