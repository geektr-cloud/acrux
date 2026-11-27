<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { PageDetail } from "@/components/acrux-ui/page";
import { RemovalButton, useFormModel } from "@/components/acrux-ui/actions";
import {
  CopyBtn,
  CopyTag,
  DataItem,
  DataView,
  DateFormatter,
  Link,
  MultiLine,
  QrBtn,
  VSeparator,
} from "@/components/acrux-ui/display";
import { EntitySelect } from "@/components/acrux-ui/fields";
import { useRouteParams } from "@vueuse/router";
import { useAsyncState, useHonoApi } from "@acrux/core";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useMemoStore } from "@/stores/memos";
import { useTypeStore } from "@/stores/types";
import { client } from "@/utils/api";
import { Edit } from "@lucide/vue";
import MemoEditor from "./MemoEditor.vue";
import type { attachment } from "@server/core/attachments";

const id = useRouteParams<string>("id");
const { useRemoval } = useMemoStore();
const { update } = useFormModel(MemoEditor);

// 分页 store 只持有当前页，详情页按 id 直接拉单条。
const fetchMemo = useHonoApi(() => client.api.memos[":id"].$get({ param: { id: id.value } }));
const [item, status, reload] = useAsyncState(fetchMemo, undefined, { immediate: true });
const removal = useRemoval(id);

// 分类名 + 颜色解析。
const { useAll: useAllTypes } = useTypeStore();
const [types] = useAllTypes();
const type = computed(() => {
  const tid = item.value?.typeId;
  if (!tid) return null;
  return types.value.find((t) => t.id === tid) ?? { name: "未知", color: "" };
});

// 关联附件：直接拉取该 memo 已关联的附件。
const fetchAssoc = useHonoApi(() => client.api.memos[":id"].attachments.$get({ param: { id: id.value } }));
const [assoc, assocStatus, reloadAssoc] = useAsyncState(fetchAssoc, [], { immediate: true });

// 路由 id 变化（详情↔详情导航复用组件实例）时重拉单条 + 关联。
watch(id, () => {
  void reload();
  void reloadAssoc();
});

// 编辑关联：候选池拉取一页较大的附件列表（cursor store 只持当前页，不足以覆盖历史关联）。
const fetchCandidates = useHonoApi(() => client.api.attachments.$get({ query: { limit: "100" } }));
const [candidatesPage, candStatus] = useAsyncState(fetchCandidates, undefined, { immediate: true });
const candidates = computed(() => candidatesPage.value?.items ?? []);

const editing = ref(false);
const selected = ref<string[]>([]);
const startEdit = () => {
  selected.value = assoc.value.map((a) => a.id);
  editing.value = true;
};
const saveAssoc = useHonoApi((attachmentIds: string[]) =>
  client.api.memos[":id"].attachments.$put({ param: { id: id.value }, json: { attachmentIds } }),
);
const onSaveAssoc = async () => {
  await saveAssoc(selected.value);
  editing.value = false;
  await reloadAssoc();
};

const transformAttachment = (a: attachment.Attachment) => ({
  id: a.id,
  searchText: a.filename,
  title: a.filename || a.id.slice(0, 8),
  summary: `${Math.round(a.size / 1024)}KB · ${a.mime}`,
});
</script>

<template>
  <PageDetail :loading="status.loading" :error="status.error" :on-retry="reload">
    <template v-if="item">
      <Card>
        <CardHeader>
          <CardTitle class="text-base">{{ item.title || "Memo 详情" }}</CardTitle>
          <CardAction>
            <Button variant="secondary" @click="update(item!.id)">
              <Edit />
            </Button>
            <RemovalButton :ctx="removal" confirm="确定删除此 memo？不可恢复。" />
          </CardAction>
        </CardHeader>
        <CardContent>
          <DataView>
            <DataItem label="ID">
              {{ item.id }}
              <VSeparator />
              <CopyBtn :value="item.id" />
            </DataItem>
            <DataItem label="标题">{{ item.title || "(无)" }}</DataItem>
            <DataItem label="内容">
              <MultiLine :value="item.content" />
            </DataItem>
            <DataItem label="分类">
              <Badge v-if="type" variant="secondary" class="gap-1.5">
                <span
                  v-if="type.color"
                  class="inline-block size-2 rounded-full border border-zinc-600"
                  :style="{ backgroundColor: type.color }"
                />
                {{ type.name }}
              </Badge>
              <span v-else class="text-zinc-500">未分类</span>
            </DataItem>
            <DataItem label="链接">
              <Link :href="item.link || null" />
              <template v-if="item.link">
                <VSeparator />
                <QrBtn :value="item.link" small title="链接二维码" />
              </template>
            </DataItem>
            <DataItem label="标签">
              <CopyTag v-for="tag in item.tags" :key="tag" :value="tag" variant="secondary" class="mr-1" />
              <span v-if="item.tags.length === 0" class="text-zinc-500">无</span>
            </DataItem>
            <DataItem label="附件">
              <div class="flex w-full flex-col gap-2">
                <div v-if="!editing" class="flex flex-wrap items-center gap-1">
                  <Badge v-for="a in assoc" :key="a.id" variant="outline">{{ a.filename }}</Badge>
                  <span v-if="assoc.length === 0 && !assocStatus.loading" class="text-zinc-500">无</span>
                  <Button variant="ghost" size="sm" class="ml-1" @click="startEdit">编辑关联</Button>
                </div>
                <div v-else class="flex items-start gap-2">
                  <EntitySelect
                    :model-value="selected"
                    :items="candidates"
                    :status="candStatus"
                    :transform-fn="transformAttachment"
                    placeholder="选择附件"
                    @update:model-value="selected = $event"
                  />
                  <Button size="sm" @click="onSaveAssoc">保存</Button>
                  <Button variant="secondary" size="sm" @click="editing = false">取消</Button>
                </div>
              </div>
            </DataItem>
            <DataItem label="元数据">
              <pre class="text-xs whitespace-pre-wrap break-all">{{ JSON.stringify(item.metadata, null, 2) }}</pre>
            </DataItem>
            <DataItem label="置顶">{{ item.pinned ? "是" : "否" }}</DataItem>
            <DataItem label="归档">{{ item.archived ? "是" : "否" }}</DataItem>
            <DataItem label="创建时间">
              <DateFormatter :value="item.createdAt" />
            </DataItem>
            <DataItem label="更新时间">
              <DateFormatter :value="item.updatedAt" addition-distance />
            </DataItem>
          </DataView>
        </CardContent>
      </Card>
    </template>
  </PageDetail>
</template>
