<template>
  <Transition name="fade">
    <div class="modal-overlay" v-if="isOpen" @click.self="fechar">
      <Transition name="scale">
        <div class="modal-container" v-if="isOpen">
          <header class="modal-header">
            <div class="header-titles">
              <h3>{{ tituloModal }}</h3>
              <p class="subtitle" v-if="isDetalhes">{{ form.nome }}</p>
            </div>
            <button class="btn-close" @click="fechar">
              <i class="pi pi-times"></i>
            </button>
          </header>
          <div class="modal-tabs" v-if="isDetalhes">
            <button
              :class="['tab-btn', { active: activeTab === 'cadastro' }]"
              @click="activeTab = 'cadastro'"
            >
              <i class="pi pi-user"></i> Cadastro
            </button>
            <button
              :class="['tab-btn', { active: activeTab === 'historico' }]"
              @click="activeTab = 'historico'"
            >
              <i class="pi pi-calendar"></i> Histórico
            </button>
            <button
              :class="['tab-btn', { active: activeTab === 'pacotes' }]"
              @click="activeTab = 'pacotes'"
            >
              <i class="pi pi-box"></i> Pacotes
            </button>
          </div>
          <form
            ref="formRef"
            @submit.prevent="salvar"
            novalidate
            :class="['modal-form', { 'was-validated': foiValidado }]"
          >
            <div class="form-content">
              <Transition name="fade-slide" mode="out-in">
                <div v-if="activeTab === 'cadastro'" class="tab-pane" key="cadastro">
                  <div v-if="rascunhoSalvoEm && !isDetalhes" class="aviso aviso-rascunho">
                    <i class="pi pi-history"></i>
                    <span>
                      Recuperamos um rascunho não enviado, salvo em
                      {{ formatarDataHora(new Date(rascunhoSalvoEm).toISOString()) }}.
                    </span>
                    <button type="button" class="aviso-acao" @click="descartarRascunho">
                      Descartar rascunho
                    </button>
                  </div>
                  <div
                    v-if="pendenciasCadastro.length && mode !== 'criar'"
                    class="aviso aviso-pendencia"
                  >
                    <i class="pi pi-exclamation-triangle"></i>
                    <span>
                      Cadastro incompleto. Falta preencher:
                      {{ pendenciasCadastro.join(", ") }}.
                    </span>
                  </div>
                  <div class="secao-form">Dados pessoais</div>
                  <div class="form-row">
                    <div class="form-group flex-1">
                      <label
                        >Nome Completo <span class="required-asterisk">*</span></label
                      >
                      <input
                        type="text"
                        v-model="form.nome"
                        data-campo="nome"
                        required
                        maxlength="150"
                        :disabled="isDetalhes || (mode === 'editar' && !podeEditarIdentidade)"
                        placeholder="Ex: João da Silva"
                      />
                      <span class="error-feedback">{{
                        errosCampo.nome || "Preencha nome e sobrenome (mínimo 3 letras)."
                      }}</span>
                    </div>
                    <div class="form-group flex-1">
                      <label>CPF <span class="required-asterisk">*</span></label>
                      <input
                        type="text"
                        :value="form.cpf"
                        @input="processarCpf"
                        data-campo="cpf"
                        :required="mode === 'criar'"
                        :pattern="mode === 'editar' ? '.{0,14}' : '.{14,14}'"
                        maxlength="14"
                        :disabled="isDetalhes || (mode === 'editar' && !podeEditarCpf)"
                        :placeholder="
                          mode === 'editar' && podeEditarCpf
                            ? `Atual: ${clienteEdicao?.usuario_cpf || ''} (digite para corrigir)`
                            : '000.000.000-00'
                        "
                      />
                      <span class="error-feedback">{{
                        errosCampo.cpf || "O CPF deve conter os 11 números."
                      }}</span>
                    </div>
                  </div>
                  <div class="form-row mt-3">
                    <div class="form-group flex-1">
                      <label
                        >Data de nascimento
                        <span v-if="exigirCompleto" class="required-asterisk"
                          >*</span
                        ></label
                      >
                      <input
                        type="date"
                        v-model="form.data_nascimento"
                        data-campo="data_nascimento"
                        :required="exigirCompleto"
                        min="1900-01-02"
                        :max="dataMaximaNascimento"
                        :disabled="isDetalhes || (mode === 'editar' && !podeEditarIdentidade)"
                      />
                      <span class="error-feedback">{{
                        errosCampo.data_nascimento ||
                        "Informe uma data de nascimento válida."
                      }}</span>
                      <span
                        v-if="mode !== 'editar'"
                        class="dica-campo"
                        >Idade mínima: {{ IDADE_MINIMA_CLIENTE }} anos.</span
                      >
                      <span
                        v-if="mode === 'editar'"
                        style="
                          display: block;
                          margin-top: 4px;
                          font-size: 12px;
                          opacity: 0.7;
                        "
                        >{{
                          podeEditarIdentidade
                            ? "Esta pessoa ainda não tem senha própria: você pode corrigir nome e nascimento" +
                              (podeEditarCpf ? " e o CPF." : ". O CPF só o administrador corrige.")
                            : clienteEdicao?.identidade_motivo ||
                              "Nome, CPF e nascimento só são alterados pela própria pessoa, no perfil."
                        }}</span
                      >
                    </div>
                    <div class="form-group flex-1">
                      <label>Telefone <span class="required-asterisk">*</span></label>
                      <input
                        type="text"
                        :value="form.telefone"
                        @input="processarTelefone"
                        data-campo="telefone"
                        required
                        pattern=".{14,15}"
                        maxlength="15"
                        :disabled="isDetalhes"
                        placeholder="(00) 00000-0000"
                      />
                      <span class="error-feedback">{{
                        errosCampo.telefone ||
                        "O telefone deve conter o DDD e número válido."
                      }}</span>
                    </div>
                  </div>
                  <div class="form-row mt-3">
                    <div class="form-group flex-1">
                      <label>E-mail</label>
                      <input
                        type="email"
                        v-model="form.email"
                        maxlength="254"
                        :disabled="isDetalhes"
                        placeholder="nome@exemplo.com"
                      />
                      <span class="error-feedback">Informe um e-mail válido.</span>
                    </div>
                  </div>
                  <div class="secao-form">Endereço</div>
                  <div class="form-row">
                    <div class="form-group flex-1">
                      <label
                        >CEP
                        <span v-if="exigirCompleto" class="required-asterisk"
                          >*</span
                        ></label
                      >
                      <input
                        type="text"
                        :value="form.cep"
                        @input="processarCep"
                        :required="exigirCompleto"
                        pattern=".{9,9}"
                        maxlength="9"
                        :disabled="isDetalhes"
                        placeholder="00000-000"
                      />
                      <span class="error-feedback"
                        >O CEP deve conter os 8 números corretos.</span
                      >
                      <span v-if="buscandoCep" class="dica-campo"
                        >Buscando endereço...</span
                      >
                      <span v-else-if="avisoCep" class="dica-campo dica-alerta">{{
                        avisoCep
                      }}</span>
                    </div>
                    <div class="form-group flex-2">
                      <label
                        >Logradouro
                        <span v-if="exigirCompleto" class="required-asterisk"
                          >*</span
                        ></label
                      >
                      <input
                        type="text"
                        v-model="form.logradouro"
                        :required="exigirCompleto"
                        maxlength="200"
                        :disabled="isDetalhes"
                        placeholder="Rua, avenida..."
                      />
                      <span class="error-feedback">Informe o logradouro.</span>
                    </div>
                  </div>
                  <div class="form-row mt-3">
                    <div class="form-group flex-1">
                      <label
                        >Número
                        <span v-if="exigirCompleto" class="required-asterisk"
                          >*</span
                        ></label
                      >
                      <input
                        type="text"
                        v-model="form.numero"
                        :required="exigirCompleto"
                        maxlength="20"
                        :disabled="isDetalhes"
                        placeholder="Ex: 120 ou S/N"
                      />
                      <span class="error-feedback">Informe o número (ou S/N).</span>
                    </div>
                    <div class="form-group flex-1">
                      <label>Complemento</label>
                      <input
                        type="text"
                        v-model="form.complemento"
                        maxlength="100"
                        :disabled="isDetalhes"
                        placeholder="Apto, bloco, sala..."
                      />
                    </div>
                  </div>
                  <div class="form-row mt-3">
                    <div class="form-group flex-1">
                      <label
                        >Bairro
                        <span v-if="exigirCompleto" class="required-asterisk"
                          >*</span
                        ></label
                      >
                      <input
                        type="text"
                        v-model="form.bairro"
                        :required="exigirCompleto"
                        maxlength="100"
                        :disabled="isDetalhes"
                        placeholder="Bairro"
                      />
                      <span class="error-feedback">Informe o bairro.</span>
                    </div>
                    <div class="form-group flex-1">
                      <label
                        >Cidade
                        <span v-if="exigirCompleto" class="required-asterisk"
                          >*</span
                        ></label
                      >
                      <input
                        type="text"
                        v-model="form.cidade"
                        :required="exigirCompleto"
                        maxlength="100"
                        :disabled="isDetalhes"
                        placeholder="Cidade"
                      />
                      <span class="error-feedback">Informe a cidade.</span>
                    </div>
                    <div class="form-group flex-uf">
                      <label
                        >UF
                        <span v-if="exigirCompleto" class="required-asterisk"
                          >*</span
                        ></label
                      >
                      <select
                        v-model="form.uf"
                        :required="exigirCompleto"
                        :disabled="isDetalhes"
                      >
                        <option value="">UF</option>
                        <option v-for="sigla in ufs" :key="sigla" :value="sigla">
                          {{ sigla }}
                        </option>
                      </select>
                      <span class="error-feedback">Selecione a UF.</span>
                    </div>
                  </div>
                  <div class="secao-form">Situação</div>
                  <div class="form-row">
                    <div class="form-group flex-1">
                      <label
                        >Status do Cadastro
                        <span class="required-asterisk">*</span></label
                      >
                      <div class="status-toggle" :class="{ disabled: isDetalhes }">
                        <label
                          :class="[
                            'toggle-option',
                            { active: form.status_cadastro === 'ATIVO' },
                          ]"
                        >
                          <input
                            type="radio"
                            v-model="form.status_cadastro"
                            value="ATIVO"
                            :disabled="isDetalhes"
                          />
                          ATIVO
                        </label>
                        <label
                          :class="[
                            'toggle-option',
                            { active: form.status_cadastro === 'INATIVO' },
                          ]"
                        >
                          <input
                            type="radio"
                            v-model="form.status_cadastro"
                            value="INATIVO"
                            :disabled="isDetalhes"
                          />
                          INATIVO
                        </label>
                        <div
                          class="toggle-slider"
                          :class="form.status_cadastro.toLowerCase()"
                        ></div>
                      </div>
                    </div>
                  </div>
                  <div class="datas-registro mt-3" v-if="isDetalhes">
                    <div class="data-item">
                      <span class="data-label"
                        ><i class="pi pi-calendar-plus"></i> Criado em</span
                      >
                      <span class="data-valor">{{
                        formatarDataHora(clienteEdicao?.created_at)
                      }}</span>
                    </div>
                    <div class="data-item">
                      <span class="data-label"
                        ><i class="pi pi-history"></i> Atualizado em</span
                      >
                      <span class="data-valor">{{
                        formatarDataHora(clienteEdicao?.updated_at)
                      }}</span>
                    </div>
                  </div>
                </div>
                <div
                  v-else-if="activeTab === 'historico'"
                  class="tab-pane mock-section"
                  key="historico"
                >
                  <div v-if="carregandoExtras" class="estado-vazio">
                    Carregando histórico...
                  </div>
                  <template v-else-if="historico">
                    <div class="resumo-grid">
                      <div class="resumo-item">
                        <strong>{{ historico.resumo.procedimentos_realizados }}</strong
                        ><span>Procedimentos</span>
                      </div>
                      <div class="resumo-item">
                        <strong>{{ historico.resumo.atendimentos }}</strong
                        ><span>Atendimentos</span>
                      </div>
                      <div class="resumo-item">
                        <strong>{{ historico.resumo.sessoes_utilizadas }}</strong
                        ><span>Sessões usadas</span>
                      </div>
                      <div class="resumo-item">
                        <strong>{{ historico.resumo.faltas }}</strong
                        ><span>Faltas</span>
                      </div>
                      <div class="resumo-item">
                        <strong>{{ historico.resumo.cancelamentos }}</strong
                        ><span>Cancelamentos</span>
                      </div>
                    </div>
                    <div class="secao-titulo">Procedimentos realizados</div>
                    <div v-if="historico.procedimentos.length === 0" class="estado-vazio">
                      Nenhum procedimento realizado.
                    </div>
                    <div v-else class="mock-list scroller">
                      <div
                        class="mock-item"
                        v-for="proc in historico.procedimentos"
                        :key="'p' + proc.id"
                      >
                        <div class="mock-icon"><i class="pi pi-check-circle"></i></div>
                        <div class="mock-info">
                          <h4>{{ proc.servico_nome }}</h4>
                          <p>
                            {{ formatarDataHora(proc.realizado_em) }} ·
                            {{ proc.profissional_nome
                            }}<template v-if="proc.pacote_nome">
                              · {{ proc.pacote_nome }}</template
                            >
                          </p>
                          <p v-if="proc.status === 'ESTORNADO'">
                            Estornado: {{ proc.motivo_estorno }}
                          </p>
                        </div>
                        <span
                          class="mock-badge"
                          :class="
                            proc.status === 'ESTORNADO'
                              ? 'badge-cancelado'
                              : 'badge-concluido'
                          "
                          >{{ proc.status }}</span
                        >
                      </div>
                    </div>
                    <div class="secao-titulo">Atendimentos</div>
                    <div v-if="historico.atendimentos.length === 0" class="estado-vazio">
                      Nenhum agendamento encontrado para este cliente.
                    </div>
                    <div v-else class="mock-list scroller">
                      <div
                        class="mock-item"
                        v-for="ag in historico.atendimentos"
                        :key="'a' + ag.id"
                      >
                        <div class="mock-icon"><i class="pi pi-calendar-clock"></i></div>
                        <div class="mock-info">
                          <h4>{{ ag.servico_nome }}</h4>
                          <p>
                            {{ formatarDataHora(ag.data_hora_inicio) }} ·
                            {{ ag.profissional_nome
                            }}<template v-if="ag.pacote_nome">
                              · {{ ag.pacote_nome }}</template
                            >
                          </p>
                          <p v-if="ag.motivo_cancelamento">
                            Motivo: {{ ag.motivo_cancelamento }}
                          </p>
                        </div>
                        <span class="mock-badge" :class="classeAtendimento(ag)">{{
                          rotuloAtendimento(ag)
                        }}</span>
                      </div>
                    </div>
                    <div class="secao-titulo">Movimentações de sessões</div>
                    <div
                      v-if="historico.movimentos_sessao.length === 0"
                      class="estado-vazio"
                    >
                      Nenhuma movimentação de sessão.
                    </div>
                    <div v-else class="mock-list scroller">
                      <div
                        class="mock-item"
                        v-for="mov in historico.movimentos_sessao"
                        :key="'m' + mov.id"
                      >
                        <div class="mock-icon"><i class="pi pi-history"></i></div>
                        <div class="mock-info">
                          <h4>
                            {{ mov.pacote_nome }} · {{ mov.estado_anterior || "—" }} →
                            {{ mov.estado_novo }}
                          </h4>
                          <p>
                            {{ formatarDataHora(mov.data_alteracao) }} ·
                            {{ mov.responsavel }} · {{ mov.motivo }}
                          </p>
                          <p v-if="mov.justificativa">{{ mov.justificativa }}</p>
                        </div>
                      </div>
                    </div>
                  </template>
                </div>
                <div
                  v-else-if="activeTab === 'pacotes'"
                  class="tab-pane mock-section"
                  key="pacotes"
                >
                  <div v-if="carregandoExtras" class="estado-vazio">
                    Carregando pacotes...
                  </div>
                  <div
                    v-else-if="!historico || historico.pacotes.length === 0"
                    class="estado-vazio"
                  >
                    Nenhum pacote adquirido por este cliente.
                  </div>
                  <div v-else class="mock-list scroller">
                    <div
                      class="pacote-bloco"
                      v-for="pacote in historico.pacotes"
                      :key="pacote.id"
                    >
                      <div class="mock-item clicavel" @click="alternarPacote(pacote.id)">
                        <div class="mock-icon"><i class="pi pi-box"></i></div>
                        <div class="mock-info">
                          <h4>{{ pacote.nome }} · {{ pacote.servico_nome }}</h4>
                          <p>
                            Disponíveis {{ pacote.disponiveis }} · Agendadas
                            {{ pacote.agendadas }} · Utilizadas {{ pacote.utilizadas }} ·
                            Perdidas {{ pacote.perdidas }} · Canceladas
                            {{ pacote.canceladas }} (total
                            {{ pacote.quantidade_sessoes }})
                          </p>
                        </div>
                        <span
                          class="mock-badge"
                          :class="
                            pacote.status === 'CANCELADO'
                              ? 'badge-cancelado'
                              : pacote.status === 'CONCLUIDO'
                              ? 'badge-concluido'
                              : 'badge-ativo'
                          "
                          >{{ pacote.status }}</span
                        >
                        <i
                          :class="[
                            'pi',
                            pacoteAberto === pacote.id
                              ? 'pi-chevron-up'
                              : 'pi-chevron-down',
                            'seta-pacote',
                          ]"
                        ></i>
                      </div>
                      <div v-if="pacoteAberto === pacote.id" class="sessoes-lista">
                        <div v-if="carregandoSessoes" class="estado-vazio">
                          Carregando sessões...
                        </div>
                        <template v-else-if="sessoesPacote[pacote.id]">
                          <div
                            class="sessao-item"
                            v-for="sessao in sessoesPacote[pacote.id].sessoes"
                            :key="sessao.id"
                          >
                            <div class="sessao-topo">
                              <strong>Sessão {{ sessao.numero }}</strong>
                              <span
                                class="mock-badge"
                                :class="classeSessao(sessao.status)"
                                >{{ sessao.status }}</span
                              >
                            </div>
                            <p v-if="sessao.agendamento_inicio">
                              Atendimento:
                              {{ formatarDataHora(sessao.agendamento_inicio) }} ·
                              {{ sessao.profissional_nome }}
                            </p>
                            <ul class="sessao-historico">
                              <li v-for="mov in sessao.historico" :key="mov.id">
                                {{ formatarDataHora(mov.data_alteracao) }} ·
                                {{ mov.estado_anterior || "—" }} → {{ mov.estado_novo }} ·
                                {{ mov.responsavel }} · {{ mov.motivo
                                }}<template v-if="mov.justificativa">
                                  ({{ mov.justificativa }})</template
                                >
                              </li>
                            </ul>
                          </div>
                        </template>
                      </div>
                    </div>
                  </div>
                </div>
              </Transition>
            </div>
            <footer class="modal-footer">
              <button type="button" class="btn-cancelar" @click="fechar">
                {{ isDetalhes ? "Fechar" : "Cancelar" }}
              </button>
              <button type="submit" class="btn-salvar" v-if="!isDetalhes">
                Confirmar
              </button>
            </footer>
          </form>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount } from "vue";
