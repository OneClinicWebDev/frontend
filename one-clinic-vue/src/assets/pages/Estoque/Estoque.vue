<template>
  <div class="g-page">
    <main class="g-content">
      <section class="g-painel">
        <nav class="g-tabs" aria-label="Seções do estoque">
          <button
            v-for="t in abas"
            :key="t.id"
            type="button"
            :class="['g-tab', { ativa: aba === t.id }]"
            @click="aba = t.id"
          >
            {{ t.rotulo }}
          </button>
        </nav>
        <div class="g-painel-acoes">
          <button
            v-if="aba === 'produtos'"
            type="button"
            class="g-btn g-btn-primario"
            @click="abrirProduto(null)"
          >
            Novo produto
          </button>
          <button
            v-if="aba === 'vendas'"
            type="button"
            class="g-btn g-btn-primario"
            @click="vendaAberta = true"
          >
            Nova venda
          </button>
          <button
            v-if="aba === 'kits' && ehAdmin"
            type="button"
            class="g-btn g-btn-primario"
            @click="abrirKit(null)"
          >
            Novo kit
          </button>
        </div>
      </section>

      <PainelAlertas
        ref="painel"
        :prefixos="['ESTOQUE', 'LOTE', 'BAIXA']"
        @carregado="aoCarregarAlertas"
      />

      <div class="g-grid-stats">
        <div :class="['g-stat', contagem.ESTOQUE_BAIXO ? 'destaque-atencao' : '']">
          <strong>{{ contagem.ESTOQUE_BAIXO || 0 }}</strong
          ><span>Produtos com estoque baixo</span>
        </div>
        <div :class="['g-stat', contagem.LOTE_A_VENCER ? 'destaque-atencao' : '']">
          <strong>{{ contagem.LOTE_A_VENCER || 0 }}</strong
          ><span>Lotes vencendo em 30 dias</span>
        </div>
        <div :class="['g-stat', contagem.LOTE_VENCIDO ? 'destaque-ruim' : '']">
          <strong>{{ contagem.LOTE_VENCIDO || 0 }}</strong
          ><span>Lotes vencidos com saldo</span>
        </div>
        <div :class="['g-stat', contagem.BAIXA_PENDENTE ? 'destaque-ruim' : '']">
          <strong>{{ contagem.BAIXA_PENDENTE || 0 }}</strong
          ><span>Baixas pendentes</span>
        </div>
      </div>

      <RelatoriosPanel
        v-if="aba === 'relatorios'"
        :permitidos="['estoque', 'consumo', 'produtos']"
        @aviso="avisar"
      />

      <section v-if="aba === 'produtos'" class="g-card">
        <div class="g-filtros">
          <label class="g-campo g-busca">
            <span>Buscar</span>
            <input
              v-model="fProd.busca"
              type="text"
              maxlength="100"
              placeholder="Nome ou código"
            />
          </label>
          <label class="g-campo">
            <span>Finalidade</span>
            <select v-model="fProd.tipo">
              <option value="">Todas</option>
              <option v-for="t in TIPOS_PRODUTO" :key="t.value" :value="t.value">
                {{ t.label }}
              </option>
            </select>
          </label>
          <label class="g-campo">
            <span>Situação</span>
            <select v-model="fProd.situacao">
              <option value="">Todas</option>
              <option value="baixo">Estoque baixo</option>
              <option value="zerado">Zerados</option>
              <option value="vencendo">Vencendo em 30 dias</option>
              <option value="vencido">Com lote vencido</option>
            </select>
          </label>
          <label class="g-campo">
            <span>Cadastro</span>
            <select v-model="fProd.ativo">
              <option value="true">Ativos</option>
              <option value="false">Inativos</option>
            </select>
          </label>
        </div>
        <div class="g-tabela-wrap" style="margin-top: 14px">
          <table v-if="produtos.length" class="g-tabela">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Finalidade</th>
                <th class="num">Saldo</th>
                <th v-if="ehAdmin" class="num">Custo médio</th>
                <th class="num">Preço</th>
                <th>Validade</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in produtos" :key="p.id">
                <td>
                  {{ p.nome }}
                  <span class="g-sub"
                    >{{ p.categoria_nome || "Sem categoria"
                    }}{{ p.codigo ? ` · ${p.codigo}` : "" }}</span
                  >
                </td>
                <td>{{ rotuloTipoProduto(p.tipo) }}</td>
                <td class="num">
                  {{ formatarQuantidade(p.saldo) }} {{ p.unidade }}
                  <span v-if="p.estoque_baixo" class="g-badge atencao">Baixo</span>
                </td>
                <td v-if="ehAdmin" class="num">{{ formatarMoeda(p.custo_medio) }}</td>
                <td class="num">
                  {{ p.preco_venda ? formatarMoeda(p.preco_venda) : "—" }}
                </td>
                <td>
                  <span
                    v-if="p.proximo_vencimento"
                    :class="['g-badge', classeValidade(p.proximo_vencimento)]"
                    >{{ formatarDataIso(p.proximo_vencimento) }}</span
                  >
                  <span v-else>—</span>
                </td>
                <td>
                  <div class="acoes">
                    <button
                      v-if="p.ativo"
                      type="button"
                      class="g-btn g-btn-mini g-btn-primario"
                      @click="abrirMovimento('entrada', p)"
                    >
                      Entrada
                    </button>
                    <button
                      v-if="p.ativo"
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="abrirMovimento('perda', p)"
                    >
                      Perda
                    </button>
                    <button
                      v-if="p.ativo && ehAdmin"
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="abrirMovimento('ajuste', p)"
                    >
                      Ajuste
                    </button>
                    <button
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="verHistorico(p)"
                    >
                      Histórico
                    </button>
                    <button
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="abrirProduto(p)"
                    >
                      Editar
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="!carregando" class="g-vazio">
            <p>Nenhum produto encontrado.</p>
          </div>
          <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
        </div>
        <Paginacao
          :pagina="fProd.pagina"
          :total="totalProdutos"
          @mudar="(n) => (fProd.pagina = n)"
        />
      </section>

      <section v-if="aba === 'movimentacoes'" class="g-card">
        <div class="g-filtros">
          <label class="g-campo g-busca">
            <span>Produto</span>
            <input
              v-model="fMov.busca"
              type="text"
              maxlength="100"
              placeholder="Nome do produto"
            />
          </label>
          <label class="g-campo">
            <span>Tipo</span>
            <select v-model="fMov.tipo">
              <option value="">Todos</option>
              <option v-for="t in TIPOS_MOVIMENTACAO" :key="t.value" :value="t.value">
                {{ t.label }}
              </option>
            </select>
          </label>
          <label class="g-campo"
            ><span>De</span><input v-model="fMov.de" type="date"
          /></label>
          <label class="g-campo"
            ><span>Até</span><input v-model="fMov.ate" type="date"
          /></label>
          <button
            v-if="fMov.produto"
            type="button"
            class="g-btn g-btn-ghost"
            @click="fMov.produto = ''"
          >
            Todos os produtos
          </button>
        </div>
        <div class="g-tabela-wrap" style="margin-top: 14px">
          <table v-if="movimentacoes.length" class="g-tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>Produto</th>
                <th>Tipo</th>
                <th class="num">Quantidade</th>
                <th class="num">Saldo após</th>
                <th>Lote</th>
                <th>Motivo</th>
                <th>Quem</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="m in movimentacoes" :key="m.id">
                <td>{{ formatarDataHora(m.created_at) }}</td>
                <td>{{ m.produto_nome }}</td>
                <td>{{ rotuloMovimentacao(m.tipo) }}</td>
                <td :class="['num', Number(m.quantidade) < 0 ? 'neg' : '']">
                  {{ Number(m.quantidade) > 0 ? "+" : ""
                  }}{{ formatarQuantidade(m.quantidade) }}
                </td>
                <td class="num">{{ formatarQuantidade(m.saldo_apos) }}</td>
                <td>
                  {{ m.lote_numero || "—"
                  }}<span v-if="m.lote_validade" class="g-sub"
                    >val. {{ formatarDataIso(m.lote_validade) }}</span
                  >
                </td>
                <td>{{ m.motivo || "—" }}</td>
                <td>{{ m.usuario_nome }}</td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="!carregando" class="g-vazio">
            <p>Nenhuma movimentação no filtro.</p>
          </div>
          <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
        </div>
        <Paginacao
          :pagina="fMov.pagina"
          :total="totalMov"
          @mudar="(n) => (fMov.pagina = n)"
        />
      </section>

      <section v-if="aba === 'kits' && ehAdmin" class="g-card">
        <div class="g-tabela-wrap">
          <table v-if="kits.length" class="g-tabela">
            <thead>
              <tr>
                <th>Aplica-se a</th>
                <th>Quando desconta</th>
                <th>Itens</th>
                <th>Situação</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="k in kits" :key="k.id">
                <td>
                  {{ k.servico_nome || k.modelo_pacote_nome }}
                  <span class="g-sub">{{
                    k.servico ? "Procedimento" : "Modelo de pacote"
                  }}</span>
                </td>
                <td>{{ rotuloMomento(k.momento_baixa) }}</td>
                <td>
                  {{
                    k.itens
                      .map(
                        (i) =>
                          `${formatarQuantidade(i.quantidade)} ${i.unidade} ${
                            i.produto_nome
                          }${i.opcional ? " (opc.)" : ""}`
                      )
                      .join(", ")
                  }}
                </td>
                <td>
                  <span :class="['g-badge', k.ativo ? 'ok' : '']">{{
                    k.ativo ? "Ativo" : "Inativo"
                  }}</span>
                </td>
                <td>
                  <div class="acoes">
                    <button
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="abrirKit(k)"
                    >
                      Editar
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="!carregando" class="g-vazio">
            <p>
              Nenhum kit criado. Kits descontam insumos automaticamente nos atendimentos.
            </p>
          </div>
          <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
        </div>
        <Paginacao
          :pagina="fKit.pagina"
          :total="totalKits"
          @mudar="(n) => (fKit.pagina = n)"
        />
      </section>

      <section v-if="aba === 'consumos'" class="g-card">
        <div class="g-filtros">
          <label class="g-campo">
            <span>Situação</span>
            <select v-model="fCons.status">
              <option value="">Todas</option>
              <option
                v-for="(rotulo, valor) in STATUS_CONSUMO"
                :key="valor"
                :value="valor"
              >
                {{ rotulo }}
              </option>
            </select>
          </label>
        </div>
        <div class="g-tabela-wrap" style="margin-top: 14px">
          <table v-if="consumos.length" class="g-tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>Atendimento</th>
                <th>Cliente</th>
                <th>Situação</th>
                <th class="num">Custo</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in consumos" :key="c.id">
                <td>{{ formatarDataHora(c.created_at) }}</td>
                <td>{{ c.servico_nome || "Pacote / avulso" }}</td>
                <td>{{ c.cliente_nome || "—" }}</td>
                <td>
                  <span :class="['g-badge', classeConsumo(c.status)]">{{
                    STATUS_CONSUMO[c.status]
                  }}</span>
                </td>
                <td class="num">{{ formatarMoeda(c.custo_total) }}</td>
                <td>
                  <div class="acoes">
                    <button
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="abrirConsumo(c)"
                    >
                      Detalhes
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="!carregando" class="g-vazio">
            <p>Nenhum consumo registrado neste filtro.</p>
          </div>
          <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
        </div>
        <Paginacao
          :pagina="fCons.pagina"
          :total="totalConsumos"
          @mudar="(n) => (fCons.pagina = n)"
        />
      </section>

      <section v-if="aba === 'vendas'" class="g-card">
        <div class="g-filtros">
          <label class="g-campo"
            ><span>De</span><input v-model="fVen.de" type="date"
          /></label>
          <label class="g-campo"
            ><span>Até</span><input v-model="fVen.ate" type="date"
          /></label>
          <label class="g-campo">
            <span>Situação</span>
            <select v-model="fVen.cancelada">
              <option value="">Todas</option>
              <option value="false">Válidas</option>
              <option value="true">Canceladas</option>
            </select>
          </label>
        </div>
        <div class="g-tabela-wrap" style="margin-top: 14px">
          <table v-if="vendas.length" class="g-tabela">
            <thead>
              <tr>
                <th>Data</th>
                <th>Cliente</th>
                <th>Itens</th>
                <th class="num">Total</th>
                <th>Pagamento</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="v in vendas" :key="v.id">
                <td>{{ formatarDataHora(v.created_at) }}</td>
                <td>{{ v.cliente_nome || "Sem cliente" }}</td>
                <td>
                  {{
                    v.itens
                      .map(
                        (i) => `${formatarQuantidade(i.quantidade)}× ${i.produto_nome}`
                      )
                      .join(", ")
                  }}
                </td>
                <td class="num">{{ formatarMoeda(v.total) }}</td>
                <td>
                  <span v-if="v.cancelada" class="g-badge ruim">Cancelada</span>
                  <span
                    v-else
                    :class="['g-badge', v.cobranca_status === 'PAGA' ? 'ok' : 'atencao']"
                    >{{ STATUS_COBRANCA[v.cobranca_status] || "—" }}</span
                  >
                </td>
                <td>
                  <div class="acoes">
                    <button
                      v-if="ehAdmin && !v.cancelada"
                      type="button"
                      class="g-btn g-btn-mini g-btn-ghost"
                      @click="vendaParaCancelar = v"
                    >
                      Cancelar venda
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="!carregando" class="g-vazio">
            <p>Nenhuma venda no filtro.</p>
          </div>
          <div v-else class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
        </div>
        <Paginacao
          :pagina="fVen.pagina"
          :total="totalVendas"
          @mudar="(n) => (fVen.pagina = n)"
        />
      </section>
    </main>

    <ProdutoModal
      :aberto="produtoAberto"
      :produto="produtoSelecionado"
      @fechar="produtoAberto = false"
      @salvo="aoSalvarProduto"
    />
    <MovimentoModal
      :aberto="movimentoAberto"
      :modo="movimentoModo"
      :produto="produtoSelecionado"
      @fechar="movimentoAberto = false"
      @salvo="aoSalvarMovimento"
    />
    <KitModal
      :aberto="kitAberto"
      :kit="kitSelecionado"
      @fechar="kitAberto = false"
      @salvo="aoSalvarKit"
    />
    <ConsumoModal
      :aberto="consumoAberto"
      :consumo="consumoSelecionado"
      :pode-ajustar="ehAdmin"
      :pode-regularizar="true"
      @fechar="consumoAberto = false"
      @salvo="aoSalvarConsumo"
    />
    <VendaModal
      :aberto="vendaAberta"
      :eh-admin="ehAdmin"
      @fechar="vendaAberta = false"
      @salvo="aoSalvarVenda"
    />
    <MotivoModal
      :aberto="!!vendaParaCancelar"
      titulo="Cancelar venda"
      texto="O estoque será devolvido e os pagamentos recebidos serão estornados. Esta ação fica registrada na auditoria."
      rotulo-botao="Cancelar venda"
      :enviando="cancelando"
      :erro-externo="erroCancelamento"
      @fechar="vendaParaCancelar = null"
      @confirmar="cancelarVenda"
    />
    <AvisoToast :aviso="aviso" />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch, onMounted } from "vue";
