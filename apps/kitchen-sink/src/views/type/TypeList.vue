<script setup lang="ts">
import { useTypeStore } from "@/stores/types";
import TypeEditor from "./TypeEditor.vue";
import { IconBtn } from "@/components/acrux-ui/base";
import { useConfirmPopover, useFormModel } from "@/components/acrux-ui/actions";
import { CopyBtn, DateFormatter } from "@/components/acrux-ui/display";
import { SquarePen, Trash2 } from "@lucide/vue";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const { useAll, useRemoval } = useTypeStore();
const [items] = useAll();
const { update } = useFormModel(TypeEditor);

const removal = useConfirmPopover({
  message: "确定删除该分类？已分类的 memo 会变为未分类。",
  useRemoval,
});
</script>

<template>
  <div v-if="items.length > 0">
    <removal.ConfirmPopover />
    <Table>
      <TableCaption>共 {{ items.length }} 个分类</TableCaption>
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
          <TableCell>{{ row.name || "(未命名)" }}</TableCell>
          <TableCell>
            <span class="inline-flex items-center gap-2">
              <span
                v-if="row.color"
                class="inline-block size-3 rounded-full border border-zinc-600"
                :style="{ backgroundColor: row.color }"
              />
              <span class="text-zinc-500">{{ row.color || "—" }}</span>
            </span>
          </TableCell>
          <TableCell class="text-zinc-500">
            <span class="inline-flex items-center gap-1">
              {{ row.id.slice(0, 8) }}
              <CopyBtn :value="row.id" />
            </span>
          </TableCell>
          <TableCell class="text-zinc-500">
            <DateFormatter :value="row.updatedAt" format="distance" />
          </TableCell>
          <TableCell>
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