import { obterHistoricoCliente, listarSessoesPacote } from "@/services/agendamentos";
import { formatarDataHora } from "@/utils/datas";
import {
  IDADE_MINIMA_CLIENTE,
  dataMinimaParaIdade,
  erroCpf,
  erroDataNascimento,
  erroNomePessoa,
  erroTelefone,
} from "@/utils/validacoes";
import {
  chaveRascunhoCliente,
  criarGravadorDeRascunho,
  gravarRascunho,
  lerRascunho,
  removerRascunho,
} from "@/composables/useRascunho";

const props = defineProps({
  isOpen: Boolean,
  mode: String,
  clienteEdicao: Object,
});

const emit = defineEmits(["close", "save", "notify"]);

const ufs = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
];

const dataMaximaNascimento = dataMinimaParaIdade(IDADE_MINIMA_CLIENTE);
const errosCampo = ref({ nome: "", cpf: "", data_nascimento: "", telefone: "" });

const definirValidade = (campo, mensagem) => {
  errosCampo.value[campo] = mensagem;
  const el = formRef.value?.querySelector(`[data-campo="${campo}"]`);
  if (el) el.setCustomValidity(mensagem);
};

const podeEditarIdentidade = computed(
  () => props.mode === "editar" && Boolean(props.clienteEdicao?.identidade_editavel)
);
const podeEditarCpf = computed(
  () => props.mode === "editar" && Boolean(props.clienteEdicao?.cpf_editavel)
);