import "@/assets/styles/gestao.css";
import { useAuthStore } from "@/store/auth";
import { useAviso } from "@/composables/useAviso";
import { estoqueApi } from "@/services/gestao";
import { formatarDataHora } from "@/utils/datas";
import {
  STATUS_COBRANCA,
  STATUS_CONSUMO,
  TIPOS_MOVIMENTACAO,
  TIPOS_PRODUTO,
  formatarDataIso,
  formatarMoeda,
  formatarQuantidade,
  hojeIso,
  mensagemErro,
  obterLista,
  rotuloMomento,
  rotuloMovimentacao,
  rotuloTipoProduto,
  somarDiasIso,
} from "@/utils/gestao";
import AvisoToast from "@/components/gestao/AvisoToast.vue";
import MotivoModal from "@/components/gestao/MotivoModal.vue";
import Paginacao from "@/components/gestao/Paginacao.vue";
import PainelAlertas from "@/components/gestao/PainelAlertas.vue";
import RelatoriosPanel from "@/components/gestao/RelatoriosPanel.vue";
import ProdutoModal from "./components/ProdutoModal.vue";
import MovimentoModal from "./components/MovimentoModal.vue";
import KitModal from "./components/KitModal.vue";
import ConsumoModal from "./components/ConsumoModal.vue";
import VendaModal from "./components/VendaModal.vue";

