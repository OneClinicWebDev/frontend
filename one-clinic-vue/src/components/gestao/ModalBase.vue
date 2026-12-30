<template>
  <Teleport to="body">
    <Transition name="g-fade">
      <div
        v-if="aberto"
        class="g-overlay"
        role="dialog"
        aria-modal="true"
        @keydown.esc="tentarFechar"
      >
        <div class="g-modal" :style="{ maxWidth: largura }">
          <header class="g-modal-header">
            <h3>{{ titulo }}</h3>
            <button
              type="button"
              class="g-icon-btn"
              :disabled="bloqueado"
              aria-label="Fechar"
              @click="tentarFechar"
            >
              <i class="pi pi-times"></i>
            </button>
          </header>
          <div class="g-modal-body">
            <slot />
          </div>
          <footer v-if="$slots.footer" class="g-modal-footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import "@/assets/styles/gestao.css";

const props = defineProps({
  aberto: { type: Boolean, default: false },
  titulo: { type: String, default: "" },
  largura: { type: String, default: "640px" },
  bloqueado: { type: Boolean, default: false },
});

const emit = defineEmits(["fechar"]);

const tentarFechar = () => {
  if (!props.bloqueado) emit("fechar");
};
</script>
