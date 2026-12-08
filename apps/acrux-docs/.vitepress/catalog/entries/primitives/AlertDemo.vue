<script setup lang="ts">
import { computed, ref } from "vue";
import { CircleCheck, Info, TriangleAlert, X } from "@lucide/vue";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@geektr.cloud/acrux-ui/ui/alert";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const variants = ["default", "destructive"] as const;
const playgroundVariant = ref<(typeof variants)[number]>("default");
const playgroundVisible = ref(true);
const compositionVisible = ref(true);
const playgroundLabel = computed(() => `当前 ${playgroundVariant.value}，点击切换`);

function nextVariant() {
  const index = variants.indexOf(playgroundVariant.value);
  playgroundVariant.value = variants[(index + 1) % variants.length] ?? "default";
}
</script>

<template>
  <div v-if="props.scenario === 'variants'" class="grid w-full max-w-xl gap-3">
    <Alert>
      <Info aria-hidden="true" />
      <AlertTitle>默认提示</AlertTitle>
      <AlertDescription>配置已保存在本地 fixture 中。</AlertDescription>
    </Alert>
    <Alert variant="destructive">
      <TriangleAlert aria-hidden="true" />
      <AlertTitle>无法保存</AlertTitle>
      <AlertDescription>名称包含不支持的字符，请修正后重试。</AlertDescription>
    </Alert>
  </div>

  <div v-else-if="props.scenario === 'composition'" class="w-full max-w-xl">
    <Alert v-if="compositionVisible">
      <CircleCheck aria-hidden="true" />
      <AlertTitle>发布检查完成</AlertTitle>
      <AlertDescription>
        <p>标题、说明与操作均为可替换的默认插槽。</p>
        <p>所有数据均为固定示例。</p>
      </AlertDescription>
      <AlertAction>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="关闭发布提示"
          @click="compositionVisible = false"
        >
          <X aria-hidden="true" />
        </Button>
      </AlertAction>
    </Alert>
    <Button v-else type="button" variant="outline" size="sm" @click="compositionVisible = true">恢复提示</Button>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="grid w-full max-w-xl gap-3">
    <Alert v-if="playgroundVisible" :variant="playgroundVariant">
      <Info aria-hidden="true" />
      <AlertTitle>受控提示</AlertTitle>
      <AlertDescription>变体和可见性均由本地状态控制。</AlertDescription>
      <AlertAction>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="关闭受控提示"
          @click="playgroundVisible = false"
        >
          <X aria-hidden="true" />
        </Button>
      </AlertAction>
    </Alert>
    <p v-else class="text-muted-foreground text-xs" role="status">提示已关闭。</p>
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="nextVariant">{{ playgroundLabel }}</Button>
      <Button type="button" variant="secondary" size="sm" @click="playgroundVisible = !playgroundVisible">
        {{ playgroundVisible ? "关闭提示" : "恢复提示" }}
      </Button>
    </div>
  </div>
</template>
