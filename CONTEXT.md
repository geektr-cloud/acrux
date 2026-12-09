# Acrux

Acrux 是仓库与工作区的名字，承载一套在 Cloudflare Workers 上运行的全栈 CRUD 范式，以及它的参考应用、文档站和组件分发。本文件只定义项目特有的语言与边界，不记录实现或操作步骤。

## 身份与命名

**Acrux**:
词源为南十字座 α 星（Alpha Crucis）。既是仓库与工作区的名字（`geektr-cloud/acrux`），也是框架、npm 包、registry 与文档站共同使用的品牌。
_Avoid_: 把仓库名与包品牌拆成两个拼写；用 Acrux 指单个包或组件

**Acrux Skill**:
面向消费方 agent 的公共工作流，指导 Acrux 的安装、集成与排错。它是公共消费契约的导航层，不是内部开发、发布指南或完整 API 副本。
_Avoid_: 把它当作自动加载的全局配置、维护者操作手册或第二套完整文档

**kitchen-sink**:
参考应用的架构层身份：目录 `apps/kitchen-sink`、workspace 包名和 `pnpm --filter` 目标。它存在的目的是验证 Acrux 的服务器与后端交互能力，并充当真实业务集成的 dogfood 宿主；纯 Web 组件展示由 acrux-docs 承担。
_Avoid_: 把它当成真实业务应用

**memos**:
同一个参考应用的自我身份：一个 flomo 风格的轻量记事应用。Worker 部署名、生产域名 `memos.geektr.cloud`、D1 binding、memo 业务实体与 UI 文案都沿用这个名字。
_Avoid_: 用 memos 指 registry 源或整个 monorepo

## 参考应用的业务实体

**Memo**:
参考应用的核心业务对象：一条带标题、正文、链接、分类、标签与置顶/归档状态的短记录。
_Avoid_: 笔记、post

**Type**:
Memo 的 0..1 分类，UI 文案为「分类」。一个 memo 可以不属于任何分类；一个分类可以关联多个 memo。
_Avoid_: Category；标签（标签是 memo 内的字符串数组，不是独立实体）

**Attachment**:
独立的附件实体，保存文件名、大小与 MIME 类型。附件可以与多个 memo 关联，也可以不关联任何 memo。
_Avoid_: 把附件当成 memo 的内嵌字段

**附件关联**:
Attachment 与 Memo 之间的多对多关系。删除 memo 或 attachment 时，关联关系一并清理。
_Avoid_: 归属、从属

## 架构边界

**Entity（实体）**:
一个可 CRUD 的业务对象，以及它在服务端目录中自包含的定义：数据形状、校验、客户端可用的入口和服务端路由。
_Avoid_: Model、资源

**Client-safe barrel**:
实体目录中可被 SPA 值导入的入口。它只暴露能在浏览器运行的定义（schema、类型、空表单初始值），不触碰 Worker 运行时。
_Avoid_: 把服务端路由或数据库访问算作 client-safe

**Server-only module**:
只能在 Worker 侧值导入的模块，例如实体路由、数据库实例、中间件和 Hono app；它们依赖 `cloudflare:workers` 运行时。
_Avoid_: 在 SPA 中值导入这些模块

**npm package scope**:
Acrux 公开 npm 包使用的 `@geektr.cloud` scope；包名采用 `@geektr.cloud/acrux-<name>` 形式。它是 npm 依赖标识，与 registry namespace 无关。
_Avoid_: `@acrux/*` npm 包名

**Registry namespace**:
shadcn-vue registry 的公共命名空间 `@acrux`，只用于 `@acrux/<item>` 安装与跨 item 依赖；不是 npm scope。
_Avoid_: 把它当成需要占用的 npm 组织；把 npm 包名与 registry item 名混替换

**Source-only package**:
`exports` 直接指向 `src/index.ts`、不产出构建物的包。消费方直接编译它的 TypeScript 源码。
_Avoid_: 预构建包、dist 包

**Collection（集合抽象）**:
前后端共享的集合操作范式，有三种形态：缓存全集（cached）、offset 分页（paginated）、cursor 分页（cursor）。前端以 hook 暴露，服务端以对应的路由工厂镜像；两者通过 `{ id }` 与 Standard Schema 形成隐式契约。
_Avoid_: 把三种形态合并成一个通用分页接口

