<script setup lang="ts">
import { defineComponent, h, reactive, ref, useId } from "vue";
import type { AsyncStatus } from "@geektr.cloud/acrux-core";
import { FormShell, useFormModel } from "@geektr.cloud/acrux-ui/actions";
import type { FormModelComponent } from "@geektr.cloud/acrux-ui/actions";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Field, FieldLabel } from "@geektr.cloud/acrux-ui/ui/field";
import { Input } from "@geektr.cloud/acrux-ui/ui/input";

const props = defineProps<{ scenario: string }>();
const fixture = reactive({ id: "fixture-editor", name: "已有记录" });
const closedMessage = ref("");
let loadAttempts = 0;

const DemoEditor: FormModelComponent = defineComponent({
  name: "DemoEditor",
  props: { id: { type: String, default: undefined } },
  emits: ["close"],
  setup(componentProps, { emit }) {
    const name = ref(componentProps.id ? fixture.name : "");
    const inputId = `${useId()}-form-model-name`;
    const status: AsyncStatus = reactive({ loading: false, error: undefined });
    const submit = async () => {
      status.loading = true;
      status.error = undefined;
      await Promise.resolve();
      fixture.name = name.value;
      status.loading = false;
    };

    return () =>
      h(
        FormShell,
        {
          title: componentProps.id ? `编辑 ${componentProps.id}` : "新建本地记录",
          status,
          submit,
          onClose: () => emit("close"),
        },
        {
          default: () =>
            h(Field, null, {
              default: () => [
                h(FieldLabel, { for: inputId }, () => "名称"),
                h(Input, {
                  id: inputId,
                  name: "name",
                  autocomplete: "off",
                  modelValue: name.value,
                  "onUpdate:modelValue": (value: string | number) => {
                    name.value = String(value);
                  },
                }),
              ],
            }),
        },
      );
  },
});

const loader = (): Promise<{ default: FormModelComponent }> => {
  loadAttempts += 1;
  if (props.scenario === "loading") return new Promise(() => {});
  if (props.scenario === "error-retry" && loadAttempts === 1) {
    return Promise.reject(new Error("首个本地表模块固定加载失败"));
  }
  return Promise.resolve({ default: DemoEditor });
};

const { create, update } = useFormModel(loader, {
  title: "useFormModel 本地编辑器",
  loadingText: "本地异步表单加载中…",
  errorText: "本地表单加载失败",
  retryLabel: "重新加载表单",
  onClosed: () => {
    closedMessage.value = "modal 已关闭，onClosed 已执行";
  },
});
</script>

<template>
  <div v-if="props.scenario === 'create-update'" class="grid justify-start gap-3">
    <div class="flex flex-wrap gap-2">
      <Button type="button" @click="create">create 新建</Button>
      <Button type="button" variant="outline" @click="update(fixture.id)">update 编辑 {{ fixture.id }}</Button>
    </div>
    <p class="text-xs text-muted-foreground">当前本地名称：{{ fixture.name }}。模态仅在点击后打开。</p>
  </div>

  <div v-else-if="props.scenario === 'loading'" class="grid justify-start gap-3">
    <Button type="button" @click="create">打开永不 settle 的表单</Button>
    <p class="text-xs text-muted-foreground">打开后可观察 loadingText；不会自动打开模态。</p>
  </div>

  <div v-else-if="props.scenario === 'error-retry'" class="grid justify-start gap-3">
    <Button type="button" @click="update('fixture-retry')">打开首次失败的表单</Button>
    <p class="text-xs text-muted-foreground">第一次 reject，点击重试后第二次 resolve；重试只运行 loader。</p>
  </div>

  <div v-else class="grid justify-start gap-3">
    <Button type="button" @click="update(fixture.id)">打开并测试 close</Button>
    <p role="status" class="text-xs text-muted-foreground">
      {{ closedMessage || "在编辑器内点击取消或保存，close 会关闭模态并运行 onClosed。" }}
    </p>
  </div>
</template>
