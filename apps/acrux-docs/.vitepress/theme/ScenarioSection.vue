<script setup lang="ts">
import type { PreviewTheme, ScenarioDefinition } from "../catalog";

defineProps<{ scenario: ScenarioDefinition; theme: PreviewTheme }>();
</script>

<template>
  <section class="component-scenario" :data-scenario="scenario.id" :aria-labelledby="`${theme}-${scenario.id}`">
    <div class="component-scenario-heading">
      <h4 :id="`${theme}-${scenario.id}`">{{ scenario.title }}</h4>
      <p v-if="scenario.description">{{ scenario.description }}</p>
    </div>
    <div class="component-scenario-content">
      <slot />
    </div>
  </section>
</template>
