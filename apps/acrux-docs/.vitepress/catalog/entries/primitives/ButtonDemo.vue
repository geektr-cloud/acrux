<script setup lang="ts">
import { computed, ref } from "vue";
import { Plus } from "@lucide/vue";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const variants = ["default", "outline", "secondary", "ghost", "destructive", "link"] as const;
const textSizes = ["default", "xs", "sm", "lg"] as const;
const iconSizes = ["icon", "icon-xs", "icon-sm", "icon-lg"] as const;
const playgroundSizes = ["default", "xs", "sm", "lg", "icon", "icon-xs", "icon-sm", "icon-lg"] as const;
const playgroundVariant = ref<(typeof variants)[number]>("default");
const playgroundSize = ref<(typeof playgroundSizes)[number]>("default");
const playgroundDisabled = ref(false);
const activations = ref(0);
const isIconSize = computed(() => playgroundSize.value.startsWith("icon"));

function nextVariant() {
  const index = variants.indexOf(playgroundVariant.value);
  playgroundVariant.value = variants[(index + 1) % variants.length] ?? "default";
}

function nextSize() {
  const index = playgroundSizes.indexOf(playgroundSize.value);
  playgroundSize.value = playgroundSizes[(index + 1) % playgroundSizes.length] ?? "default";
}
</script>

<template>
  <div v-if="props.scenario === 'variants'" class="flex flex-wrap items-center gap-2">
    <Button v-for="variant in variants" :key="variant" type="button" :variant="variant">{{ variant }}</Button>
  </div>

  <div v-else-if="props.scenario === 'sizes'" class="grid gap-4">
    <div class="flex flex-wrap items-center gap-2" role="group" aria-label="文字按钮尺寸">
      <Button v-for="size in textSizes" :key="size" type="button" variant="outline" :size="size">{{ size }}</Button>
    </div>
    <div class="flex flex-wrap items-center gap-2" role="group" aria-label="图标按钮尺寸">
      <Button
        v-for="size in iconSizes"
        :key="size"
        type="button"
        variant="secondary"
        :size="size"
        :aria-label="`${size} 图标按钮`"
      >
        <Plus aria-hidden="true" />
      </Button>
    </div>
  </div>

  <div v-else-if="props.scenario === 'states'" class="flex flex-wrap items-center gap-3">
    <Button type="button" disabled>禁用按钮</Button>
    <Button as-child variant="outline">
      <a href="/">asChild 文档首页</a>
    </Button>
    <Button as="a" href="/" variant="link">as=a</Button>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="grid gap-3">
    <div class="flex min-h-9 items-center gap-3">
      <Button
        type="button"
        :variant="playgroundVariant"
        :size="playgroundSize"
        :disabled="playgroundDisabled"
        :aria-label="isIconSize ? '受控图标按钮' : undefined"
        @click="activations++"
      >
        <Plus v-if="isIconSize" aria-hidden="true" />
        <template v-else>激活 {{ activations }}</template>
      </Button>
      <span class="text-muted-foreground text-xs" role="status">{{ playgroundVariant }} / {{ playgroundSize }}</span>
    </div>
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="nextVariant">切换 variant</Button>
      <Button type="button" variant="outline" size="sm" @click="nextSize">切换 size</Button>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        :aria-pressed="playgroundDisabled"
        @click="playgroundDisabled = !playgroundDisabled"
      >
        disabled：{{ playgroundDisabled ? "开" : "关" }}
      </Button>
    </div>
  </div>
</template>
