<script setup lang="ts">
import { ref, useId } from "vue";
import { DownloadBtn } from "@geektr.cloud/acrux-ui/base";
import { Input } from "@geektr.cloud/acrux-ui/ui/input";
import { Label } from "@geektr.cloud/acrux-ui/ui/label";

const props = defineProps<{ scenario: string }>();
const valueId = useId();
const filenameId = useId();
const mimeId = useId();
const value = ref("name,score\nalpha,42\n");
const filename = ref("scores.csv");
const mimeType = ref("text/csv;charset=utf-8");
</script>

<template>
  <div v-if="props.scenario === 'modes'" class="flex flex-wrap items-center gap-5 text-xs">
    <span class="flex items-center gap-1">
      仅图标
      <DownloadBtn value="Acrux 本地文本" filename="note.txt" label="下载本地文本" />
    </span>
    <span class="flex items-center gap-1">
      显示文件名
      <DownloadBtn
        value="name,score\nalpha,42\n"
        filename="scores.csv"
        mime-type="text/csv;charset=utf-8"
        label="下载成绩 CSV"
        show-filename
      />
    </span>
  </div>
  <div v-else-if="props.scenario === 'states'" class="flex flex-wrap items-center gap-5 text-xs">
    <span class="flex items-center gap-1">
      显式禁用
      <DownloadBtn value="内容" filename="disabled.txt" label="禁用下载" disabled />
    </span>
    <span class="flex items-center gap-1">
      空内容
      <DownloadBtn value="" filename="empty.txt" label="下载空内容" />
    </span>
    <span class="flex items-center gap-1">
      空文件名
      <DownloadBtn value="内容" filename="" label="下载但文件名为空" show-filename />
    </span>
  </div>
  <div v-else-if="props.scenario === 'playground'" class="grid max-w-xl gap-3 sm:grid-cols-2">
    <div class="flex flex-col gap-1 sm:col-span-2">
      <Label :for="valueId">文件内容</Label>
      <Input :id="valueId" v-model="value" />
    </div>
    <div class="flex flex-col gap-1">
      <Label :for="filenameId">文件名</Label>
      <Input :id="filenameId" v-model="filename" />
    </div>
    <div class="flex flex-col gap-1">
      <Label :for="mimeId">MIME 类型</Label>
      <Input :id="mimeId" v-model="mimeType" />
    </div>
    <div class="sm:col-span-2">
      <DownloadBtn
        :value="value"
        :filename="filename"
        :mime-type="mimeType"
        :label="`下载 ${filename || '未命名文件'}`"
        show-filename
      />
    </div>
  </div>
</template>
