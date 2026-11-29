<template>
  <div ref="raizRef" class="categoria-select" @focusout="aoSairDoFoco">
    <div class="campo-wrapper">
      <input
        :id="inputId"
        ref="campoRef"
        type="text"
        name="categoria"
        role="combobox"
        autocomplete="off"
        maxlength="100"
        :class="['campo', { invalido }]"
        :value="aberto ? busca : modelValue"
        :placeholder="modelValue || 'Selecione ou digite para criar'"
        :disabled="disabled"
        :aria-expanded="aberto"
        :aria-controls="`${inputId}-lista`"
        :aria-invalid="invalido"
        @focus="abrir"
        @click="abrir"
        @input="aoDigitar"
        @keydown.down.prevent="moverDestaque(1)"
        @keydown.up.prevent="moverDestaque(-1)"
        @keydown.enter.prevent="confirmarDestaque"
        @keydown.esc="aoPressionarEsc"
      />
      <i :class="['pi', aberto ? 'pi-chevron-up' : 'pi-chevron-down', 'campo-seta']"></i>
    </div>

    <div v-if="aberto" ref="painelRef" class="painel" @mousedown="manterFoco">
      <ul :id="`${inputId}-lista`" class="lista" role="listbox">
        <li
          v-for="(categoria, indice) in opcoes"
          :key="categoria.id"
          :class="[
            'item',
            {
              destacado: indice === destaque && editandoId === null,
              selecionado: categoria.nome === modelValue,
            },
          ]"
          role="option"
          :aria-selected="categoria.nome === modelValue"
        >
          <template v-if="editandoId === categoria.id">
            <input
              :ref="definirCampoEdicao"
              v-model="nomeEdicao"
              type="text"
              class="campo campo-edicao"
              maxlength="100"
              :readonly="processando"
              :aria-label="`Novo nome da categoria ${categoria.nome}`"
              @keydown.enter.prevent="salvarEdicao(categoria)"
              @keydown.esc.prevent.stop="cancelarEdicao"
            />
            <button
              type="button"
              class="acao confirmar"
              title="Salvar nome"
              aria-label="Salvar nome"
              :disabled="processando"
              @mousedown.prevent
              @click="salvarEdicao(categoria)"
            >
              <i :class="processando ? 'pi pi-spin pi-spinner' : 'pi pi-check'"></i>
            </button>
            <button
              type="button"
              class="acao"
              title="Cancelar edição"
              aria-label="Cancelar edição"
              :disabled="processando"
              @mousedown.prevent
              @click="cancelarEdicao"
            >
              <i class="pi pi-times"></i>
            </button>
          </template>
          <template v-else>
            <button
              type="button"
              class="opcao"
              :disabled="processando"
              @mousedown.prevent
              @click="selecionar(categoria.nome)"
            >
              <span>{{ categoria.nome }}</span>
              <i v-if="categoria.nome === modelValue" class="pi pi-check"></i>
            </button>
            <button
              type="button"
              class="acao"
              title="Editar categoria"
              :aria-label="`Editar categoria ${categoria.nome}`"
              :disabled="processando"
              @mousedown.prevent
              @click="iniciarEdicao(categoria)"
            >
              <i class="pi pi-pencil"></i>
            </button>
          </template>
        </li>
      </ul>

      <button
        v-if="podeCriar"
        type="button"
        :class="['criar', { destacado: destaque === opcoes.length }]"
        :disabled="processando"
        @mousedown.prevent
        @click="criarNova"
      >
        <i :class="processando ? 'pi pi-spin pi-spinner' : 'pi pi-plus'"></i>
        <span>Criar categoria “{{ termo }}”</span>
      </button>

      <p v-if="!opcoes.length && !podeCriar" class="aviso">
        {{
          categorias.length
            ? "Digite pelo menos 2 caracteres para criar uma categoria."
            : "Nenhuma categoria cadastrada. Digite o nome para criar a primeira."
        }}
      </p>
      <p v-if="editandoId !== null" class="aviso">
        O novo nome será aplicado imediatamente a todos os procedimentos e pacotes desta
        categoria.
      </p>
      <p v-if="erro" class="erro" role="alert">{{ erro }}</p>
    </div>

    <span v-if="invalido && !aberto" class="erro">Selecione ou crie uma categoria.</span>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from "vue";

const props = defineProps({
  modelValue: { type: String, default: "" },
  categorias: { type: Array, default: () => [] },
  inputId: { type: String, default: "categoria" },
  invalido: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  criar: { type: Function, required: true },
  renomear: { type: Function, required: true },
});
const emit = defineEmits(["update:modelValue"]);

const raizRef = ref(null);
const campoRef = ref(null);
const painelRef = ref(null);
const aberto = ref(false);
const busca = ref("");
const destaque = ref(0);
const editandoId = ref(null);
const nomeEdicao = ref("");
const processando = ref(false);
const erro = ref("");
let campoEdicao = null;

const normalizar = (texto) =>
  String(texto || "")
    .trim()
    .replace(/\s+/g, " ");
