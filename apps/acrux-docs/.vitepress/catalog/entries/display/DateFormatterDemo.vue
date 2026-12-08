<script setup lang="ts">
import { computed, ref } from "vue";
import { DateFormatter } from "@geektr.cloud/acrux-ui/display";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";

const props = defineProps<{ scenario: string }>();
const fixedIso = "2024-01-02T03:04:05.000Z";
const fixedTimestamp = 1704164645000;
const fixedDate = new Date(fixedIso);
const invalidNumber = Number.NaN;
const presets = ["date", "datetime", "time", "timestamp", "distance"] as const;
const playgroundFormats = [...presets, "yyyy年MM月dd日 HH:mm:ss"] as const;
const formatIndex = ref(0);
const additionDistance = ref(false);
const playgroundFormat = computed(() => playgroundFormats[formatIndex.value] ?? "datetime");
const nextFormat = () => {
  formatIndex.value = (formatIndex.value + 1) % playgroundFormats.length;
};
</script>

<template>
  <div v-if="props.scenario === 'presets'" class="flex flex-col items-start gap-2">
    <div v-for="format in presets" :key="format" class="flex items-center gap-3 text-xs">
      <code class="w-20">{{ format }}</code>
      <DateFormatter :value="fixedIso" :format="format" />
    </div>
  </div>

  <div v-else-if="props.scenario === 'inputs'" class="flex max-w-xl flex-col items-start gap-3 text-xs">
    <span>ISO 字符串：<DateFormatter :value="fixedIso" format="datetime" /></span>
    <span>毫秒时间戳：<DateFormatter :value="fixedTimestamp" format="date" /></span>
    <span>固定 Date：<DateFormatter :value="fixedDate" format="time" /></span>
    <span>自定义 format：<DateFormatter :value="fixedIso" format="yyyy年MM月dd日 HH:mm:ss" /></span>
    <span>
      additionDistance：
      <DateFormatter :value="fixedIso" format="date" addition-distance />
    </span>
    <span>distance 单值：<DateFormatter :value="fixedTimestamp" format="distance" /></span>
    <p class="text-muted-foreground">所有输入指向固定时刻；distance 与附加距离使用默认 zhCN locale。</p>
  </div>

  <div v-else-if="props.scenario === 'invalid'" class="flex flex-col items-start gap-2 text-xs">
    <span>空串：<DateFormatter value="" /></span>
    <span>非法字符串：<DateFormatter value="not-a-date" format="datetime" /></span>
    <span>非法时间戳：<DateFormatter :value="invalidNumber" format="date" addition-distance /></span>
  </div>

  <div v-else-if="props.scenario === 'playground'" class="flex flex-col items-start gap-3">
    <DateFormatter
      :value="fixedIso"
      :format="playgroundFormat"
      :addition-distance="additionDistance"
      data-playground="date-formatter"
    />
    <span class="text-muted-foreground text-xs">
      固定输入 {{ fixedIso }}；format：{{ playgroundFormat }}；additionDistance：{{ additionDistance }}
    </span>
    <div class="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" @click="nextFormat">切换 format</Button>
      <Button type="button" variant="outline" size="sm" @click="additionDistance = !additionDistance">
        切换附加距离
      </Button>
    </div>
  </div>
</template>
