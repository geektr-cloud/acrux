<script setup lang="ts">
import { useId } from "vue";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@geektr.cloud/acrux-ui/ui/table";

const props = defineProps<{ scenario: string }>();
const rows = [
  { name: "Ada", role: "设计", status: "进行中", count: 12 },
  { name: "Linus", role: "开发", status: "已完成", count: 9 },
  { name: "Grace", role: "评审", status: "进行中", count: 6 },
] as const;
const total = rows.reduce((sum, row) => sum + row.count, 0);
const overflowCaptionId = useId();
</script>

<template>
  <Table v-if="props.scenario === 'data'">
    <TableCaption>固定示例：本周三项任务的分工与数量。</TableCaption>
    <TableHeader>
      <TableRow>
        <TableHead scope="col">成员</TableHead>
        <TableHead scope="col">分工</TableHead>
        <TableHead scope="col">状态</TableHead>
        <TableHead scope="col" class="text-right">任务数</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow v-for="row in rows" :key="row.name">
        <TableHead scope="row">{{ row.name }}</TableHead>
        <TableCell>{{ row.role }}</TableCell>
        <TableCell>{{ row.status }}</TableCell>
        <TableCell class="text-right">{{ row.count }}</TableCell>
      </TableRow>
    </TableBody>
    <TableFooter>
      <TableRow>
        <TableHead scope="row">合计</TableHead>
        <TableCell>全部成员</TableCell>
        <TableCell>固定汇总</TableCell>
        <TableCell class="text-right">{{ total }}</TableCell>
      </TableRow>
    </TableFooter>
  </Table>
  <Table v-else-if="props.scenario === 'selected'">
    <TableCaption>第二行使用选中样式，并在状态列提供可见文本。</TableCaption>
    <TableHeader>
      <TableRow
        ><TableHead scope="col">成员</TableHead><TableHead scope="col">分工</TableHead
        ><TableHead scope="col">状态</TableHead></TableRow
      >
    </TableHeader>
    <TableBody>
      <TableRow
        v-for="row in rows.slice(0, 2)"
        :key="row.name"
        :data-state="row.name === 'Linus' ? 'selected' : undefined"
      >
        <TableHead scope="row">{{ row.name }}</TableHead>
        <TableCell>{{ row.role }}</TableCell>
        <TableCell>{{ row.name === "Linus" ? "当前选中" : "未选中" }}</TableCell>
      </TableRow>
    </TableBody>
  </Table>
  <Table v-else-if="props.scenario === 'empty'">
    <TableCaption>没有结果时仍保留列头与表格结构。</TableCaption>
    <TableHeader>
      <TableRow
        ><TableHead scope="col">名称</TableHead><TableHead scope="col">所有者</TableHead
        ><TableHead scope="col">状态</TableHead></TableRow
      >
    </TableHeader>
    <TableBody><TableEmpty :colspan="3">没有符合条件的固定示例记录。</TableEmpty></TableBody>
  </Table>
  <div v-else-if="props.scenario === 'overflow'" class="grid gap-2">
    <Table class="min-w-[56rem]" tabindex="0" role="region" :aria-labelledby="overflowCaptionId">
      <TableCaption :id="overflowCaptionId">固定项目清单；窄屏时可在命名区域内横向滚动。</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead scope="col">项目</TableHead>
          <TableHead scope="col">负责人</TableHead>
          <TableHead scope="col">运行环境</TableHead>
          <TableHead scope="col">公开入口</TableHead>
          <TableHead scope="col">固定版本</TableHead>
          <TableHead scope="col">状态说明</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="row in rows" :key="row.name">
          <TableHead scope="row">Acrux {{ row.role }}</TableHead>
          <TableCell>{{ row.name }}</TableCell>
          <TableCell>Cloudflare Workers</TableCell>
          <TableCell>acrux.geektr.cloud</TableCell>
          <TableCell>v0.3.0</TableCell>
          <TableCell>{{ row.status }}；此列用于制造确定的横向溢出。</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
