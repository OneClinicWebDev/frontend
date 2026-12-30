<template>
  <ModalBase
    :aberto="aberto"
    :titulo="kit ? 'Editar kit de consumo' : 'Novo kit de consumo'"
    largura="760px"
    :bloqueado="enviando"
    @fechar="$emit('fechar')"
  >
    <form class="g-form" novalidate @submit.prevent="salvar">
      <div v-if="!kit" class="g-radios">
        <label
          ><input v-model="alvoTipo" type="radio" value="servico" :disabled="enviando" />
          Kit de um procedimento</label
        >
        <label
          ><input v-model="alvoTipo" type="radio" value="modelo" :disabled="enviando" />
          Kit de um modelo de pacote</label
        >
      </div>
      <div class="g-linha-2">
        <label :class="['g-campo', { invalido: erros.alvo }]">
          <span>{{
            alvoTipo === "servico" ? "Procedimento *" : "Modelo de pacote *"
          }}</span>
          <select
            v-if="alvoTipo === 'servico'"
            v-model="form.servico"
            :disabled="enviando || !!kit"
            @change="erros.alvo = ''"
          >
            <option value="">Selecione</option>
            <option v-for="s in servicos" :key="s.id" :value="s.id">{{ s.nome }}</option>
          </select>
          <select
            v-else
            v-model="form.modelo"
            :disabled="enviando || !!kit"
            @change="erros.alvo = ''"
          >
            <option value="">Selecione</option>
            <option v-for="m in modelos" :key="m.id" :value="m.id">{{ m.nome }}</option>
          </select>
          <span v-if="erros.alvo" class="g-campo-erro">{{ erros.alvo }}</span>
        </label>
        <label class="g-campo">
          <span>Quando descontar do estoque *</span>
          <select v-model="form.momento_baixa" :disabled="enviando">
            <option v-for="m in momentosDisponiveis" :key="m.value" :value="m.value">
              {{ m.label }}
            </option>
          </select>
        </label>
      </div>
      <p class="g-texto-apoio">
        O kit do modelo de pacote tem prioridade sobre o kit do procedimento. Itens
        opcionais não são descontados automaticamente.
      </p>
      <div class="g-itens">
        <div v-for="(item, indice) in form.itens" :key="indice" class="g-item-linha">
          <label class="g-campo">
            <span>Produto *</span>
            <select v-model="item.produto" :disabled="enviando">
              <option value="">Selecione</option>
              <option v-for="p in opcoesProduto(item.produto)" :key="p.id" :value="p.id">
                {{ p.nome }} ({{ p.unidade }})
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
          <label class="g-check" style="margin-bottom: 12px">
            <input v-model="item.opcional" type="checkbox" :disabled="enviando" />
            Opcional
          </label>
          <button
            type="button"
            class="g-btn g-btn-ghost g-btn-mini"
            :disabled="enviando"
            aria-label="Remover item"
            @click="removerItem(indice)"
          >
            Remover
          </button>
        </div>
        <button
          type="button"
          class="g-btn g-btn-ghost"
          :disabled="enviando || form.itens.length >= 30"
          @click="adicionarItem"
        >
          Adicionar produto
        </button>
        <span v-if="erros.itens" class="g-campo-erro">{{ erros.itens }}</span>
      </div>
      <label v-if="kit" class="g-check">
        <input v-model="form.ativo" type="checkbox" :disabled="enviando" /> Kit ativo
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
        {{ kit ? "Salvar kit" : "Criar kit" }}
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import api from "@/services/api";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { estoqueApi } from "@/services/gestao";
import {
  MOMENTOS_BAIXA,
  erroQuantidade,
  lerNumero,
  mensagemErro,
  obterLista,
  paraApi,
} from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  kit: { type: Object, default: null },
});

const emit = defineEmits(["fechar", "salvo"]);

const alvoTipo = ref("servico");
const form = reactive({
  servico: "",
  modelo: "",
  momento_baixa: "CONCLUIR",
  itens: [],
  ativo: true,
});
const erros = reactive({});
const erroGeral = ref("");
const enviando = ref(false);
const servicos = ref([]);
const modelos = ref([]);
const produtos = ref([]);

