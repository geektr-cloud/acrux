# 消费方 agent 指南作为受维护的公共契约

**Status**: accepted

## 背景

Acrux 同时提供 npm source-only 包与 shadcn registry，npm scope、registry namespace、宿主编译责任、Tailwind 扫描和 auth client/server 边界各不相同。完整文档分散在包 README、文档站、源码与 ADR 中，其他 agent 容易混用旧包名、错误安装方式或参考应用专属配置。

## 决定

以 `skills/use-acrux/SKILL.md` 作为消费方 agent 的单一工作流入口，指导选择消费方式、安装、宿主配置与验证。正文只保留最小示例和易错边界，详细 API 链接到当前权威文档，不复制第二套完整参考。

根 `skills/` 是版本控制、评审与分发的权威源，不代表 OpenCode 自动加载；实际使用需要复制或链接到项目级 `.opencode/skills/` 或全局 skill 目录。内部开发与发布仍以 `AGENTS.md` 和 `RELEASING.md` 为准。

只有公共安装方式、包入口、公共 API、registry 契约、认证边界或消费配置变化时才强制同步该 skill，内部重构与不可见 bugfix 不做机械更新。npm、registry、auth 三类场景保留可重复评测，并检查内部开发、发布与普通 Vue 项目的 near-miss。

## 后果

公共消费变化多了一项明确的文档审查责任，但维护范围与变更频率受控。skill 源、实际加载位置、完整 API 文档和维护者指南各自承担不同职责，减少漂移与重复。替代方案——复制完整文档或依赖 agent 自行拼接——分别会产生长期重复维护和较高的接入错误率。
