import { componentKey, componentManifest } from "./manifest";
import type { ComponentDescriptor, ComponentGroup, ReferenceEntry } from "./types";

export * from "./manifest";
export { defineReferenceEntry } from "./types";
export type {
  ApiDefinition,
  ComponentDescriptor,
  ComponentGroup,
  PreviewTheme,
  ReferenceEntry,
  ScenarioDefinition,
} from "./types";

const loaders: Record<string, () => Promise<{ default: ReferenceEntry }>> = {
  "base/icon": () => import("./entries/base/Icon"),
  "base/icon-btn": () => import("./entries/base/IconBtn"),
  "base/copy-btn": () => import("./entries/base/CopyBtn"),
  "base/download-btn": () => import("./entries/base/DownloadBtn"),
  "base/v-separator": () => import("./entries/base/VSeparator"),
  "base/empty-value": () => import("./entries/base/EmptyValue"),
  "base/text": () => import("./entries/base/Text"),
  "display/data-view": () => import("./entries/display/DataView"),
  "display/data-item": () => import("./entries/display/DataItem"),
  "display/card": () => import("./entries/display/Card"),
  "display/copy-tag": () => import("./entries/display/CopyTag"),
  "display/link": () => import("./entries/display/Link"),
  "display/route": () => import("./entries/display/Route"),
  "display/multi-line": () => import("./entries/display/MultiLine"),
  "display/date-formatter": () => import("./entries/display/DateFormatter"),
  "display/pem": () => import("./entries/display/Pem"),
  "display/qr-btn": () => import("./entries/display/QrBtn"),
  "display/token": () => import("./entries/display/Token"),
  "display/uuid": () => import("./entries/display/UUID"),
  "display/code-block": () => import("./entries/display/CodeBlock"),
  "display/disclosure": () => import("./entries/display/Disclosure"),
  "display/notice": () => import("./entries/display/Notice"),
  "display/async-error": () => import("./entries/display/AsyncError"),
  "display/async-view": () => import("./entries/display/AsyncView"),
  "fields/choice-group": () => import("./entries/fields/ChoiceGroup"),
  "fields/choice-item": () => import("./entries/fields/ChoiceItem"),
  "fields/multi-line-input": () => import("./entries/fields/MultiLineInput"),
  "fields/serialized-text-area": () => import("./entries/fields/SerializedTextArea"),
  "fields/json-text-area": () => import("./entries/fields/JsonTextArea"),
  "fields/entity-select": () => import("./entries/fields/EntitySelect"),
  "fields/select": () => import("./entries/fields/Select"),
  "page/page-entry": () => import("./entries/page/PageEntry"),
  "page/page-detail": () => import("./entries/page/PageDetail"),
  "page/back-button": () => import("./entries/page/BackButton"),
  "actions/form-shell": () => import("./entries/actions/FormShell"),
  "actions/removal-button": () => import("./entries/actions/RemovalButton"),
  "actions/confirm-popover": () => import("./entries/actions/ConfirmPopover"),
  "actions/form-model": () => import("./entries/actions/FormModel"),
  "actions/stepper": () => import("./entries/actions/Stepper"),
  "primitives/alert": () => import("./entries/primitives/Alert"),
  "primitives/badge": () => import("./entries/primitives/Badge"),
  "primitives/button": () => import("./entries/primitives/Button"),
  "primitives/card": () => import("./entries/primitives/Card"),
  "primitives/collapsible": () => import("./entries/primitives/Collapsible"),
  "primitives/combobox": () => import("./entries/primitives/Combobox"),
  "primitives/empty": () => import("./entries/primitives/Empty"),
  "primitives/field": () => import("./entries/primitives/Field"),
  "primitives/input": () => import("./entries/primitives/Input"),
  "primitives/input-group": () => import("./entries/primitives/InputGroup"),
  "primitives/label": () => import("./entries/primitives/Label"),
  "primitives/popover": () => import("./entries/primitives/Popover"),
  "primitives/select": () => import("./entries/primitives/Select"),
  "primitives/separator": () => import("./entries/primitives/Separator"),
  "primitives/skeleton": () => import("./entries/primitives/Skeleton"),
  "primitives/spinner": () => import("./entries/primitives/Spinner"),
  "primitives/switch": () => import("./entries/primitives/Switch"),
  "primitives/table": () => import("./entries/primitives/Table"),
  "primitives/tags-input": () => import("./entries/primitives/TagsInput"),
  "primitives/textarea": () => import("./entries/primitives/Textarea"),
};

export const componentCatalog: ComponentDescriptor[] = componentManifest.map((manifestEntry) => {
  const key = componentKey(manifestEntry.group, manifestEntry.id);
  const load = loaders[key];
  if (!load) throw new Error(`缺少组件参考 loader：${key}`);
  return { ...manifestEntry, load };
});

export const getComponentDescriptor = (group: ComponentGroup, id: string): ComponentDescriptor => {
  const descriptor = componentCatalog.find((item) => item.group === group && item.id === id);
  if (!descriptor) throw new Error(`未知组件参考：${componentKey(group, id)}`);
  return descriptor;
};
