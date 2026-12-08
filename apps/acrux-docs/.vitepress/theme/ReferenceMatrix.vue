<script setup lang="ts">
import type { PreviewTheme, ReferenceEntry } from "../catalog";
import ScenarioSection from "./ScenarioSection.vue";

defineProps<{ entry: ReferenceEntry; theme: PreviewTheme }>();
</script>

<template>
  <section class="acrux-preview" :class="theme" :data-preview-theme="theme" :aria-labelledby="`${theme}-matrix-title`">
    <h3 :id="`${theme}-matrix-title`">{{ theme === "dark" ? "Dark" : "Light" }}</h3>
    <ScenarioSection v-for="scenario in entry.scenarios" :key="scenario.id" :scenario="scenario" :theme="theme">
      <ClientOnly v-if="scenario.clientOnly">
        <component :is="entry.demo" :scenario="scenario.id" />
      </ClientOnly>
      <component :is="entry.demo" v-else :scenario="scenario.id" />
    </ScenarioSection>
  </section>
</template>
