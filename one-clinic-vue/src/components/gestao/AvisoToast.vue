<template>
  <Transition name="g-fade">
    <div v-if="aviso.show" class="g-toast" :class="aviso.type" role="status">
      <i
        :class="['pi', aviso.type === 'error' ? 'pi-times-circle' : 'pi-check-circle']"
      ></i>
      <span>{{ aviso.message }}</span>
    </div>
  </Transition>
</template>

<script setup>
import "@/assets/styles/gestao.css";

defineProps({ aviso: { type: Object, required: true } });
</script>