const validarCamposPadrao = () => {
  const novo = props.mode !== "editar";
  const nomeMudou =
    podeEditarIdentidade.value &&
    form.value.nome !== (props.clienteEdicao?.usuario_nome || "");
  const nascMudou =
    podeEditarIdentidade.value &&
    form.value.data_nascimento &&
    form.value.data_nascimento !== (props.clienteEdicao?.data_nascimento || "");
  definirValidade("nome", novo || nomeMudou ? erroNomePessoa(form.value.nome) : "");
  definirValidade(
    "cpf",
    novo || (podeEditarCpf.value && form.value.cpf) ? erroCpf(form.value.cpf) : ""
  );
  definirValidade(
    "data_nascimento",
    (novo && (form.value.data_nascimento || exigirCompleto.value)) || nascMudou
      ? erroDataNascimento(form.value.data_nascimento, IDADE_MINIMA_CLIENTE)
      : ""
  );
  definirValidade("telefone", erroTelefone(form.value.telefone));
};

const activeTab = ref("cadastro");
const formRef = ref(null);
const foiValidado = ref(false);
const historico = ref(null);
const pacoteAberto = ref(null);
const sessoesPacote = ref({});
const carregandoSessoes = ref(false);
const carregandoExtras = ref(false);
const baseSnapshot = ref("");
const rascunhoSalvoEm = ref(null);
const buscandoCep = ref(false);
const avisoCep = ref("");

