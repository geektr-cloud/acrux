import type { Component } from "vue";
import { createRenderer, nextTick, ssrContextKey } from "vue";

export interface TestNode {
  type: string;
  text: string;
  props: Record<string, unknown>;
  children: TestNode[];
  parent: TestNode | null;
  focused: boolean;
  focus: () => void;
}

const createNode = (type: string, text = ""): TestNode => {
  const node: TestNode = {
    type,
    text,
    props: {},
    children: [],
    parent: null,
    focused: false,
    focus: () => {
      node.focused = true;
    },
  };
  return node;
};

const remove = (child: TestNode) => {
  const parent = child.parent;
  if (!parent) return;
  const index = parent.children.indexOf(child);
  if (index >= 0) parent.children.splice(index, 1);
  child.parent = null;
};

const renderer = createRenderer<TestNode, TestNode>({
  patchProp(element, key, _previous, next) {
    if (next === undefined || next === null) delete element.props[key];
    else element.props[key] = next;
  },
  insert(child, parent, anchor) {
    remove(child);
    child.parent = parent;
    if (anchor) {
      const index = parent.children.indexOf(anchor);
      parent.children.splice(index < 0 ? parent.children.length : index, 0, child);
    } else {
      parent.children.push(child);
    }
  },
  remove,
  createElement: (type) => createNode(type),
  createText: (text) => createNode("#text", text),
  createComment: (text) => createNode("#comment", text),
  setText(node, text) {
    node.text = text;
  },
  setElementText(element, text) {
    for (const child of element.children) child.parent = null;
    element.children = [];
    if (!text) return;
    const child = createNode("#text", text);
    child.parent = element;
    element.children.push(child);
  },
  parentNode: (node) => node.parent,
  nextSibling(node) {
    if (!node.parent) return null;
    const index = node.parent.children.indexOf(node);
    return node.parent.children[index + 1] ?? null;
  },
});

export const mountTestComponent = (component: Component, props: Record<string, unknown> = {}) => {
  const root = createNode("root");
  const app = renderer.createApp(component, props);
  // Vitest 以 SSR 模式转换 SFC；client renderer 仍需最小 modules context。
  app.provide(ssrContextKey, { modules: new Set<string>() });
  app.mount(root);
  return { app, root };
};

export const flushTestRender = async () => {
  for (let index = 0; index < 5; index += 1) {
    await Promise.resolve();
    await nextTick();
  }
};

export const testText = (node: TestNode): string => {
  if (node.type === "#text") return node.text;
  return node.children.map(testText).join("");
};

export const findTestNodes = (node: TestNode, predicate: (candidate: TestNode) => boolean): TestNode[] => [
  ...(predicate(node) ? [node] : []),
  ...node.children.flatMap((child) => findTestNodes(child, predicate)),
];

export const findTestButton = (root: TestNode, label: string) => {
  const button = findTestNodes(root, (node) => node.type === "button" && testText(node).includes(label))[0];
  if (!button) throw new Error(`Button not found: ${label}`);
  return button;
};

export const clickTestNode = async (node: TestNode) => {
  const handler = node.props.onClick;
  const handlers = Array.isArray(handler) ? handler : [handler];
  for (const callback of handlers) {
    if (typeof callback === "function") await callback({});
  }
  await flushTestRender();
};
