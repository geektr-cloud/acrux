<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { PageDetail } from "@geektr.cloud/acrux-ui/page";
import { EmptyValue, IconBtn, Text } from "@geektr.cloud/acrux-ui/base";
import { Separator } from "@geektr.cloud/acrux-ui/ui/separator";
import { RemovalBtn, useFormModel } from "@geektr.cloud/acrux-ui/actions";
import {
  CopyTag,
  DataItem,
  DataView,
  DateFormatter,
  Link,
  MultiLine,
  QrBtn,
  UUID,
} from "@geektr.cloud/acrux-ui/display";
import { EntitySelect } from "@geektr.cloud/acrux-ui/fields";
import { useRouteParams } from "@vueuse/router";
import { useAsyncState, useHonoApi } from "@geektr.cloud/acrux-core";
import { Card, CardContent } from "@geektr.cloud/acrux-ui/ui/card";
import { Badge } from "@geektr.cloud/acrux-ui/ui/badge";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { useAuthStore } from "@/stores/auth";
import { useMemoStore } from "@/stores/memos";
import { useTypeStore } from "@/stores/types";
import { client } from "@/utils/api";
import { Edit } from "@lucide/vue";
import type { attachment } from "@server/core/attachments";

const id = useRouteParams<string>("id");
const router = useRouter();
const auth = useAuthStore();
const { useRemoval, seed } = useMemoStore();
const { update } = useFormModel(() => import("./MemoEditor.vue"), {
  onClosed: () => {
    // 保存或取消后在下次编辑前刷新，避免 seed 到旧详情。
    void reload();
    void reloadAssoc();
  },
});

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
  return types.value.find((t) => t.id === tid) ?? { name: "未知分类", color: "" };
});

// 关联附件：直接拉取该 memo 已关联的附件。
const fetchAssoc = useHonoApi(() => client.api.memos[":id"].attachments.$get({ param: { id: id.value } }));
const [assoc, assocStatus, reloadAssoc] = useAsyncState(fetchAssoc, [], { immediate: true });

// 路由 id 变化（详情↔详情导航复用组件实例）时重拉单条 + 关联。
watch(id, () => {
  void reload();
  void reloadAssoc();
});

const onRetry = () => {
  void reload();
  void reloadAssoc();
};

// 编辑关联：候选池拉取一页较大的附件列表（cursor store 只持当前页，不足以覆盖历史关联）。
const CANDIDATE_LIMIT = 100;
const fetchCandidates = useHonoApi(() => client.api.attachments.$get({ query: { limit: String(CANDIDATE_LIMIT) } }));
const [candidatesPage, candStatus] = useAsyncState(fetchCandidates, undefined, { immediate: true });
const candidates = computed(() => candidatesPage.value?.items ?? []);
// 候选不足一页才说明拿到了完整集合；失败或正好 100 条都可能截断，禁止清理，避免误删真实关联。
const cleanupEnabled = computed(
  () =>
    !!candidatesPage.value &&
    !candStatus.loading &&
    !candStatus.error &&
    candidatesPage.value.items.length < CANDIDATE_LIMIT,
);

const assocErrorText = computed(() => (assocStatus.error instanceof Error ? assocStatus.error.message : "未知错误"));
const assocSaveError = ref<unknown>(null);

const editing = ref(false);
const selected = ref<string[]>([]);
// 登出即退出关联编辑，避免匿名状态残留可写编辑器。
watch(
  () => auth.authenticated,
  (authed) => {
    if (!authed) editing.value = false;
  },
);
const assocUnavailable = computed(() => assocStatus.loading || Boolean(assocStatus.error));
const startEdit = () => {
  // 关联未加载成功时 assoc 仍是初始 []，不能拿它覆盖服务端关联。
  if (!auth.authenticated || assocUnavailable.value) return;
  selected.value = assoc.value.map((a) => a.id);
  assocSaveError.value = null;
  editing.value = true;
};
const saveAssoc = useHonoApi((attachmentIds: string[]) =>
  client.api.memos[":id"].attachments.$put({ param: { id: id.value }, json: { attachmentIds } }),
);
const onSaveAssoc = async () => {
  if (!auth.authenticated || assocUnavailable.value) return;
  assocSaveError.value = null;
  try {
    await saveAssoc(selected.value);
  } catch (err) {
    assocSaveError.value = err;
    return;
  }
  editing.value = false;
  await reloadAssoc();
};

