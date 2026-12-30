<template>
  <ModalBase
    :aberto="aberto"
    titulo="Pagar despesa"
    largura="520px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <div v-if="despesa" class="g-card" style="padding: 12px 16px">
      <strong>{{ despesa.descricao }}</strong>
      <span class="g-sub"
        >{{ formatarMoeda(despesa.valor) }} · vence em
        {{ formatarDataIso(despesa.vencimento) }}</span
      >
    </div>
    <form class="g-form" novalidate @submit.prevent="pagar">
      <div class="g-linha-2">
        <label class="g-campo">
          <span>Conta *</span>
          <select v-model="form.conta" :disabled="enviando">
            <option value="">Selecione</option>
            <option v-for="c in contas" :key="c.id" :value="c.id">{{ c.nome }}</option>
          </select>
        </label>
        <label class="g-campo">
          <span>Forma *</span>
          <select v-model="form.forma" :disabled="enviando">
            <option value="">Selecione</option>
            <option v-for="f in formas" :key="f.id" :value="f.id">{{ f.nome }}</option>
          </select>
        </label>
      </div>
      <label class="g-campo">
        <span>Data do pagamento *</span>
        <input
          v-model="form.data"
          type="date"
          :min="minimo"
          :max="hoje"
          :disabled="enviando"
        />
      </label>
      <p v-if="despesa && despesa.recorrencia !== 'NENHUMA'" class="g-texto-apoio">
        Esta despesa é {{ despesa.recorrencia === "MENSAL" ? "mensal" : "anual" }}: a
        próxima será criada automaticamente.
      </p>
      <p v-if="erroGeral" class="g-erro" role="alert">{{ erroGeral }}</p>
    </form>
    <template #footer>
      <button
        type="button"
        class="g-btn g-btn-ghost"
        :disabled="enviando"
        @click="$emit('fechar')"
      >
        Cancelar
      </button>
      <button
        type="button"
        class="g-btn g-btn-primario"
        :disabled="enviando"
        @click="pagar"
      >
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i> Confirmar pagamento
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { reactive, ref, watch } from "vue";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { financeiroApi } from "@/services/gestao";
import {
  formatarDataIso,
  formatarMoeda,
  hojeIso,
  mensagemErro,
  obterLista,
  somarDiasIso,
} from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  despesa: { type: Object, default: null },
});
const emit = defineEmits(["fechar", "salvo"]);

const form = reactive({ conta: "", forma: "", data: "" });
const contas = ref([]);
const formas = ref([]);
const erroGeral = ref("");
const enviando = ref(false);
const hoje = hojeIso();
const minimo = somarDiasIso(hoje, -365);

watch(
  () => props.aberto,
  async (aberto) => {
    if (!aberto) return;
    Object.assign(form, { conta: "", forma: "", data: hoje });
    erroGeral.value = "";
    try {
      const [c, f] = await Promise.all([
        financeiroApi.contas({ ativo: "true" }),
        financeiroApi.formas({ ativo: "true" }),
      ]);
      contas.value = obterLista(c);
      formas.value = obterLista(f).filter((x) => x.tipo !== "CREDITO_CLIENTE");
    } catch (error) {
      erroGeral.value = mensagemErro(error, "Não foi possível carregar contas e formas.");
    }
  }
);

const pagar = async () => {
  if (enviando.value || !props.despesa) return;
  if (!form.conta || !form.forma) {
    erroGeral.value = "Escolha a conta e a forma de pagamento.";
    return;
  }
  if (!form.data || form.data > hoje || form.data < minimo) {
    erroGeral.value = "Informe uma data entre 12 meses atrás e hoje.";
    return;
  }
  enviando.value = true;
  erroGeral.value = "";
  try {
    await financeiroApi.pagarDespesa(props.despesa.id, {
      conta: form.conta,
      forma: form.forma,
      data_pagamento: form.data,
    });
    emit("salvo", "Despesa paga.");
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>
