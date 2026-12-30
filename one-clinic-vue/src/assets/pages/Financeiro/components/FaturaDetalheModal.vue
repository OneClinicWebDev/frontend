<template>
  <ModalBase
    :aberto="aberto"
    :titulo="fatura ? `Fatura #${fatura.id}` : 'Fatura'"
    largura="860px"
    @fechar="$emit('fechar')"
  >
    <div v-if="carregando && !fatura" class="g-vazio">
      <i class="pi pi-spin pi-spinner"></i>
    </div>
    <p v-else-if="erro" class="g-erro" role="alert">{{ erro }}</p>
    <template v-else-if="fatura">
      <div class="g-card" style="padding: 14px 18px">
        <div
          style="
            display: flex;
            justify-content: space-between;
            gap: 12px;
            flex-wrap: wrap;
          "
        >
          <div>
            <strong>{{ fatura.descricao || "Fatura combinada" }}</strong>
            <span class="g-sub"
              >{{ fatura.cliente_nome }} · {{ formatarDataHora(fatura.created_at) }}</span
            >
          </div>
          <span :class="['g-badge', classe(fatura.status)]">{{
            STATUS_COBRANCA[fatura.status]
          }}</span>
        </div>
        <div class="g-linha-3" style="margin-top: 10px">
          <div class="g-resumo-linha">
            <span>Total</span><strong>{{ formatarMoeda(fatura.total) }}</strong>
          </div>
          <div class="g-resumo-linha">
            <span>Recebido</span><strong>{{ formatarMoeda(fatura.total_pago) }}</strong>
          </div>
          <div class="g-resumo-linha">
            <span>Falta receber</span><strong>{{ formatarMoeda(fatura.saldo) }}</strong>
          </div>
        </div>
      </div>
      <h3 style="margin-top: 16px">Partes da fatura</h3>
      <div class="g-tabela-wrap">
        <table class="g-tabela">
          <thead>
            <tr>
              <th>Descrição</th>
              <th>Tipo</th>
              <th class="num">Valor</th>
              <th>Parcelas</th>
              <th class="num">Falta</th>
              <th>Situação</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in fatura.partes" :key="p.id">
              <td>{{ p.descricao }}</td>
              <td>{{ p.venda_id ? "Produtos" : "Procedimento" }}</td>
              <td class="num">{{ formatarMoeda(p.valor_total) }}</td>
              <td>{{ p.parcelas.length }}x</td>
              <td class="num">{{ formatarMoeda(p.saldo) }}</td>
              <td>
                <span :class="['g-badge', classeParte(p)]">{{
                  p.em_atraso ? "Em atraso" : STATUS_COBRANCA[p.status]
                }}</span>
              </td>
              <td>
                <div class="acoes">
                  <button
                    type="button"
                    class="g-btn g-btn-mini g-btn-ghost"
                    @click="$emit('abrir-cobranca', p)"
                  >
                    {{
                      ["ABERTA", "PARCIAL"].includes(p.status) ? "Receber" : "Detalhes"
                    }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="g-texto-apoio" style="margin-top: 10px">
        Cada parte tem a própria condição de pagamento e pode ser recebida ou cancelada
        sem afetar as outras. Partes canceladas não entram no total.
      </p>
    </template>
    <template #footer>
      <button type="button" class="g-btn g-btn-primario" @click="$emit('fechar')">
        Fechar
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { ref, watch } from "vue";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { faturaApi } from "@/services/gestao";
import { formatarDataHora } from "@/utils/datas";
import { STATUS_COBRANCA, formatarMoeda, mensagemErro } from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  faturaId: { type: [Number, String], default: null },
  versao: { type: Number, default: 0 },
});

defineEmits(["fechar", "abrir-cobranca"]);

const fatura = ref(null);
const carregando = ref(false);
const erro = ref("");

const classe = (status) =>
  ({ PAGA: "ok", PARCIAL: "atencao", ABERTA: "info", CANCELADA: "" }[status] || "");
const classeParte = (p) => (p.em_atraso ? "ruim" : classe(p.status));

const carregar = async () => {
  if (!props.faturaId) return;
  carregando.value = true;
  erro.value = "";
  try {
    fatura.value = await faturaApi.obter(props.faturaId);
  } catch (error) {
    erro.value = mensagemErro(error, "Não foi possível carregar a fatura.");
  } finally {
    carregando.value = false;
  }
};

watch(
  () => props.aberto,
  (aberto) => {
    if (!aberto) return;
    fatura.value = null;
    carregar();
  }
);

watch(
  () => props.versao,
  () => {
    if (props.aberto) carregar();
  }
);
</script>
