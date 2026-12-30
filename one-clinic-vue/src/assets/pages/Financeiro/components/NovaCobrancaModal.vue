<template>
  <ModalBase
    :aberto="aberto"
    titulo="Nova cobrança avulsa"
    largura="600px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <form class="g-form" novalidate @submit.prevent="salvar">
      <div class="g-campo">
        <span>Cliente <small>(opcional)</small></span>
        <input
          v-model="busca"
          type="text"
          maxlength="100"
          placeholder="Digite para filtrar clientes"
          :disabled="enviando"
        />
        <select v-model="form.cliente" :disabled="enviando">
          <option value="">Sem cliente</option>
          <option v-for="c in clientesFiltrados" :key="c.id" :value="c.id">
            {{ c.usuario_nome || c.nome_completo || c.nome }}
          </option>
        </select>
      </div>
      <label :class="['g-campo', { invalido: erros.descricao }]">
        <span>Descrição *</span>
        <input
          v-model="form.descricao"
          type="text"
          maxlength="150"
          placeholder="Ex.: Avaliação inicial"
          :disabled="enviando"
          @input="erros.descricao = ''"
        />
        <span v-if="erros.descricao" class="g-campo-erro">{{ erros.descricao }}</span>
      </label>
      <div class="g-linha-3">
        <label :class="['g-campo', { invalido: erros.valor }]">
          <span>Valor total (R$) *</span>
          <input
            v-model="form.valor"
            type="text"
            inputmode="decimal"
            :disabled="enviando"
            @input="erros.valor = ''"
          />
          <span v-if="erros.valor" class="g-campo-erro">{{ erros.valor }}</span>
        </label>
        <label :class="['g-campo', { invalido: erros.parcelas }]">
          <span>Parcelas *</span>
          <select v-model="form.parcelas" :disabled="enviando">
            <option v-for="n in 24" :key="n" :value="n">{{ n }}x</option>
          </select>
        </label>
        <label :class="['g-campo', { invalido: erros.vencimento }]">
          <span>1º vencimento *</span>
          <input
            v-model="form.vencimento"
            type="date"
            :min="minimo"
            :max="maximo"
            :disabled="enviando"
            @input="erros.vencimento = ''"
          />
          <span v-if="erros.vencimento" class="g-campo-erro">{{ erros.vencimento }}</span>
        </label>
      </div>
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
        @click="salvar"
      >
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i> Criar cobrança
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import api from "@/services/api";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { financeiroApi } from "@/services/gestao";
import {
  erroTexto,
  erroValor,
  hojeIso,
  lerNumero,
  mensagemErro,
  normalizarTexto,
  obterLista,
  paraApi,
  somarDiasIso,
} from "@/utils/gestao";

const props = defineProps({ aberto: { type: Boolean, default: false } });
const emit = defineEmits(["fechar", "salvo"]);

const form = reactive({
  cliente: "",
  descricao: "",
  valor: "",
  parcelas: 1,
  vencimento: "",
});
const erros = reactive({});
const erroGeral = ref("");
const enviando = ref(false);
const busca = ref("");
const clientes = ref([]);
const minimo = somarDiasIso(hojeIso(), -365);
const maximo = somarDiasIso(hojeIso(), 730);

const clientesFiltrados = computed(() => {
  const termo = busca.value.trim().toLowerCase();
  const base = clientes.value.filter((c) => c.status_cadastro !== "INATIVO");
  const lista = termo
    ? base.filter((c) =>
        String(c.usuario_nome || c.nome_completo || c.nome || "")
          .toLowerCase()
          .includes(termo)
      )
    : base;
  return lista.slice(0, 50);
});

watch(
  () => props.aberto,
  async (aberto) => {
    if (!aberto) return;
    Object.assign(form, {
      cliente: "",
      descricao: "",
      valor: "",
      parcelas: 1,
      vencimento: hojeIso(),
    });
    Object.keys(erros).forEach((k) => delete erros[k]);
    erroGeral.value = "";
    busca.value = "";
    try {
      clientes.value = obterLista(
        (await api.get("/api/clientes/", { cache: false })).data
      );
    } catch (error) {
      erroGeral.value = mensagemErro(error, "Não foi possível carregar os clientes.");
    }
  }
);

const salvar = async () => {
  if (enviando.value) return;
  Object.keys(erros).forEach((k) => delete erros[k]);
  const d = erroTexto(form.descricao, "a descrição", 3, 150);
  if (d) erros.descricao = d;
  const v = erroValor(form.valor, { rotulo: "o valor" });
  if (v) erros.valor = v;
  if (!form.vencimento) erros.vencimento = "Informe o vencimento.";
  else if (form.vencimento < minimo || form.vencimento > maximo)
    erros.vencimento = "Use um vencimento entre 12 meses atrás e 24 meses à frente.";
  if (Object.keys(erros).length) {
    erroGeral.value = "Revise os campos destacados.";
    return;
  }
  enviando.value = true;
  erroGeral.value = "";
  try {
    await financeiroApi.criarCobranca({
      cliente: form.cliente === "" ? null : form.cliente,
      descricao: normalizarTexto(form.descricao),
      valor: paraApi(lerNumero(form.valor), 2),
      parcelas: Number(form.parcelas),
      primeiro_vencimento: form.vencimento,
    });
    emit("salvo", "Cobrança criada.");
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>
