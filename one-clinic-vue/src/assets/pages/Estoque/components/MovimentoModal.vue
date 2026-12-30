<template>
  <ModalBase
    :aberto="aberto"
    :titulo="titulo"
    largura="560px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <div v-if="produto" class="g-card" style="padding: 12px 16px">
      <strong>{{ produto.nome }}</strong>
      <span class="g-sub"
        >Saldo atual: {{ formatarQuantidade(produto.saldo) }} {{ produto.unidade }}</span
      >
    </div>
    <form class="g-form" novalidate @submit.prevent="enviar">
      <template v-if="modo === 'entrada'">
        <div class="g-linha-2">
          <label :class="['g-campo', { invalido: erros.quantidade }]">
            <span>Quantidade *</span>
            <input
              v-model="form.quantidade"
              type="text"
              inputmode="decimal"
              :disabled="enviando"
              @input="erros.quantidade = ''"
            />
            <span v-if="erros.quantidade" class="g-campo-erro">{{
              erros.quantidade
            }}</span>
          </label>
          <label :class="['g-campo', { invalido: erros.custo }]">
            <span>Custo por {{ produto?.unidade }} (R$) *</span>
            <input
              v-model="form.custo"
              type="text"
              inputmode="decimal"
              :disabled="enviando"
              @input="erros.custo = ''"
            />
            <span v-if="erros.custo" class="g-campo-erro">{{ erros.custo }}</span>
          </label>
        </div>
        <div class="g-linha-2">
          <label :class="['g-campo', { invalido: erros.validade }]">
            <span
              >Validade
              <small>{{
                produto?.controla_validade ? "(obrigatória)" : "(opcional)"
              }}</small></span
            >
            <input
              v-model="form.validade"
              type="date"
              :min="amanha"
              :disabled="enviando"
              @input="erros.validade = ''"
            />
            <span v-if="erros.validade" class="g-campo-erro">{{ erros.validade }}</span>
          </label>
          <label :class="['g-campo', { invalido: erros.lote }]">
            <span>Nº do lote <small>(opcional)</small></span>
            <input
              v-model="form.lote"
              type="text"
              maxlength="40"
              :disabled="enviando"
              @input="erros.lote = ''"
            />
          </label>
        </div>
        <label :class="['g-campo', { invalido: erros.motivo }]">
          <span>Observação <small>(opcional)</small></span>
          <input v-model="form.motivo" type="text" maxlength="500" :disabled="enviando" />
        </label>
      </template>
      <template v-else-if="modo === 'perda'">
        <label :class="['g-campo', { invalido: erros.quantidade }]">
          <span>Quantidade perdida *</span>
          <input
            v-model="form.quantidade"
            type="text"
            inputmode="decimal"
            :disabled="enviando"
            @input="erros.quantidade = ''"
          />
          <span v-if="erros.quantidade" class="g-campo-erro">{{ erros.quantidade }}</span>
        </label>
        <label :class="['g-campo', { invalido: erros.motivo }]">
          <span>Motivo *</span>
          <select
            v-model="form.motivoPadrao"
            :disabled="enviando"
            @change="aplicarMotivoPadrao"
          >
            <option value="">Escolha ou escreva abaixo</option>
            <option>Produto vencido</option>
            <option>Frasco danificado</option>
            <option>Contaminação</option>
            <option>Extravio</option>
          </select>
          <input
            v-model="form.motivo"
            type="text"
            maxlength="500"
            :disabled="enviando"
            @input="erros.motivo = ''"
          />
          <span v-if="erros.motivo" class="g-campo-erro">{{ erros.motivo }}</span>
        </label>
      </template>
      <template v-else>
        <label :class="['g-campo', { invalido: erros.quantidade }]">
          <span>Quantidade contada (saldo correto) *</span>
          <input
            v-model="form.quantidade"
            type="text"
            inputmode="decimal"
            :disabled="enviando"
            @input="erros.quantidade = ''"
          />
          <span v-if="erros.quantidade" class="g-campo-erro">{{ erros.quantidade }}</span>
        </label>
        <label :class="['g-campo', { invalido: erros.motivo }]">
          <span>Motivo do ajuste *</span>
          <input
            v-model="form.motivo"
            type="text"
            maxlength="500"
            placeholder="Ex.: Contagem física do mês"
            :disabled="enviando"
            @input="erros.motivo = ''"
          />
          <span v-if="erros.motivo" class="g-campo-erro">{{ erros.motivo }}</span>
        </label>
        <p v-if="diferenca !== null" class="g-aviso-inline">
          {{
            diferenca === 0
              ? "Sem diferença em relação ao saldo atual."
              : `Diferença de ${diferenca > 0 ? "+" : ""}${formatarQuantidade(
                  diferenca
                )} ${produto?.unidade}.`
          }}
        </p>
      </template>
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
        :class="['g-btn', modo === 'perda' ? 'g-btn-perigo' : 'g-btn-primario']"
        :disabled="enviando"
        @click="enviar"
      >
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i>
        {{ rotuloBotao }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { estoqueApi } from "@/services/gestao";
import {
  erroQuantidade,
  erroTexto,
  erroValor,
  formatarQuantidade,
  lerNumero,
  mensagemErro,
  normalizarTexto,
  paraApi,
  somarDiasIso,
  hojeIso,
} from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  modo: { type: String, default: "entrada" },
  produto: { type: Object, default: null },
});

