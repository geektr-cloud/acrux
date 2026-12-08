<script setup lang="ts">
import { onMounted, ref, useId } from "vue";
import { JsonTextArea } from "@geektr.cloud/acrux-ui/fields";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const idPrefix = useId();
const fieldId = (name: string) => `${idPrefix}-${name}`;

const validValue = ref<unknown>({ enabled: true, retries: 2 });
const validInvalid = ref(false);
const invalidValue = ref<unknown>({ status: "last valid value" });
const invalidState = ref(false);
const invalidHost = ref<HTMLElement | null>(null);
const externalValue = ref<unknown>({ revision: 1, enabled: true });
const externalInvalid = ref(false);
const externalUpdates = [
  { revision: 2, enabled: false, regions: ["local-a", "local-b"] },
  { revision: 3, enabled: true, regions: [] },
] as const;
let externalIndex = 0;
const disabledValue = ref<unknown>({ readonly: true, values: [1, 2, 3] });
const errorSlotValue = ref<unknown>({ enabled: true });
const errorSlotInvalid = ref(false);
const errorSlotHost = ref<HTMLElement | null>(null);

const setDraft = (host: HTMLElement | null, value: string) => {
  const control = host?.querySelector("textarea");
  if (!(control instanceof HTMLTextAreaElement)) return;
  control.value = value;
  control.dispatchEvent(new Event("input", { bubbles: true }));
};

const updateExternal = () => {
  const next = externalUpdates[externalIndex % externalUpdates.length];
  externalIndex += 1;
  if (next) externalValue.value = next;
};
const repairInvalid = () => setDraft(invalidHost.value, JSON.stringify({ fixed: true }, null, 2));

onMounted(() => {
  if (props.scenario === "invalid") setDraft(invalidHost.value, "{");
  if (props.scenario === "error-slot") setDraft(errorSlotHost.value, "{");
});
</script>

<template>
  <div v-if="props.scenario === 'valid'" class="flex flex-col gap-2">
    <label :for="fieldId('valid')" class="text-xs font-medium">JSON 配置</label>
    <JsonTextArea :id="fieldId('valid')" v-model="validValue" @update:invalid="validInvalid = $event" />
    <output aria-live="polite" class="text-xs text-muted-foreground">
      invalid={{ validInvalid }}；model={{ JSON.stringify(validValue) }}
    </output>
  </div>

  <div v-else-if="props.scenario === 'invalid'" ref="invalidHost" class="flex flex-col gap-2">
    <label :for="fieldId('invalid')" class="text-xs font-medium">保留无效草稿</label>
    <JsonTextArea
      :id="fieldId('invalid')"
      v-model="invalidValue"
      invalid-text="草稿不是有效 JSON；上一个有效 model 保持不变"
      @update:invalid="invalidState = $event"
    />
    <Button type="button" variant="outline" size="sm" class="w-fit" @click="repairInvalid">用本地命令修复草稿</Button>
    <output aria-live="polite" class="text-xs text-muted-foreground">
      invalid={{ invalidState }}；model={{ JSON.stringify(invalidValue) }}
    </output>
  </div>

  <div v-else-if="props.scenario === 'external-update'" class="flex flex-col gap-2">
    <label :for="fieldId('external')" class="text-xs font-medium">外部受控 JSON</label>
    <JsonTextArea :id="fieldId('external')" v-model="externalValue" @update:invalid="externalInvalid = $event" />
    <Button type="button" variant="outline" size="sm" class="w-fit" @click="updateExternal">
      载入下一份外部 model
    </Button>
    <output aria-live="polite" class="text-xs text-muted-foreground">
      invalid={{ externalInvalid }}；{{ JSON.stringify(externalValue) }}
    </output>
  </div>

  <div v-else-if="props.scenario === 'disabled'" class="flex flex-col gap-2">
    <label :for="fieldId('disabled')" class="text-xs font-medium">只读配置</label>
    <JsonTextArea :id="fieldId('disabled')" v-model="disabledValue" disabled />
  </div>

  <div v-else-if="props.scenario === 'error-slot'" ref="errorSlotHost" class="flex flex-col gap-2">
    <label :for="fieldId('error-slot')" class="text-xs font-medium">自定义错误内容</label>
    <JsonTextArea
      :id="fieldId('error-slot')"
      v-model="errorSlotValue"
      invalid-text="不会显示的默认错误"
      @update:invalid="errorSlotInvalid = $event"
    >
      <template #error>自定义错误槽：请检查引号、逗号与括号。</template>
    </JsonTextArea>
    <output aria-live="polite" class="text-xs text-muted-foreground">invalid={{ errorSlotInvalid }}</output>
  </div>
</template>
