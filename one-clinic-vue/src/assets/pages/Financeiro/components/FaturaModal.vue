<template>
  <ModalBase
    :aberto="aberto"
    titulo="Nova fatura"
    largura="860px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <form class="g-form" novalidate @submit.prevent="salvar">
      <div class="g-linha-2">
        <div class="g-campo">
          <span>Cliente *</span>
          <input
            v-model="buscaCliente"
            type="text"
            maxlength="100"
            placeholder="Digite para filtrar clientes"
            :disabled="enviando"
          />
          <select v-model="form.cliente" :disabled="enviando || travarCliente">
            <option value="">Selecione o cliente</option>
            <option v-for="c in clientesFiltrados" :key="c.id" :value="c.id">
              {{ c.usuario_nome || c.nome_completo || c.nome }}
            </option>
          </select>
        </div>
        <label class="g-campo">
          <span>Descrição <small>(opcional)</small></span>
          <input
            v-model="form.descricao"
            type="text"
            maxlength="150"
            placeholder="Ex.: Tratamento de março"
            :disabled="enviando"
          />
        </label>
      </div>

      <section class="g-parte-bloco">
        <div class="g-parte-topo">
          <strong>Procedimentos e sessões</strong>
          <div style="display: flex; gap: 8px; flex-wrap: wrap">
            <select
              v-if="disponiveis.length"
              class="g-select-mini"
              :disabled="enviando"
              @change="adicionarDisponivel($event)"
            >
              <option value="">Adicionar atendimento realizado</option>
              <option v-for="p in disponiveis" :key="p.id" :value="p.id">
                {{ p.servico_nome }} · {{ formatarDataIso(p.realizado_em) }} ·
                {{ formatarMoeda(p.valor) }}
              </option>
            </select>
            <button
              type="button"
              class="g-btn g-btn-ghost g-btn-mini"
              :disabled="enviando || partes.length >= 8"
              @click="adicionarAvulso"
            >
              Procedimento avulso
            </button>
          </div>
        </div>
        <p
          v-if="form.cliente && !partes.length && !disponiveis.length"
          class="g-texto-apoio"
        >
          Este cliente não tem atendimentos realizados sem cobrança. Use "Procedimento
          avulso" ou inclua somente produtos.
        </p>
        <div v-for="(parte, i) in partes" :key="parte.uid" class="g-parte">
          <div class="g-parte-topo">
            <strong>{{
              parte.procedimento ? "Atendimento realizado" : "Procedimento avulso"
            }}</strong>
            <button
              type="button"
              class="g-btn g-btn-ghost g-btn-mini"
              :disabled="enviando"
              @click="partes.splice(i, 1)"
            >
              Remover
            </button>
          </div>
          <div class="g-linha-2">
            <label class="g-campo">
              <span>Descrição *</span>
              <input
                v-model="parte.descricao"
                type="text"
                maxlength="120"
                :disabled="enviando || !!parte.procedimento"
              />
            </label>
            <label class="g-campo">
              <span>Valor (R$) *</span>
              <input
                v-model="parte.valor"
                type="text"
                inputmode="decimal"
                :disabled="enviando"
              />
            </label>
          </div>
          <CondicaoPagamento
            :cond="parte.cond"
            :total="valorParte(parte)"
            :formas="formas"
            :contas="contas"
            :desabilitado="enviando"
          />
        </div>
      </section>

      <section class="g-parte-bloco">
        <div class="g-parte-topo">
          <strong>Produtos</strong>
          <button
            v-if="!comProdutos"
            type="button"
            class="g-btn g-btn-ghost g-btn-mini"
            :disabled="enviando"
            @click="ativarProdutos"
          >
            Incluir produtos
          </button>
          <button
            v-else
            type="button"
            class="g-btn g-btn-ghost g-btn-mini"
            :disabled="enviando"
            @click="comProdutos = false"
          >
            Remover produtos
          </button>
        </div>
        <div v-if="comProdutos" class="g-parte">
          <div class="g-itens">
            <div v-for="(item, indice) in itens" :key="indice" class="g-item-linha">
              <label class="g-campo">
                <span>Produto</span>
                <select v-model="item.produto" :disabled="enviando">
                  <option value="">Selecione</option>
                  <option
                    v-for="p in opcoesProduto(item.produto)"
                    :key="p.id"
                    :value="p.id"
                  >
                    {{ p.nome }} ({{ formatarQuantidade(p.saldo) }} {{ p.unidade }}) ·
                    {{ formatarMoeda(p.preco_venda) }}
                  </option>
                </select>
              </label>
              <label class="g-campo">
                <span>Quantidade</span>
                <input
                  v-model="item.quantidade"
                  type="text"
                  inputmode="decimal"
                  :disabled="enviando"
                />
              </label>
              <label class="g-campo">
                <span>Desconto (R$)</span>
                <input
                  v-model="item.desconto"
                  type="text"
                  inputmode="decimal"
                  :disabled="enviando"
                />
              </label>
              <button
                type="button"
                class="g-btn g-btn-ghost g-btn-mini"
                :disabled="enviando || itens.length === 1"
                @click="itens.splice(indice, 1)"
              >
                Remover
              </button>
            </div>
            <button
              type="button"
              class="g-btn g-btn-ghost g-btn-mini"
              style="align-self: flex-start"
              :disabled="enviando || itens.length >= 50"
              @click="itens.push(novoItem())"
            >
              Adicionar produto
            </button>
          </div>
          <label class="g-campo">
            <span>Desconto geral nos produtos (R$)</span>
            <input
              v-model="descontoProdutos"
              type="text"
              inputmode="decimal"
              :disabled="enviando"
            />
          </label>
          <p class="g-texto-apoio">
            Total dos produtos:
            <strong>{{ formatarMoeda(calculoProdutos.total) }}</strong>
          </p>
          <CondicaoPagamento
            :cond="condProdutos"
            :total="calculoProdutos.total"
            :formas="formas"
            :contas="contas"
            :desabilitado="enviando"
          />
        </div>
      </section>

      <div class="g-card" style="padding: 12px 16px">
        <div class="g-resumo-linha g-resumo-total">
          <span>Total da fatura</span><strong>{{ formatarMoeda(totalGeral) }}</strong>
        </div>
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
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i> Criar fatura
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import api from "@/services/api";
import ModalBase from "@/components/gestao/ModalBase.vue";
import CondicaoPagamento from "@/components/gestao/CondicaoPagamento.vue";
import { estoqueApi, faturaApi, financeiroApi } from "@/services/gestao";
import {
  arredondar,
  erroCondicao,
  erroQuantidade,
  erroTexto,
  erroValor,
  formatarDataIso,
  formatarMoeda,
  formatarQuantidade,
  lerNumero,
  mensagemErro,
  montarCondicao,
  normalizarTexto,
  novaCondicao,
  obterLista,
  paraApi,
} from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  ehAdmin: { type: Boolean, default: false },
  inicial: { type: Object, default: null },
});

