<template>
  <div class="g-campo g-sel-multi">
    <span>{{ rotulo }}</span>
    <select :disabled="desabilitado" @change="adicionar">
      <option value="">
        {{ selecionados.length ? "Adicionar outro" : placeholder }}
      </option>
      <option v-for="o in restantes" :key="o.id" :value="o.id">{{ o.rotulo }}</option>
    </select>
    <div v-if="selecionados.length" class="g-chips">
      <span v-for="o in selecionados" :key="o.id" class="g-chip">
        {{ o.rotulo }}
        <button type="button" :aria-label="`Remover ${o.rotulo}`" @click="remover(o.id)">
          ×
        </button>
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  opcoes: { type: Array, default: () => [] },
  rotulo: { type: String, default: "" },
  placeholder: { type: String, default: "Todos" },
  desabilitado: { type: Boolean, default: false },
  maximo: { type: Number, default: 50 },
});

const emit = defineEmits(["update:modelValue"]);

const selecionados = computed(() =>
  props.modelValue
    .map((id) => props.opcoes.find((o) => String(o.id) === String(id)))
    .filter(Boolean)
);
const restantes = computed(() =>
  props.opcoes.filter((o) => !props.modelValue.some((id) => String(id) === String(o.id)))
);

const adicionar = (evento) => {
  const valor = evento.target.value;
  evento.target.value = "";
  if (!valor || props.modelValue.length >= props.maximo) return;
  const original = props.opcoes.find((o) => String(o.id) === valor);
  if (original) emit("update:modelValue", [...props.modelValue, original.id]);
};

const remover = (id) =>
  emit(
    "update:modelValue",
    props.modelValue.filter((v) => String(v) !== String(id))
  );
</script>
