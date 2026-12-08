<script setup lang="ts">
import { computed, ref, useId } from "vue";
import { Copy, Link2, Search, X } from "@lucide/vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@geektr.cloud/acrux-ui/ui/input-group";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";

const props = defineProps<{ scenario: string }>();
const id = useId();
const buttonSizes = ["xs", "sm", "icon-xs", "icon-sm"] as const;
const buttonVariants = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const;
const clearableValue = ref("可清空内容");
const playgroundValue = ref("Acrux");
const playgroundDisabled = ref(false);
const playgroundInvalid = ref(false);
const playgroundDescription = computed(() =>
  playgroundInvalid.value ? `${id}-playground-help ${id}-playground-error` : `${id}-playground-help`,
);
</script>

<template>
  <div v-if="props.scenario === 'addons'" class="grid w-full max-w-xl gap-4">
    <div class="grid gap-2">
      <Label :for="`${id}-inline`">Inline addons</Label>
      <InputGroup>
        <InputGroupAddon align="inline-start"
          ><InputGroupText><Search aria-hidden="true" />搜索</InputGroupText></InputGroupAddon
        >
        <InputGroupInput :id="`${id}-inline`" name="inline-search" placeholder="输入关键词" />
        <InputGroupAddon align="inline-end"
          ><InputGroupText><kbd>⌘ K</kbd></InputGroupText></InputGroupAddon
        >
      </InputGroup>
    </div>
    <div class="grid gap-2">
      <Label :for="`${id}-block-start`">Block start</Label>
      <InputGroup>
        <InputGroupAddon align="block-start"
          ><InputGroupText><Link2 aria-hidden="true" />https://</InputGroupText></InputGroupAddon
        >
        <InputGroupInput :id="`${id}-block-start`" name="site" default-value="acrux.geektr.cloud" />
      </InputGroup>
    </div>
    <div class="grid gap-2">
      <Label :for="`${id}-block-end`">Block end + textarea</Label>
      <InputGroup>
        <InputGroupTextarea :id="`${id}-block-end`" name="summary" default-value="固定多行内容" />
        <InputGroupAddon align="block-end"><InputGroupText>块级后置说明</InputGroupText></InputGroupAddon>
      </InputGroup>
    </div>
  </div>

  <div v-else-if="props.scenario === 'buttons'" class="grid w-full max-w-xl gap-4 md:grid-cols-2">
    <div v-for="size in buttonSizes" :key="size" class="grid gap-2">
      <Label :for="`${id}-button-${size}`">{{ size }}</Label>
      <InputGroup>
        <InputGroupInput :id="`${id}-button-${size}`" :name="`copy-${size}`" default-value="固定值" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton :size="size" :aria-label="`${size} 复制固定值`"
            ><Copy aria-hidden="true"
          /></InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  </div>

  <div v-else-if="props.scenario === 'button-variants'" class="grid w-full max-w-xl gap-4 md:grid-cols-2">
    <div v-for="variant in buttonVariants" :key="variant" class="grid gap-2">
      <Label :for="`${id}-variant-${variant}`">{{ variant }}</Label>
      <InputGroup>
        <InputGroupInput :id="`${id}-variant-${variant}`" :name="`variant-${variant}`" default-value="固定值" />
        <InputGroupAddon align="inline-end"
          ><InputGroupButton :variant="variant">操作</InputGroupButton></InputGroupAddon
        >
      </InputGroup>
    </div>
  </div>

  <div v-else-if="props.scenario === 'states'" class="grid w-full max-w-xl gap-4">
    <div class="grid gap-2" data-disabled="true">
      <Label :for="`${id}-disabled`">禁用组</Label>
      <InputGroup>
        <InputGroupAddon><InputGroupText>只读</InputGroupText></InputGroupAddon>
        <InputGroupInput :id="`${id}-disabled`" name="disabled-group" default-value="不可编辑" disabled />
      </InputGroup>
    </div>
    <div class="grid gap-2">
      <Label :for="`${id}-invalid`">错误组</Label>
      <InputGroup>
        <InputGroupInput
          :id="`${id}-invalid`"
          name="invalid-group"
          default-value="?"
          aria-invalid="true"
          :aria-describedby="`${id}-invalid-error`"
        />
        <InputGroupAddon align="inline-end"><InputGroupText>无效</InputGroupText></InputGroupAddon>
      </InputGroup>
      <p :id="`${id}-invalid-error`" class="text-destructive text-xs" role="alert">请输入至少两个字符。</p>
    </div>
    <div class="grid gap-2">
      <Label :for="`${id}-clearable`">按钮操作</Label>
      <InputGroup>
        <InputGroupInput :id="`${id}-clearable`" v-model="clearableValue" name="clearable-group" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton size="icon-xs" aria-label="清空可编辑内容" @click="clearableValue = ''"
            ><X aria-hidden="true"
          /></InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="grid w-full max-w-xl gap-3">
    <div class="grid gap-2" :data-disabled="playgroundDisabled">
      <Label :for="`${id}-playground`">受控输入组</Label>
      <InputGroup>
        <InputGroupAddon><InputGroupText>名称</InputGroupText></InputGroupAddon>
        <InputGroupInput
          :id="`${id}-playground`"
          v-model="playgroundValue"
          name="controlled-group"
          :disabled="playgroundDisabled"
          :aria-invalid="playgroundInvalid"
          :aria-describedby="playgroundDescription"
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-sm"
            aria-label="清空受控输入组"
            :disabled="playgroundDisabled"
            @click="playgroundValue = ''"
          >
            <X aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <p :id="`${id}-playground-help`" class="text-muted-foreground text-xs">当前值：{{ playgroundValue || "空" }}</p>
      <p v-if="playgroundInvalid" :id="`${id}-playground-error`" class="text-destructive text-xs" role="alert">
        示例错误：内容需要修正。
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
    </div>
  </div>
</template>