const auth = useAuthStore();
const ehAdmin = computed(() => auth.isAdmin);
const { aviso, avisar } = useAviso();

const aba = ref("produtos");
const abas = computed(() => {
  const base = [
    { id: "produtos", rotulo: "Produtos" },
    { id: "movimentacoes", rotulo: "Movimentações" },
  ];
  if (ehAdmin.value) base.push({ id: "kits", rotulo: "Kits de consumo" });
  base.push({ id: "consumos", rotulo: "Consumo nos atendimentos" });
  base.push({ id: "vendas", rotulo: "Vendas" });
  if (ehAdmin.value) base.push({ id: "relatorios", rotulo: "Relatórios" });
  return base;
});

const painel = ref(null);
const contagem = ref({});
const carregando = ref(false);

const produtos = ref([]);
const totalProdutos = ref(0);
const movimentacoes = ref([]);
const totalMov = ref(0);
const kits = ref([]);
const totalKits = ref(0);
const consumos = ref([]);
const totalConsumos = ref(0);
const vendas = ref([]);
const totalVendas = ref(0);

const fProd = reactive({ busca: "", tipo: "", situacao: "", ativo: "true", pagina: 1 });
const fMov = reactive({ busca: "", produto: "", tipo: "", de: "", ate: "", pagina: 1 });
const fKit = reactive({ pagina: 1 });
const fCons = reactive({ status: "", pagina: 1 });
const fVen = reactive({ de: "", ate: "", cancelada: "", pagina: 1 });

