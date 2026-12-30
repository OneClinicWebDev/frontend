<template>
  <ModalBase
    :aberto="aberto"
    titulo="Cobrança"
    largura="860px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <div v-if="carregando" class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
    <template v-else-if="cobranca">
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
            <strong>{{ cobranca.descricao }}</strong>
            <span class="g-sub"
              >{{ cobranca.cliente_nome || "Sem cliente" }} ·
              {{ ORIGENS_COBRANCA[cobranca.origem_tipo] }}</span
            >
          </div>
          <span :class="['g-badge', classeStatus(cobranca)]">{{
            cobranca.em_atraso ? "Em atraso" : STATUS_COBRANCA[cobranca.status]
          }}</span>
        </div>
        <div class="g-linha-3" style="margin-top: 10px">
          <div class="g-resumo-linha">
            <span>Total</span><strong>{{ formatarMoeda(cobranca.valor_total) }}</strong>
          </div>
          <div class="g-resumo-linha">
            <span>Pago</span><strong>{{ formatarMoeda(cobranca.total_pago) }}</strong>
          </div>
          <div class="g-resumo-linha">
            <span>Falta</span><strong>{{ formatarMoeda(cobranca.saldo) }}</strong>
          </div>
        </div>
        <p v-if="cobranca.status === 'CANCELADA'" class="g-sub">
          Cancelada: {{ cobranca.motivo_cancelamento }}
          <template v-if="cobranca.destino_cancelamento">
            · destino: {{ rotuloDestino(cobranca.destino_cancelamento) }}</template
          >
        </p>
      </div>

      <div class="g-tabela-wrap">
        <table class="g-tabela">
          <thead>
            <tr>
              <th>Parcela</th>
              <th>Vencimento</th>
              <th class="num">Valor</th>
              <th class="num">Pago</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in cobranca.parcelas" :key="p.id">
              <td>{{ p.numero }}/{{ cobranca.parcelas.length }}</td>
              <td>{{ formatarDataIso(p.vencimento) }}</td>
              <td class="num">{{ formatarMoeda(p.valor) }}</td>
              <td class="num">{{ formatarMoeda(p.valor_pago) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="cobranca.pagamentos.length" class="g-tabela-wrap">
        <table class="g-tabela">
          <thead>
            <tr>
              <th>Data</th>
              <th>Forma</th>
              <th>Conta</th>
              <th class="num">Valor</th>
              <th class="num">Líquido</th>
              <th>Situação</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in cobranca.pagamentos" :key="p.id">
              <td>{{ formatarDataIso(p.data_pagamento) }}</td>
              <td>
                {{ p.forma_nome
                }}<span v-if="p.parcelas_cartao > 1" class="g-sub"
                  >{{ p.parcelas_cartao }}x</span
                >
              </td>
              <td>{{ p.conta_nome }}</td>
              <td class="num">{{ formatarMoeda(p.valor) }}</td>
              <td class="num">{{ formatarMoeda(p.valor_liquido) }}</td>
              <td>
                <span :class="['g-badge', p.status === 'CONFIRMADO' ? 'ok' : 'ruim']">{{
                  p.status === "CONFIRMADO" ? "Confirmado" : "Estornado"
                }}</span>
                <span v-if="p.motivo_estorno" class="g-sub">{{ p.motivo_estorno }}</span>
              </td>
              <td>
                <div class="acoes">
                  <button
                    v-if="ehAdmin && p.status === 'CONFIRMADO'"
                    type="button"
                    class="g-btn g-btn-mini g-btn-ghost"
                    @click="pagamentoParaEstornar = p"
                  >
                    Estornar
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <form v-if="podeReceber" class="g-card g-form" novalidate @submit.prevent="receber">
        <h3>Registrar recebimento</h3>
        <div class="g-linha-3">
          <label :class="['g-campo', { invalido: erros.forma }]">
            <span>Forma *</span>
            <select v-model="form.forma" :disabled="enviando" @change="erros.forma = ''">
              <option value="">Selecione</option>
              <option v-for="f in formasDisponiveis" :key="f.id" :value="f.id">
                {{ f.nome }}
              </option>
            </select>
            <span v-if="erros.forma" class="g-campo-erro">{{ erros.forma }}</span>
          </label>
          <label :class="['g-campo', { invalido: erros.conta }]">
            <span>Conta *</span>
            <select v-model="form.conta" :disabled="enviando" @change="erros.conta = ''">
              <option value="">Selecione</option>
              <option v-for="c in contas" :key="c.id" :value="c.id">{{ c.nome }}</option>
            </select>
            <span v-if="erros.conta" class="g-campo-erro">{{ erros.conta }}</span>
          </label>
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
        </div>
        <div class="g-linha-3">
          <label :class="['g-campo', { invalido: erros.data }]">
            <span>Data do recebimento *</span>
            <input
              v-model="form.data"
              type="date"
              :min="dataMinima"
              :max="hoje"
              :disabled="enviando"
              @input="erros.data = ''"
            />
            <span v-if="erros.data" class="g-campo-erro">{{ erros.data }}</span>
          </label>
          <label v-if="formaSelecionada?.tipo === 'CREDITO'" class="g-campo">
            <span>Parcelas no cartão</span>
            <select v-model="form.parcelas" :disabled="enviando">
              <option v-for="n in formaSelecionada.max_parcelas" :key="n" :value="n">
                {{ n }}x
              </option>
            </select>
          </label>
          <label class="g-campo">
            <span>Observação <small>(opcional)</small></span>
            <input v-model="form.obs" type="text" maxlength="500" :disabled="enviando" />
          </label>
        </div>
        <p
          v-if="formaSelecionada && Number(formaSelecionada.taxa_percentual) > 0"
          class="g-texto-apoio"
        >
          Taxa de {{ String(formaSelecionada.taxa_percentual).replace(".", ",") }}%
          aplicada a este recebimento.
        </p>
        <button
          type="submit"
          class="g-btn g-btn-primario"
          :disabled="enviando"
          style="align-self: flex-start"
        >
          <i v-if="enviando" class="pi pi-spin pi-spinner"></i> Confirmar recebimento
        </button>
      </form>
      <p v-if="erroGeral" class="g-erro" role="alert">{{ erroGeral }}</p>
    </template>
    <template #footer>
      <button
        v-if="ehAdmin && cobranca && cobranca.status !== 'CANCELADA'"
        type="button"
        class="g-btn g-btn-ghost"
        :disabled="enviando"
        @click="abrirCancelamento"
      >
        {{ cobranca.venda_id ? "Cancelar venda" : "Cancelar cobrança" }}
      </button>
      <button
        type="button"
        class="g-btn g-btn-primario"
        :disabled="enviando"
        @click="$emit('fechar')"
      >
        Fechar
      </button>
    </template>
  </ModalBase>

  <MotivoModal
    :aberto="!!pagamentoParaEstornar"
    titulo="Estornar pagamento"
    texto="O valor volta a ficar em aberto na cobrança. O estorno exige que o mês atual esteja aberto e fica na auditoria."
    rotulo-botao="Estornar pagamento"
    :enviando="enviando"
    :erro-externo="erroEstorno"
    @fechar="pagamentoParaEstornar = null"
    @confirmar="estornar"
  />

  <ModalBase
    :aberto="cancelamentoAberto"
    :titulo="cobranca && cobranca.venda_id ? 'Cancelar venda' : 'Cancelar cobrança'"
    largura="560px"
    :bloqueado="enviando"
    @fechar="cancelamentoAberto = false"
  >
    <p v-if="cobranca && cobranca.venda_id" class="g-aviso-inline">
      Esta cobrança pertence a uma venda de produtos. Ao cancelar a venda, os produtos
      voltam ao estoque e os valores já recebidos são estornados.
    </p>
    <p v-else-if="!temPagamento" class="g-texto-apoio">
      Esta cobrança não tem pagamentos. Informe o motivo para cancelá-la.
    </p>
    <template v-else>
      <p class="g-aviso-inline">
        Já foram recebidos {{ formatarMoeda(cobranca.total_pago) }}. Escolha o que fazer
        com esse valor.
      </p>
      <div class="g-radios" style="flex-direction: column; gap: 8px">
        <label
          ><input v-model="cancel.destino" type="radio" value="ESTORNO" /> Estornar tudo
          (devolver ao cliente)</label
        >
        <label :style="{ opacity: cobranca.cliente ? 1 : 0.5 }">
          <input
            v-model="cancel.destino"
            type="radio"
            value="CREDITO"
            :disabled="!cobranca.cliente"
          />
          Converter em crédito para o cliente
        </label>
        <label
          ><input v-model="cancel.destino" type="radio" value="RETIDO" /> Reter o valor
          (sem devolução)</label
        >
      </div>
      <label v-if="cancel.destino === 'CREDITO'" class="g-campo">
        <span
          >Valor do crédito (R$)
          <small
            >(até {{ formatarMoeda(cobranca.total_pago) }}; o restante fica retido)</small
          ></span
        >
        <input
          v-model="cancel.credito"
          type="text"
          inputmode="decimal"
          :disabled="enviando"
        />
      </label>
    </template>
    <label class="g-campo">
      <span>Motivo * <small>(3 a 500 caracteres)</small></span>
      <textarea
        v-model="cancel.motivo"
        rows="3"
        maxlength="500"
        :disabled="enviando"
      ></textarea>
    </label>
    <p v-if="erroCancelamento" class="g-erro" role="alert">{{ erroCancelamento }}</p>
    <template #footer>
      <button
        type="button"
        class="g-btn g-btn-ghost"
        :disabled="enviando"
        @click="cancelamentoAberto = false"
      >
        Voltar
      </button>
      <button
        type="button"
        class="g-btn g-btn-perigo"
        :disabled="enviando"
        @click="cancelar"
      >
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i>
        {{ cobranca && cobranca.venda_id ? "Cancelar venda" : "Cancelar cobrança" }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import ModalBase from "@/components/gestao/ModalBase.vue";
import MotivoModal from "@/components/gestao/MotivoModal.vue";
import { estoqueApi, financeiroApi } from "@/services/gestao";
import {
  ORIGENS_COBRANCA,
  STATUS_COBRANCA,
  erroTexto,
  erroValor,
  formatarDataIso,
  formatarMoeda,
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
  cobrancaId: { type: [Number, String], default: null },
  ehAdmin: { type: Boolean, default: false },
});

const emit = defineEmits(["fechar", "alterado"]);

const cobranca = ref(null);
const carregando = ref(false);
const enviando = ref(false);
const erroGeral = ref("");
const erros = reactive({});
const formas = ref([]);
const contas = ref([]);
const form = reactive({
  forma: "",
  conta: "",
  valor: "",
  data: "",
  parcelas: 1,
  obs: "",
});
const pagamentoParaEstornar = ref(null);
const erroEstorno = ref("");
const cancelamentoAberto = ref(false);
const erroCancelamento = ref("");
const cancel = reactive({ destino: "ESTORNO", credito: "", motivo: "" });

const hoje = hojeIso();
const dataMinima = somarDiasIso(hoje, -365);

const podeReceber = computed(
  () => cobranca.value && ["ABERTA", "PARCIAL"].includes(cobranca.value.status)
);
const temPagamento = computed(
  () => cobranca.value && Number(cobranca.value.total_pago) > 0
);
const formaSelecionada = computed(
  () => formas.value.find((f) => f.id === form.forma) || null
);
const formasDisponiveis = computed(() =>
  formas.value.filter(
    (f) => f.tipo !== "CREDITO_CLIENTE" || (cobranca.value && cobranca.value.cliente)
  )
);

const rotuloDestino = (valor) =>
  ({ ESTORNO: "estornado", CREDITO: "convertido em crédito", RETIDO: "valor retido" }[
    valor
  ] || valor);
const classeStatus = (c) => {
  if (c.em_atraso) return "ruim";
  return (
    { PAGA: "ok", PARCIAL: "atencao", ABERTA: "info", CANCELADA: "" }[c.status] || ""
  );
};

watch(
  () => form.forma,
  () => {
    form.parcelas = 1;
  }
);

const carregarDetalhe = async () => {
  carregando.value = true;
  erroGeral.value = "";
  try {
    const [d, f, k] = await Promise.all([
      financeiroApi.cobranca(props.cobrancaId),
      financeiroApi.formas({ ativo: "true" }),
      financeiroApi.contas({ ativo: "true" }),
    ]);
    formas.value = obterLista(f);
    contas.value = obterLista(k);
    cobranca.value = d;
    form.valor = Number(cobranca.value.saldo).toFixed(2).replace(".", ",");
  } catch (error) {
    erroGeral.value = mensagemErro(error, "Não foi possível carregar a cobrança.");
  } finally {
    carregando.value = false;
  }
};

watch(
  () => props.aberto,
  (aberto) => {
    if (!aberto || !props.cobrancaId) return;
    cobranca.value = null;
    Object.assign(form, {
      forma: "",
      conta: "",
      valor: "",
      data: hoje,
      parcelas: 1,
      obs: "",
    });
    Object.keys(erros).forEach((k) => delete erros[k]);
    carregarDetalhe();
  }
);

const receber = async () => {
  if (enviando.value) return;
  Object.keys(erros).forEach((k) => delete erros[k]);
  erroGeral.value = "";
  if (!form.forma) erros.forma = "Escolha a forma de pagamento.";
  if (!form.conta) erros.conta = "Escolha a conta que recebeu.";
  const v = erroValor(form.valor, { rotulo: "o valor" });
  if (v) erros.valor = v;
  else if (lerNumero(form.valor) > Math.round(Number(cobranca.value.saldo) * 100) / 100) {
    erros.valor = "O valor é maior que o saldo da cobrança.";
  }
  if (!form.data) erros.data = "Informe a data.";
  else if (form.data > hoje) erros.data = "A data não pode ser futura.";
  else if (form.data < dataMinima)
    erros.data = "A data não pode ser anterior a 12 meses.";
  if (Object.keys(erros).length) {
    erroGeral.value = "Revise os campos destacados.";
    return;
  }
  enviando.value = true;
  try {
    await financeiroApi.pagarCobranca(cobranca.value.id, {
      forma: form.forma,
      conta: form.conta,
      valor: paraApi(lerNumero(form.valor), 2),
      data_pagamento: form.data,
      parcelas_cartao:
        formaSelecionada.value?.tipo === "CREDITO" ? Number(form.parcelas) : 1,
      observacoes: normalizarTexto(form.obs),
    });
    emit("alterado", "Recebimento registrado.");
    await carregarDetalhe();
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};

const estornar = async (motivo) => {
  if (enviando.value || !pagamentoParaEstornar.value) return;
  enviando.value = true;
  erroEstorno.value = "";
  try {
    await financeiroApi.estornarPagamento(pagamentoParaEstornar.value.id, { motivo });
    pagamentoParaEstornar.value = null;
    emit("alterado", "Pagamento estornado.");
    await carregarDetalhe();
  } catch (error) {
    erroEstorno.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};

const abrirCancelamento = () => {
  Object.assign(cancel, { destino: "ESTORNO", credito: "", motivo: "" });
  erroCancelamento.value = "";
  cancelamentoAberto.value = true;
};

const cancelar = async () => {
  if (enviando.value) return;
  erroCancelamento.value = "";
  const m = erroTexto(cancel.motivo, "o motivo", 3, 500);
  if (m) {
    erroCancelamento.value = m;
    return;
  }
  const corpo = { motivo: normalizarTexto(cancel.motivo) };
  if (cobranca.value.venda_id) {
    enviando.value = true;
    try {
      await estoqueApi.cancelarVenda(cobranca.value.venda_id, corpo);
      cancelamentoAberto.value = false;
      emit("alterado", "Venda cancelada e estoque devolvido.");
      await carregarDetalhe();
    } catch (error) {
      erroCancelamento.value = mensagemErro(error);
    } finally {
      enviando.value = false;
    }
    return;
  }
  if (temPagamento.value) {
    corpo.destino = cancel.destino;
    if (cancel.destino === "CREDITO") {
      const v = erroValor(cancel.credito, { rotulo: "o valor do crédito" });
      if (v) {
        erroCancelamento.value = v;
        return;
      }
      if (lerNumero(cancel.credito) > Number(cobranca.value.total_pago)) {
        erroCancelamento.value = "O crédito não pode ser maior que o valor já recebido.";
        return;
      }
      corpo.valor_credito = paraApi(lerNumero(cancel.credito), 2);
    }
  }
  enviando.value = true;
  try {
    await financeiroApi.cancelarCobranca(cobranca.value.id, corpo);
    cancelamentoAberto.value = false;
    emit("alterado", "Cobrança cancelada.");
    await carregarDetalhe();
  } catch (error) {
    erroCancelamento.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>
