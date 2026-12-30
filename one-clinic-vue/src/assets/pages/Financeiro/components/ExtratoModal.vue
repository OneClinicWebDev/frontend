<template>
  <ModalBase
    :aberto="aberto"
    :titulo="tipo === 'cliente' ? 'Extrato do cliente' : 'Extrato da clínica'"
    largura="920px"
    :bloqueado="gerando"
    @fechar="fechar"
  >
    <form class="g-form" novalidate @submit.prevent="gerar(false)">
      <div v-if="tipo === 'cliente'" class="g-campo">
        <span>Cliente *</span>
        <input
          v-model="busca"
          type="text"
          maxlength="100"
          placeholder="Digite para filtrar clientes"
          :disabled="gerando"
        />
        <select v-model="form.cliente" :disabled="gerando">
          <option value="">Selecione o cliente</option>
          <option v-for="c in clientesFiltrados" :key="c.id" :value="c.id">
            {{ c.usuario_nome || c.nome_completo || c.nome }}
          </option>
        </select>
      </div>
      <div class="g-filtros">
        <label class="g-campo">
          <span>De</span>
          <input
            v-model="form.de"
            type="date"
            :max="form.ate || hoje"
            :disabled="gerando"
          />
        </label>
        <label class="g-campo">
          <span>Até</span>
          <input
            v-model="form.ate"
            type="date"
            :min="form.de"
            :max="hoje"
            :disabled="gerando"
          />
        </label>
        <button
          type="button"
          class="g-btn g-btn-ghost"
          :disabled="gerando"
          @click="mesAtual"
        >
          Mês atual
        </button>
        <button
          type="button"
          class="g-btn g-btn-ghost"
          :disabled="gerando"
          @click="ultimosDias(30)"
        >
          30 dias
        </button>
        <button
          type="button"
          class="g-btn g-btn-ghost"
          :disabled="gerando"
          @click="ultimosDias(90)"
        >
          90 dias
        </button>
        <label class="g-campo">
          <span>Formato</span>
          <select v-model="form.formato" :disabled="gerando">
            <option value="pdf">PDF</option>
            <option value="png">Imagem (PNG)</option>
            <option value="txt">Texto organizado</option>
          </select>
        </label>
      </div>
      <p v-if="erro" class="g-erro" role="alert">{{ erro }}</p>
      <div v-if="previa.url" class="g-previa">
        <iframe
          v-if="previa.formato === 'pdf'"
          :src="previa.url"
          title="Prévia do extrato"
        ></iframe>
        <img
          v-else-if="previa.formato === 'png'"
          :src="previa.url"
          alt="Prévia do extrato"
        />
        <pre v-else>{{ previa.texto }}</pre>
      </div>
    </form>
    <template #footer>
      <button type="button" class="g-btn g-btn-ghost" :disabled="gerando" @click="fechar">
        Fechar
      </button>
      <button
        type="button"
        class="g-btn g-btn-ghost"
        :disabled="gerando"
        @click="gerar(false)"
      >
        <i v-if="gerando" class="pi pi-spin pi-spinner"></i> Visualizar
      </button>
      <button
        type="button"
        class="g-btn g-btn-primario"
        :disabled="gerando"
        @click="gerar(true)"
      >
        <i v-if="gerando" class="pi pi-spin pi-spinner"></i> Baixar
      </button>
    </template>
  </ModalBase>
</template>

<script setup>
import { computed, onBeforeUnmount, reactive, ref, watch } from "vue";
import api from "@/services/api";
import ModalBase from "@/components/gestao/ModalBase.vue";
import { extratoApi } from "@/services/gestao";
import {
  hojeIso,
  mensagemErro,
  mensagemErroBlob,
  obterLista,
  primeiroDiaMesIso,
  somarDiasIso,
} from "@/utils/gestao";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  tipo: { type: String, default: "clinica" },
});

const emit = defineEmits(["fechar", "gerado"]);

const hoje = hojeIso();
const form = reactive({
  cliente: "",
  de: primeiroDiaMesIso(),
  ate: hoje,
  formato: "pdf",
});
const erro = ref("");
const gerando = ref(false);
const busca = ref("");
const clientes = ref([]);
const previa = reactive({ url: "", formato: "", texto: "" });

const clientesFiltrados = computed(() => {
  const termo = busca.value.trim().toLowerCase();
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

const limparPrevia = () => {
  if (previa.url) URL.revokeObjectURL(previa.url);
  Object.assign(previa, { url: "", formato: "", texto: "" });
};

const fechar = () => {
  if (gerando.value) return;
  limparPrevia();
  emit("fechar");
};

watch(
  () => props.aberto,
  async (aberto) => {
    if (!aberto) return;
    limparPrevia();
    Object.assign(form, {
      cliente: "",
      de: primeiroDiaMesIso(),
      ate: hoje,
      formato: "pdf",
    });
    busca.value = "";
    erro.value = "";
    if (props.tipo === "cliente") {
      try {
        clientes.value = obterLista(
          (await api.get("/api/clientes/", { cache: false })).data
        );
      } catch (error) {
        erro.value = mensagemErro(error, "Não foi possível carregar os clientes.");
      }
    }
  }
);

watch(() => [form.de, form.ate, form.formato, form.cliente], limparPrevia);

const mesAtual = () => {
  form.de = primeiroDiaMesIso();
  form.ate = hoje;
};

const ultimosDias = (dias) => {
  form.de = somarDiasIso(hoje, -dias);
  form.ate = hoje;
};

const validar = () => {
  if (props.tipo === "cliente" && !form.cliente) return "Selecione o cliente do extrato.";
  if (!form.de || !form.ate) return "Informe o período do extrato.";
  if (form.de > form.ate) return "A data inicial não pode ser maior que a final.";
  if (form.ate > hoje) return "A data final não pode ser futura.";
  const dias = (new Date(form.ate) - new Date(form.de)) / 86400000;
  if (dias > 366) return "O período do extrato pode ter no máximo 12 meses.";
  return "";
};

const baixarArquivo = (blob, nome) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};

const gerar = async (baixar) => {
  if (gerando.value) return;
  const mensagem = validar();
  if (mensagem) {
    erro.value = mensagem;
    return;
  }
  erro.value = "";
  gerando.value = true;
  try {
    const params = { de: form.de, ate: form.ate, formato: form.formato };
    if (props.tipo === "cliente") params.cliente = form.cliente;
    const { blob, nome } = await extratoApi.gerar(props.tipo, params);
    if (baixar) {
      baixarArquivo(blob, nome);
      emit("gerado", "Extrato gerado.");
    } else {
      limparPrevia();
      previa.formato = form.formato;
      if (form.formato === "txt") previa.texto = await blob.text();
      previa.url = URL.createObjectURL(blob);
    }
  } catch (error) {
    erro.value = await mensagemErroBlob(error);
  } finally {
    gerando.value = false;
  }
};

onBeforeUnmount(limparPrevia);
</script>

<style scoped>
.g-previa {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: auto;
  background: #f8fafc;
  max-height: 60vh;
}
.g-previa iframe {
  width: 100%;
  height: 60vh;
  border: 0;
}
.g-previa img {
  width: 100%;
  display: block;
}
.g-previa pre {
  margin: 0;
  padding: 16px;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre;
  overflow-x: auto;
}
</style>