const emit = defineEmits(["fechar", "salvo"]);

const novoItem = () => ({ produto: "", quantidade: "1", desconto: "" });
let contador = 0;
const form = reactive({ cliente: "", descricao: "" });
const partes = ref([]);
const itens = ref([novoItem()]);
const comProdutos = ref(false);
const descontoProdutos = ref("");
const condProdutos = reactive(novaCondicao());
const buscaCliente = ref("");
const clientes = ref([]);
const produtos = ref([]);
const formas = ref([]);
const contas = ref([]);
const disponiveisBrutos = ref([]);
const travarCliente = ref(false);
const erroGeral = ref("");
const enviando = ref(false);

const clientesFiltrados = computed(() => {
  const termo = buscaCliente.value.trim().toLowerCase();
  const base = clientes.value.filter(
    (c) => c.status_cadastro !== "INATIVO" || c.id === form.cliente
  );
  const lista = termo
    ? base.filter((c) =>
        String(c.usuario_nome || c.nome_completo || c.nome || "")
          .toLowerCase()
          .includes(termo)
      )
    : base;
  const corte = lista.slice(0, 50);
  const atual = clientes.value.find((c) => c.id === form.cliente);
  return atual && !corte.includes(atual) ? [atual, ...corte] : corte;
});

const usados = computed(
  () => new Set(partes.value.map((p) => p.procedimento).filter(Boolean))
);
const disponiveis = computed(() =>
  disponiveisBrutos.value.filter((p) => !usados.value.has(p.id))
);

