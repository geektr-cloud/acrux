# CodeBlock 使用可扩展的渐进语法高亮

**Status**: accepted

mirror-db 的文本资源与安装脚本需要语法高亮，但 Acrux 原先规定 CodeBlock 只做纯文本。我们决定让 CodeBlock 默认保持纯文本，仅在指定已注册语言时动态加载 Shiki core、双主题和对应 grammar；SSR、未知语言、失败及超过可配置长度阈值时始终回退到完整原文。

首版内置 bash、json、yaml、markdown 与常见别名，并通过 `registerCodeLanguage` 接受下游的动态 grammar loader。这样 npm 与 registry 消费者都能增加语言，而无需 fork CodeBlock 或取得 highlighter 实例。语言注册表与 Shiki 运行时分离，纯文本消费者不会仅因导入注册函数而加载 core。

高亮带来额外网络、解析和主线程成本，因此不作为默认路径；大文本阈值优先保证可读、复制与下载。语法 token 的明暗调色板是语义 token 颜色规则的功能例外，组件结构与状态色不受影响。我们拒绝公开 highlighter/theme adapter、默认全量语言包以及把高亮 HTML 注入 DOM，以控制抽象、包体与 XSS 风险。