const momentosDisponiveis = computed(() =>
  alvoTipo.value === "modelo"
    ? MOMENTOS_BAIXA
    : MOMENTOS_BAIXA.filter((m) => m.value !== "VENDA_PACOTE")
);

watch(alvoTipo, () => {
  if (!momentosDisponiveis.value.some((m) => m.value === form.momento_baixa))
    form.momento_baixa = "CONCLUIR";
});

const opcoesProduto = (atual) => {
  const usados = new Set(
    form.itens.map((i) => i.produto).filter((v) => v && v !== atual)
  );
  return produtos.value.filter((p) => !usados.has(p.id));
};

const adicionarItem = () =>
  form.itens.push({ produto: "", quantidade: "", opcional: false });
const removerItem = (indice) => form.itens.splice(indice, 1);

const carregarOpcoes = async () => {
  try {
    const [s, m, p] = await Promise.all([
      api.get("/api/servicos/", { cache: false }),
      api.get("/api/modelos-pacote/", { cache: false }),
      estoqueApi.produtosLeves(""),
    ]);
    servicos.value = obterLista(s.data).filter((x) => x.ativo !== false);
    modelos.value = obterLista(m.data).filter((x) => x.ativo !== false);
    produtos.value = p;
  } catch (error) {
    erroGeral.value = mensagemErro(
      error,
      "Não foi possível carregar procedimentos e produtos."
    );
  }
};

watch(
  () => props.aberto,
  (aberto) => {
    if (!aberto) return;
    Object.keys(erros).forEach((k) => delete erros[k]);
    erroGeral.value = "";
    Object.assign(form, {
      servico: "",
      modelo: "",
      momento_baixa: "CONCLUIR",
      itens: [],
      ativo: true,
    });
    alvoTipo.value = "servico";
    if (props.kit) {
      alvoTipo.value = props.kit.servico ? "servico" : "modelo";
      form.servico = props.kit.servico || "";
      form.modelo = props.kit.modelo_pacote || "";
      form.momento_baixa = props.kit.momento_baixa;
      form.ativo = props.kit.ativo;
      form.itens = props.kit.itens.map((i) => ({
        produto: i.produto,
        quantidade: String(Number(i.quantidade)).replace(".", ","),
        opcional: i.opcional,
      }));
    } else {
      adicionarItem();
    }
    carregarOpcoes();
  }
);

const validar = () => {
  Object.keys(erros).forEach((k) => delete erros[k]);
  if (!props.kit) {
    if (alvoTipo.value === "servico" && !form.servico)
      erros.alvo = "Selecione o procedimento.";
    if (alvoTipo.value === "modelo" && !form.modelo)
      erros.alvo = "Selecione o modelo de pacote.";
  }
  if (!form.itens.length) {
    erros.itens = "Inclua ao menos um produto no kit.";
  } else {
    for (const item of form.itens) {
      if (!item.produto) {
        erros.itens = "Selecione o produto de cada linha ou remova a linha vazia.";
        break;
      }
      const q = erroQuantidade(item.quantidade, "a quantidade de cada item", 0.001, 9999);
      if (q) {
        erros.itens = q;
        break;
      }
    }
  }
  return Object.keys(erros).length === 0;
};

const salvar = async () => {
  if (enviando.value) return;
  erroGeral.value = "";
  if (!validar()) {
    erroGeral.value = "Revise os campos destacados.";
    return;
  }
  const itens = form.itens.map((i) => ({
    produto: i.produto,
    quantidade: paraApi(lerNumero(i.quantidade), 3),
    opcional: !!i.opcional,
  }));
  enviando.value = true;
  try {
    if (props.kit) {
      await estoqueApi.atualizarKit(props.kit.id, {
        momento_baixa: form.momento_baixa,
        ativo: form.ativo,
        itens,
      });
    } else {
      await estoqueApi.criarKit({
        servico: alvoTipo.value === "servico" ? form.servico : null,
        modelo_pacote: alvoTipo.value === "modelo" ? form.modelo : null,
        momento_baixa: form.momento_baixa,
        itens,
      });
    }
    emit("salvo", props.kit ? "Kit atualizado." : "Kit criado.");
  } catch (error) {
    erroGeral.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};
</script>
