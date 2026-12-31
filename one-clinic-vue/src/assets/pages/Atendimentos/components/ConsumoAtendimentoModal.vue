<template>
  <div>
    <ConsumoModal
      :aberto="aberto && !!dados?.consumo"
      :consumo="dados?.consumo || null"
      :pode-ajustar="true"
      :pode-regularizar="true"
      @fechar="$emit('fechar')"
      @salvo="aoSalvar"
    />
    <ModalBase
      :aberto="aberto && !dados?.consumo"
      titulo="Consumo de materiais"
      largura="620px"
      :bloqueado="enviando"
      @fechar="$emit('fechar')"
    >
      <div v-if="carregando" class="g-vazio"><i class="pi pi-spin pi-spinner"></i></div>
      <p v-else-if="erro" class="g-erro" role="alert">{{ erro }}</p>
      <p v-else-if="dados && !dados.procedimento" class="g-texto-apoio">
        O consumo de materiais fica disponível depois que o atendimento for concluído.
      </p>
      <template v-else-if="dados">
        <p class="g-texto-apoio">
          Este atendimento ainda não tem consumo registrado. Escolha o kit usado para dar
          baixa nos produtos do estoque.
        </p>
        <p v-if="!dados.kits.length" class="g-aviso-inline">
          Não há kits ativos cadastrados. Peça a um administrador para criar um kit em
          Estoque, Kits de consumo.
        </p>
        <label
          v-for="k in dados.kits"
          :key="k.id"
          class="g-parte"
          style="cursor: pointer; margin-top: 8px"
        >
          <div class="g-parte-topo">
            <span style="display: flex; gap: 8px; align-items: center">
              <input
                v-model="kitEscolhido"
                type="radio"
                name="kit"
                :value="k.id"
                :disabled="enviando"
              />
              <strong>{{ k.nome }}</strong>
              <span v-if="k.sugerido" class="g-badge ok"
                >Sugerido para este procedimento</span
              >
            </span>
          </div>
          <span class="g-sub">{{
            k.itens
              .map(
                (i) =>
                  `${i.produto_nome} (${formatarQuantidade(i.quantidade)} ${i.unidade})`
              )
              .join(", ")
          }}</span>
        </label>
        <p v-if="erroAcao" class="g-erro" role="alert" style="margin-top: 10px">
          {{ erroAcao }}
        </p>
      </template>
      <template #footer>
        <button
          type="button"
          class="g-btn g-btn-ghost"
          :disabled="enviando"
          @click="$emit('fechar')"
        >
          Fechar
        </button>
        <button
          v-if="dados?.kits?.length"
          type="button"
          class="g-btn g-btn-primario"
          :disabled="enviando || !kitEscolhido"
          @click="aplicar"
        >
          <i v-if="enviando" class="pi pi-spin pi-spinner"></i> Aplicar kit e dar baixa
        </button>
      </template>
    </ModalBase>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";
import ModalBase from "@/components/gestao/ModalBase.vue";
import ConsumoModal from "@/assets/pages/Estoque/components/ConsumoModal.vue";
import { estoqueApi } from "@/services/gestao";
import { formatarQuantidade, mensagemErro } from "@/utils/gestao";
import "@/assets/styles/gestao.css";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  agendamentoId: { type: [Number, String], default: null },
});

const emit = defineEmits(["fechar", "salvo"]);

const dados = ref(null);
const carregando = ref(false);
const enviando = ref(false);
const erro = ref("");
const erroAcao = ref("");
const kitEscolhido = ref(null);

const carregar = async () => {
  if (!props.agendamentoId) return;
  carregando.value = true;
  erro.value = "";
  try {
    dados.value = await estoqueApi.consumoDoAgendamento(props.agendamentoId);
    const sugerido = dados.value.kits?.find((k) => k.sugerido);
    kitEscolhido.value = sugerido ? sugerido.id : null;
  } catch (error) {
    dados.value = null;
    erro.value = mensagemErro(
      error,
      "Não foi possível carregar o consumo deste atendimento."
    );
  } finally {
    carregando.value = false;
  }
};

watch(
  () => props.aberto,
  (aberto) => {
    if (!aberto) return;
    dados.value = null;
    erroAcao.value = "";
    carregar();
  }
);

const aplicar = async () => {
  if (enviando.value || !kitEscolhido.value) return;
  enviando.value = true;
  erroAcao.value = "";
  try {
    await estoqueApi.aplicarKit({
      kit: kitEscolhido.value,
      procedimento: dados.value.procedimento,
    });
    emit("salvo", "Kit aplicado e estoque atualizado.");
    await carregar();
  } catch (error) {
    erroAcao.value = mensagemErro(error);
  } finally {
    enviando.value = false;
  }
};

const aoSalvar = async (mensagem) => {
  emit("salvo", mensagem);
  await carregar();
};
</script>
