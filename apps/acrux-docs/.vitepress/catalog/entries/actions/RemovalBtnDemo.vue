<script setup lang="ts">
import { reactive, ref } from "vue";
import type { AsyncStatus, Removal } from "@geektr.cloud/acrux-core";
import { RemovalBtn } from "@geektr.cloud/acrux-ui/actions";

const props = defineProps<{ scenario: string }>();
type Mode = "success" | "failure" | "loading";

const createRemoval = (mode: Mode): Removal<unknown> => {
  const status: AsyncStatus = reactive({ loading: false, error: undefined });
  const source = ref<unknown>({ id: "fixture-removal", title: "固定示例记录" });
  const sourceStatus: AsyncStatus = reactive({ loading: false, error: undefined });
  const reload = async () => {
    await Promise.resolve();
  };
  const remove = async () => {
    status.loading = true;
    status.error = undefined;
    if (mode === "loading") {
      await new Promise<void>(() => {});
      return;
    }
    await Promise.resolve();
    if (mode === "failure") status.error = new Error("本地删除失败，确认层保持开放");
    else source.value = undefined;
    status.loading = false;
  };
  return [status, remove, [source, sourceStatus, reload]];
};

const mode: Mode = props.scenario === "loading" ? "loading" : props.scenario === "failure" ? "failure" : "success";
const removal = createRemoval(mode);
const removedMessage = ref("");
const markRemoved = () => {
  removedMessage.value = "removed 已触发；本地 fixture 已移除";
};
</script>

<template>
  <div v-if="props.scenario === 'closed'" class="grid justify-start gap-2">
    <RemovalBtn label="删除记录" message="确定删除固定示例记录？" :ctx="removal" @removed="markRemoved" />
    <p class="text-xs text-muted-foreground">确认层当前关闭，尚未执行 remove。</p>
  </div>

  <div v-else-if="props.scenario === 'open'" class="grid justify-start gap-2">
    <RemovalBtn label="打开删除确认" message="取消不会删除这条记录。" :ctx="removal" @removed="markRemoved" />
    <p class="text-xs text-muted-foreground">点击触发器打开，再点击取消或触发器关闭。</p>
  </div>

  <div v-else-if="props.scenario === 'buttons'" class="grid justify-start gap-2">
    <RemovalBtn
      label="用文字按钮确认"
      action-layout="buttons"
      message="确认和取消都使用文字按钮。"
      :ctx="removal"
      @removed="markRemoved"
    />
    <p class="text-xs text-muted-foreground">打开后，确认层显示“确认删除 / 取消”文字按钮。</p>
  </div>

  <div v-else-if="props.scenario === 'loading'" class="grid justify-start gap-2">
    <RemovalBtn label="删除并等待" message="确认后 remove 永不 settle。" :ctx="removal" @removed="markRemoved" />
    <p class="text-xs text-muted-foreground">点击触发器，再点击确认；loading 时无法关闭。</p>
  </div>

  <div v-else-if="props.scenario === 'failure'" class="grid justify-start gap-2">
    <RemovalBtn label="尝试删除" message="这次本地删除会失败。" :ctx="removal" @removed="markRemoved" />
    <p class="text-xs text-muted-foreground">打开并确认后，错误出现且确认层仍在。</p>
  </div>

  <div v-else class="grid justify-start gap-2">
    <RemovalBtn label="删除并观察事件" message="确认成功删除固定记录？" :ctx="removal" @removed="markRemoved" />
    <p role="status" class="text-xs text-muted-foreground">{{ removedMessage || "尚未收到 removed" }}</p>
  </div>
</template>