const produtoAberto = ref(false);
const movimentoAberto = ref(false);
const movimentoModo = ref("entrada");
const produtoSelecionado = ref(null);
const kitAberto = ref(false);
const kitSelecionado = ref(null);
const consumoAberto = ref(false);
const consumoSelecionado = ref(null);
const vendaAberta = ref(false);
const vendaParaCancelar = ref(null);
const cancelando = ref(false);
const erroCancelamento = ref("");

let temporizador = null;
let sequencia = 0;

const aoCarregarAlertas = (lista) => {
  const mapa = {};
  lista.forEach((a) => {
    mapa[a.codigo] = a.quantidade;
  });
  contagem.value = mapa;
};

const classeValidade = (data) => {
  const hoje = hojeIso();
  if (data < hoje) return "ruim";
  if (data <= somarDiasIso(hoje, 30)) return "atencao";
  return "";
};

const classeConsumo = (status) =>
  ({ APLICADO: "ok", PENDENTE: "ruim", DEVOLVIDO: "" }[status] || "");

const carregar = async () => {
  const minha = ++sequencia;
  carregando.value = true;
  try {
    if (aba.value === "produtos") {
      const d = await estoqueApi.produtos({
        busca: fProd.busca.trim().slice(0, 100),
        tipo: fProd.tipo,
        situacao: fProd.situacao,
        ativo: fProd.ativo,
        page: fProd.pagina,
      });
      if (minha !== sequencia) return;
      produtos.value = obterLista(d);
      totalProdutos.value = d.count || 0;
    } else if (aba.value === "movimentacoes") {
      const d = await estoqueApi.movimentacoes({
        busca: fMov.busca.trim().slice(0, 100),
        produto: fMov.produto,
        tipo: fMov.tipo,
        de: fMov.de,
        ate: fMov.ate,
        page: fMov.pagina,
      });
      if (minha !== sequencia) return;
      movimentacoes.value = obterLista(d);
      totalMov.value = d.count || 0;
    } else if (aba.value === "kits") {
      const d = await estoqueApi.kits({ page: fKit.pagina });
      if (minha !== sequencia) return;
      kits.value = obterLista(d);
      totalKits.value = d.count || 0;
    } else if (aba.value === "consumos") {
      const d = await estoqueApi.consumos({ status: fCons.status, page: fCons.pagina });
      if (minha !== sequencia) return;
      consumos.value = obterLista(d);
      totalConsumos.value = d.count || 0;
    } else if (aba.value === "vendas") {
      const d = await estoqueApi.vendas({
        de: fVen.de,
        ate: fVen.ate,
        cancelada: fVen.cancelada,
        page: fVen.pagina,
      });
      if (minha !== sequencia) return;
      vendas.value = obterLista(d);
      totalVendas.value = d.count || 0;
    }
  } catch (error) {
    if (minha === sequencia)
      avisar(mensagemErro(error, "Não foi possível carregar os dados."), "error");
  } finally {
    if (minha === sequencia) carregando.value = false;
  }
};

