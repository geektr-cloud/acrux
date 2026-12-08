<script setup lang="ts">
import { ref, useId } from "vue";
import { Check, X } from "@lucide/vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import {
  Combobox,
  ComboboxAnchor,
  ComboboxCancel,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxViewport,
} from "@geektr.cloud/acrux-ui/ui/combobox";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";

const props = defineProps<{ scenario: string }>();
const id = useId();
const frameworks = ["Vue", "React", "Svelte", "Solid", "Angular"];
const selectedFramework = ref<string | null>("Vue");
const selectionOpen = ref(false);
const emptyValue = ref<string>("");
const emptyOpen = ref(false);
const disabledValue = ref<string>("Vue");
const disabledOpen = ref(false);
const playgroundValue = ref<string>("Svelte");
const playgroundOpen = ref(false);
</script>

<template>
  <div v-if="props.scenario === 'selection'" class="w-full max-w-sm">
    <Label :for="`${id}-framework`">选择框架</Label>
    <Combobox v-model="selectedFramework" v-model:open="selectionOpen" reset-model-value-on-clear class="mt-2">
      <ComboboxAnchor class="flex items-center gap-1">
        <ComboboxInput :id="`${id}-framework`" name="framework" placeholder="搜索框架" autocomplete="off" />
        <ComboboxCancel as-child>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="清除框架选择">
            <X aria-hidden="true" />
          </Button>
        </ComboboxCancel>
      </ComboboxAnchor>
      <ComboboxList>
        <ComboboxViewport>
          <ComboboxEmpty>没有匹配框架</ComboboxEmpty>
          <ComboboxItem
            v-for="framework in frameworks"
            :key="framework"
            :value="framework"
            :disabled="framework === 'Angular'"
          >
            <span>{{ framework }}{{ framework === "Angular" ? "（禁用）" : "" }}</span>
            <Check v-if="selectedFramework === framework" class="absolute right-2" aria-hidden="true" />
          </ComboboxItem>
        </ComboboxViewport>
      </ComboboxList>
    </Combobox>
    <Button type="button" variant="outline" size="sm" class="mt-2" @click="selectionOpen = !selectionOpen">
      {{ selectionOpen ? "关闭选项" : "打开选项" }}
    </Button>
  </div>

  <div v-else-if="props.scenario === 'empty-disabled'" class="grid w-full max-w-2xl gap-5 md:grid-cols-2">
    <div>
      <Label :for="`${id}-empty`">空结果</Label>
      <Combobox v-model="emptyValue" v-model:open="emptyOpen" class="mt-2">
        <ComboboxAnchor
          ><ComboboxInput :id="`${id}-empty`" name="empty-framework" placeholder="输入任意内容"
        /></ComboboxAnchor>
        <ComboboxList
          ><ComboboxViewport><ComboboxEmpty>没有可用结果</ComboboxEmpty></ComboboxViewport></ComboboxList
        >
      </Combobox>
      <Button type="button" variant="outline" size="sm" class="mt-2" @click="emptyOpen = !emptyOpen">
        {{ emptyOpen ? "关闭空列表" : "打开空列表" }}
      </Button>
    </div>
    <div data-disabled="true" class="group">
      <Label :for="`${id}-disabled`">整组禁用</Label>
      <Combobox v-model="disabledValue" v-model:open="disabledOpen" :disabled="true" class="mt-2">
        <ComboboxAnchor><ComboboxInput :id="`${id}-disabled`" name="disabled-framework" disabled /></ComboboxAnchor>
        <ComboboxList>
          <ComboboxViewport><ComboboxItem value="Vue">Vue</ComboboxItem></ComboboxViewport>
        </ComboboxList>
      </Combobox>
      <Button type="button" variant="outline" size="sm" class="mt-2" disabled @click="disabledOpen = true"
        >不可用操作</Button
      >
    </div>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="w-full max-w-sm">
    <Label :for="`${id}-playground`">受控框架</Label>
    <Combobox v-model="playgroundValue" v-model:open="playgroundOpen" class="mt-2">
      <ComboboxAnchor
        ><ComboboxInput :id="`${id}-playground`" name="controlled-framework" placeholder="搜索并选择"
      /></ComboboxAnchor>
      <ComboboxList>
        <ComboboxViewport>
          <ComboboxEmpty>没有匹配框架</ComboboxEmpty>
          <ComboboxItem v-for="framework in frameworks" :key="framework" :value="framework">{{
            framework
          }}</ComboboxItem>
        </ComboboxViewport>
      </ComboboxList>
    </Combobox>
    <p class="text-muted-foreground mt-2 text-xs" role="status">当前值：{{ playgroundValue || "未选择" }}</p>
    <div class="mt-2 flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="playgroundOpen = !playgroundOpen">
        {{ playgroundOpen ? "关闭" : "打开" }}
      </Button>
      <Button type="button" variant="secondary" size="sm" @click="playgroundValue = 'Vue'">设为 Vue</Button>
    </div>
  </div>
</template>