let ultimoCepBuscado = "";
let camposAutoPreenchidos = new Set();

const gravador = criarGravadorDeRascunho();

const formVazio = () => ({
  id: null,
  nome: "",
  cpf: "",
  data_nascimento: "",
  telefone: "",
  email: "",
  cep: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  uf: "",
  status_cadastro: "ATIVO",
});

const form = ref(formVazio());

const tituloModal = computed(() => {
  if (props.mode === "detalhes") return "Perfil do Cliente";
  if (props.mode === "editar") return "Editar Cliente";
  return "Novo Cliente";
});

const isDetalhes = computed(() => props.mode === "detalhes");
const exigirCompleto = computed(() => props.mode === "criar");
const pendenciasCadastro = computed(() => props.clienteEdicao?.pendencias || []);
const alterado = computed(() => JSON.stringify(form.value) !== baseSnapshot.value);

const chaveAtual = () =>
  chaveRascunhoCliente(props.mode === "criar" ? null : props.clienteEdicao?.id);

const carregarExtras = async () => {
  if (!props.clienteEdicao?.id) return;

  carregandoExtras.value = true;

  try {
    historico.value = await obterHistoricoCliente(props.clienteEdicao.id);
  } catch (error) {
    emit("notify", { message: "Erro ao buscar histórico do cliente.", type: "error" });
  } finally {
    carregandoExtras.value = false;
  }
};

