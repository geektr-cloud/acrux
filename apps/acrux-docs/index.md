---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "Acrux"
  text: "全栈类型安全 CRUD 范式"
  tagline: 在 Cloudflare Workers 中连接 Vue 3、Hono、Drizzle 与 D1，并提供可复用组件和源码 registry。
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
    linkText: 查看 core 参考
  - title: "@geektr.cloud/acrux-server"
    details: CRUD、offset / cursor 分页路由工厂与 HTTP 工具，与三种前端集合对应。
    link: /packages/server
    linkText: 查看 server 参考
  - title: "Acrux UI 组件参考"
    details: 直接运行公共包源码，按组件提供双主题展示、公共契约，以及 npm / registry 源码与安装命令。
    link: /components/
    linkText: 浏览组件参考
  - title: "UI Registry"
    details: 通过 shadcn-vue 安装可编辑组件源码；权威源为 @geektr.cloud/acrux-ui，由 acrux-docs 托管 registry JSON。
    link: /packages/registry
    linkText: 配置 UI 安装
---
