<template>
  <ModalBase
    :aberto="aberto"
    titulo="Nova venda de produtos"
    largura="820px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <form class="g-form" novalidate @submit.prevent="registrar">
      <div class="g-linha-2">
        <div class="g-campo">
          <span>Cliente <small>(opcional)</small></span>
          <input
            v-model="buscaCliente"
            type="text"
            maxlength="100"
            placeholder="Digite para filtrar clientes"
            :disabled="enviando"
          />
          <select v-model="form.cliente" :disabled="enviando">
            <option value="">Venda sem cliente</option>
            <option v-for="c in clientesFiltrados" :key="c.id" :value="c.id">
              {{ c.usuario_nome || c.nome_completo || c.nome }}
            </option>
          </select>
        </div>
        <div class="g-campo">
          <span>Buscar produto <small>(filtra a lista abaixo)</small></span>
          <input
            v-model="buscaProduto"
            type="text"
            maxlength="100"
            placeholder="Nome do produto"
            :disabled="enviando"
            @input="buscarProdutos"
          />
        </div>
      </div>
      <div class="g-itens">
        <div
          v-for="(item, indice) in form.itens"
          :key="indice"
          class="g-item-linha"
          style="grid-template-columns: 2fr 1fr 1fr auto"
        >
          <label class="g-campo">
            <span>Produto *</span>
            <select v-model="item.produto" :disabled="enviando">
              <option value="">Selecione</option>
              <option v-for="p in opcoesProduto(item.produto)" :key="p.id" :value="p.id">
                {{ p.nome }} — {{ formatarMoeda(p.preco_venda) }} (saldo
                {{ formatarQuantidade(p.saldo) }})
              </option>
            </select>
          </label>
          <label class="g-campo">
            <span>Quantidade *</span>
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
            :disabled="enviando || form.itens.length === 1"
            aria-label="Remover item"
            @click="form.itens.splice(indice, 1)"
          >
            Remover
          </button>
        </div>
        <button
          type="button"
          class="g-btn g-btn-ghost"
          :disabled="enviando || form.itens.length >= 50"
          @click="adicionarItem"
        >
          Adicionar produto
        </button>
      </div>
      <div class="g-linha-2">
        <label class="g-campo">
          <span>Desconto geral (R$)</span>
          <input
            v-model="form.desconto_total"
            type="text"
            inputmode="decimal"
            :disabled="enviando"
          />
        </label>
        <label class="g-campo">
          <span>Observações <small>(opcional)</small></span>
          <input
            v-model="form.observacoes"
            type="text"
            maxlength="1000"
            :disabled="enviando"
          />
        </label>
      </div>
      <div class="g-card" style="padding: 14px 18px">
        <div class="g-resumo-linha">
          <span>Subtotal</span><strong>{{ formatarMoeda(calculo.subtotal) }}</strong>
        </div>
        <div class="g-resumo-linha">
          <span>Descontos ({{ calculo.percentual.toFixed(1).replace(".", ",") }}%)</span
          ><strong>− {{ formatarMoeda(calculo.descontos) }}</strong>
        </div>
        <div class="g-resumo-linha g-resumo-total">
          <span>Total</span><strong>{{ formatarMoeda(calculo.total) }}</strong>
        </div>
      </div>
      <p v-if="!ehAdmin && calculo.percentual > 10" class="g-aviso-inline">
        Descontos acima de 10% só podem ser concedidos por um administrador.
      </p>
      <div class="g-linha-2">
        <label class="g-campo">
          <span>Parcelas da venda</span>
          <select v-model="form.parcelas" :disabled="enviando">
            <option v-for="n in 24" :key="n" :value="n">
              {{ n === 1 ? "À vista (1x)" : `${n}x` }}
            </option>
          </select>
        </label>
        <label class="g-campo">
          <span>1º vencimento</span>
          <input v-model="form.vencimento" type="date" :disabled="enviando" />
        </label>
      </div>
      <label class="g-check">
        <input v-model="receberAgora" type="checkbox" :disabled="enviando" />
        Receber o pagamento agora
      </label>
      <div v-if="receberAgora" class="g-linha-3">
        <label class="g-campo">
          <span>Forma *</span>
          <select v-model="pag.forma" :disabled="enviando">
            <option value="">Selecione</option>
            <option v-for="f in formas" :key="f.id" :value="f.id">{{ f.nome }}</option>
          </select>
        </label>
        <label class="g-campo">
          <span>Conta *</span>
          <select v-model="pag.conta" :disabled="enviando">
            <option value="">Selecione</option>
            <option v-for="c in contas" :key="c.id" :value="c.id">{{ c.nome }}</option>
          </select>
        </label>
        <label class="g-campo">
          <span>Valor recebido (R$) *</span>
          <input
            v-model="pag.valor"
            type="text"
            inputmode="decimal"
            :disabled="enviando"
          />
        </label>
        <label v-if="formaSelecionada?.tipo === 'CREDITO'" class="g-campo">
          <span>Parcelas no cartão</span>
          <select v-model="pag.parcelas" :disabled="enviando">
            <option v-for="n in formaSelecionada.max_parcelas" :key="n" :value="n">
              {{ n }}x
            </option>
          </select>
        </label>
      </div>
      <p v-if="!receberAgora" class="g-texto-apoio">
        Sem pagamento agora, a venda fica como cobrança em aberto no Financeiro.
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
        @click="registrar"
      >
        <i v-if="enviando" class="pi pi-spin pi-spinner"></i>
        Registrar venda
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import api from "@/services/api";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { estoqueApi, financeiroApi } from "@/services/gestao";
import {
  erroQuantidade,
  erroValor,
  formatarMoeda,
  formatarQuantidade,
  hojeIso,
  lerNumero,
  mensagemErro,
  normalizarTexto,
  obterLista,
  paraApi,
} from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  ehAdmin: { type: Boolean, default: false },
});

