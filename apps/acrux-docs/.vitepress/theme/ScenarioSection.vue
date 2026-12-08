<script setup lang="ts">
import type { ScenarioDefinition } from "../catalog";

defineProps<{ scenario: ScenarioDefinition }>();
</script>

<template>
  <section
    class="component-scenario"
    :data-scenario="scenario.id"
    :aria-labelledby="`reference-scenario-${scenario.id}`"
  >
    <div class="component-scenario-heading">
      <h4 :id="`reference-scenario-${scenario.id}`">{{ scenario.title }}</h4>
      <p v-if="scenario.description">{{ scenario.description }}</p>
    </div>
    <div class="component-scenario-content">
      <slot />
    </div>
  </section>
</template>
