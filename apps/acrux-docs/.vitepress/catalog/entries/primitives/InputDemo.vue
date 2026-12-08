<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Input } from "@geektr.cloud/acrux-ui/ui/input";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";

const props = defineProps<{ scenario: string }>();
const id = useId();
const playgroundValue = ref("Acrux");
const playgroundDisabled = ref(false);
const playgroundInvalid = ref(false);
const playgroundDescription = computed(() =>
  playgroundInvalid.value ? `${id}-playground-help ${id}-playground-error` : `${id}-playground-help`,
);
</script>

<template>
  <div v-if="props.scenario === 'states'" class="grid w-full max-w-md gap-4">
    <div class="grid gap-2">
      <Label :for="`${id}-default`">默认输入</Label>
      <Input :id="`${id}-default`" name="default-input" default-value="固定内容" />
    </div>
    <div class="grid gap-2">
      <Label :for="`${id}-placeholder`">占位提示</Label>
      <Input :id="`${id}-placeholder`" name="placeholder-input" placeholder="仅作格式提示" />
    </div>
    <div class="grid gap-2" data-disabled="true">
      <Label :for="`${id}-disabled`">禁用输入</Label>
      <Input :id="`${id}-disabled`" name="disabled-input" default-value="不可编辑" disabled />
    </div>
    <div class="grid gap-2">
      <Label :for="`${id}-invalid`">无效输入</Label>
      <Input
        :id="`${id}-invalid`"
        name="invalid-input"
        default-value="?"
        aria-invalid="true"
        :aria-describedby="`${id}-invalid-error`"
      />
      <p :id="`${id}-invalid-error`" class="text-destructive text-xs" role="alert">请输入至少两个字符。</p>
    </div>
  </div>

  <div v-else-if="props.scenario === 'types'" class="grid w-full max-w-md gap-4">
    <div class="grid gap-2">
      <Label :for="`${id}-email`">Email</Label>
      <Input :id="`${id}-email`" name="email" type="email" default-value="docs@example.com" autocomplete="email" />
    </div>
    <div class="grid gap-2">
      <Label :for="`${id}-password`">Password</Label>
      <Input
        :id="`${id}-password`"
        name="password"
        type="password"
        default-value="fixed-demo-password"
        autocomplete="new-password"
      />
    </div>
    <div class="grid gap-2">
      <Label :for="`${id}-file`">File</Label>
      <Input :id="`${id}-file`" name="attachment" type="file" />
    </div>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="grid w-full max-w-md gap-3">
    <div class="grid gap-2" :data-disabled="playgroundDisabled">
      <Label :for="`${id}-playground`">受控用户名</Label>
      <Input
        :id="`${id}-playground`"
        v-model="playgroundValue"
        name="username"
        autocomplete="username"
        autocorrect="off"
        autocapitalize="none"
        :spellcheck="false"
        :disabled="playgroundDisabled"
        :aria-invalid="playgroundInvalid"
        :aria-describedby="playgroundDescription"
      />
      <p :id="`${id}-playground-help`" class="text-muted-foreground text-xs">当前值：{{ playgroundValue || "空" }}</p>
      <p v-if="playgroundInvalid" :id="`${id}-playground-error`" class="text-destructive text-xs" role="alert">
        示例错误：用户名需要修正。
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        :aria-pressed="playgroundDisabled"
        @click="playgroundDisabled = !playgroundDisabled"
      >
        disabled：{{ playgroundDisabled ? "开" : "关" }}
      </Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        :aria-pressed="playgroundInvalid"
        @click="playgroundInvalid = !playgroundInvalid"
      >
        error：{{ playgroundInvalid ? "开" : "关" }}
      </Button>
      <Button type="button" variant="ghost" size="sm" @click="playgroundValue = ''">清空值</Button>
    </div>
  </div>
</template>
