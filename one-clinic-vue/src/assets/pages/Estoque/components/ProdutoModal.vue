<template>
  <ModalBase
    :aberto="aberto"
    :titulo="produto ? 'Editar produto' : 'Novo produto'"
    largura="720px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <form class="g-form" novalidate @submit.prevent="salvar">
      <div class="g-linha-2">
        <label :class="['g-campo', { invalido: erros.nome }]">
          <span>Nome do produto *</span>
          <input
            v-model="form.nome"
            type="text"
            maxlength="150"
            :disabled="enviando"
            @input="erros.nome = ''"
          />
          <span v-if="erros.nome" class="g-campo-erro">{{ erros.nome }}</span>
        </label>
        <label :class="['g-campo', { invalido: erros.tipo }]">
          <span>Finalidade *</span>
          <select v-model="form.tipo" :disabled="enviando" @change="erros.tipo = ''">
            <option v-for="t in TIPOS_PRODUTO" :key="t.value" :value="t.value">
              {{ t.label }}
            </option>
          </select>
        </label>
      </div>
      <div class="g-linha-3">
        <label :class="['g-campo', { invalido: erros.unidade }]">
          <span>Unidade de medida *</span>
          <select
            v-model="form.unidade"
            :disabled="enviando || unidadeTravada"
            @change="erros.unidade = ''"
          >
            <option v-for="u in UNIDADES" :key="u.value" :value="u.value">
              {{ u.label }}
            </option>
          </select>
          <small v-if="unidadeTravada">Não muda depois de haver movimentações.</small>
        </label>
        <label :class="['g-campo', { invalido: erros.estoque_minimo }]">
          <span>Estoque mínimo <small>(alerta)</small></span>
          <input
            v-model="form.estoque_minimo"
            type="text"
            inputmode="decimal"
            :disabled="enviando"
            @input="erros.estoque_minimo = ''"
          />
          <span v-if="erros.estoque_minimo" class="g-campo-erro">{{
            erros.estoque_minimo
          }}</span>
        </label>
        <label
          v-if="form.tipo !== 'USO'"
          :class="['g-campo', { invalido: erros.preco_venda }]"
        >
          <span>Preço de venda (R$) *</span>
          <input
            v-model="form.preco_venda"
            type="text"
            inputmode="decimal"
            :disabled="enviando"
            @input="erros.preco_venda = ''"
          />
          <span v-if="erros.preco_venda" class="g-campo-erro">{{
            erros.preco_venda
          }}</span>
        </label>
      </div>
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
        <div class="g-campo">
          <span>Nova categoria <small>(opcional)</small></span>
          <div style="display: flex; gap: 8px">
            <input
              v-model="novaCategoria"
              type="text"
              maxlength="50"
              placeholder="Ex.: Injetáveis"
              :disabled="enviando || criandoCategoria"
            />
            <button
              type="button"
              class="g-btn g-btn-ghost"
              :disabled="enviando || criandoCategoria || !novaCategoria.trim()"
              @click="criarCategoria"
            >
              <i v-if="criandoCategoria" class="pi pi-spin pi-spinner"></i>
            </button>
          </div>
        </div>
      </div>
      <label class="g-check">
        <input v-model="form.controla_validade" type="checkbox" :disabled="enviando" />
        Este produto tem validade (exigir data de validade nas entradas)
      </label>
      <div class="g-linha-2">
        <label :class="['g-campo', { invalido: erros.codigo }]">
          <span>Código interno <small>(opcional)</small></span>
          <input
            v-model="form.codigo"
            type="text"
            maxlength="30"
            :disabled="enviando"
            @input="erros.codigo = ''"
          />
          <span v-if="erros.codigo" class="g-campo-erro">{{ erros.codigo }}</span>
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
      <label :class="['g-campo', { invalido: erros.observacoes }]">
        <span>Observações <small>(opcional)</small></span>
        <textarea
          v-model="form.observacoes"
          rows="2"
          maxlength="1000"
          :disabled="enviando"
          @input="erros.observacoes = ''"
        ></textarea>
        <span v-if="erros.observacoes" class="g-campo-erro">{{ erros.observacoes }}</span>
      </label>
      <label v-if="produto" class="g-check">
        <input v-model="form.ativo" type="checkbox" :disabled="enviando" />
        Produto ativo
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
        {{ produto ? "Salvar alterações" : "Cadastrar produto" }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { estoqueApi } from "@/services/gestao";
import {
  TIPOS_PRODUTO,
  UNIDADES,
  erroQuantidade,
  erroTexto,
  erroValor,
  lerNumero,
  mensagemErro,
  normalizarTexto,
  obterLista,
  paraApi,
} from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  produto: { type: Object, default: null },
});

