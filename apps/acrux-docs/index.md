---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "Acrux"
  text: "全栈类型安全 CRUD 范式"
  tagline: Vue 3 + Hono + Drizzle (D1) 的抽象层与组件 registry
  actions:
    - theme: brand
      text: 开始使用
      link: /guide/getting-started
    - theme: alt
      text: 浏览组件与状态
      link: /components/

features:
  - title: "@geektr.cloud/acrux-core"
    details: 异步状态、Hono 响应适配、Standard Schema 校验与 cached / paginated / cursor 集合。
    link: /packages/core
  - title: "@geektr.cloud/acrux-server"
    details: CRUD、offset / cursor 分页路由工厂与 HTTP 工具，与三种前端集合对应。
    link: /packages/server
  - title: "Acrux UI 组件参考"
    details: 直接运行公共包源码，按组件提供公共契约、双主题 State Matrix 与可复制的实际示例。
    link: /components/
  - title: "UI Registry"
    details: 通过 shadcn-vue 安装可编辑组件源码；权威源为 @geektr.cloud/acrux-ui，由 acrux-docs 托管 registry JSON。
    link: /packages/registry
---