## 认证

**Identity（身份）**:
登录后的稳定身份键 `provider + subject`。同一自然人用不同 provider 登录得到不同 identity，不按 email 隐式合并。Cloudflare 走 Access SaaS OIDC，subject 取自 ID token 的 `sub`；不是自托管 Access 的 `Cf-Access-Jwt-Assertion`。
_Avoid_: 用 email 或用户名当身份键

**Session（会话）**:
signed HttpOnly cookie，只保存 opaque identity（`userpass:<username>`、`cloudflare:<subject>` 或 `passkey:<username>`），不保存 access token、refresh token 或 claims。signed value 带 `s1.` 用途前缀；OIDC transaction 另用 `tx1.`、Passkey challenge 用 `pk1.`，共用同一 secret，不能改名互换。
_Avoid_: 把 token 或用户资料放进 cookie

**Passkey（单凭据）**:
手动配置的 WebAuthn 登录流程：整个部署只有一把凭据，由 `PASSKEY_CREDENTIAL_ID` / `PASSKEY_PUBLIC_KEY` 两个 env 值提供，注册结果需人工写入并重启才生效。注册要求已登录，`counter` 固定 0，不做凭据 CRUD、多用户、conditional UI 或自动登录。
_Avoid_: 把 Passkey 当通用凭据管理器；指望注册后自动启用

**INITIAL_PUBLIC_KEY**:
部署期提供的 OpenPGP 公钥引用，可指向 inline armored 公钥、GitHub / GitLab 用户、HTTPS 上的公钥文件、走 WKD 的裸 email，或 keyserver 的 key ID / fingerprint。它是 PGP 授权的信任起点，不是账户或会话密钥。
_Avoid_: 把它当用户表或运行时凭据

**Resolved PGP Key**:
由一个公钥引用解析出的实际 OpenPGP 公钥及其 primary fingerprint。解析成功后只在单个 Worker isolate 内复用；刷新失败时保留旧值继续服务。
_Avoid_: 把引用字符串当公钥；假设解析结果跨 isolate 一致

**Message Timestamp**:
OpenPGP 授权消息内嵌的 UUIDv7 生成时间，是服务端判断签名时效的依据，不是请求到达时间或 PGP 签名时间。
_Avoid_: 用请求时间或签名时间判断有效窗口

**Volatile Passkey Credential**:
静态 `PASSKEY_*` 之外、由 PGP 授权匿名注册的额外 Passkey 凭据。它只存在于单个 Worker isolate 的内存中，不落库、不保存 username、不与账户建立关系，重启或部署更新后失效。
_Avoid_: 把它当持久凭据或账户绑定

**匿名只读 (Anonymous read-only)**:
参考应用的访问策略：`GET` / `HEAD` 不需要 session；写操作必须已登录并由服务端校验，前端隐藏按钮不是安全边界。
_Avoid_: 把 UI 隐藏当成权限控制

## 组件分发

**acrux-ui**:
`packages/acrux-ui` 是私有 workspace 模块，`src/components/acrux-ui/` 下按五组组织应用组件，并有独立的 `auth` 应用模块。所有 Vue SFC 只通过 shadcn-vue registry 分发，内部 workspace 直接编译同一份权威源，不发布 npm UI 包。
_Avoid_: 把它当成带 dist 的预编译 npm 包；维护第二份源码副本；从 npm 导入 Vue SFC

**应用模式层 (Application pattern layer)**:
acrux-ui 的层级定位：位于 shadcn 基础原语与业务视图之间，承载默认布局、交互、加载/错误/空态与可访问性，让页面只处理实体与业务文案。
_Avoid_: 基础原语、业务页面、通用组件库

**基础原语层 (Primitive layer)**:
`packages/acrux-ui/src/components/ui/` 中的 shadcn 单控件原语，只提供单个控件的结构与变体，不承载应用流程。
_Avoid_: 把 acrux-ui 的应用模式当作基础原语

**五组 (Five groups)**:
acrux-ui 的稳定分组：`base` 是跨组小型行为原语；`display` 负责数据呈现与复制/展开/下载/二维码等附属动作；`fields` 负责受控值编辑与选择；`page` 负责布局及 loading/error/empty/content；`actions` 负责确认、删除与模态表单等多步流程。
_Avoid_: 把 display 限定为严格只读；按临时目录随意增减组