const emit = defineEmits(["fechar", "salvo"]);

const vazio = () => ({
  nome: "",
  tipo: "USO",
  unidade: "UN",
  categoria: "",
  preco_venda: "",
  estoque_minimo: "0",
  controla_validade: false,
  codigo: "",
  fornecedor: "",
  observacoes: "",
  ativo: true,
});

const form = reactive(vazio());
const erros = reactive({});
const erroGeral = ref("");
const enviando = ref(false);
const categorias = ref([]);
const novaCategoria = ref("");
const criandoCategoria = ref(false);

const unidadeTravada = computed(
  () =>
    !!props.produto &&
    props.produto.saldo !== undefined &&
    (Number(props.produto.saldo) > 0 || props.produto.tem_movimentacao)
);

const carregarCategorias = async () => {
  try {
    categorias.value = obterLista(await estoqueApi.categorias({ ativo: "true" }));
  } catch {
    categorias.value = [];
  }
};

watch(
  () => props.aberto,
  (aberto) => {
    if (!aberto) return;
    Object.keys(erros).forEach((k) => delete erros[k]);
    erroGeral.value = "";
    novaCategoria.value = "";
    Object.assign(form, vazio());
    if (props.produto) {
      const p = props.produto;
      Object.assign(form, {
        nome: p.nome,
        tipo: p.tipo,
        unidade: p.unidade,
        categoria: p.categoria || "",
        preco_venda: p.preco_venda ? String(p.preco_venda).replace(".", ",") : "",
        estoque_minimo: String(p.estoque_minimo ?? "0").replace(".", ","),
        controla_validade: !!p.controla_validade,
        codigo: p.codigo || "",
        fornecedor: p.fornecedor || "",
        observacoes: p.observacoes || "",
        ativo: p.ativo,
      });
    }
    carregarCategorias();
  }
);

const criarCategoria = async () => {
  const mensagem = erroTexto(novaCategoria.value, "o nome da categoria", 2, 50);
  if (mensagem) {
    erroGeral.value = mensagem;
    return;
  }
  criandoCategoria.value = true;
  erroGeral.value = "";
  try {
    const criada = await estoqueApi.criarCategoria({
      nome: normalizarTexto(novaCategoria.value),
    });
    await carregarCategorias();
    form.categoria = criada.id;
    novaCategoria.value = "";
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    criandoCategoria.value = false;
  }
};

const validar = () => {
  Object.keys(erros).forEach((k) => delete erros[k]);
  const checagens = {
    nome: erroTexto(form.nome, "o nome do produto", 3, 150),
    estoque_minimo: erroValor(form.estoque_minimo, {
      rotulo: "o estoque mínimo",
      minimo: 0,
      maximo: 999999,
      casas: 3,
      obrigatorio: false,
    }),
    codigo: erroTexto(form.codigo, "o código", 1, 30, false),
    fornecedor: erroTexto(form.fornecedor, "o fornecedor", 2, 100, false),
    observacoes:
      String(form.observacoes || "").length > 1000
        ? "As observações devem ter até 1000 caracteres."
        : "",
  };
  if (form.tipo !== "USO") {
    checagens.preco_venda = erroValor(form.preco_venda, { rotulo: "o preço de venda" });
  }
  Object.entries(checagens).forEach(([campo, mensagem]) => {
    if (mensagem) erros[campo] = mensagem;
  });
  return Object.keys(erros).length === 0;
};

const salvar = async () => {
  if (enviando.value) return;
  erroGeral.value = "";
  if (!validar()) {
    erroGeral.value = "Revise os campos destacados antes de salvar.";
    return;
  }
  const corpo = {
    nome: normalizarTexto(form.nome),
    tipo: form.tipo,
    unidade: form.unidade,
    categoria: form.categoria === "" ? null : form.categoria,
    estoque_minimo: paraApi(lerNumero(form.estoque_minimo || "0"), 3),
    controla_validade: form.controla_validade,
    codigo: normalizarTexto(form.codigo),
    fornecedor: normalizarTexto(form.fornecedor),
    observacoes: String(form.observacoes || "").trim(),
  };
  corpo.preco_venda =
    form.tipo === "USO" ? null : paraApi(lerNumero(form.preco_venda), 2);
  if (props.produto) corpo.ativo = form.ativo;
  enviando.value = true;
  try {
    const salvo = props.produto
      ? await estoqueApi.atualizarProduto(props.produto.id, corpo)
      : await estoqueApi.criarProduto(corpo);
    emit("salvo", salvo, props.produto ? "Produto atualizado." : "Produto cadastrado.");
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>
