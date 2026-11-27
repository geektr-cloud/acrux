<script setup lang="ts">
import { computed } from "vue";
import Route from "@/components/acrux-ui/display/Route.vue";
import { useMemoStore } from "@/stores/memos";
import { useTypeStore } from "@/stores/types";
import MemoEditor from "./MemoEditor.vue";
import { Icon, IconBtn } from "@/components/acrux-ui/base";
import { useConfirmPopover, useFormModel } from "@/components/acrux-ui/actions";
import { CopyTag, DateFormatter } from "@/components/acrux-ui/display";
import { File, SquarePen, Trash2 } from "@lucide/vue";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const { useAll, useRemoval } = useMemoStore();
const [items] = useAll();
const { update } = useFormModel(MemoEditor);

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
    <Table>
      <TableCaption>当前页 {{ items.length }} 条 memo</TableCaption>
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
              {{ row.title || row.content || "(空)" }}
            </Route>
          </TableCell>
          <TableCell>
            <Badge v-if="row.typeId" variant="secondary" class="gap-1.5">
              <span
                v-if="typeMap.get(row.typeId)?.color"
                class="inline-block size-2 rounded-full border border-zinc-600"
                :style="{ backgroundColor: typeMap.get(row.typeId)!.color }"
              />
              {{ typeMap.get(row.typeId)?.name ?? "未知" }}
            </Badge>
            <span v-else class="text-zinc-500">—</span>
          </TableCell>
          <TableCell>
            <CopyTag v-for="tag in row.tags" :key="tag" :value="tag" variant="secondary" class="mr-1 inline-flex" />
          </TableCell>
          <TableCell>
            <Badge v-if="row.pinned" variant="default" class="mr-1">置顶</Badge>
            <Badge v-if="row.archived" variant="outline">归档</Badge>
          </TableCell>
          <TableCell class="text-zinc-500">
            <DateFormatter :value="row.updatedAt" format="distance" />
          </TableCell>
          <TableCell>
            <IconBtn as-child>
              <RouterLink :to="{ name: 'memo-detail', params: { id: row.id } }">
                <Icon :as="File" />
              </RouterLink>
            </IconBtn>
            <IconBtn :as="SquarePen" @click="update(row.id)" />
            <IconBtn
              :as="Trash2"
              class="text-destructive hover:text-destructive"
              @click="(e: MouseEvent) => removal.open(e, row.id)"
            />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </div>
</template>
