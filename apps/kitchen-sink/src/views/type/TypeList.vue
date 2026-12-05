<script setup lang="ts">
import { useAuthStore } from "@/stores/auth";
import { useTypeStore } from "@/stores/types";
import { EmptyValue, IconBtn } from "@geektr.cloud/acrux-ui/base";
import { useConfirmPopover, useFormModel } from "@geektr.cloud/acrux-ui/actions";
import { DateFormatter, UUID } from "@geektr.cloud/acrux-ui/display";
import { SquarePen, Trash2 } from "@lucide/vue";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@geektr.cloud/acrux-ui/ui/table";

const { useAll, useRemoval } = useTypeStore();
const auth = useAuthStore();
const [items] = useAll();
const { update } = useFormModel(() => import("./TypeEditor.vue"));

const removal = useConfirmPopover({
  message: "确定删除该分类？已分类的 memo 会变为未分类。",
  useRemoval,
});
</script>

<template>
  <div v-if="items.length > 0">
    <removal.ConfirmPopover />
    <Table tabindex="0" role="region" aria-labelledby="type-table-caption">
      <TableCaption id="type-table-caption">共 {{ items.length }} 个分类，可用方向键滚动表格</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>名称</TableHead>
          <TableHead>颜色</TableHead>
          <TableHead>ID</TableHead>
          <TableHead>更新</TableHead>
          <TableHead class="w-[100px]">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="row in items" :key="row.id">
          <TableCell>{{ row.name || "未命名" }}</TableCell>
          <TableCell>
            <span class="inline-flex items-center gap-2">
              <span
                v-if="row.color"
                class="inline-block size-3 rounded-full border border-border"
                :style="{ backgroundColor: row.color }"
              />
              <span v-if="row.color" class="text-muted-foreground">{{ row.color }}</span>
              <EmptyValue v-else />
            </span>
          </TableCell>
          <TableCell class="text-muted-foreground">
            <UUID :value="row.id" />
          </TableCell>
          <TableCell class="text-muted-foreground">
            <DateFormatter :value="row.updatedAt" format="distance" />
          </TableCell>
          <TableCell>
            <template v-if="auth.authenticated">
              <IconBtn :icon="SquarePen" aria-label="编辑分类" title="编辑分类" @click="update(row.id)" />
              <IconBtn
                :icon="Trash2"
                class="text-destructive hover:text-destructive"
                aria-label="删除分类"
                title="删除分类"
                @click="(e: MouseEvent) => removal.open(e, row.id)"
              />
            </template>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