const emit = defineEmits(["fechar", "salvo"]);

const novoItem = () => ({ produto: "", quantidade: "1", desconto: "" });
const form = reactive({
  cliente: "",
  itens: [novoItem()],
  desconto_total: "",
  observacoes: "",
  parcelas: 1,
  vencimento: hojeIso(),
});
const pag = reactive({ forma: "", conta: "", valor: "", parcelas: 1 });
const receberAgora = ref(false);
const buscaCliente = ref("");
const buscaProduto = ref("");
const clientes = ref([]);
const produtos = ref([]);
const formas = ref([]);
const contas = ref([]);
const erroGeral = ref("");
const enviando = ref(false);
let temporizador = null;

const clientesFiltrados = computed(() => {
  const termo = buscaCliente.value.trim().toLowerCase();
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

const formaSelecionada = computed(
  () => formas.value.find((f) => f.id === pag.forma) || null
);

const adicionarItem = () => form.itens.push(novoItem());

const opcoesProduto = (atual) => {
  const usados = new Set(
    form.itens.map((i) => i.produto).filter((v) => v && v !== atual)
  );
  return produtos.value.filter((p) => !usados.has(p.id));
};

const calculo = computed(() => {
  let bruto = 0;
  let descItens = 0;
  form.itens.forEach((item) => {
    const produto = produtos.value.find((p) => p.id === item.produto);
    const q = lerNumero(item.quantidade);
    if (!produto || Number.isNaN(q)) return;
    bruto += q * Number(produto.preco_venda);
    const d = lerNumero(item.desconto);
    if (!Number.isNaN(d)) descItens += d;
  });
  const dt = lerNumero(form.desconto_total);
  const descontos = descItens + (Number.isNaN(dt) ? 0 : dt);
  const subtotal = bruto;
  const total = Math.max(0, bruto - descontos);
  return {
    subtotal,
    descontos,
    total,
    percentual: bruto > 0 ? (descontos * 100) / bruto : 0,
  };
});

watch(
  () => calculo.value.total,
  (total) => {
    if (receberAgora.value) pag.valor = total.toFixed(2).replace(".", ",");
  }
);

watch(receberAgora, (ativo) => {
  if (ativo) pag.valor = calculo.value.total.toFixed(2).replace(".", ",");
});

watch(
  () => pag.forma,
  () => {
    pag.parcelas = 1;
  }
);

const buscarProdutos = () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(carregarProdutos, 300);
};

const carregarProdutos = async () => {
  try {
    const dados = await estoqueApi.produtos({
      tamanho: 100,
      ativo: "true",
      busca: buscaProduto.value.trim().slice(0, 100),
    });
    produtos.value = obterLista(dados).filter(
      (p) => p.tipo !== "USO" && Number(p.saldo) > 0
    );
  } catch (error) {
    erroGeral.value = mensagemErro(error, "Não foi possível carregar os produtos.");
  }
};

watch(
  () => props.aberto,
  async (aberto) => {
    if (!aberto) return;
    Object.assign(form, {
      cliente: "",
      itens: [novoItem()],
      desconto_total: "",
      observacoes: "",
      parcelas: 1,
      vencimento: hojeIso(),
    });
    Object.assign(pag, { forma: "", conta: "", valor: "", parcelas: 1 });
    receberAgora.value = false;
    buscaCliente.value = "";
    buscaProduto.value = "";
    erroGeral.value = "";
    try {
      const [c, f, k] = await Promise.all([
        api.get("/api/clientes/", { cache: false }),
        financeiroApi.formas({ ativo: "true" }),
        financeiroApi.contas({ ativo: "true" }),
      ]);
      clientes.value = obterLista(c.data);
      formas.value = obterLista(f).filter(
        (x) => x.tipo !== "CREDITO_CLIENTE" || form.cliente
      );
      contas.value = obterLista(k);
    } catch (error) {
      erroGeral.value = mensagemErro(
        error,
        "Não foi possível carregar clientes e formas de pagamento."
      );
    }
    carregarProdutos();
  }
);

const validar = () => {
  if (!form.itens.length) return "Inclua ao menos um produto.";
  for (const item of form.itens) {
    const produto = produtos.value.find((p) => p.id === item.produto);
    if (!produto) return "Selecione o produto de cada linha ou remova a linha vazia.";
    const q = erroQuantidade(item.quantidade, "a quantidade", 0.001, 9999);
    if (q) return `${produto.nome}: ${q}`;
    if (lerNumero(item.quantidade) > Number(produto.saldo)) {
      return `${produto.nome}: só há ${formatarQuantidade(produto.saldo)} em estoque.`;
    }
    const d = erroValor(item.desconto, {
      rotulo: "o desconto",
      minimo: 0,
      obrigatorio: false,
    });
    if (d) return `${produto.nome}: ${d}`;
  }
  const dt = erroValor(form.desconto_total, {
    rotulo: "o desconto geral",
    minimo: 0,
    obrigatorio: false,
  });
  if (dt) return dt;
  if (calculo.value.descontos > calculo.value.subtotal)
    return "O desconto não pode passar do valor da venda.";
  if (!props.ehAdmin && calculo.value.percentual > 10) {
    return "Descontos acima de 10% só podem ser concedidos por um administrador.";
  }
  if (receberAgora.value) {
    if (!pag.forma) return "Escolha a forma de pagamento.";
    if (!pag.conta) return "Escolha a conta que vai receber.";
    const v = erroValor(pag.valor, { rotulo: "o valor recebido" });
    if (v) return v;
    if (lerNumero(pag.valor) > Math.round(calculo.value.total * 100) / 100) {
      return "O valor recebido não pode ser maior que o total da venda.";
    }
  }
  if (calculo.value.total <= 0) return "O total da venda precisa ser maior que zero.";
  if (!form.vencimento) return "Informe o primeiro vencimento.";
  return "";
};

const registrar = async () => {
  if (enviando.value) return;
  const mensagem = validar();
  if (mensagem) {
    erroGeral.value = mensagem;
    return;
  }
  erroGeral.value = "";
  const corpo = {
    cliente: form.cliente === "" ? null : form.cliente,
    itens: form.itens.map((i) => ({
      produto: i.produto,
      quantidade: paraApi(lerNumero(i.quantidade), 3),
      desconto: i.desconto ? paraApi(lerNumero(i.desconto), 2) : "0.00",
    })),
    desconto_total: form.desconto_total
      ? paraApi(lerNumero(form.desconto_total), 2)
      : "0.00",
    observacoes: normalizarTexto(form.observacoes),
    parcelas: Number(form.parcelas),
    primeiro_vencimento: form.vencimento,
  };
  if (receberAgora.value) {
    corpo.pagamentos = [
      {
        forma: pag.forma,
        conta: pag.conta,
        valor: paraApi(lerNumero(pag.valor), 2),
        parcelas_cartao:
          formaSelecionada.value?.tipo === "CREDITO" ? Number(pag.parcelas) : 1,
      },
    ];
  }
  enviando.value = true;
  try {
    await estoqueApi.criarVenda(corpo);
    emit("salvo", "Venda registrada.");
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>
