<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, RouterView, useRoute, useRouter } from "vue-router";
import { ModalsContainer } from "vue-final-modal";
import { LogOut } from "@lucide/vue";
import { IconBtn } from "@/components/acrux-ui/base";
import { useAuthStore } from "@/stores/auth";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const navLinkClass = (active: boolean) =>
  ["no-underline transition-colors", active ? "text-cyan-400" : "text-zinc-400 hover:text-cyan-400"].join(" ");
const memosActive = computed(() => route.name === "home" || route.name === "memo-detail");

const onLogout = async () => {
  await auth.logout();
  router.push("/login");
};
</script>

<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-100">
    <ModalsContainer />
    <header
      v-if="auth.authenticated"
      class="sticky top-0 z-10 flex h-14 items-center gap-6 border-b border-zinc-800/80 bg-zinc-950/95 px-4 backdrop-blur supports-backdrop-filter:bg-zinc-950/80"
    >
      <RouterLink
        to="/"
        class="text-lg font-semibold tracking-tight text-zinc-100 no-underline transition-colors hover:text-cyan-400"
      >
        Memos
      </RouterLink>
      <nav class="flex items-center gap-4 text-sm">
        <RouterLink to="/" :class="navLinkClass(memosActive)"> Memos </RouterLink>
        <RouterLink to="/types" :class="navLinkClass(route.name === 'types')"> 分类 </RouterLink>
        <RouterLink to="/attachments" :class="navLinkClass(route.name === 'attachments')"> 附件 </RouterLink>
      </nav>
      <div class="ml-auto">
        <IconBtn v-if="auth.authenticated && route.name !== 'login'" :as="LogOut" title="登出" @click="onLogout" />
      </div>
    </header>
    <main class="bg-zinc-950">
      <RouterView v-if="auth.authenticated || route.name === 'login'" />
    </main>
  </div>
</template>