const valorParte = (parte) => {
  const n = lerNumero(parte.valor);
  return Number.isNaN(n) ? 0 : n;
};

const opcoesProduto = (atual) => {
  const em = new Set(itens.value.map((i) => i.produto).filter((v) => v && v !== atual));
  return produtos.value.filter((p) => !em.has(p.id));
};

const calculoProdutos = computed(() => {
  let bruto = 0;
  let desc = 0;
  itens.value.forEach((item) => {
    const produto = produtos.value.find((p) => p.id === item.produto);
    const q = lerNumero(item.quantidade);
    if (!produto || Number.isNaN(q)) return;
    bruto += q * Number(produto.preco_venda);
    const d = lerNumero(item.desconto);
    if (!Number.isNaN(d)) desc += d;
  });
  const dt = lerNumero(descontoProdutos.value);
  const descontos = desc + (Number.isNaN(dt) ? 0 : dt);
  return {
    bruto,
    descontos,
    total: Math.max(0, bruto - descontos),
    percentual: bruto > 0 ? (descontos * 100) / bruto : 0,
  };
});

const totalGeral = computed(
  () =>
    partes.value.reduce((s, p) => s + valorParte(p), 0) +
    (comProdutos.value ? calculoProdutos.value.total : 0)
);

const carregarDisponiveis = async () => {
  disponiveisBrutos.value = [];
  if (!form.cliente) return;
  try {
    disponiveisBrutos.value = obterLista(
      await faturaApi.aCobrar({ cliente: form.cliente, tamanho: 100 })
    );
  } catch (error) {
    erroGeral.value = mensagemErro(
      error,
      "Não foi possível carregar os atendimentos do cliente."
    );
  }
};

watch(
  () => form.cliente,
  () => {
    partes.value = partes.value.filter((p) => !p.procedimento);
    carregarDisponiveis();
  }
);

const novaParte = (dados = {}) => ({
  uid: ++contador,
  procedimento: dados.procedimento || null,
  descricao: dados.descricao || "",
  valor: dados.valor ? Number(dados.valor).toFixed(2).replace(".", ",") : "",
  cond: novaCondicao(),
});

const adicionarDisponivel = (evento) => {
  const id = Number(evento.target.value);
  evento.target.value = "";
  const p = disponiveisBrutos.value.find((x) => x.id === id);
  if (p)
    partes.value.push(
      novaParte({ procedimento: p.id, descricao: p.servico_nome, valor: p.valor })
    );
};

const adicionarAvulso = () => partes.value.push(novaParte());

const ativarProdutos = async () => {
  comProdutos.value = true;
  if (!produtos.value.length) {
    try {
      const dados = await estoqueApi.produtos({ tamanho: 100, ativo: "true" });
      produtos.value = obterLista(dados).filter(
        (p) => p.tipo !== "USO" && Number(p.saldo) > 0
      );
    } catch (error) {
      erroGeral.value = mensagemErro(error, "Não foi possível carregar os produtos.");
    }
  }
};

watch(
  () => props.aberto,
  async (aberto) => {
    if (!aberto) return;
    Object.assign(form, { cliente: "", descricao: "" });
    partes.value = [];
    itens.value = [novoItem()];
    comProdutos.value = false;
    descontoProdutos.value = "";
    Object.assign(condProdutos, novaCondicao());
    buscaCliente.value = "";
    disponiveisBrutos.value = [];
    travarCliente.value = false;
    erroGeral.value = "";
    try {
      const [c, f, k] = await Promise.all([
        api.get("/api/clientes/", { cache: false }),
        financeiroApi.formas({ ativo: "true" }),
        financeiroApi.contas({ ativo: "true" }),
      ]);
      clientes.value = obterLista(c.data);
      formas.value = obterLista(f);
      contas.value = obterLista(k);
    } catch (error) {
      erroGeral.value = mensagemErro(
        error,
        "Não foi possível carregar clientes e formas de pagamento."
      );
      return;
    }
    if (props.inicial?.cliente) {
      form.cliente = props.inicial.cliente;
      travarCliente.value = true;
      await carregarDisponiveis();
      const p = disponiveisBrutos.value.find((x) => x.id === props.inicial.procedimento);
      if (p)
        partes.value.push(
          novaParte({ procedimento: p.id, descricao: p.servico_nome, valor: p.valor })
        );
    }
  }
);

