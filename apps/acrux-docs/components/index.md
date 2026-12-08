# Acrux UI 组件参考

本参考面向要在 Vue 应用中安装、使用或审核 Acrux UI 的开发者。你可以查找全部公共组件，核对 props、events、slots 与流程 helper，并在 dark/light 两种主题下验证语义状态。本参考不介绍认证协议或业务实体集成；安装与宿主配置见 [UI Registry 指南](/packages/registry)。

示例直接渲染 `@geektr.cloud/acrux-ui` 的公共源码入口。每页提供组件展示、npm 与 registry 两种分发代码和公共契约。

## 查找组件

组件在 sidebar 按五组应用职责分流；每个 primitive 额外声明 `relatedGroup`，但技术层、URL 和安装方式保持不变。下表列出各组入口：

| 分组                                      | 职责                                             |
| ----------------------------------------- | ------------------------------------------------ |
| [Base](/components/base/icon)             | 跨组小型行为原语与附属动作。                     |
| [Display](/components/display/data-view)  | 数据呈现、复制、展开、下载、二维码与异步边界。   |
| [Fields](/components/fields/select)       | 受控值编辑与选择。                               |
| [Page](/components/page/page-entry)       | 页面布局及 loading、error、empty、content 状态。 |
| [Actions](/components/actions/form-shell) | 确认、删除、模态表单与多步流程。                 |

primitive 仍以 `/components/primitives/...` 路由和单项 registry 命令分发，例如 `pnpx shadcn-vue add button`。sidebar 与页首显示路径按应用职责归类；真实路由、registry manifest 依赖和 npm 的 `ui/<primitive>` 入口不变。fields/Select 与基础 Select、Notice 与 Alert 仍是不同层的组件。

内部 `QrModal`、`PageState` 等实现文件没有独立参考页，也不属于公共 API。公共 barrel 与 `ui/` 目录决定参考库存；库存检查会阻止新增公共组件遗漏文档。

## 阅读参考页

每个组件页按相同顺序组织以下内容：

- **组件展示**：公开变体、加载、错误、空态、选中、禁用、关键 slots 与必要组合。
- **代码**：切换 npm 或 registry，同时查看对应安装命令与默认展开的实际运行源码。
- **公共契约**：组件公开的 props、events、slots、models 或流程函数。

契约表的“类型”列区分声明 prop（`prop`）、透传属性（`attr`）、helper 选项（`option`）、事件（`event`）、插槽（`slot`）、v-model（`model`）和流程函数（`function`）。

State Matrix 只覆盖有语义的状态及必要组合，不枚举任意输入值，也不生成全部 props 的笛卡尔积。每个场景独立初始化；Portal 与 Modal 的打开状态通过浏览器交互验证。

## 选择分发方式

两种分发方式共享同一份权威源，但依赖与 import 路径不同：

- npm 示例使用 `@geektr.cloud/acrux-ui/display` 这样的组入口，或 `@geektr.cloud/acrux-ui/ui/button` 这样的 primitive 入口，由宿主构建工具编译依赖源码。
- registry 示例使用安装后的 `@/components/acrux-ui/display` 与 `@/components/ui/button`，源码由你的项目维护。

`@geektr.cloud` 是 npm scope，`@acrux` 只是 registry namespace。registry 应用组按组安装，例如 `pnpx shadcn-vue add @acrux/display`；基础 primitive 逐项安装，例如 `pnpx shadcn-vue add button`。完整安装、主题、源码扫描与升级流程见 [UI Registry 指南](/packages/registry)。

## 准备宿主运行时

组件不会替你注册应用级运行时：

- 使用 `Route`、`BackBtn` 或 `PageDetail` 时，注册 vue-router。
- 使用二维码或表单模态时，注册 vue-final-modal，并引入 `vue-final-modal/style.css`。
- 在 Tailwind 中提供组件使用的语义 token，并扫描 npm 包源码或 registry 本地源码。

## 理解演示隔离

文档站使用独立的 memory-history router 隔离演示，因此示例中的返回操作不会改变文档 URL。复制、下载、失败和重试使用固定数据与本地异步适配器，不连接生产业务服务。你的应用不需要复制这套文档专用隔离配置。