**暗色优先 (Dark-first)**:
以暗色作为默认与视觉基准的设计取向。公开文档中的浅色场景同样纳入验收，但 acrux-ui 不主动提供全局主题切换。
_Avoid_: dark-only、浅色未验收、浅色优先、主题可切换组件库

**语义 token (Semantic token)**:
按用途命名的颜色与主题变量，例如 `background`、`foreground`、`muted`、`border`、`primary`、`destructive`。组件只依赖语义 token，不拥有具体色阶。
_Avoid_: zinc/red/cyan 色阶、组件内置色值

**渐进高亮 (Progressive highlighting)**:
代码原文独立可用，语法着色只是按需启用的阅读增强；高亮不可用时不影响原文、复制或下载。
_Avoid_: 把高亮成功当作代码展示的前提；默认加载全部语言

**异步视图边界 (Async view boundary)**:
动态组件加载、局部失败与仅重跑 loader 的重试所形成的统一边界；布局和业务状态仍由调用方拥有。
_Avoid_: 把异步失败变成整页错误或刷新；为每个动态视图重复实现相同状态机

**紧凑密度 (Compact density)**:
acrux-ui 唯一的密度档：正文、表格、控件与辅助信息使用 12px，卡片/区块标题与页面描述使用 14px，页面标题使用 24px，控件高度只有 24/28/32px 三档。
_Avoid_: comfortable/compact 密度矩阵、按页面自定义密度

**方角 (Square corners)**:
acrux-ui 的视觉签名：控件、卡片、popover、Badge/chip 与代码块使用直角；Switch、Loader 等功能性圆形除外；不启用闲置的 radius 档位体系。
_Avoid_: 圆角主题、按组件选择 radius 档位

**Component reference（组件参考页）**:
acrux-docs 中面向一个公共 acrux-ui 组件或基础原语的参考单元，聚合用法、公共契约与 **State Matrix**；内部辅助实现不因此成为公共 API。
_Avoid_: 把内部文件列为公共组件；只有单一交互示例的演示页

**State Matrix（状态矩阵）**:
组件参考页对公开语义状态及必要组合的显式覆盖清单；它不要求枚举任意输入值或全部 props 的笛卡尔积。
_Avoid_: 所有可能的运行值、无限组合

**Registry item**:
registry 的安装单位，按 acrux-ui 的文件夹分组：`base`、`display`、`fields`、`page`、`actions`，以及非五组的 `auth` 应用模块。一次安装得到对应目录的完整源码与声明的非 UI npm 依赖。
_Avoid_: 单文件 item；把认证协议或 Worker 实现放进 registry

**Registry source**:
`packages/acrux-ui` 中维护并被 kitchen-sink 真实业务或 acrux-docs 可执行示例使用的同一份组件源码，是组件内容的唯一权威来源。
_Avoid_: 把构建产物或 dogfood 宿主当 source

**Registry host**:
acrux-docs。它负责把 registry source 与清单发布成同域 JSON，并提供文档站。
_Avoid_: 把 host 与 source 混为一谈

**Manifest**:
`packages/acrux-ui/registries/acrux-ui.json`，声明每个 registry item 包含的文件、npm 依赖，以及 shadcn 基础组件或其它 registry item 依赖。
_Avoid_: 用 manifest 指构建产物

**Consumer**:
通过 `shadcn-vue add @acrux/<item>` 把全部 Vue UI 作为可编辑源码装进自己项目的应用；协议、transport/helper 与共享类型仍从 npm 安装。`apps/acme-hub` 是一个独立的消费者仓库，不属于本仓库。
_Avoid_: 把 consumer 当成 workspace 包；从 npm 导入 Vue SFC

**Dogfood**:
kitchen-sink 通过私有 workspace 的 `@geektr.cloud/acrux-ui` 验证真实业务与后端集成，acrux-docs 提供纯 Web 可执行示例与交互测试；组件模块的独立检查、registry 消费验证与两侧验证共同覆盖权威源。不要求每个组件都进入主业务流程。
_Avoid_: 把 dogfood 理解成测试套件；要求所有组件都出现在主流程；在宿主复制组件源码
