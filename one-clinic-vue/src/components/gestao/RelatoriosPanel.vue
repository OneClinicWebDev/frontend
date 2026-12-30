<template>
  <section class="g-card">
    <div class="g-filtros">
      <label class="g-campo" style="min-width: 240px">
        <span>Relatório</span>
        <select v-model="tipo" :disabled="carregando">
          <option v-for="t in tiposVisiveis" :key="t.tipo" :value="t.tipo">
            {{ t.rotulo }}
          </option>
        </select>
      </label>
      <label class="g-campo"
        ><span>{{ config.periodoOpcional ? "Vencimento de" : "De" }}</span
        ><input v-model="filtros.de" type="date"
      /></label>
      <label class="g-campo"
        ><span>Até</span><input v-model="filtros.ate" type="date"
      /></label>
      <button type="button" class="g-btn g-btn-ghost" @click="periodo('mes')">
        Mês atual
      </button>
      <button type="button" class="g-btn g-btn-ghost" @click="periodo(30)">
        30 dias
      </button>
      <button type="button" class="g-btn g-btn-ghost" @click="periodo(90)">
        90 dias
      </button>
      <button type="button" class="g-btn g-btn-ghost" @click="periodo('ano')">
        Ano atual
      </button>
      <button
        v-if="config.periodoOpcional"
        type="button"
        class="g-btn g-btn-ghost"
        @click="periodo('limpar')"
      >
        Todos os períodos
      </button>
    </div>

    <div class="g-filtros" style="margin-top: 14px; align-items: flex-start">
      <SelecaoMultipla
        v-if="usa('clientes')"
        v-model="filtros.clientes"
        rotulo="Clientes"
        placeholder="Todos os clientes"
        :opcoes="opcClientes"
        style="min-width: 240px; flex: 1 1 240px"
      />
      <SelecaoMultipla
        v-if="usa('colaboradores')"
        v-model="filtros.profissionais"
        rotulo="Colaboradores"
        placeholder="Todos os colaboradores"
        :opcoes="opcColaboradores"
        style="min-width: 240px; flex: 1 1 240px"
      />
      <SelecaoMultipla
        v-if="usa('procedimentos')"
        v-model="filtros.servicos"
        rotulo="Procedimentos"
        placeholder="Todos os procedimentos"
        :opcoes="opcServicos"
        style="min-width: 240px; flex: 1 1 240px"
      />
      <SelecaoMultipla
        v-if="usa('produtos')"
        v-model="filtros.produtos"
        rotulo="Produtos"
        placeholder="Todos os produtos"
        :opcoes="opcProdutos"
        style="min-width: 240px; flex: 1 1 240px"
      />
      <SelecaoMultipla
        v-if="usa('formas')"
        v-model="filtros.formas"
        rotulo="Formas de pagamento"
        placeholder="Todas as formas"
        :opcoes="opcFormas"
        style="min-width: 220px; flex: 1 1 220px"
      />
      <SelecaoMultipla
        v-if="usa('categoriasFin')"
        v-model="filtros.categorias"
        rotulo="Categorias"
        placeholder="Todas as categorias"
        :opcoes="opcCategoriasFin"
        style="min-width: 220px; flex: 1 1 220px"
      />
      <SelecaoMultipla
        v-if="usa('categoriasProduto')"
        v-model="filtros.categorias"
        rotulo="Categorias de produto"
        placeholder="Todas as categorias"
        :opcoes="opcCategoriasProduto"
        style="min-width: 220px; flex: 1 1 220px"
      />
      <SelecaoMultipla
        v-if="usa('origens')"
        v-model="filtros.origens"
        rotulo="Origem"
        placeholder="Todas as origens"
        :opcoes="opcOrigens"
        style="min-width: 200px; flex: 1 1 200px"
      />
      <SelecaoMultipla
        v-if="usa('statusDespesa')"
        v-model="filtros.status"
        rotulo="Situação"
        placeholder="Todas"
        :opcoes="opcStatusDespesa"
        style="min-width: 200px; flex: 1 1 200px"
      />
      <SelecaoMultipla
        v-if="usa('statusMov')"
        v-model="filtros.status"
        rotulo="Tipo de movimentação"
        placeholder="Todas"
        :opcoes="opcStatusMov"
        style="min-width: 220px; flex: 1 1 220px"
      />
      <label v-if="usa('situacao')" class="g-campo" style="min-width: 200px">
        <span>Vencimento</span>
        <select v-model="filtros.situacao">
          <option value="">Todas as pendências</option>
          <option value="atrasadas">Somente em atraso</option>
        </select>
      </label>
    </div>

    <div class="g-filtros" style="margin-top: 14px">
      <button
        type="button"
        class="g-btn g-btn-primario"
        :disabled="carregando"
        @click="gerar"
      >
        <i v-if="carregando" class="pi pi-spin pi-spinner"></i> Gerar relatório
      </button>
      <button
        type="button"
        class="g-btn g-btn-ghost"
        :disabled="carregando"
        @click="limpar"
      >
        Limpar filtros
      </button>
      <span style="flex: 1"></span>
      <template v-if="resultado">
        <button
          v-for="f in FORMATOS"
          :key="f.id"
          type="button"
          class="g-btn g-btn-ghost"
          :disabled="!!exportando"
          @click="exportar(f.id)"
        >
          <i v-if="exportando === f.id" class="pi pi-spin pi-spinner"></i> {{ f.rotulo }}
        </button>
      </template>
    </div>
    <p v-if="erro" class="g-erro" role="alert" style="margin-top: 12px">{{ erro }}</p>
  </section>

  <section v-if="resultado" class="g-card">
    <div
      style="
        display: flex;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        margin-bottom: 14px;
      "
    >
      <div>
        <h3 style="margin: 0">{{ resultado.titulo }}</h3>
        <span class="g-sub"
          >Período: {{ resultado.periodo
          }}<template v-if="resultado.filtros"> · {{ resultado.filtros }}</template></span
        >
      </div>
      <span class="g-sub">Gerado em {{ resultado.gerado_em }}</span>
    </div>
    <div class="g-rel-resumo">
      <div
        v-for="r in resultado.resumo"
        :key="r.rotulo"
        :class="[
          'g-stat',
          r.tom === 'positivo'
            ? 'destaque-ok'
            : r.tom === 'negativo'
            ? 'destaque-ruim'
            : '',
        ]"
      >
        <strong>{{ r.valor }}</strong
        ><span>{{ r.rotulo }}</span>
      </div>
    </div>
    <p v-if="!resultado.secoes.length" class="g-texto-apoio" style="margin-top: 16px">
      Nenhum registro encontrado com estes filtros.
    </p>
    <div v-for="s in resultado.secoes" :key="s.titulo" class="g-rel-secao">
      <h3>{{ s.titulo }}</h3>
      <div class="g-tabela-wrap">
        <table class="g-tabela">
          <thead>
            <tr>
              <th
                v-for="c in s.colunas"
                :key="c.nome"
                :class="{ num: c.alinhamento === 'r' }"
              >
                {{ c.nome }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(linha, i) in s.linhas" :key="i">
              <td
                v-for="(celula, j) in linha"
                :key="j"
                :class="{ num: s.colunas[j].alinhamento === 'r' }"
              >
                {{ celula }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="s.nota" class="g-rel-nota">{{ s.nota }}</p>
    </div>
  </section>
</template>

<script setup>
import { computed, reactive, ref, watch } from "vue";
import api from "@/services/api";
import SelecaoMultipla from "@/components/gestao/SelecaoMultipla.vue";
import { estoqueApi, financeiroApi, relatorioApi } from "@/services/gestao";
import {
  ORIGENS_COBRANCA,
  STATUS_DESPESA,
  TIPOS_MOVIMENTACAO,
  baixarArquivo,
  hojeIso,
  mensagemErro,
  mensagemErroBlob,
  obterLista,
  primeiroDiaMesIso,
  somarDiasIso,
} from "@/utils/gestao";

const props = defineProps({
  permitidos: { type: Array, default: () => [] },
});

const emit = defineEmits(["aviso"]);

const FORMATOS = [
  { id: "pdf", rotulo: "PDF" },
  { id: "png", rotulo: "Imagem" },
  { id: "csv", rotulo: "Planilha CSV" },
  { id: "txt", rotulo: "Texto" },
];

const CONFIG = {
  receitas: { filtros: ["clientes", "formas", "origens"] },
  pendencias: { filtros: ["clientes", "origens", "situacao"], periodoOpcional: true },
  clientes: { filtros: ["clientes", "origens"] },
  atendimentos: { filtros: ["clientes", "colaboradores", "procedimentos"] },
  colaboradores: { filtros: ["colaboradores", "clientes", "procedimentos"] },
  produtos: { filtros: ["produtos", "clientes", "colaboradores"] },
  estoque: { filtros: ["produtos", "categoriasProduto", "statusMov"] },
  consumo: { filtros: ["produtos", "clientes", "colaboradores", "procedimentos"] },
  despesas: { filtros: ["categoriasFin", "statusDespesa", "formas"] },
  lucro: { filtros: ["formas", "categoriasFin"] },
};

const hoje = hojeIso();
const tipos = ref([]);
const tipo = ref("");
const carregando = ref(false);
const exportando = ref("");
const erro = ref("");
const resultado = ref(null);
const filtros = reactive({
  de: primeiroDiaMesIso(),
  ate: hoje,
  clientes: [],
  profissionais: [],
  servicos: [],
  produtos: [],
  formas: [],
  categorias: [],
  status: [],
  origens: [],
  situacao: "",
});
const dados = reactive({
  clientes: [],
  colaboradores: [],
  servicos: [],
  produtos: [],
  formas: [],
  categoriasFin: [],
  categoriasProduto: [],
});
const carregados = new Set();

const tiposVisiveis = computed(() =>
  tipos.value.filter((t) => !props.permitidos.length || props.permitidos.includes(t.tipo))
);
const config = computed(() => CONFIG[tipo.value] || { filtros: [] });
const usa = (nome) => config.value.filtros.includes(nome);

const opcClientes = computed(() =>
  dados.clientes.map((c) => ({
    id: c.id,
    rotulo: c.usuario_nome || c.nome_completo || c.nome,
  }))
);
const opcColaboradores = computed(() =>
  dados.colaboradores.map((c) => ({
    id: c.id,
    rotulo: c.usuario_nome || c.nome_completo,
  }))
);
const opcServicos = computed(() =>
  dados.servicos.map((s) => ({ id: s.id, rotulo: s.nome }))
);
const opcProdutos = computed(() =>
  dados.produtos.map((p) => ({ id: p.id, rotulo: p.nome }))
);
const opcFormas = computed(() => dados.formas.map((f) => ({ id: f.id, rotulo: f.nome })));
const opcCategoriasFin = computed(() =>
  dados.categoriasFin
    .filter((c) =>
      tipo.value === "despesas" || tipo.value === "lucro" ? c.tipo === "DESPESA" : true
    )
    .map((c) => ({ id: c.id, rotulo: c.nome }))
);
const opcCategoriasProduto = computed(() =>
  dados.categoriasProduto.map((c) => ({ id: c.id, rotulo: c.nome }))
);
const opcOrigens = Object.entries(ORIGENS_COBRANCA).map(([id, rotulo]) => ({
  id,
  rotulo,
}));
const opcStatusDespesa = Object.entries(STATUS_DESPESA).map(([id, rotulo]) => ({
  id,
  rotulo,
}));
const opcStatusMov = TIPOS_MOVIMENTACAO.map((t) => ({ id: t.value, rotulo: t.label }));

const CARREGADORES = {
  clientes: async () =>
    (dados.clientes = obterLista(
      (await api.get("/api/clientes/", { cache: false })).data
    )),
  colaboradores: async () =>
    (dados.colaboradores = obterLista(
      (await api.get("/api/colaboradores/", { cache: false })).data
    )),
  procedimentos: async () =>
    (dados.servicos = obterLista(
      (await api.get("/api/servicos/", { cache: false })).data
    )),
  produtos: async () =>
    (dados.produtos = obterLista(await estoqueApi.produtos({ tamanho: 100 }))),
  formas: async () => (dados.formas = obterLista(await financeiroApi.formas({}))),
  categoriasFin: async () =>
    (dados.categoriasFin = obterLista(await financeiroApi.categorias({}))),
  categoriasProduto: async () =>
    (dados.categoriasProduto = obterLista(await estoqueApi.categorias({}))),
};

const carregarApoio = async () => {
  for (const nome of config.value.filtros) {
    if (carregados.has(nome) || !CARREGADORES[nome]) continue;
    try {
      await CARREGADORES[nome]();
      carregados.add(nome);
    } catch (error) {
      erro.value = mensagemErro(error, "Não foi possível carregar as opções de filtro.");
    }
  }
};

const iniciar = async () => {
  try {
    tipos.value = obterLista(await relatorioApi.tipos());
    if (!tipo.value || !tiposVisiveis.value.some((t) => t.tipo === tipo.value))
      tipo.value = tiposVisiveis.value[0]?.tipo || "";
  } catch (error) {
    erro.value = mensagemErro(error, "Não foi possível carregar os relatórios.");
  }
};

const limparFiltros = () => {
  Object.assign(filtros, {
    clientes: [],
    profissionais: [],
    servicos: [],
    produtos: [],
    formas: [],
    categorias: [],
    status: [],
    origens: [],
    situacao: "",
  });
};

watch(tipo, () => {
  resultado.value = null;
  erro.value = "";
  limparFiltros();
  if (config.value.periodoOpcional) Object.assign(filtros, { de: "", ate: "" });
  else if (!filtros.de || !filtros.ate)
    Object.assign(filtros, { de: primeiroDiaMesIso(), ate: hoje });
  carregarApoio();
});

watch(() => props.permitidos, iniciar);

const periodo = (modo) => {
  if (modo === "mes") Object.assign(filtros, { de: primeiroDiaMesIso(), ate: hoje });
  else if (modo === "ano")
    Object.assign(filtros, { de: `${hoje.slice(0, 4)}-01-01`, ate: hoje });
  else if (modo === "limpar") Object.assign(filtros, { de: "", ate: "" });
  else Object.assign(filtros, { de: somarDiasIso(hoje, -modo), ate: hoje });
};

const limpar = () => {
  limparFiltros();
  periodo(config.value.periodoOpcional ? "limpar" : "mes");
  resultado.value = null;
  erro.value = "";
};

const parametros = () => ({
  de: filtros.de,
  ate: filtros.ate,
  clientes: filtros.clientes,
  profissionais: filtros.profissionais,
  servicos: filtros.servicos,
  produtos: filtros.produtos,
  formas: filtros.formas,
  categorias: filtros.categorias,
  status: filtros.status,
  origens: filtros.origens,
  situacao: filtros.situacao,
});

const validar = () => {
  if (!config.value.periodoOpcional && (!filtros.de || !filtros.ate))
    return "Informe o período do relatório.";
  if (filtros.de && filtros.ate && filtros.de > filtros.ate)
    return "A data inicial não pode ser maior que a final.";
  if (
    filtros.de &&
    filtros.ate &&
    (new Date(filtros.ate) - new Date(filtros.de)) / 86400000 > 731
  )
    return "O período do relatório pode ter no máximo 24 meses.";
  return "";
};

const gerar = async () => {
  if (carregando.value) return;
  erro.value = validar();
  if (erro.value) return;
  carregando.value = true;
  try {
    resultado.value = await relatorioApi.ver(tipo.value, parametros());
  } catch (error) {
    resultado.value = null;
    erro.value = mensagemErro(error, "Não foi possível gerar o relatório.");
  } finally {
    carregando.value = false;
  }
};

const exportar = async (formato) => {
  if (exportando.value) return;
  erro.value = validar();
  if (erro.value) return;
  exportando.value = formato;
  try {
    const { blob, nome } = await relatorioApi.exportar(tipo.value, parametros(), formato);
    baixarArquivo(blob, nome);
    emit("aviso", "Relatório exportado.");
  } catch (error) {
    erro.value = await mensagemErroBlob(error, "Não foi possível exportar o relatório.");
  } finally {
    exportando.value = "";
  }
};

iniciar();
</script>
