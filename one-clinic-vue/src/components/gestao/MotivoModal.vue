<template>
  <ModalBase
    :aberto="aberto"
    :titulo="titulo"
    largura="520px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <p v-if="texto" class="g-texto-apoio">{{ texto }}</p>
    <label class="g-campo">
      <span>Motivo <small>(obrigatório, 3 a 500 caracteres)</small></span>
      <textarea
        v-model="motivo"
        rows="3"
        maxlength="500"
        :disabled="enviando"
        @input="erro = ''"
      ></textarea>
      <small class="g-contador">{{ motivo.length }}/500</small>
    </label>
    <p v-if="erro" class="g-erro" role="alert">{{ erro }}</p>
    <template #footer>
      <button
        type="button"
        class="g-btn g-btn-ghost"
        :disabled="enviando"
        @click="$emit('fechar')"
      >
        Voltar
      </button>
      <button
        type="button"
        :class="['g-btn', perigo ? 'g-btn-perigo' : 'g-btn-primario']"
        :disabled="enviando"
        @click="confirmar"
      >
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i>
        {{ rotuloBotao }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, watch } from "vue";
import ModalBase from "./ModalBase.vue";
import { erroTexto, normalizarTexto } from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  titulo: { type: String, default: "Confirmar" },
  texto: { type: String, default: "" },
  rotuloBotao: { type: String, default: "Confirmar" },
  perigo: { type: Boolean, default: true },
  enviando: { type: Boolean, default: false },
  erroExterno: { type: String, default: "" },
});

const emit = defineEmits(["fechar", "confirmar"]);
const motivo = ref("");
const erro = ref("");

watch(
  () => props.aberto,
  (aberto) => {
    if (aberto) {
      motivo.value = "";
      erro.value = "";
    }
  }
);

watch(
  () => props.erroExterno,
  (valor) => {
    if (valor) erro.value = valor;
  }
);

const confirmar = () => {
  const mensagem = erroTexto(motivo.value, "o motivo", 3, 500);
  if (mensagem) {
    erro.value = mensagem;
    return;
  }
  emit("confirmar", normalizarTexto(motivo.value));
};
</script>
