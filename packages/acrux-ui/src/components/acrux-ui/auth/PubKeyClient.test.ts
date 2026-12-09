import type { App } from "vue";
import { defineComponent, h, ref } from "vue";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clickTestNode,
  findTestButton,
  findTestNodes,
  flushTestRender,
  mountTestComponent,
  testText,
  type TestNode,
} from "../../../testing/renderer";
import PubKeyClient from "./PubKeyClient.vue";
import type { PubKeyClientSubmitPayload } from "./types";

vi.mock("../../ui/textarea", async () => {
  const { defineComponent, h } = await import("vue");
  return {
    Textarea: defineComponent({
      name: "TestTextarea",
      inheritAttrs: false,
      props: { modelValue: { type: [String, Number], default: "" } },
      emits: ["update:modelValue"],
      setup(props, { attrs, emit }) {
        return () =>
          h("textarea", {
            ...attrs,
            "data-slot": "textarea",
            value: props.modelValue,
            onInput: (event: Event) => emit("update:modelValue", (event.target as HTMLTextAreaElement).value),
          });
      },
    }),
  };
});

const PUBLIC_KEY = {
  fingerprint: "ABCD1234EF567890ABCD1234EF567890ABCD1234",
  armoredKey: "-----BEGIN PGP PUBLIC KEY BLOCK-----",
  suggested_usernames: ["root"],
};

const apps: App[] = [];

beforeEach(() => {
  vi.stubGlobal("HTMLButtonElement", class HTMLButtonElement {});
  vi.stubGlobal("HTMLHeadingElement", class HTMLHeadingElement {});
});

afterEach(() => {
  for (const app of apps.splice(0)) app.unmount();
  vi.unstubAllGlobals();
});

interface ClientOptions {
  message?: string;
  loading?: boolean;
  onSubmit?: (payload: PubKeyClientSubmitPayload) => void;
}

const mountClient = (options: ClientOptions = {}) => {
  const message = ref(options.message ?? "hello");
  const loading = ref(options.loading ?? false);
  const onSubmit = options.onSubmit ?? vi.fn();
  const Host = defineComponent({
    setup: () => () =>
      h(PubKeyClient, {
        message: message.value,
        publicKeys: [PUBLIC_KEY],
        loading: loading.value,
        variant: "page",
        onSubmit,
      }),
  });
  const mounted = mountTestComponent(Host);
  apps.push(mounted.app);
  return { ...mounted, loading, message, onSubmit };
};

const findOne = (root: TestNode, predicate: (node: TestNode) => boolean): TestNode => {
  const node = findTestNodes(root, predicate)[0];
  if (!node) throw new Error("Test node not found");
  return node;
};

const continueToSignature = async (root: TestNode) => {
  await clickTestNode(findTestButton(root, "继续提交签名"));
};

const updateSignature = async (root: TestNode, value: string) => {
  const textarea = findOne(root, (node) => node.type === "textarea");
  const handler = textarea.props.onInput;
  if (typeof handler !== "function") throw new Error("Signature input handler not found");
  handler({ target: { value } });
  await flushTestRender();
};

const submit = async (root: TestNode) => {
  const form = findOne(root, (node) => node.props["data-slot"] === "form");
  const handler = form.props.onSubmit;
  if (typeof handler !== "function") throw new Error("Submit handler not found");
  const event = { preventDefault: vi.fn() };
  handler(event);
  await flushTestRender();
  expect(event.preventDefault).toHaveBeenCalledOnce();
};

describe("PubKeyClient", () => {
  it("switches between byte-preserving POSIX and PowerShell commands", async () => {
    const { root } = mountClient({ message: "it's $HOME" });
    const command = () => testText(findOne(root, (node) => node.props["data-slot"] === "command-text"));

    expect(command()).toContain("echo -n 'it'\\''s $HOME'");
    expect(command()).toContain("--detach-sign --armor");

    await clickTestNode(findTestButton(root, "PowerShell"));

    expect(command()).toContain("$m='it''s $HOME'");
    expect(command()).toContain("[Text.UTF8Encoding]::new($false)");
    expect(command()).not.toContain("echo -n");
    expect(findTestButton(root, "PowerShell").props["aria-selected"]).toBe(true);
  });

  it("focuses validation errors and submits a complete signature once per lock window", async () => {
    const onSubmit = vi.fn();
    const { root } = mountClient({ onSubmit });
    await continueToSignature(root);
    await submit(root);

    const alert = findOne(root, (node) => node.props["data-slot"] === "error");
    expect(testText(alert)).toContain("请粘贴 armored 签名");
    expect(alert.focused).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();

    const signature = "-----BEGIN PGP SIGNATURE-----\npayload\n-----END PGP SIGNATURE-----";
    await updateSignature(root, signature);
    await submit(root);
    await submit(root);

    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit).toHaveBeenCalledWith({ fingerprint: PUBLIC_KEY.fingerprint, signature });
  });

  it("blocks submission while externally busy", async () => {
    const onSubmit = vi.fn();
    const { root, loading } = mountClient({ onSubmit });
    await continueToSignature(root);
    await updateSignature(root, "armored signature");

    loading.value = true;
    await flushTestRender();
    expect(findOne(root, (node) => node.props["data-slot"] === "submit").props.disabled).toBe(true);
    await submit(root);

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("resets the unlocked step and clears the old signature when the message changes", async () => {
    const { root, message } = mountClient();
    await continueToSignature(root);
    await updateSignature(root, "old signature");

    message.value = "replacement message";
    await flushTestRender();

    expect(findTestNodes(root, (node) => node.props["data-slot"] === "step-command")).toHaveLength(1);
    expect(findTestNodes(root, (node) => node.props["data-slot"] === "step-signature")).toHaveLength(0);
    expect(testText(findOne(root, (node) => node.props["data-slot"] === "command-text"))).toContain(
      "replacement message",
    );

    await continueToSignature(root);
    expect(findOne(root, (node) => node.type === "textarea").props.value).toBe("");
  });
});
