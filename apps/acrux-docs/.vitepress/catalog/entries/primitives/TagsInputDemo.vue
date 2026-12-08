<script setup lang="ts">
import { ref, useId } from "vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";
import {
  TagsInput,
  TagsInputInput,
  TagsInputItem,
  TagsInputItemDelete,
  TagsInputItemText,
} from "@geektr.cloud/acrux-ui/ui/tags-input";

const props = defineProps<{ scenario: string }>();
const basicTags = ["Vue", "Vite"];
const itemStateTags = ["可删除", "固定"];
const disabledTags = ["整体禁用"];
const playgroundTags = ref<string[]>(["docs", "ui"]);
const basicId = useId();
const emptyId = useId();
const itemStateId = useId();
const disabledId = useId();
const playgroundId = useId();

const addPreset = () => {
  if (playgroundTags.value.length < 5 && !playgroundTags.value.includes("acrux")) {
    playgroundTags.value = [...playgroundTags.value, "acrux"];
  }
};
</script>

<template>
  <div v-if="props.scenario === 'composition'" class="grid max-w-md gap-2">
    <Label :for="basicId">技术标签</Label>
    <TagsInput :id="basicId" :default-value="basicTags" add-on-tab add-on-blur add-on-paste>
      <TagsInputItem v-for="(tag, index) in basicTags" :key="tag" :value="tag" :model-index="index">
        <TagsInputItemText />
        <TagsInputItemDelete><span aria-hidden="true" class="px-1 text-sm leading-none">×</span></TagsInputItemDelete>
      </TagsInputItem>
      <TagsInputInput placeholder="输入后按 Enter、Tab 或失焦添加" />
    </TagsInput>
    <p class="text-muted-foreground text-xs">粘贴包含逗号的文本时也会拆分标签。</p>
  </div>
  <div v-else-if="props.scenario === 'states'" class="grid max-w-md gap-5">
    <div class="grid gap-2">
      <Label :for="emptyId">空标签</Label>
      <TagsInput :id="emptyId" :default-value="[]">
        <TagsInputInput placeholder="暂无标签，输入后按 Enter" />
      </TagsInput>
    </div>
    <div class="grid gap-2">
      <Label :for="itemStateId">单项禁用</Label>
      <TagsInput :id="itemStateId" :default-value="itemStateTags">
        <TagsInputItem
          v-for="(tag, index) in itemStateTags"
          :key="tag"
          :value="tag"
          :model-index="index"
          :disabled="tag === '固定'"
        >
          <TagsInputItemText />
          <TagsInputItemDelete />
        </TagsInputItem>
        <TagsInputInput placeholder="固定标签不可删除" />
      </TagsInput>
    </div>
    <div class="grid gap-2">
      <Label :for="disabledId">整体禁用</Label>
      <TagsInput :id="disabledId" :default-value="disabledTags" disabled>
        <TagsInputItem v-for="(tag, index) in disabledTags" :key="tag" :value="tag" :model-index="index">
          <TagsInputItemText />
          <TagsInputItemDelete />
        </TagsInputItem>
        <TagsInputInput placeholder="不可输入" />
      </TagsInput>
    </div>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="grid max-w-md gap-3">
    <div class="grid gap-2">
      <Label :for="playgroundId">受控发布标签</Label>
      <TagsInput :id="playgroundId" v-model="playgroundTags" :max="5" add-on-tab>
        <TagsInputItem v-for="(tag, index) in playgroundTags" :key="tag" :value="tag" :model-index="index">
          <TagsInputItemText />
          <TagsInputItemDelete />
        </TagsInputItem>
        <TagsInputInput placeholder="最多 5 个标签" />
      </TagsInput>
    </div>
    <p class="text-muted-foreground text-xs">
      当前 {{ playgroundTags.length }} / 5 个：{{ playgroundTags.join("、") || "空" }}
    </p>
    <div class="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        :disabled="playgroundTags.includes('acrux') || playgroundTags.length >= 5"
        @click="addPreset"
      >
        添加 acrux
      </Button>
      <Button type="button" variant="outline" size="sm" @click="playgroundTags = []">清空</Button>
      <Button type="button" variant="secondary" size="sm" @click="playgroundTags = ['docs', 'ui']">恢复示例</Button>
    </div>
  </div>
</template>
