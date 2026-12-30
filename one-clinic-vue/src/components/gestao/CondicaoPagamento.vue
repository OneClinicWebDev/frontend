<template>
  <div class="g-form">
    <div class="g-linha-2">
      <label class="g-campo">
        <span>Parcelas</span>
        <select v-model="cond.parcelas" :disabled="desabilitado">
          <option v-for="n in 24" :key="n" :value="n">
            {{ n === 1 ? "À vista (1x)" : `${n}x` }}
          </option>
        </select>
      </label>
      <label class="g-campo">
        <span>1º vencimento</span>
        <input v-model="cond.vencimento" type="date" :disabled="desabilitado" />
      </label>
    </div>
    <p v-if="Number(cond.parcelas) > 1 && total > 0" class="g-texto-apoio">
      {{ cond.parcelas }} parcelas de aproximadamente
      {{ formatarMoeda(total / cond.parcelas) }}, uma por mês.
    </p>
    <label class="g-check">
      <input v-model="cond.receber" type="checkbox" :disabled="desabilitado" /> Registrar
      um recebimento agora
    </label>
    <template v-if="cond.receber">
      <div class="g-linha-2">
        <label class="g-campo">
          <span>Forma de pagamento</span>
          <select v-model="cond.forma" :disabled="desabilitado">
            <option value="">Selecione</option>
            <option v-for="f in formasValidas" :key="f.id" :value="f.id">
              {{ f.nome }}
            </option>
          </select>
        </label>
        <label class="g-campo">
          <span>Conta que recebeu</span>
          <select v-model="cond.conta" :disabled="desabilitado">
            <option value="">Selecione</option>
            <option v-for="c in contas" :key="c.id" :value="c.id">{{ c.nome }}</option>
          </select>
        </label>
      </div>
      <div class="g-linha-2">
        <label class="g-campo">
          <span>Valor recebido (R$)</span>
          <input
            v-model="cond.valor"
            type="text"
            inputmode="decimal"
            :disabled="desabilitado"
          />
        </label>
        <label v-if="ehCredito" class="g-campo">
          <span>Parcelas no cartão</span>
          <select v-model="cond.parcelasCartao" :disabled="desabilitado">
            <option v-for="n in maxCartao" :key="n" :value="n">{{ n }}x</option>
          </select>
        </label>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, watch } from "vue";
import { formatarMoeda } from "@/utils/gestao";

const props = defineProps({
  cond: { type: Object, required: true },
  total: { type: Number, default: 0 },
  formas: { type: Array, default: () => [] },
  contas: { type: Array, default: () => [] },
  permiteCreditoCliente: { type: Boolean, default: true },
  desabilitado: { type: Boolean, default: false },
});

const formasValidas = computed(() =>
  props.formas.filter((f) => f.tipo !== "CREDITO_CLIENTE" || props.permiteCreditoCliente)
);
const formaAtual = computed(
  () => props.formas.find((f) => f.id === props.cond.forma) || null
);
const ehCredito = computed(() => formaAtual.value?.tipo === "CREDITO");
const maxCartao = computed(() =>
  Math.max(1, Math.min(12, Number(formaAtual.value?.max_parcelas || 1)))
);

watch(
  () => props.cond.receber,
  (ativo) => {
    if (ativo && !props.cond.valor)
      props.cond.valor = Number(props.total).toFixed(2).replace(".", ",");
  }
);

watch(
  () => props.cond.forma,
  () => {
    props.cond.parcelasCartao = 1;
  }
);
</script>
