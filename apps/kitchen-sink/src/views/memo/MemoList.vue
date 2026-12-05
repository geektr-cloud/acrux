<script setup lang="ts">
import { computed } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useMemoStore } from "@/stores/memos";
import { useTypeStore } from "@/stores/types";
import { EmptyValue, Icon, IconBtn } from "@geektr.cloud/acrux-ui/base";
import { useConfirmPopover, useFormModel } from "@geektr.cloud/acrux-ui/actions";
import { CopyTag, DateFormatter, Route } from "@geektr.cloud/acrux-ui/display";
import { File, SquarePen, Trash2 } from "@lucide/vue";
import { Badge } from "@geektr.cloud/acrux-ui/ui/badge";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@geektr.cloud/acrux-ui/ui/table";

const { useAll, useRemoval } = useMemoStore();
const auth = useAuthStore();
const [items] = useAll();
const { update } = useFormModel(() => import("./MemoEditor.vue"));

// typeId → 分类（名称 + 颜色）映射，用缓存集合解析。
const { useAll: useAllTypes } = useTypeStore();
const [types] = useAllTypes();
const typeMap = computed(
  () => new Map(types.value.map((t) => [t.id, { name: t.name || t.id.slice(0, 8), color: t.color }])),
);

const removal = useConfirmPopover({
  message: "确定删除该 memo？",
  useRemoval,
});
</script>

<template>
  <div v-if="items.length > 0">
    <removal.ConfirmPopover />
    <Table tabindex="0" role="region" aria-labelledby="memo-table-caption">
      <TableCaption id="memo-table-caption">当前页 {{ items.length }} 条 memo，可用方向键滚动表格</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>标题 / 内容</TableHead>
          <TableHead>分类</TableHead>
          <TableHead>标签</TableHead>
          <TableHead>状态</TableHead>
          <TableHead>更新</TableHead>
          <TableHead class="w-[120px]">操作</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="row in items" :key="row.id">
          <TableCell class="max-w-[40ch] truncate">
            <Route :to="{ name: 'memo-detail', params: { id: row.id } }">
              {{ row.title || row.content || "空白 memo" }}
            </Route>
          </TableCell>
          <TableCell>
            <Badge v-if="row.typeId" variant="secondary" class="gap-1.5">
              <span
                v-if="typeMap.get(row.typeId)?.color"
                class="inline-block size-2 rounded-full border border-border"
                :style="{ backgroundColor: typeMap.get(row.typeId)!.color }"
              />
              {{ typeMap.get(row.typeId)?.name ?? "未知分类" }}
            </Badge>
            <span v-else class="text-muted-foreground">未分类</span>
          </TableCell>
          <TableCell>
            <CopyTag v-for="tag in row.tags" :key="tag" :value="tag" variant="secondary" class="mr-1 inline-flex" />
            <EmptyValue v-if="row.tags.length === 0" />
          </TableCell>
          <TableCell>
            <Badge v-if="row.pinned" variant="default" class="mr-1">置顶</Badge>
            <Badge v-if="row.archived" variant="outline">归档</Badge>
            <EmptyValue v-if="!row.pinned && !row.archived" />
          </TableCell>
          <TableCell class="text-muted-foreground">
            <DateFormatter :value="row.updatedAt" format="distance" />
          </TableCell>
          <TableCell>
            <IconBtn as-child aria-label="查看 memo 详情" title="查看 memo 详情">
              <RouterLink :to="{ name: 'memo-detail', params: { id: row.id } }">
                <Icon :icon="File" />
              </RouterLink>
            </IconBtn>
            <template v-if="auth.authenticated">
              <IconBtn :icon="SquarePen" aria-label="编辑 memo" title="编辑 memo" @click="update(row.id)" />
              <IconBtn
                :icon="Trash2"
                class="text-destructive hover:text-destructive"
                aria-label="删除 memo"
                title="删除 memo"
                @click="(e: MouseEvent) => removal.open(e, row.id)"
              />
            </template>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