const onEdit = () => {
  if (!item.value) return;
  // 详情页直接打开或记录不在当前分页时，先注入本地副本，避免编辑器退化成空白新建。
  // 单条 GET 不含列表富化字段；编辑器不用 attachments，补空数组满足集合的 VariantT。
  seed({ ...item.value, attachments: [] });
  update(item.value.id);
};

const onRemoved = () => {
  void router.push({ name: "home" });
};

const transformAttachment = (a: attachment.Attachment) => ({
  id: a.id,
  searchText: a.filename,
  title: a.filename || a.id.slice(0, 8),
  summary: `${Math.round(a.size / 1024)}KB · ${a.mime}`,
});
</script>

<template>
  <PageDetail
    :title="item?.title || 'Memo 详情'"
    :back-to="{ name: 'home' }"
    :loading="status.loading"
    :error="status.error"
    :empty="!status.loading && !item"
    empty-title="Memo 不存在"
    empty-description="该 memo 可能已被删除，或链接中的 ID 不正确。"
    @retry="onRetry"
  >
    <template #actions>
      <IconBtn
        v-if="item && auth.authenticated"
        :icon="Edit"
        variant="secondary"
        aria-label="编辑 memo"
        title="编辑 memo"
        @click="onEdit"
      />
      <RemovalBtn
        v-show="item && auth.authenticated"
        :ctx="removal"
        message="确定删除此 memo？不可恢复。"
        trigger-label="删除 memo"
        @removed="onRemoved"
      />
    </template>

    <template v-if="item">
      <Card>
        <CardContent>
          <DataView>
            <DataItem label="ID">
              <UUID :value="item.id" />
            </DataItem>
            <DataItem label="标题">
              <span v-if="item.title">{{ item.title }}</span>
              <EmptyValue v-else />
            </DataItem>
            <DataItem label="内容">
              <MultiLine :value="item.content" />
            </DataItem>
            <DataItem label="分类">
              <Badge v-if="type" variant="secondary" class="gap-1.5">
                <span
                  v-if="type.color"
                  class="inline-block size-2 rounded-full border border-border"
                  :style="{ backgroundColor: type.color }"
                />
                {{ type.name }}
              </Badge>
              <span v-else class="text-muted-foreground">未分类</span>
            </DataItem>
            <DataItem label="链接">
              <Link :href="item.link || null" />
              <template v-if="item.link">
                <Separator as="span" orientation="vertical" data-slot="v-separator" class="mx-1" />
                <QrBtn :value="item.link" small label="查看链接二维码" />
              </template>
            </DataItem>
            <DataItem label="标签">
              <CopyTag v-for="tag in item.tags" :key="tag" :value="tag" variant="secondary" class="mr-1" />
              <EmptyValue v-if="item.tags.length === 0" />
            </DataItem>
            <DataItem label="附件">
              <div class="flex w-full flex-col gap-2">
                <div v-if="assocStatus.error" class="flex flex-wrap items-center gap-2">
                  <Text variant="body" role="alert" class="text-xs text-destructive"
                    >附件关联加载失败：{{ assocErrorText }}</Text
                  >
                  <Button variant="ghost" size="sm" @click="void reloadAssoc()">重试</Button>
                </div>
                <Text v-if="assocSaveError" variant="body" role="alert" class="text-xs text-destructive">
                  保存关联失败：{{ assocSaveError instanceof Error ? assocSaveError.message : "未知错误" }}
                </Text>
                <div v-if="!editing" class="flex flex-wrap items-center gap-1">
                  <Badge v-for="a in assoc" :key="a.id" variant="outline">{{ a.filename }}</Badge>
                  <span v-if="assocStatus.loading" role="status" class="text-xs text-muted-foreground">加载中…</span>
                  <span v-else-if="!assocStatus.error && assoc.length === 0" class="text-muted-foreground"
                    >未关联附件</span
                  >
                  <Button
                    v-if="auth.authenticated"
                    variant="ghost"
                    size="sm"
                    class="ml-1"
                    :disabled="assocUnavailable"
                    @click="startEdit"
                  >
                    编辑关联
                  </Button>
                </div>
                <div v-else class="flex items-start gap-2">
                  <EntitySelect
                    v-model="selected"
                    :items="candidates"
                    :status="candStatus"
                    :cleanup-enabled="cleanupEnabled"
                    :transform-fn="transformAttachment"
                    placeholder="选择附件"
                  />
                  <Button v-if="auth.authenticated" size="sm" :disabled="assocUnavailable" @click="onSaveAssoc">
                    保存
                  </Button>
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