const validar = () => {
  if (!form.cliente) return "Selecione o cliente da fatura.";
  if (!partes.value.length && !comProdutos.value)
    return "Inclua ao menos um procedimento ou produto.";
  for (const [i, parte] of partes.value.entries()) {
    const rotulo = `Procedimento ${i + 1}`;
    const d = erroTexto(parte.descricao, "a descrição", 3, 120);
    if (d) return `${rotulo}: ${d}`;
    const v = erroValor(parte.valor, { rotulo: "o valor" });
    if (v) return `${rotulo}: ${v}`;
    const c = erroCondicao(parte.cond, valorParte(parte), formas.value, rotulo);
    if (c) return c;
  }
  if (comProdutos.value) {
    for (const item of itens.value) {
      const produto = produtos.value.find((p) => p.id === item.produto);
      if (!produto)
        return "Produtos: selecione o produto de cada linha ou remova a linha vazia.";
      const q = erroQuantidade(item.quantidade, "a quantidade", 0.001, 9999);
      if (q) return `${produto.nome}: ${q}`;
      if (lerNumero(item.quantidade) > Number(produto.saldo))
        return `${produto.nome}: só há ${formatarQuantidade(produto.saldo)} em estoque.`;
      const d = erroValor(item.desconto, {
        rotulo: "o desconto",
        minimo: 0,
        obrigatorio: false,
      });
      if (d) return `${produto.nome}: ${d}`;
    }
    const dt = erroValor(descontoProdutos.value, {
      rotulo: "o desconto geral",
      minimo: 0,
      obrigatorio: false,
    });
    if (dt) return `Produtos: ${dt}`;
    if (calculoProdutos.value.descontos > calculoProdutos.value.bruto)
      return "Produtos: o desconto não pode passar do valor.";
    if (!props.ehAdmin && calculoProdutos.value.percentual > 10)
      return "Descontos acima de 10% nos produtos só podem ser concedidos por um administrador.";
    const c = erroCondicao(
      condProdutos,
      calculoProdutos.value.total,
      formas.value,
      "Produtos"
    );
    if (c) return c;
  }
  if (totalGeral.value > 500000)
    return "O total da fatura não pode passar de R$ 500.000,00.";
  return "";
};

const salvar = async () => {
  if (enviando.value) return;
  erroGeral.value = validar();
  if (erroGeral.value) return;
  const corpo = { cliente: form.cliente, descricao: normalizarTexto(form.descricao) };
  corpo.procedimentos = partes.value.map((p) => ({
    procedimento: p.procedimento,
    descricao: normalizarTexto(p.descricao),
    valor: paraApi(arredondar(lerNumero(p.valor)), 2),
    ...montarCondicao(p.cond, formas.value),
  }));
  if (comProdutos.value) {
    corpo.produtos = [
      {
        itens: itens.value.map((i) => ({
          produto: i.produto,
          quantidade: paraApi(lerNumero(i.quantidade), 3),
          desconto: i.desconto === "" ? "0.00" : paraApi(lerNumero(i.desconto), 2),
        })),
        desconto_total:
          descontoProdutos.value === ""
            ? "0.00"
            : paraApi(lerNumero(descontoProdutos.value), 2),
        ...montarCondicao(condProdutos, formas.value),
      },
    ];
  }
  enviando.value = true;
  try {
    await faturaApi.criar(corpo);
    emit("salvo", "Fatura criada.");
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>
