<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import type { Ref } from "vue";
import type { AsyncStatus, BaseId, Removal } from "@geektr.cloud/acrux-core";
import { ConfirmPopover, useConfirmPopover } from "@geektr.cloud/acrux-ui/actions";
import type { ConfirmAction } from "@geektr.cloud/acrux-ui/actions";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
type Mode = "success" | "failure" | "loading";
type Fixture = { id: string; name: string };

const createAction = (mode: Mode): ConfirmAction => {
  const status: AsyncStatus = reactive({ loading: mode === "loading", error: undefined });
  const execute = async () => {
    if (mode === "loading") {
      await new Promise<void>(() => {});
      return;
    }
    status.loading = true;
    status.error = undefined;
    await Promise.resolve();
    if (mode === "failure") status.error = new Error("本地确认命令失败");
    status.loading = false;
  };
  return [status, execute];
};

const mode: Mode = props.scenario === "loading" ? "loading" : props.scenario === "failure" ? "failure" : "success";
const action = createAction(mode);
const open = ref(props.scenario !== "closed" && props.scenario !== "composable");
const removedMessage = ref("");
const markRemoved = () => {
  removedMessage.value = "removed 已触发，open 已更新为 false";
};

const remaining = ref<Fixture[]>([
  { id: "fixture-a", name: "记录 A" },
  { id: "fixture-b", name: "记录 B" },
]);
const flowRemovedMessage = ref("");
const flow = useConfirmPopover<Fixture>({
  message: (item) => `确定删除${item?.name ?? "当前记录"}？`,
  useRemoval: (id: Ref<BaseId | undefined>): Removal<Fixture | undefined> => {
    const status: AsyncStatus = reactive({ loading: false, error: undefined });
    const sourceStatus: AsyncStatus = reactive({ loading: false, error: undefined });
    const source = computed(() => remaining.value.find((item) => item.id === id.value));
    const reload = async () => {
      await Promise.resolve();
    };
    const remove = async () => {
      status.loading = true;
      status.error = undefined;
      await Promise.resolve();
      remaining.value = remaining.value.filter((item) => item.id !== id.value);
      status.loading = false;
    };
    return [status, remove, [source, sourceStatus, reload]];
  },
  onRemoved: () => {
    flowRemovedMessage.value = "useConfirmPopover 的 onRemoved 已执行";
  },
});
const openFlow = (event: Event, id: string) => flow.open(event, id);
</script>

<template>
  <div v-if="props.scenario === 'closed'" class="grid justify-start gap-2">
    <ConfirmPopover v-model:open="open" message="打开后可以确认或取消。" :ctx="action">
      <template #trigger><Button type="button" variant="outline">打开确认</Button></template>
    </ConfirmPopover>
    <p class="text-xs text-muted-foreground">open={{ open }}</p>
  </div>

  <div v-else-if="props.scenario === 'open'" class="grid justify-start gap-2">
    <ConfirmPopover v-model:open="open" message="这个确认层初始为打开。" :ctx="action">
      <template #trigger><Button type="button" variant="outline">受控触发器</Button></template>
    </ConfirmPopover>
    <p class="text-xs text-muted-foreground">open={{ open }}；取消不会执行命令。</p>
  </div>

  <div v-else-if="props.scenario === 'buttons'" class="grid justify-start gap-2">
    <ConfirmPopover v-model:open="open" action-layout="buttons" message="这个确认层使用文字按钮。" :ctx="action">
      <template #trigger><Button type="button" variant="outline">打开文字按钮确认</Button></template>
    </ConfirmPopover>
    <p class="text-xs text-muted-foreground">actionLayout=buttons；loading 时仅 Spinner 保留在确认按钮内。</p>
  </div>

  <div v-else-if="props.scenario === 'loading'" class="grid justify-start gap-2">
    <ConfirmPopover v-model:open="open" message="正在处理固定命令。" :ctx="action">
      <template #trigger><Button type="button" variant="outline">查看 loading</Button></template>
    </ConfirmPopover>
    <p class="text-xs text-muted-foreground">确认按钮显示 Spinner，关闭路径被门禁。</p>
  </div>

  <div v-else-if="props.scenario === 'failure'" class="grid justify-start gap-2">
    <ConfirmPopover v-model:open="open" message="确认后会得到本地错误。" :ctx="action">
      <template #trigger><Button type="button" variant="destructive">尝试失败命令</Button></template>
    </ConfirmPopover>
    <p class="text-xs text-muted-foreground">点击确认；open={{ open }} 应保持 true。</p>
  </div>

  <div v-else-if="props.scenario === 'success'" class="grid justify-start gap-2">
    <ConfirmPopover v-model:open="open" message="确认成功关闭这个气泡？" :ctx="action" @removed="markRemoved">
      <template #trigger><Button type="button">重新打开成功流程</Button></template>
    </ConfirmPopover>
    <p role="status" class="text-xs text-muted-foreground">{{ removedMessage || "点击确认以触发 removed" }}</p>
  </div>

  <div v-else class="grid gap-3">
    <flow.ConfirmPopover />
    <div class="flex flex-wrap gap-2">
      <Button
        v-for="item in remaining"
        :key="item.id"
        type="button"
        variant="outline"
        size="sm"
        @click="openFlow($event, item.id)"
      >
        删除{{ item.name }}
      </Button>
    </div>
    <p role="status" class="text-xs text-muted-foreground">
      {{ flowRemovedMessage || `剩余 ${remaining.length} 条；点击任一行记录锚点与 id` }}
    </p>
  </div>
</template>
