<template>
  <div class="system-layout">
    <Sidebar />
    <div class="content-wrapper">
      <Header />
      <div v-if="mostrarAvisoSenha" class="aviso-senha" role="alert">
        <span>
          Sua senha é fraca e precisa ser trocada com urgência. Use no mínimo 8
          caracteres, com letra, número e caractere especial.
        </span>
        <router-link class="aviso-senha-link" :to="{ name: 'Meu Perfil' }">
          Trocar agora
        </router-link>
      </div>
      <main class="main-content">
        <router-view />
      </main>
    </div>
    <Assistente />
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "@/store/auth";
import Sidebar from "./Components/Sidebar.vue";
import Header from "./Components/Header.vue";
import Assistente from "@/components/AssistenteCopiloto.vue";

const authStore = useAuthStore();
const route = useRoute();
const mostrarAvisoSenha = computed(
  () => authStore.senhaFraca && route.name !== "Meu Perfil",
);
</script>

<style scoped>
.aviso-senha {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 28px;
  background: #fff4e5;
  border-bottom: 1px solid #f5c27a;
  color: #7a4a00;
  font-size: 14px;
}
.aviso-senha-link {
  font-weight: 600;
  color: #7a4a00;
  text-decoration: underline;
  white-space: nowrap;
}
@media (max-width: 768px) {
  .aviso-senha {
    padding: 10px 16px;
  }
}
.system-layout {
  display: flex;
  min-height: 100vh;
  background: var(--cor-fundo, #f5f7fa);
  font-family: "Inter", sans-serif;
}
.content-wrapper {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.main-content {
  flex: 1;
  padding: 28px;
  overflow-y: auto;
  overflow-x: hidden;
}
@media (max-width: 768px) {
  .main-content {
    padding: 16px;
  }
}
</style>
