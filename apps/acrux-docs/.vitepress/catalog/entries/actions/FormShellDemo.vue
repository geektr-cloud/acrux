<script setup lang="ts">
import { reactive, ref, useId } from "vue";
import type { AsyncStatus } from "@geektr.cloud/acrux-core";
import { FormShell } from "@geektr.cloud/acrux-ui/actions";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@geektr.cloud/acrux-ui/ui/field";
import { Input } from "@geektr.cloud/acrux-ui/ui/input";

const props = defineProps<{ scenario: string }>();
const uid = useId();
const fieldId = (name: string) => `${uid}-${props.scenario}-${name}`;

const name = ref("本地示例");
const validationName = ref("");
const secondField = ref("docs");
const idleStatus: AsyncStatus = reactive({ loading: false, error: undefined });
const errorStatus: AsyncStatus = reactive({ loading: false, error: new Error("外部状态保存失败") });
const customStatus: AsyncStatus = reactive({ loading: false, error: new Error("字段组合仍由调用方负责") });
const validationErrors = ["标题不能为空"];
const lastClose = ref("");
const closedBy = ref("");

const validateFalse = () => false;
const pendingValidation = () => new Promise<boolean>(() => {});
const submitSuccess = async () => {
  await Promise.resolve();
};
const submitAndClearError = async () => {
  await Promise.resolve();
  errorStatus.error = undefined;
};
const submitAndClearCustomError = async () => {
  await Promise.resolve();
  customStatus.error = undefined;
};
const submitThrows = async () => {
  await Promise.resolve();
  throw new Error("本地提交命令抛错");
};
</script>

<template>
  <div v-if="props.scenario === 'default'" class="grid gap-3">
    <FormShell title="编辑示例" :status="idleStatus" :submit="submitSuccess" @close="lastClose = '默认场景收到 close'">
      <Field>
        <FieldLabel :for="fieldId('name')">名称</FieldLabel>
        <Input :id="fieldId('name')" v-model="name" name="name" autocomplete="off" />
      </Field>
    </FormShell>
    <p v-if="lastClose" role="status" class="text-xs text-muted-foreground">{{ lastClose }}</p>
  </div>

  <FormShell
    v-else-if="props.scenario === 'validation'"
    title="校验失败"
    :status="idleStatus"
    :validate="validateFalse"
    :submit="submitSuccess"
  >
    <Field data-invalid="true">
      <FieldLabel :for="fieldId('required-name')">标题</FieldLabel>
      <Input
        :id="fieldId('required-name')"
        v-model="validationName"
        name="title"
        autocomplete="off"
        aria-invalid="true"
        :aria-describedby="fieldId('required-name-error')"
      />
      <FieldError :id="fieldId('required-name-error')" :errors="validationErrors" />
    </Field>
  </FormShell>

  <div v-else-if="props.scenario === 'pending'" class="grid gap-3">
    <p class="text-xs text-muted-foreground">点击保存后，本地校验 Promise 永不 settle，用于观察内部 pending。</p>
    <FormShell title="等待校验" :status="idleStatus" :validate="pendingValidation" :submit="submitSuccess">
      <Field>
        <FieldLabel :for="fieldId('pending-name')">名称</FieldLabel>
        <Input :id="fieldId('pending-name')" v-model="name" name="name" autocomplete="off" />
      </Field>
    </FormShell>
  </div>

  <div v-else-if="props.scenario === 'status-error'" class="grid gap-3">
    <FormShell
      title="外部错误状态"
      :status="errorStatus"
      :submit="submitAndClearError"
      @close="lastClose = '错误清除后收到 close'"
    >
      <Field>
        <FieldLabel :for="fieldId('error-name')">名称</FieldLabel>
        <Input :id="fieldId('error-name')" v-model="name" name="name" autocomplete="off" />
      </Field>
    </FormShell>
    <p v-if="lastClose" role="status" class="text-xs text-muted-foreground">{{ lastClose }}</p>
  </div>

  <FormShell v-else-if="props.scenario === 'throw'" title="提交抛错" :status="idleStatus" :submit="submitThrows">
    <Field>
      <FieldLabel :for="fieldId('throw-name')">名称</FieldLabel>
      <Input :id="fieldId('throw-name')" v-model="name" name="name" autocomplete="off" />
    </Field>
  </FormShell>

  <div v-else-if="props.scenario === 'success'" class="grid gap-3">
    <FormShell
      v-if="!closedBy"
      title="成功提交"
      :status="idleStatus"
      :submit="submitSuccess"
      @close="closedBy = '保存成功，close 已触发'"
    >
      <Field>
        <FieldLabel :for="fieldId('success-name')">名称</FieldLabel>
        <Input :id="fieldId('success-name')" v-model="name" name="name" autocomplete="off" />
      </Field>
    </FormShell>
    <template v-else>
      <p role="status" class="text-xs">{{ closedBy }}</p>
      <Button type="button" variant="outline" size="sm" @click="closedBy = ''">重新打开示例</Button>
    </template>
  </div>

  <div v-else-if="props.scenario === 'cancel'" class="grid gap-3">
    <FormShell
      v-if="!closedBy"
      title="取消提交"
      :status="idleStatus"
      :validate="validateFalse"
      :submit="submitThrows"
      @close="closedBy = '取消未运行 validate/submit，close 已触发'"
    >
      <Field>
        <FieldLabel :for="fieldId('cancel-name')">名称</FieldLabel>
        <Input :id="fieldId('cancel-name')" v-model="name" name="name" autocomplete="off" />
      </Field>
    </FormShell>
    <template v-else>
      <p role="status" class="text-xs">{{ closedBy }}</p>
      <Button type="button" variant="outline" size="sm" @click="closedBy = ''">重新打开示例</Button>
    </template>
  </div>

  <div v-else class="grid gap-3">
    <FormShell
      title="应用文档设置"
      :status="customStatus"
      :submit="submitAndClearCustomError"
      save-label="应用更改"
      saving-label="正在应用…"
      cancel-label="返回列表"
      error-title="无法应用更改"
      unknown-error-text="发生了未分类的本地错误"
      @close="lastClose = '自定义场景收到 close'"
    >
      <Field>
        <FieldLabel :for="fieldId('custom-name')">显示名称</FieldLabel>
        <FieldDescription>默认 slot 可以组合任意字段与说明。</FieldDescription>
        <Input :id="fieldId('custom-name')" v-model="name" name="displayName" autocomplete="off" />
      </Field>
      <Field>
        <FieldLabel :for="fieldId('custom-slug')">路径标识</FieldLabel>
        <Input :id="fieldId('custom-slug')" v-model="secondField" name="slug" autocomplete="off" />
      </Field>
    </FormShell>
    <p v-if="lastClose" role="status" class="text-xs text-muted-foreground">{{ lastClose }}</p>
  </div>
</template>
