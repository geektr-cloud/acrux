<script setup lang="ts">
import { ref, useId } from "vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";
import { Textarea } from "@geektr.cloud/acrux-ui/ui/textarea";

const props = defineProps<{ scenario: string }>();
const initialDraft = "第一行固定内容。\n第二行保留换行，并通过 v-model 更新。";
const draft = ref(initialDraft);
const basicId = useId();
const basicHintId = useId();
const disabledId = useId();
const readonlyId = useId();
const invalidId = useId();
const invalidErrorId = useId();
const playgroundId = useId();
const playgroundHintId = useId();
</script>

<template>
  <div v-if="props.scenario === 'basic'" class="grid max-w-lg gap-2">
    <Label :for="basicId">版本说明</Label>
    <p :id="basicHintId" class="text-muted-foreground text-xs">填写固定示例说明，最多 160 个字符。</p>
    <Textarea
      :id="basicId"
      :aria-describedby="basicHintId"
      name="release-notes"
      default-value="支持多行输入。\n可以换行并继续使用原生文本编辑能力。"
      :rows="4"
      :maxlength="160"
    />
  </div>
  <div v-else-if="props.scenario === 'states'" class="grid max-w-lg gap-5">
    <div class="grid gap-2">
      <Label :for="disabledId">禁用内容</Label>
      <Textarea :id="disabledId" model-value="禁用状态不可编辑。" :rows="2" disabled />
    </div>
    <div class="grid gap-2">
      <Label :for="readonlyId">只读内容</Label>
      <Textarea :id="readonlyId" model-value="只读状态仍可聚焦并复制文本。" :rows="2" readonly />
    </div>
    <div class="grid gap-2">
      <Label :for="invalidId">简短摘要</Label>
      <Textarea
        :id="invalidId"
        :aria-describedby="invalidErrorId"
        aria-invalid="true"
        model-value="短"
        :rows="2"
        :minlength="10"
      />
      <p :id="invalidErrorId" class="text-destructive text-xs">至少输入 10 个字符。</p>
    </div>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="grid max-w-lg gap-2">
    <Label :for="playgroundId">受控发布草稿</Label>
    <p :id="playgroundHintId" class="text-muted-foreground text-xs">
      {{ draft.length }} / 120 字符；清空不会标记无效。
    </p>
    <Textarea
      :id="playgroundId"
      v-model="draft"
      :aria-describedby="playgroundHintId"
      name="controlled-draft"
      :rows="5"
      :maxlength="120"
      placeholder="输入多行草稿"
    />
    <div class="flex gap-2">
      <Button type="button" variant="outline" size="sm" @click="draft = initialDraft">恢复示例</Button>
      <Button type="button" variant="outline" size="sm" @click="draft = ''">清空</Button>
    </div>
  </div>
</template>
