<template>
  <ModalBase
    :aberto="aberto"
    titulo="Consumo do atendimento"
    largura="680px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <template v-if="consumo">
      <div class="g-card" style="padding: 12px 16px">
        <strong>{{ consumo.servico_nome || "Consumo avulso" }}</strong>
        <span class="g-sub"
          >{{ consumo.cliente_nome || "Sem cliente" }} ·
          {{ STATUS_CONSUMO[consumo.status] }}</span
        >
      </div>
      <p v-if="consumo.status === 'PENDENTE'" class="g-aviso-inline">
        Faltou estoque na hora da baixa. Dê entrada nos produtos e toque em “Regularizar
        baixa”.
      </p>
      <div class="g-tabela-wrap">
        <table class="g-tabela">
          <thead>
            <tr>
              <th>Produto</th>
              <th class="num">Previsto</th>
              <th class="num">Baixado</th>
              <th class="num">Devolvido</th>
              <th class="num">Pendente</th>
              <th v-if="podeAjustar" class="num">Quantidade final</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in consumo.itens" :key="item.id">
              <td>{{ item.produto_nome }}</td>
              <td class="num">
                {{ formatarQuantidade(item.quantidade_prevista) }} {{ item.unidade }}
              </td>
              <td class="num">{{ formatarQuantidade(item.quantidade_baixada) }}</td>
              <td class="num">{{ formatarQuantidade(item.quantidade_devolvida) }}</td>
              <td class="num">{{ formatarQuantidade(item.quantidade_pendente) }}</td>
              <td v-if="podeAjustar" class="num">
                <input
                  v-model="finais[item.id]"
                  class="g-input-mini"
                  type="text"
                  inputmode="decimal"
                  :disabled="enviando || consumo.status === 'DEVOLVIDO'"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <label v-if="podeAjustar && consumo.status !== 'DEVOLVIDO'" class="g-campo">
        <span
          >Motivo do ajuste
          <small>(obrigatório se mudar mais de 50% ou incluir item novo)</small></span
        >
        <input v-model="motivo" type="text" maxlength="500" :disabled="enviando" />
      </label>
      <p v-if="erroGeral" class="g-erro" role="alert">{{ erroGeral }}</p>
    </template>
    <template #footer>
      <button
        type="button"
        class="g-btn g-btn-ghost"
        :disabled="enviando"
        @click="$emit('fechar')"
      >
        Fechar
      </button>
      <button
        v-if="podeRegularizar && consumo?.status === 'PENDENTE'"
        type="button"
        class="g-btn g-btn-ghost"
        :disabled="enviando"
        @click="regularizar"
      >
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i> Regularizar baixa
      </button>
      <button
        v-if="podeAjustar && consumo?.status !== 'DEVOLVIDO'"
        type="button"
        class="g-btn g-btn-primario"
        :disabled="enviando"
        @click="ajustar"
      >
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i> Salvar ajuste
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { reactive, ref, watch } from "vue";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { estoqueApi } from "@/services/gestao";
import {
  STATUS_CONSUMO,
  erroQuantidade,
  formatarQuantidade,
  lerNumero,
  mensagemErro,
  normalizarTexto,
  paraApi,
} from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  consumo: { type: Object, default: null },
  podeAjustar: { type: Boolean, default: false },
  podeRegularizar: { type: Boolean, default: false },
});

const emit = defineEmits(["fechar", "salvo"]);

const finais = reactive({});
const motivo = ref("");
const erroGeral = ref("");
const enviando = ref(false);

watch(
  () => props.aberto,
  (aberto) => {
    if (!aberto || !props.consumo) return;
    Object.keys(finais).forEach((k) => delete finais[k]);
    props.consumo.itens.forEach((i) => {
      finais[i.id] = String(Number(i.quantidade_liquida)).replace(".", ",");
    });
    motivo.value = "";
    erroGeral.value = "";
  }
);

const regularizar = async () => {
  if (enviando.value) return;
  enviando.value = true;
  erroGeral.value = "";
  try {
    await estoqueApi.regularizarConsumo(props.consumo.id);
    emit("salvo", "Baixa regularizada.");
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};

const ajustar = async () => {
  if (enviando.value) return;
  erroGeral.value = "";
  const itens = [];
  for (const item of props.consumo.itens) {
    const mensagem = erroQuantidade(finais[item.id], "a quantidade final", 0, 9999);
    if (mensagem) {
      erroGeral.value = `${item.produto_nome}: ${mensagem}`;
      return;
    }
    itens.push({
      produto: item.produto,
      quantidade: paraApi(lerNumero(finais[item.id]), 3),
    });
  }
  enviando.value = true;
  try {
    await estoqueApi.ajustarConsumo(props.consumo.id, {
      itens,
      motivo: normalizarTexto(motivo.value),
    });
    emit("salvo", "Consumo ajustado.");
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>

<style scoped>
.g-input-mini {
  width: 100px;
  height: 34px;
  padding: 0 8px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  text-align: right;
  font-family: inherit;
}
</style>