const recarregarTudo = async () => {
  await carregar();
  painel.value?.recarregar();
};

watch(aba, carregar);

watch(
  () => [fProd.tipo, fProd.situacao, fProd.ativo],
  () => {
    fProd.pagina = 1;
    carregar();
  }
);
watch(() => fProd.pagina, carregar);
watch(
  () => fProd.busca,
  () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      fProd.pagina = 1;
      carregar();
    }, 350);
  }
);
watch(
  () => [fMov.tipo, fMov.de, fMov.ate, fMov.produto],
  () => {
    fMov.pagina = 1;
    carregar();
  }
);
watch(() => fMov.pagina, carregar);
watch(
  () => fMov.busca,
  () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => {
      fMov.pagina = 1;
      carregar();
    }, 350);
  }
);
watch(() => fKit.pagina, carregar);
watch(
  () => fCons.status,
  () => {
    fCons.pagina = 1;
    carregar();
  }
);
watch(() => fCons.pagina, carregar);
watch(
  () => [fVen.de, fVen.ate, fVen.cancelada],
  () => {
    fVen.pagina = 1;
    carregar();
  }
);
watch(() => fVen.pagina, carregar);

const abrirProduto = (produto) => {
  produtoSelecionado.value = produto;
  produtoAberto.value = true;
};

