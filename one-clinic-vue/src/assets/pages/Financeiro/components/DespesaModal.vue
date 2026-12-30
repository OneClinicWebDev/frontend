<template>
  <ModalBase
    :aberto="aberto"
    :titulo="despesa ? 'Editar despesa' : 'Nova despesa'"
    largura="640px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <form class="g-form" novalidate @submit.prevent="salvar">
      <label :class="['g-campo', { invalido: erros.descricao }]">
        <span>Descrição *</span>
        <input
          v-model="form.descricao"
          type="text"
          maxlength="150"
          :disabled="enviando"
          @input="erros.descricao = ''"
        />
        <span v-if="erros.descricao" class="g-campo-erro">{{ erros.descricao }}</span>
      </label>
      <div class="g-linha-2">
        <label class="g-campo">
          <span>Categoria <small>(opcional)</small></span>
          <select v-model="form.categoria" :disabled="enviando">
            <option value="">Sem categoria</option>
            <option v-for="c in categorias" :key="c.id" :value="c.id">
              {{ c.nome }}
            </option>
          </select>
        </label>
        <label :class="['g-campo', { invalido: erros.fornecedor }]">
          <span>Fornecedor <small>(opcional)</small></span>
          <input
            v-model="form.fornecedor"
            type="text"
            maxlength="100"
            :disabled="enviando"
            @input="erros.fornecedor = ''"
          />
          <span v-if="erros.fornecedor" class="g-campo-erro">{{ erros.fornecedor }}</span>
        </label>
      </div>
      <div class="g-linha-3">
        <label :class="['g-campo', { invalido: erros.valor }]">
          <span>Valor (R$) *</span>
          <input
            v-model="form.valor"
            type="text"
            inputmode="decimal"
            :disabled="enviando"
            @input="erros.valor = ''"
          />
          <span v-if="erros.valor" class="g-campo-erro">{{ erros.valor }}</span>
        </label>
        <label :class="['g-campo', { invalido: erros.vencimento }]">
          <span>Vencimento *</span>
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
        <label class="g-campo">
          <span>Recorrência</span>
          <select v-model="form.recorrencia" :disabled="enviando">
            <option v-for="r in RECORRENCIAS" :key="r.value" :value="r.value">
              {{ r.label }}
            </option>
          </select>
        </label>
      </div>
      <label :class="['g-campo', { invalido: erros.observacoes }]">
        <span>Observações <small>(opcional)</small></span>
        <textarea
          v-model="form.observacoes"
          rows="2"
          maxlength="1000"
          :disabled="enviando"
        ></textarea>
      </label>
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
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i>
        {{ despesa ? "Salvar" : "Cadastrar despesa" }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { reactive, ref, watch } from "vue";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { financeiroApi } from "@/services/gestao";
import {
  RECORRENCIAS,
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

const props = defineProps({
  aberto: { type: Boolean, default: false },
  despesa: { type: Object, default: null },
});
const emit = defineEmits(["fechar", "salvo"]);

const form = reactive({
  descricao: "",
  categoria: "",
  fornecedor: "",
  valor: "",
  vencimento: "",
  recorrencia: "NENHUMA",
  observacoes: "",
});
const erros = reactive({});
const erroGeral = ref("");
const enviando = ref(false);
const categorias = ref([]);
const minimo = somarDiasIso(hojeIso(), -365);
const maximo = somarDiasIso(hojeIso(), 730);

watch(
  () => props.aberto,
  async (aberto) => {
    if (!aberto) return;
    Object.assign(form, {
      descricao: "",
      categoria: "",
      fornecedor: "",
      valor: "",
      vencimento: hojeIso(),
      recorrencia: "NENHUMA",
      observacoes: "",
    });
    if (props.despesa) {
      const d = props.despesa;
      Object.assign(form, {
        descricao: d.descricao,
        categoria: d.categoria || "",
        fornecedor: d.fornecedor || "",
        valor: String(d.valor).replace(".", ","),
        vencimento: d.vencimento,
        recorrencia: d.recorrencia,
        observacoes: d.observacoes || "",
      });
    }
    Object.keys(erros).forEach((k) => delete erros[k]);
    erroGeral.value = "";
    try {
      categorias.value = obterLista(
        await financeiroApi.categorias({ tipo: "DESPESA", ativo: "true" })
      );
    } catch {
      categorias.value = [];
    }
  }
);

const salvar = async () => {
  if (enviando.value) return;
  Object.keys(erros).forEach((k) => delete erros[k]);
  const d = erroTexto(form.descricao, "a descrição", 3, 150);
  if (d) erros.descricao = d;
  const f = erroTexto(form.fornecedor, "o fornecedor", 2, 100, false);
  if (f) erros.fornecedor = f;
  const v = erroValor(form.valor, { rotulo: "o valor" });
  if (v) erros.valor = v;
  if (!form.vencimento) erros.vencimento = "Informe o vencimento.";
  else if (form.vencimento < minimo || form.vencimento > maximo)
    erros.vencimento = "Use um vencimento entre 12 meses atrás e 24 meses à frente.";
  if (String(form.observacoes || "").length > 1000)
    erros.observacoes = "As observações devem ter até 1000 caracteres.";
  if (Object.keys(erros).length) {
    erroGeral.value = "Revise os campos destacados.";
    return;
  }
  const corpo = {
    descricao: normalizarTexto(form.descricao),
    categoria: form.categoria === "" ? null : form.categoria,
    fornecedor: normalizarTexto(form.fornecedor),
    valor: paraApi(lerNumero(form.valor), 2),
    vencimento: form.vencimento,
    recorrencia: form.recorrencia,
    observacoes: String(form.observacoes || "").trim(),
  };
  enviando.value = true;
  erroGeral.value = "";
  try {
    if (props.despesa) await financeiroApi.atualizarDespesa(props.despesa.id, corpo);
    else await financeiroApi.criarDespesa(corpo);
    emit("salvo", props.despesa ? "Despesa atualizada." : "Despesa cadastrada.");
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>
