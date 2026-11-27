import { createRouter, createWebHistory } from "vue-router";
import LoginPage from "../views/auth/LoginPage.vue";
import MemoPage from "../views/memo/MemoPage.vue";
import MemoDetailPage from "../views/memo/MemoDetailPage.vue";
import TypePage from "../views/type/TypePage.vue";
import AttachmentPage from "../views/attachment/AttachmentPage.vue";
import UiDemoPage from "../views/ui/UiDemoPage.vue";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/login",
      name: "login",
      component: LoginPage,
      meta: { public: true, title: "登录" },
    },
    {
      path: "/",
      name: "home",
      component: MemoPage,
      meta: { title: "Memos 列表" },
    },
    {
      path: "/memos/:id",
      name: "memo-detail",
      component: MemoDetailPage,
      meta: { title: "Memo 详情" },
    },
    {
      path: "/types",
      name: "types",
      component: TypePage,
      meta: { title: "分类" },
    },
    {
      path: "/attachments",
      name: "attachments",
      component: AttachmentPage,
      meta: { title: "附件" },
    },
    {
      path: "/ui",
      name: "ui-demo",
      component: UiDemoPage,
      meta: { title: "组件示例" },
    },
  ],
});

router.beforeEach(async (to) => {
  if (to.meta.public) return true;
  const { useAuthStore } = await import("@/stores/auth");
  const auth = useAuthStore();
  if (!auth.ready) await auth.check();
  if (!auth.authenticated) {
    return { name: "login", query: { next: to.fullPath } };
  }
  return true;
});

router.afterEach((to) => {
  const title = typeof to.meta.title === "string" ? to.meta.title : "";
  document.title = title ? `${title} | Memos` : "Memos";
});

export default router;
