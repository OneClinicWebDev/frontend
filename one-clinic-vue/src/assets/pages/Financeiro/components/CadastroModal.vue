<template>
  <ModalBase
    :aberto="aberto"
    :titulo="titulo"
    largura="560px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <form class="g-form" novalidate @submit.prevent="salvar">
      <label :class="['g-campo', { invalido: erros.nome }]">
        <span>Nome *</span>
        <input
          v-model="form.nome"
          type="text"
          :maxlength="tipo === 'categoria' ? 50 : 60"
          :disabled="enviando"
          @input="erros.nome = ''"
        />
        <span v-if="erros.nome" class="g-campo-erro">{{ erros.nome }}</span>
      </label>

      <template v-if="tipo === 'conta'">
        <div class="g-linha-2">
          <label class="g-campo">
            <span>Tipo</span>
            <select v-model="form.tipoConta" :disabled="enviando">
              <option v-for="t in TIPOS_CONTA" :key="t.value" :value="t.value">
                {{ t.label }}
              </option>
            </select>
          </label>
          <label :class="['g-campo', { invalido: erros.saldo }]">
            <span>Saldo inicial (R$)</span>
            <input
              v-model="form.saldo"
              type="text"
              inputmode="decimal"
              :disabled="enviando"
              @input="erros.saldo = ''"
            />
            <span v-if="erros.saldo" class="g-campo-erro">{{ erros.saldo }}</span>
          </label>
        </div>
      </template>

      <template v-if="tipo === 'forma'">
        <label class="g-campo">
          <span>Tipo *</span>
          <select v-model="form.tipoForma" :disabled="enviando || !!item">
            <option v-for="t in TIPOS_FORMA" :key="t.value" :value="t.value">
              {{ t.label }}
            </option>
          </select>
        </label>
        <div v-if="form.tipoForma !== 'CREDITO_CLIENTE'" class="g-linha-3">
          <label :class="['g-campo', { invalido: erros.taxa }]">
            <span>Taxa (%)</span>
            <input
              v-model="form.taxa"
              type="text"
              inputmode="decimal"
              :disabled="enviando"
              @input="erros.taxa = ''"
            />
            <span v-if="erros.taxa" class="g-campo-erro">{{ erros.taxa }}</span>
          </label>
          <label :class="['g-campo', { invalido: erros.prazo }]">
            <span>Prazo de recebimento (dias)</span>
            <input
              v-model="form.prazo"
              type="text"
              inputmode="numeric"
              :disabled="enviando"
              @input="erros.prazo = ''"
            />
            <span v-if="erros.prazo" class="g-campo-erro">{{ erros.prazo }}</span>
          </label>
          <label
            v-if="form.tipoForma === 'CREDITO'"
            :class="['g-campo', { invalido: erros.parcelas }]"
          >
            <span>Máx. de parcelas</span>
            <input
              v-model="form.parcelas"
              type="text"
              inputmode="numeric"
              :disabled="enviando"
              @input="erros.parcelas = ''"
            />
            <span v-if="erros.parcelas" class="g-campo-erro">{{ erros.parcelas }}</span>
          </label>
        </div>
      </template>

      <template v-if="tipo === 'categoria'">
        <label class="g-campo">
          <span>Tipo *</span>
          <select v-model="form.tipoCategoria" :disabled="enviando || !!item">
            <option value="RECEITA">Receita</option>
            <option value="DESPESA">Despesa</option>
          </select>
        </label>
      </template>

      <label v-if="item" class="g-check">
        <input v-model="form.ativo" type="checkbox" :disabled="enviando" /> Ativo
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
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i> Salvar
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { financeiroApi } from "@/services/gestao";
import {
  TIPOS_CONTA,
  TIPOS_FORMA,
  erroTexto,
  erroValor,
  lerNumero,
  mensagemErro,
  normalizarTexto,
  paraApi,
} from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  tipo: { type: String, default: "conta" },
  item: { type: Object, default: null },
});
const emit = defineEmits(["fechar", "salvo"]);

const form = reactive({
  nome: "",
  tipoConta: "CAIXA",
  saldo: "0",
  tipoForma: "PIX",
  taxa: "0",
  prazo: "0",
  parcelas: "1",
  tipoCategoria: "DESPESA",
  ativo: true,
});
const erros = reactive({});
const erroGeral = ref("");
const enviando = ref(false);

