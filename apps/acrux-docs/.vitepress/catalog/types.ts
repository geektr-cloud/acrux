import type { Component } from "vue";

export const applicationGroups = ["base", "display", "fields", "page", "actions", "auth"] as const;
export type ApplicationGroup = (typeof applicationGroups)[number];
export const componentGroups = [...applicationGroups, "primitives"] as const;
export type ComponentGroup = (typeof componentGroups)[number];
export type PreviewTheme = "dark" | "light";

export interface ScenarioDefinition {
  id: string;
  title: string;
  description?: string;
  /** SSR 下结果不确定、会消耗 loader/计时器，或只能在浏览器完成渲染的场景。 */
  clientOnly?: boolean;
}

export interface ApiDefinition {
  name: string;
  kind: "prop" | "attr" | "option" | "event" | "slot" | "model" | "function";
  description: string;
}

export interface ReferenceEntry {
  summary: string;
  scenarios: readonly ScenarioDefinition[];
  api: readonly ApiDefinition[];
  demo: Component;
  source: string;
}

export interface ComponentManifestEntry {
  group: ComponentGroup;
  /** 文档 sidebar 的应用职责分类；不改变 primitive 的真实路由或安装方式。 */
  relatedGroup?: ApplicationGroup;
  id: string;
  title: string;
  summary: string;
  /** 仅用于明确构造失败状态的 Vue async loader 日志；pageerror 仍然失败。 */
  expectedConsoleErrors?: readonly string[];
}

export interface ComponentDescriptor extends ComponentManifestEntry {
  load: () => Promise<{ default: ReferenceEntry }>;
}

export const defineReferenceEntry = (entry: ReferenceEntry): ReferenceEntry => entry;