const classeSessao = (status) => {
  if (status === "UTILIZADA") return "badge-concluido";
  if (status === "PERDIDA" || status === "CANCELADA") return "badge-cancelado";
  return "badge-ativo";
};

const alternarPacote = async (id) => {
  if (pacoteAberto.value === id) {
    pacoteAberto.value = null;
    return;
  }

  pacoteAberto.value = id;
  carregandoSessoes.value = true;

  try {
    sessoesPacote.value = {
      ...sessoesPacote.value,
      [id]: await listarSessoesPacote(id),
    };
  } catch (error) {
    emit("notify", { message: "Erro ao buscar as sessões do pacote.", type: "error" });
  } finally {
    carregandoSessoes.value = false;
  }
};

const rotuloAtendimento = (ag) => {
  if (ag.resultado === "FALTA") return "FALTA";
  return ag.status;
};

const classeAtendimento = (ag) => {
  if (ag.resultado === "FALTA" || ag.status === "CANCELADO") return "badge-cancelado";
  if (ag.status === "CONCLUIDO") return "badge-concluido";
  return "badge-ativo";
};

const aplicarMascaraCpf = (v) => {
  if (!v) return "";
  v = v.replace(/\D/g, "");
  if (v.length <= 11) {
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d)/, "$1.$2");
    v = v.replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }
  return v;
};

const aplicarMascaraTelefone = (v) => {
  if (!v) return "";
  v = v.replace(/\D/g, "");
  if (v.length <= 11) {
    v = v.replace(/^(\d{2})(\d)/g, "($1) $2");
    v = v.replace(/(\d)(\d{4})$/, "$1-$2");
  }
  return v;
};

const aplicarMascaraCep = (v) => {
  if (!v) return "";
  v = v.replace(/\D/g, "");
  if (v.length <= 8) {
    v = v.replace(/^(\d{5})(\d)/, "$1-$2");
  }
  return v;
};

const processarCpf = (event) => {
  const num = event.target.value.replace(/\D/g, "").slice(0, 11);
  form.value.cpf = aplicarMascaraCpf(num);
  event.target.value = form.value.cpf;
};

const processarTelefone = (event) => {
  const num = event.target.value.replace(/\D/g, "").slice(0, 11);
  form.value.telefone = aplicarMascaraTelefone(num);
  event.target.value = form.value.telefone;
};

const preencherSeVazioOuAutomatico = (campo, valor) => {
  if (!valor) return;

  if (!form.value[campo] || camposAutoPreenchidos.has(campo)) {
    form.value[campo] = valor;
    camposAutoPreenchidos.add(campo);
  }
};

const buscarCep = async () => {
  const cep = form.value.cep.replace(/\D/g, "");

  if (cep.length !== 8 || cep === ultimoCepBuscado || isDetalhes.value) return;

  ultimoCepBuscado = cep;
  buscandoCep.value = true;
  avisoCep.value = "";

  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), 6000);

  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
      signal: controlador.signal,
    });

    if (!resposta.ok) throw new Error("falha");

    const dados = await resposta.json();

    if (form.value.cep.replace(/\D/g, "") !== cep) return;

    if (dados.erro) {
      avisoCep.value = "CEP não encontrado. Preencha o endereço manualmente.";
      return;
    }

    preencherSeVazioOuAutomatico("logradouro", dados.logradouro);
    preencherSeVazioOuAutomatico("bairro", dados.bairro);
    preencherSeVazioOuAutomatico("cidade", dados.localidade);
    preencherSeVazioOuAutomatico("uf", dados.uf);
  } catch (error) {
    ultimoCepBuscado = "";
    avisoCep.value =
      "Não foi possível buscar o CEP agora. Preencha o endereço manualmente.";
  } finally {
    clearTimeout(limite);
    buscandoCep.value = false;
  }
};

const processarCep = (event) => {
  const num = event.target.value.replace(/\D/g, "").slice(0, 8);
  form.value.cep = aplicarMascaraCep(num);
  event.target.value = form.value.cep;
  avisoCep.value = "";

  if (num.length === 8) {
    buscarCep();
  }
};

const formDoCliente = (cliente) => ({
  id: cliente.id,
  nome: cliente.usuario_nome || "",
  cpf: cliente.cpf_editavel ? "" : cliente.usuario_cpf || "",
  data_nascimento: cliente.data_nascimento || "",
  telefone: aplicarMascaraTelefone(cliente.telefone || ""),
  email: cliente.email || "",
  cep: aplicarMascaraCep(cliente.cep || ""),
  logradouro: cliente.logradouro || "",
  numero: cliente.numero_endereco || "",
  complemento: cliente.complemento || "",
  bairro: cliente.bairro || "",
  cidade: cliente.cidade || "",
  uf: cliente.uf || "",
  status_cadastro: cliente.status_cadastro || "ATIVO",
});

