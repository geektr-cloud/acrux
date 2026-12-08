<script setup lang="ts">
import { UUID } from "@geektr.cloud/acrux-ui/display";

const props = defineProps<{ scenario: string }>();
const value = "0192f3a4-5b6c-7d8e-9f00-a1b2c3d4e5f6";
const variants = ["raw", "default", "secondary", "destructive", "outline", "ghost", "link"] as const;
</script>

<template>
  <UUID v-if="props.scenario === 'short'" :value="value" />
  <div v-else-if="props.scenario === 'variants'" class="flex flex-wrap items-center gap-2">
    <UUID v-for="variant in variants" :key="variant" :value="value" :variant="variant" />
  </div>
  <div v-else-if="props.scenario === 'full'" class="grid justify-items-start gap-3">
    <UUID :value="value" :short="0" />
    <UUID :value="value" :short="0" :copy="false" />
  </div>
  <UUID v-else-if="props.scenario === 'empty'" value="" />
</template>
