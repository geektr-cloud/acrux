<script setup lang="ts">
import { computed, ref } from "vue";
import { ArrowUpRight, CircleCheck } from "@lucide/vue";
import { Badge } from "@geektr.cloud/acrux-ui/ui/badge";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const variants = ["default", "secondary", "destructive", "outline", "ghost", "link"] as const;
const playgroundVariant = ref<(typeof variants)[number]>("default");
const polymorphic = ref(false);
const activations = ref(0);
const playgroundLabel = computed(() => `当前 ${playgroundVariant.value}，点击切换`);

function nextVariant() {
  const index = variants.indexOf(playgroundVariant.value);
  playgroundVariant.value = variants[(index + 1) % variants.length] ?? "default";
}
</script>

<template>
  <div v-if="props.scenario === 'variants'" class="flex flex-wrap items-center gap-2">
    <Badge v-for="variant in variants" :key="variant" :variant="variant">{{ variant }}</Badge>
  </div>

  <div v-else-if="props.scenario === 'icons-as-child'" class="flex flex-wrap items-center gap-3">
    <Badge variant="secondary">
      <CircleCheck data-icon="inline-start" aria-hidden="true" />
      已验证
      <ArrowUpRight data-icon="inline-end" aria-hidden="true" />
    </Badge>
    <Badge as-child variant="outline">
      <button type="button" @click="activations++">asChild button · {{ activations }}</button>
    </Badge>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex flex-wrap items-center gap-3">
    <Badge v-if="!polymorphic" :variant="playgroundVariant">{{ playgroundVariant }}</Badge>
    <Badge v-else as-child :variant="playgroundVariant">
      <button type="button" @click="activations++">自定义根元素 · {{ activations }}</button>
    </Badge>
    <Button type="button" variant="outline" size="sm" @click="nextVariant">{{ playgroundLabel }}</Button>
    <Button type="button" variant="ghost" size="sm" :aria-pressed="polymorphic" @click="polymorphic = !polymorphic">
      asChild：{{ polymorphic ? "开" : "关" }}
    </Button>
  </div>
</template>
