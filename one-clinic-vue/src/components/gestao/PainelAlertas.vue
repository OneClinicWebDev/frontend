<template>
  <section v-if="itens.length" class="g-alertas" aria-label="Alertas">
    <div
      v-for="item in itens"
      :key="item.codigo"
      :class="['g-alerta', `nivel-${item.nivel.toLowerCase()}`]"
    >
      <i
        :class="[
          'pi',
          item.nivel === 'CRITICO'
            ? 'pi-exclamation-circle'
            : item.nivel === 'ATENCAO'
            ? 'pi-exclamation-triangle'
            : 'pi-info-circle',
        ]"
      ></i>
      <div>
        <strong>{{ item.titulo }}</strong>
        <span>{{ item.detalhe }}</span>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from "vue";
import "@/assets/styles/gestao.css";
import { alertasApi } from "@/services/gestao";

const props = defineProps({
  prefixos: { type: Array, default: () => [] },
});

const emit = defineEmits(["carregado"]);
const itens = ref([]);

const recarregar = async () => {
  try {
    const dados = await alertasApi.listar();
    const todos = dados.results || [];
    itens.value = props.prefixos.length
      ? todos.filter((a) => props.prefixos.some((p) => a.codigo.startsWith(p)))
      : todos;
    emit("carregado", todos);
  } catch {
    itens.value = [];
  }
};

onMounted(recarregar);
defineExpose({ recarregar });
</script>