const chaveBusca = (texto) =>
  normalizar(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const termo = computed(() => normalizar(busca.value));
const opcoes = computed(() => {
  const q = chaveBusca(busca.value);
  return props.categorias.filter((item) => chaveBusca(item.nome).includes(q));
});
const correspondenciaExata = computed(() =>
  props.categorias.find((item) => item.nome.toLowerCase() === termo.value.toLowerCase())
);
const podeCriar = computed(() => termo.value.length >= 2 && !correspondenciaExata.value);

const definirCampoEdicao = (elemento) => {
  campoEdicao = elemento;
};

const mensagemDeErro = (error) => {
  const data = error?.response?.data;
  if (Array.isArray(data?.nome)) return data.nome.join(" ");
  if (typeof data?.detail === "string") return data.detail;
  return "Não foi possível salvar a categoria. Tente novamente.";
};

const abrir = async () => {
  if (aberto.value || props.disabled) return;
  aberto.value = true;
  busca.value = "";
  erro.value = "";
  editandoId.value = null;
  destaque.value = Math.max(
    opcoes.value.findIndex((item) => item.nome === props.modelValue),
    0
  );
  await nextTick();
  painelRef.value?.scrollIntoView({ block: "nearest" });
};

const manterFoco = (event) => {
  if (event.target.tagName !== "INPUT") event.preventDefault();
};

const fechar = () => {
  aberto.value = false;
  busca.value = "";
  erro.value = "";
  editandoId.value = null;
};

const aoSairDoFoco = (event) => {
  if (!raizRef.value?.contains(event.relatedTarget)) fechar();
};

const aoPressionarEsc = (event) => {
  if (!aberto.value) return;
  event.preventDefault();
  event.stopPropagation();
  fechar();
};

const aoDigitar = (event) => {
  aberto.value = true;
  editandoId.value = null;
  erro.value = "";
  busca.value = event.target.value;
  const exata = opcoes.value.findIndex(
    (item) => item.nome.toLowerCase() === termo.value.toLowerCase()
  );
  destaque.value = Math.max(exata, 0);
};

const moverDestaque = (passo) => {
  if (!aberto.value) {
    abrir();
    return;
  }
  const total = opcoes.value.length + (podeCriar.value ? 1 : 0);
  if (!total) return;
  destaque.value = (destaque.value + passo + total) % total;
};

const selecionar = (nome) => {
  emit("update:modelValue", nome);
  fechar();
};

const confirmarDestaque = () => {
  if (!aberto.value) {
    abrir();
    return;
  }
  const opcao = opcoes.value[destaque.value];
  if (opcao) {
    selecionar(opcao.nome);
  } else if (podeCriar.value) {
    criarNova();
  }
};

const criarNova = async () => {
  if (processando.value || !podeCriar.value) return;
  processando.value = true;
  erro.value = "";
  try {
    const criada = await props.criar(termo.value);
    selecionar(criada.nome);
  } catch (error) {
    erro.value = mensagemDeErro(error);
  } finally {
    processando.value = false;
  }
};

const iniciarEdicao = async (categoria) => {
  editandoId.value = categoria.id;
  nomeEdicao.value = categoria.nome;
  erro.value = "";
  await nextTick();
  campoEdicao?.focus();
  campoEdicao?.select();
};

const cancelarEdicao = () => {
  campoRef.value?.focus();
  editandoId.value = null;
  erro.value = "";
};

const salvarEdicao = async (categoria) => {
  if (processando.value) return;
  const nome = normalizar(nomeEdicao.value);
  if (nome.length < 2) {
    erro.value = "A categoria deve ter pelo menos 2 caracteres.";
    return;
  }
  if (nome === categoria.nome) {
    cancelarEdicao();
    return;
  }
  processando.value = true;
  erro.value = "";
  try {
    await props.renomear(categoria, nome);
    if (aberto.value) {
      busca.value = "";
      cancelarEdicao();
    }
  } catch (error) {
    erro.value = mensagemDeErro(error);
  } finally {
    processando.value = false;
  }
};
</script>

<style scoped>
.categoria-select {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.campo-wrapper {
  position: relative;
}
.campo {
  box-sizing: border-box;
  width: 100%;
  min-height: 46px;
  padding: 0 40px 0 14px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  outline: none;
  color: #0f172a;
  background: #f8fafc;
  font-family: inherit;
  font-size: 14px;
  transition: all 0.25s ease;
}
.campo:focus {
  border-color: var(--cor-primaria, #1ca4a7);
  background: #ffffff;
  box-shadow: 0 0 0 4px rgba(28, 164, 167, 0.12);
}
.campo.invalido {
  border-color: #ef4444;
  background: #fef2f2;
}
.campo-seta {
  position: absolute;
  top: 50%;
  right: 14px;
  transform: translateY(-50%);
  color: #94a3b8;
  font-size: 12px;
  pointer-events: none;
}
.painel {
  padding: 6px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
}
.lista {
  max-height: 200px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}
.item {
  display: flex;
  align-items: center;
  gap: 4px;
  border-radius: 8px;
}
.item:hover,
.item.destacado {
  background: #f1f5f9;
}
.item.selecionado .opcao {
  color: #0f766e;
  font-weight: 600;
}
.opcao {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: 0;
  min-height: 38px;
  padding: 6px 10px;
  border: 0;
  background: transparent;
  color: #334155;
  font-family: inherit;
  font-size: 13px;
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.acao {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #64748b;
  cursor: pointer;
}
.acao:hover:not(:disabled) {
  background: #e2e8f0;
  color: #0f172a;
}
.acao.confirmar {
  color: #047857;
}
.campo-edicao {
  flex: 1;
  min-width: 0;
  min-height: 36px;
  padding: 0 10px;
  border-radius: 8px;
}
.criar {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 40px;
  margin-top: 4px;
  padding: 6px 10px;
  border: 1px dashed var(--cor-primaria, #1ca4a7);
  border-radius: 8px;
  background: transparent;
  color: #0f766e;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.criar:hover:not(:disabled),
.criar.destacado {
  background: #f0fdfa;
}
.opcao:disabled,
.acao:disabled,
.criar:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.aviso {
  margin: 0;
  padding: 8px 10px 4px;
  color: #64748b;
  font-size: 11px;
}
.erro {
  margin: 0;
  padding: 2px;
  color: #ef4444;
  font-size: 11px;
}
</style>