const abrirMovimento = (modo, produto) => {
  movimentoModo.value = modo;
  produtoSelecionado.value = produto;
  movimentoAberto.value = true;
};

const verHistorico = (produto) => {
  fMov.produto = produto.id;
  fMov.busca = "";
  aba.value = "movimentacoes";
};

const abrirKit = (kit) => {
  kitSelecionado.value = kit;
  kitAberto.value = true;
};

const abrirConsumo = (consumo) => {
  consumoSelecionado.value = consumo;
  consumoAberto.value = true;
};

const aoSalvarProduto = (_produto, mensagem) => {
  produtoAberto.value = false;
  avisar(mensagem);
  recarregarTudo();
};

const aoSalvarMovimento = (mensagem) => {
  movimentoAberto.value = false;
  avisar(mensagem);
  recarregarTudo();
};

const aoSalvarKit = (mensagem) => {
  kitAberto.value = false;
  avisar(mensagem);
  recarregarTudo();
};

const aoSalvarConsumo = (mensagem) => {
  consumoAberto.value = false;
  avisar(mensagem);
  recarregarTudo();
};

const aoSalvarVenda = (mensagem) => {
  vendaAberta.value = false;
  avisar(mensagem);
  recarregarTudo();
};

const cancelarVenda = async (motivo) => {
  if (cancelando.value || !vendaParaCancelar.value) return;
  cancelando.value = true;
  erroCancelamento.value = "";
  try {
    await estoqueApi.cancelarVenda(vendaParaCancelar.value.id, { motivo });
    vendaParaCancelar.value = null;
    avisar("Venda cancelada e estoque devolvido.");
    recarregarTudo();
  } catch (error) {
    erroCancelamento.value = mensagemErro(error);
  } finally {
    cancelando.value = false;
  }
};

onMounted(carregar);
onBeforeUnmount(() => clearTimeout(temporizador));
</script>

<style scoped>
.neg {
  color: #b91c1c;
}
</style>