const emit = defineEmits(["fechar", "salvo"]);

const form = reactive({
  quantidade: "",
  custo: "",
  validade: "",
  lote: "",
  motivo: "",
  motivoPadrao: "",
});
const erros = reactive({});
const erroGeral = ref("");
const enviando = ref(false);
const amanha = computed(() => somarDiasIso(hojeIso(), 1));

const titulo = computed(
  () =>
    ({
      entrada: "Entrada de estoque",
      perda: "Registrar perda",
      ajuste: "Ajuste de contagem",
    }[props.modo])
);
const rotuloBotao = computed(
  () =>
    ({ entrada: "Registrar entrada", perda: "Registrar perda", ajuste: "Aplicar ajuste" }[
      props.modo
    ])
);

const diferenca = computed(() => {
  if (props.modo !== "ajuste" || !props.produto) return null;
  const n = lerNumero(form.quantidade);
  if (Number.isNaN(n)) return null;
  return Math.round((n - Number(props.produto.saldo)) * 1000) / 1000;
});

watch(
  () => props.aberto,
  (aberto) => {
    if (!aberto) return;
    Object.assign(form, {
      quantidade: "",
      custo: "",
      validade: "",
      lote: "",
      motivo: "",
      motivoPadrao: "",
    });
    Object.keys(erros).forEach((k) => delete erros[k]);
    erroGeral.value = "";
    if (
      props.modo === "entrada" &&
      props.produto?.custo_medio &&
      Number(props.produto.custo_medio) > 0
    ) {
      form.custo = Number(props.produto.custo_medio).toFixed(2).replace(".", ",");
    }
  }
);

const aplicarMotivoPadrao = () => {
  if (form.motivoPadrao) form.motivo = form.motivoPadrao;
};

const validar = () => {
  Object.keys(erros).forEach((k) => delete erros[k]);
  const maximo = props.modo === "ajuste" ? 999999 : 999999;
  const minimo = props.modo === "ajuste" ? 0 : 0.001;
  const q = erroQuantidade(
    form.quantidade,
    props.modo === "ajuste" ? "a quantidade contada" : "a quantidade",
    minimo,
    maximo
  );
  if (q) erros.quantidade = q;
  if (props.modo === "entrada") {
    const c = erroValor(form.custo, {
      rotulo: "o custo",
      minimo: 0,
      maximo: 500000,
      casas: 4,
    });
    if (c) erros.custo = c;
    if (props.produto?.controla_validade && !form.validade)
      erros.validade = "Este produto controla validade. Informe a data.";
    if (form.validade && form.validade <= hojeIso())
      erros.validade = "A validade deve ser uma data futura.";
  } else {
    const m = erroTexto(form.motivo, "o motivo", 3, 500);
    if (m) erros.motivo = m;
  }
  return Object.keys(erros).length === 0;
};

const enviar = async () => {
  if (enviando.value || !props.produto) return;
  erroGeral.value = "";
  if (!validar()) {
    erroGeral.value = "Revise os campos destacados.";
    return;
  }
  enviando.value = true;
  try {
    const id = props.produto.id;
    if (props.modo === "entrada") {
      await estoqueApi.entrada(id, {
        quantidade: paraApi(lerNumero(form.quantidade), 3),
        custo_unitario: paraApi(lerNumero(form.custo), 4),
        validade: form.validade || null,
        numero_lote: normalizarTexto(form.lote),
        motivo: normalizarTexto(form.motivo),
      });
    } else if (props.modo === "perda") {
      await estoqueApi.perda(id, {
        quantidade: paraApi(lerNumero(form.quantidade), 3),
        motivo: normalizarTexto(form.motivo),
      });
    } else {
      await estoqueApi.ajuste(id, {
        quantidade_contada: paraApi(lerNumero(form.quantidade), 3),
        motivo: normalizarTexto(form.motivo),
      });
    }
    emit(
      "salvo",
      {
        entrada: "Entrada registrada.",
        perda: "Perda registrada.",
        ajuste: "Ajuste aplicado.",
      }[props.modo]
    );
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>
