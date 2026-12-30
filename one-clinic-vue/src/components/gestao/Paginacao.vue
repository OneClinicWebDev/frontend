<template>
  <div v-if="totalPaginas > 1" class="g-paginacao">
    <button
      type="button"
      class="g-btn g-btn-ghost"
      :disabled="pagina <= 1"
      @click="$emit('mudar', pagina - 1)"
    >
      <i class="pi pi-chevron-left"></i> Anterior
    </button>
    <span>Página {{ pagina }} de {{ totalPaginas }}</span>
    <button
      type="button"
      class="g-btn g-btn-ghost"
      :disabled="pagina >= totalPaginas"
      @click="$emit('mudar', pagina + 1)"
    >
      Próxima <i class="pi pi-chevron-right"></i>
    </button>
  </div>
</template>

<script setup>
import { computed } from "vue";
import "@/assets/styles/gestao.css";

const props = defineProps({
  pagina: { type: Number, default: 1 },
  total: { type: Number, default: 0 },
  tamanho: { type: Number, default: 25 },
});

defineEmits(["mudar"]);

const totalPaginas = computed(() => Math.max(1, Math.ceil(props.total / props.tamanho)));
</script>