const rotulos = { conta: "conta", forma: "forma de pagamento", categoria: "categoria" };
const titulo = computed(() => `${props.item ? "Editar" : "Nova"} ${rotulos[props.tipo]}`);

watch(
  () => props.aberto,
  (aberto) => {
    if (!aberto) return;
    Object.assign(form, {
      nome: "",
      tipoConta: "CAIXA",
      saldo: "0",
      tipoForma: "PIX",
      taxa: "0",
      prazo: "0",
      parcelas: "1",
      tipoCategoria: "DESPESA",
      ativo: true,
    });
    if (props.item) {
      const i = props.item;
      form.nome = i.nome;
      form.ativo = props.tipo === "conta" || props.tipo === "forma" ? i.ativa : i.ativo;
      if (props.tipo === "conta") {
        form.tipoConta = i.tipo;
        form.saldo = String(i.saldo_inicial).replace(".", ",");
      }
      if (props.tipo === "forma") {
        form.tipoForma = i.tipo;
        form.taxa = String(i.taxa_percentual).replace(".", ",");
        form.prazo = String(i.prazo_recebimento_dias);
        form.parcelas = String(i.max_parcelas);
      }
      if (props.tipo === "categoria") form.tipoCategoria = i.tipo;
    }
    Object.keys(erros).forEach((k) => delete erros[k]);
    erroGeral.value = "";
  }
);

const inteiro = (texto, minimo, maximo, rotulo) => {
  const t = String(texto ?? "").trim();
  if (!/^\d+$/.test(t)) return `Use apenas números inteiros em ${rotulo}.`;
  const n = Number(t);
  if (n < minimo || n > maximo)
    return `${rotulo[0].toUpperCase()}${rotulo.slice(
      1
    )} deve ficar entre ${minimo} e ${maximo}.`;
  return "";
};

const salvar = async () => {
  if (enviando.value) return;
  Object.keys(erros).forEach((k) => delete erros[k]);
  const n = erroTexto(form.nome, "o nome", 2, props.tipo === "categoria" ? 50 : 60);
  if (n) erros.nome = n;
  let corpo = { nome: normalizarTexto(form.nome) };
  if (props.tipo === "conta") {
    const s = erroValor(form.saldo, {
      rotulo: "o saldo inicial",
      minimo: -500000,
      obrigatorio: false,
    });
    if (s) erros.saldo = s;
    corpo = {
      ...corpo,
      tipo: form.tipoConta,
      saldo_inicial: paraApi(lerNumero(form.saldo || "0"), 2),
    };
    if (props.item) corpo.ativa = form.ativo;
  }
  if (props.tipo === "forma") {
    corpo.tipo = form.tipoForma;
    if (form.tipoForma !== "CREDITO_CLIENTE") {
      const t = erroValor(form.taxa, {
        rotulo: "a taxa",
        minimo: 0,
        maximo: 30,
        obrigatorio: false,
      });
      if (t) erros.taxa = t;
      const p = inteiro(form.prazo || "0", 0, 120, "o prazo");
      if (p) erros.prazo = p;
      if (form.tipoForma === "CREDITO") {
        const m = inteiro(form.parcelas, 1, 12, "o máximo de parcelas");
        if (m) erros.parcelas = m;
      }
      corpo.taxa_percentual = paraApi(lerNumero(form.taxa || "0"), 2);
      corpo.prazo_recebimento_dias = Number(form.prazo || 0);
      corpo.max_parcelas = form.tipoForma === "CREDITO" ? Number(form.parcelas || 1) : 1;
    }
    if (props.item) corpo.ativa = form.ativo;
  }
  if (props.tipo === "categoria") {
    corpo.tipo = form.tipoCategoria;
    if (props.item) corpo.ativo = form.ativo;
  }
  if (Object.keys(erros).length) {
    erroGeral.value = "Revise os campos destacados.";
    return;
  }
  if (props.item) delete corpo.tipo;
  enviando.value = true;
  erroGeral.value = "";
  try {
    const api = financeiroApi;
    if (props.tipo === "conta")
      await (props.item
        ? api.atualizarConta(props.item.id, corpo)
        : api.criarConta(corpo));
    if (props.tipo === "forma")
      await (props.item
        ? api.atualizarForma(props.item.id, corpo)
        : api.criarForma(corpo));
    if (props.tipo === "categoria")
      await (props.item
        ? api.atualizarCategoria(props.item.id, corpo)
        : api.criarCategoria(corpo));
    emit("salvo", "Cadastro salvo.");
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>