const prepararFormulario = () => {
  const base =
    props.clienteEdicao && props.mode !== "criar"
      ? formDoCliente(props.clienteEdicao)
      : formVazio();

  baseSnapshot.value = JSON.stringify(base);
  form.value = { ...base };
  rascunhoSalvoEm.value = null;
  avisoCep.value = "";
  camposAutoPreenchidos = new Set();
  ultimoCepBuscado = base.cep.replace(/\D/g, "");

  if (props.mode === "detalhes") return;

  const rascunho = lerRascunho(chaveAtual());

  if (!rascunho) return;

  const restaurado = { ...base, ...rascunho.dados, id: base.id };

  if (props.mode !== "criar") {
    restaurado.cpf = base.cpf;
    restaurado.nome = base.nome;
    restaurado.data_nascimento = base.data_nascimento;
  }

  if (JSON.stringify(restaurado) === baseSnapshot.value) {
    removerRascunho(chaveAtual());
    return;
  }

  form.value = restaurado;
  rascunhoSalvoEm.value = rascunho.salvoEm;
  ultimoCepBuscado = restaurado.cep.replace(/\D/g, "");
};

const descartarRascunho = () => {
  gravador.cancelar();
  removerRascunho(chaveAtual());
  prepararFormulario();
  foiValidado.value = false;
};

watch(
  () => props.isOpen,
  (aberto) => {
    if (aberto) {
      activeTab.value = "cadastro";
      historico.value = null;
      pacoteAberto.value = null;
      sessoesPacote.value = {};
      foiValidado.value = false;
      prepararFormulario();
    }
  }
);

watch(
  form,
  (valor) => {
    if (!props.isOpen || isDetalhes.value) return;

    if (JSON.stringify(valor) === baseSnapshot.value) {
      gravador.cancelar();
      return;
    }

    gravador.agendar(chaveAtual(), valor);
  },
  { deep: true }
);

watch(activeTab, (newTab) => {
  if (
    (newTab === "historico" || newTab === "pacotes") &&
    isDetalhes.value &&
    !historico.value
  ) {
    carregarExtras();
  }
});

const salvarAoSair = () => {
  if (props.isOpen && !isDetalhes.value && alterado.value) {
    gravarRascunho(chaveAtual(), form.value);
  }
};

const aoMudarVisibilidade = () => {
  if (document.visibilityState === "hidden") salvarAoSair();
};

onMounted(() => {
  window.addEventListener("pagehide", salvarAoSair);
  document.addEventListener("visibilitychange", aoMudarVisibilidade);
});

onBeforeUnmount(() => {
  window.removeEventListener("pagehide", salvarAoSair);
  document.removeEventListener("visibilitychange", aoMudarVisibilidade);
});

const fechar = () => {
  if (props.isOpen && !isDetalhes.value && alterado.value) {
    gravador.imediato(chaveAtual(), form.value);
  }

  emit("close");
};

watch(
  form,
  () => {
    if (foiValidado.value) validarCamposPadrao();
  },
  { deep: true }
);

const salvar = () => {
  if (isDetalhes.value) return;

  validarCamposPadrao();

  if (formRef.value && !formRef.value.checkValidity()) {
    foiValidado.value = true;

    emit("notify", {
      message: "Por favor, corrija os campos em vermelho para prosseguir.",
      type: "error",
    });

    const firstInvalid = formRef.value.querySelector(":invalid");
    if (firstInvalid) firstInvalid.focus();

    return;
  }

  const identidade = {};

  if (podeEditarIdentidade.value) {
    if (form.value.nome !== (props.clienteEdicao?.usuario_nome || "")) {
      identidade.nome_completo = form.value.nome.replace(/\s+/g, " ").trim();
    }

    if (
      form.value.data_nascimento &&
      form.value.data_nascimento !== (props.clienteEdicao?.data_nascimento || "")
    ) {
      identidade.data_nascimento = form.value.data_nascimento;
    }
  }

  if (podeEditarCpf.value && form.value.cpf) {
    identidade.cpf = form.value.cpf.replace(/\D/g, "");
  }

  gravador.imediato(chaveAtual(), form.value);
  emit("save", { ...form.value, identidade });
};
</script>

