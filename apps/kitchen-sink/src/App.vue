<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, RouterView, useRoute } from "vue-router";
import { ModalsContainer } from "vue-final-modal";
import { LogOut } from "@lucide/vue";
import { IconBtn } from "@geektr.cloud/acrux-ui/base";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { useAuthStore } from "@/stores/auth";

const route = useRoute();
const auth = useAuthStore();
const navLinkClass = (active: boolean) =>
  [
    "no-underline transition-colors",
    active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
  ].join(" ");
const memosActive = computed(() => route.name === "home" || route.name === "memo-detail");
const uiDemoActive = computed(() => route.name === "ui-demo");
const showLogin = computed(() => auth.ready && !auth.authenticated && route.name !== "login");

// 登出只切回只读，留在当前页。
const onLogout = async () => {
  await auth.logout();
};
</script>

<template>
  <div class="min-h-screen bg-background text-foreground">
    <ModalsContainer />
    <header
      v-if="!route.meta.standalone"
      class="sticky top-0 z-10 flex h-14 items-center gap-4 border-b border-border bg-background/95 px-4 backdrop-blur supports-backdrop-filter:bg-background/80 sm:gap-6"
    >
      <RouterLink
        to="/"
        class="shrink-0 text-lg font-semibold tracking-tight text-foreground no-underline transition-colors hover:text-primary"
      >
        Memos
      </RouterLink>
      <nav class="flex min-w-0 items-center gap-3 overflow-x-auto text-sm sm:gap-4">
        <RouterLink to="/" :class="navLinkClass(memosActive)" :aria-current="memosActive ? 'page' : undefined">
          Memos
        </RouterLink>
        <RouterLink
          to="/types"
          :class="navLinkClass(route.name === 'types')"
          :aria-current="route.name === 'types' ? 'page' : undefined"
        >
          分类
        </RouterLink>
        <RouterLink
          to="/attachments"
          :class="navLinkClass(route.name === 'attachments')"
          :aria-current="route.name === 'attachments' ? 'page' : undefined"
        >
          附件
        </RouterLink>
        <RouterLink to="/ui" :class="navLinkClass(uiDemoActive)" :aria-current="uiDemoActive ? 'page' : undefined">
          组件示例
        </RouterLink>
      </nav>
      <div class="ml-auto shrink-0">
        <Button v-if="showLogin" as-child variant="outline" size="sm">
          <RouterLink :to="{ name: 'login', query: { next: route.fullPath } }">登录</RouterLink>
        </Button>
        <IconBtn
          v-else-if="auth.authenticated && route.name !== 'login'"
          :icon="LogOut"
          aria-label="登出"
          title="登出"
          @click="onLogout"
        />
      </div>
    </header>
    <main class="bg-background">
      <RouterView />
    </main>
  </div>
</template>