<style scoped>
@import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap");
.modal-overlay {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  height: 100dvh;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(6px);
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 16px;
  box-sizing: border-box;
  z-index: 2000;
  font-family: "Inter", sans-serif;
}
.modal-container {
  background: #fff;
  border-radius: 20px;
  width: 100%;
  max-width: 680px;
  max-height: 90vh;
  max-height: 90dvh;
  box-shadow: 0 25px 50px -12px rgba(15, 23, 42, 0.25);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.modal-header {
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding: 20px 24px;
  background: linear-gradient(135deg, #0f172a, #1e293b);
  color: #fff;
}
.header-titles {
  min-width: 0;
  flex: 1;
}
.header-titles h3 {
  margin: 0;
  font-size: 17px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: #94a3b8;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.btn-close {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.08);
  border: none;
  color: #fff;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  opacity: 0.8;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  font-size: 14px;
}
.btn-close:hover {
  opacity: 1;
  background: rgba(255, 255, 255, 0.18);
  transform: scale(1.05);
}
.modal-tabs {
  flex-shrink: 0;
  display: flex;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  padding: 0 24px;
  overflow-x: auto;
  scrollbar-width: none;
  -ms-overflow-style: none;
}
.modal-tabs::-webkit-scrollbar {
  display: none;
}
.tab-btn {
  flex-shrink: 0;
  white-space: nowrap;
  background: none;
  border: none;
  padding: 14px 18px;
  font-size: 13px;
  font-weight: 500;
  color: #64748b;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: inherit;
}
.tab-btn:hover {
  color: #0f172a;
}
.tab-btn.active {
  color: var(--cor-primaria, #1ca4a7);
  border-bottom-color: var(--cor-primaria, #1ca4a7);
  font-weight: 600;
}
.modal-form {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  margin: 0;
}
.form-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 24px;
  overscroll-behavior: contain;
}
.form-content::-webkit-scrollbar {
  width: 6px;
}
.form-content::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 10px;
}
.form-content::-webkit-scrollbar-track {
  background: transparent;
}
.tab-pane {
  width: 100%;
  min-width: 0;
}
.mt-3 {
  margin-top: 16px;
}
.form-row {
  display: flex;
  gap: 16px;
}
.flex-1 {
  flex: 1;
  min-width: 0;
}
.flex-2 {
  flex: 2;
  min-width: 0;
}
.flex-uf {
  flex: 0 0 96px;
  min-width: 0;
}
.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
  position: relative;
}
.form-group label {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  transition: color 0.25s;
}
.required-asterisk {
  color: #ef4444;
}
.form-group input,
.form-group select {
  width: 100%;
  box-sizing: border-box;
  height: 46px;
  padding: 0 14px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  outline: none;
  font-size: 14px;
  color: #0f172a;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  background: #f8fafc;
  font-family: inherit;
}
.form-group input:hover:not(:disabled),
.form-group select:hover:not(:disabled) {
  border-color: #94a3b8;
}
.form-group input:hover:not(:disabled):not(:focus),
.form-group select:hover:not(:disabled):not(:focus) {
  background: #fff;
}
.form-group input:focus,
.form-group select:focus {
  border-color: var(--cor-primaria, #1ca4a7);
  background: #fff;
  box-shadow: 0 0 0 4px rgba(28, 164, 167, 0.12);
}
.form-group input:disabled,
.form-group select:disabled {
  background: #f1f5f9;
  color: #94a3b8;
  cursor: not-allowed;
  border-color: #e2e8f0;
}
.secao-form {
  font-size: 11px;
  font-weight: 600;
  color: #0f766e;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin: 22px 0 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e2e8f0;
}
.secao-form:first-child {
  margin-top: 0;
}
.aviso {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 12.5px;
  line-height: 1.4;
  margin-bottom: 16px;
}
.aviso i {
  font-size: 15px;
}
.aviso-rascunho {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  color: #1e40af;
}
.aviso-pendencia {
  background: #fffbeb;
  border: 1px solid #fde68a;
  color: #92400e;
}
.aviso-acao {
  margin-left: auto;
  background: #ffffff;
  border: 1px solid #bfdbfe;
  color: #1e40af;
  border-radius: 8px;
  padding: 5px 10px;
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
}
.aviso-acao:hover {
  background: #dbeafe;
}
.dica-campo {
  font-size: 11px;
  color: #64748b;
}
.dica-alerta {
  color: #b45309;
}
.status-toggle {
  position: relative;
  display: flex;
  background: #f1f5f9;
  border-radius: 12px;
  height: 46px;
  padding: 4px;
  box-sizing: border-box;
  overflow: hidden;
}
.status-toggle.disabled {
  opacity: 0.7;
  cursor: not-allowed;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}
.toggle-option {
  flex: 1;
  text-align: center;
  z-index: 2;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.25s;
}
.status-toggle.disabled .toggle-option {
  cursor: not-allowed;
}
.toggle-option input {
  display: none;
}
.toggle-option.active {
  color: #fff;
}
.toggle-slider {
  position: absolute;
  top: 4px;
  bottom: 4px;
  width: calc(50% - 4px);
  border-radius: 9px;
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.4s ease;
  z-index: 1;
}
.toggle-slider.ativo {
  transform: translateX(0);
  background: var(--cor-primaria, #1ca4a7);
}
.toggle-slider.inativo {
  transform: translateX(100%);
  background: #64748b;
}
.datas-registro {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  padding: 14px 16px;
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 14px;
  margin-top: 4px;
}
.data-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
  min-width: 160px;
}
.data-label {
  font-size: 10px;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  display: flex;
  align-items: center;
  gap: 6px;
}
.data-valor {
  font-size: 13px;
  font-weight: 500;
  color: #334155;
}
.error-feedback {
  font-size: 11px;
  color: #ef4444;
  margin-top: 2px;
  opacity: 0;
  height: 0;
  overflow: hidden;
  transition: opacity 0.25s ease, height 0.25s ease;
}
.was-validated input:invalid,
.was-validated select:invalid {
  border-color: #ef4444;
  background: #fef2f2;
  animation: shake 0.4s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
}
.was-validated input:invalid:focus,
.was-validated select:invalid:focus {
  box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.12);
}
.was-validated .form-group:has(:invalid) label {
  color: #dc2626;
}
.was-validated input:invalid ~ .error-feedback,
.was-validated select:invalid ~ .error-feedback {
  opacity: 1;
  height: 16px;
}
@keyframes shake {
  10%,
  90% {
    transform: translate3d(-1px, 0, 0);
  }
  20%,
  80% {
    transform: translate3d(2px, 0, 0);
  }
  30%,
  50%,
  70% {
    transform: translate3d(-3px, 0, 0);
  }
  40%,
  60% {
    transform: translate3d(3px, 0, 0);
  }
}
.mock-section {
  padding: 2px 0;
}
.scroller {
  max-height: 290px;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 6px;
  overscroll-behavior: contain;
}
.scroller::-webkit-scrollbar {
  width: 6px;
}
.scroller::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 10px;
}
.scroller::-webkit-scrollbar-track {
  background: transparent;
}
.mock-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.mock-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #f8fafc;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  min-width: 0;
}
.mock-item:hover {
  border-color: rgba(28, 164, 167, 0.4);
  background: #fff;
  box-shadow: 0 8px 16px -4px rgba(28, 164, 167, 0.1);
}
.mock-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: #f0fdfa;
  color: #0f766e;
  border: 1px solid #ccfbf1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
}
.mock-info {
  flex: 1;
  min-width: 0;
}
.mock-info h4 {
  margin: 0 0 4px;
  color: #0f172a;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  word-break: break-word;
  overflow-wrap: anywhere;
}
.mock-info p {
  margin: 0;
  color: #64748b;
  font-size: 12px;
  line-height: 1.45;
  word-break: break-word;
  overflow-wrap: anywhere;
}
.mock-info p + p {
  margin-top: 3px;
}
.mock-badge {
  flex-shrink: 0;
  white-space: nowrap;
  font-size: 10px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.badge-ativo {
  background: #f0fdfa;
  color: #0f766e;
  border: 1px solid #99f6e4;
}
.badge-concluido {
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
}
.badge-cancelado {
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
}
.estado-vazio {
  text-align: center;
  padding: 20px;
  color: #64748b;
  font-size: 13px;
  background: #f8fafc;
  border: 1px dashed #e2e8f0;
  border-radius: 12px;
}
.resumo-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  margin-bottom: 16px;
}
.resumo-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 3px;
  padding: 10px 6px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #f8fafc;
  min-width: 0;
}
.resumo-item strong {
  font-size: 18px;
  font-weight: 600;
  color: #0f172a;
  line-height: 1.2;
}
.resumo-item span {
  font-size: 11px;
  font-weight: 500;
  color: #64748b;
  line-height: 1.2;
}
.secao-titulo {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin: 18px 0 10px;
}
.secao-titulo:first-of-type {
  margin-top: 4px;
}
.pacote-bloco {
  display: flex;
  flex-direction: column;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  background: #f8fafc;
  overflow: hidden;
  flex-shrink: 0;
}
.pacote-bloco > .mock-item {
  border: none;
  border-radius: 0;
  background: transparent;
}
.pacote-bloco > .mock-item:hover {
  background: #fff;
}
.clicavel {
  cursor: pointer;
}
.seta-pacote {
  flex-shrink: 0;
  color: #64748b;
  font-size: 13px;
}
.sessoes-lista {
  border-top: 1px solid #e2e8f0;
  background: #fff;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.sessao-item {
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.sessao-topo {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.sessao-topo strong {
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}
.sessao-item p {
  margin: 0;
  font-size: 12px;
  color: #475569;
  line-height: 1.4;
  word-break: break-word;
  overflow-wrap: anywhere;
}
.sessao-historico {
  margin: 2px 0 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: #64748b;
  font-size: 11.5px;
}
.sessao-historico li {
  line-height: 1.4;
  word-break: break-word;
  overflow-wrap: anywhere;
}
.modal-footer {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  padding: 16px 24px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
}
.btn-cancelar,
.btn-salvar {
  height: 42px;
  padding: 0 20px;
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  font-family: inherit;
}
.btn-cancelar {
  background: #fff;
  border: 1px solid #cbd5e1;
  color: #475569;
}
.btn-cancelar:hover {
  background: #f1f5f9;
  color: #0f172a;
  border-color: #94a3b8;
}
.btn-salvar {
  background: var(--cor-primaria, #1ca4a7);
  border: 1px solid var(--cor-primaria, #1ca4a7);
  color: #fff;
  box-shadow: 0 4px 12px rgba(28, 164, 167, 0.25);
}
.btn-salvar:hover {
  filter: brightness(0.95);
  transform: translateY(-1px);
  box-shadow: 0 6px 16px -4px rgba(28, 164, 167, 0.4);
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
.scale-enter-active,
.scale-leave-active {
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease;
}
.scale-enter-from,
.scale-leave-to {
  transform: scale(0.95);
  opacity: 0;
}
.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
@media (max-width: 760px) {
  .modal-container {
    max-width: 100%;
  }
}
@media (max-width: 640px) {
  .modal-footer {
    flex-wrap: wrap;
  }
}
@media (max-width: 600px) {
  .modal-overlay {
    padding: 10px;
  }
  .modal-container {
    border-radius: 16px;
    max-height: 92dvh;
  }
  .modal-header {
    padding: 16px 18px;
  }
  .header-titles h3 {
    font-size: 16px;
  }
  .modal-tabs {
    padding: 0 12px;
  }
  .tab-btn {
    padding: 12px 14px;
    font-size: 12.5px;
  }
  .form-content {
    padding: 16px 18px;
  }
  .form-row {
    flex-direction: column;
    gap: 14px;
  }
  .flex-uf {
    flex: 1 1 auto;
  }
  .resumo-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .resumo-item:last-child:nth-child(odd) {
    grid-column: span 2;
  }
  .scroller {
    max-height: 240px;
  }
  .mock-item {
    padding: 12px;
    gap: 10px;
    align-items: flex-start;
    flex-wrap: wrap;
  }
  .mock-icon {
    width: 34px;
    height: 34px;
    font-size: 15px;
    border-radius: 10px;
  }
  .mock-badge {
    margin-left: 44px;
  }
  .seta-pacote {
    margin-left: auto;
    align-self: center;
  }
  .sessoes-lista {
    padding: 10px 12px;
  }
  .modal-footer {
    padding: 14px 18px;
  }
  .btn-cancelar,
  .btn-salvar {
    flex: 1;
    height: 44px;
  }
}
</style>
