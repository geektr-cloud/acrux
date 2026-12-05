<script setup lang="ts">
import { ref } from "vue";
import { useAttachmentStore, MAX_SIZE } from "@/stores/attachments";
import { useAuthStore } from "@/stores/auth";
import { CopyBtn, Icon, IconBtn, Text } from "@geektr.cloud/acrux-ui/base";
import { useConfirmPopover, useFormModel } from "@geektr.cloud/acrux-ui/actions";
import { DateFormatter } from "@geektr.cloud/acrux-ui/display";
import { PageEntry } from "@geektr.cloud/acrux-ui/page";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Spinner } from "@geektr.cloud/acrux-ui/ui/spinner";
import { Skeleton } from "@geektr.cloud/acrux-ui/ui/skeleton";
import { Card } from "@geektr.cloud/acrux-ui/ui/card";
import { Upload, SquarePen, Trash2, FileText } from "@lucide/vue";
import { attachment } from "@server/core/attachments";

const store = useAttachmentStore();
const auth = useAuthStore();
const { useAll, useRemoval, upload, blobUrl, previewUrl } = store;
const [items, status, refresh, cursor] = useAll();
const { update } = useFormModel(() => import("./AttachmentEditor.vue"));

const removal = useConfirmPopover({
  message: "确定删除该附件？关联会一并移除，且不可恢复。",
  useRemoval,
});

const fileInput = ref<HTMLInputElement>();
const uploading = ref(false);
const uploadError = ref("");

const pickFile = () => fileInput.value?.click();
const onFile = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = ""; // 允许重复选同一文件
  if (!file) return;
  uploadError.value = "";
  if (file.size > MAX_SIZE) {
    uploadError.value = `文件超过 ${Math.round(MAX_SIZE / 1024)}KB 上限`;
    return;
  }
  uploading.value = true;
  try {
    await upload(file);
  } catch (err) {
    uploadError.value = err instanceof Error ? err.message : String(err);
  } finally {
    uploading.value = false;
  }
};

const kindOf = attachment.kindOf;
const kindLabel = attachment.kindLabel;
</script>

<template>
  <PageEntry
    title="附件"
    :description="`文件库（cursor 分页浏览，单文件上限 ${Math.round(MAX_SIZE / 1024)}KB）`"
    :loading="status.loading && items.length === 0"
    :error="status.error"
    :items="items"
    :empty-description="uploadError || '上传第一个文件后会显示在这里。'"
    @retry="refresh"
  >
    <template #actions>
      <template v-if="auth.authenticated">
        <Button :disabled="uploading" @click="pickFile">
          <Spinner v-if="uploading" aria-hidden="true" />
          <Icon v-else :icon="Upload" />
          {{ uploading ? "上传中…" : "上传" }}
        </Button>
        <input ref="fileInput" type="file" class="hidden" aria-label="选择要上传的附件文件" @change="onFile" />
      </template>
    </template>

    <template #skeleton>
      <div aria-hidden="true" class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        <Skeleton v-for="i in 8" :key="i" class="h-48 w-full" />
      </div>
    </template>

    <div class="flex flex-col gap-3">
      <Text v-if="uploadError" variant="body" role="alert" class="text-xs text-destructive">{{ uploadError }}</Text>

      <removal.ConfirmPopover />

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        <Card v-for="a in items" :key="a.id" size="sm" class="gap-2 p-3">
          <div class="flex h-28 items-center justify-center overflow-hidden bg-muted">
            <img
              v-if="kindOf(a.mime) === 'image'"
              :src="previewUrl(a.id)"
              :alt="a.filename"
              class="h-full w-full object-contain"
            />
            <audio v-else-if="kindOf(a.mime) === 'audio'" :src="previewUrl(a.id)" controls class="w-full px-2" />
            <FileText v-else class="size-10 text-muted-foreground" aria-hidden="true" />
          </div>
          <div class="min-w-0">
            <a
              :href="blobUrl(a.id)"
              target="_blank"
              rel="noopener noreferrer"
              class="block truncate text-xs hover:underline"
              :title="a.filename"
            >
              {{ a.filename || "未命名附件" }}
            </a>
            <div class="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
              <span class="bg-secondary px-1 text-secondary-foreground">{{ kindLabel[kindOf(a.mime)] }}</span>
              <span>{{ Math.round(a.size / 1024) }}KB</span>
              <span aria-hidden="true">·</span>
              <DateFormatter :value="a.createdAt" format="distance" />
            </div>
          </div>
          <div class="flex items-center justify-end gap-1">
            <CopyBtn :value="a.id" label="复制附件 ID" />
            <template v-if="auth.authenticated">
              <IconBtn :icon="SquarePen" aria-label="重命名附件" title="重命名附件" @click="update(a.id)" />
              <IconBtn
                :icon="Trash2"
                class="text-destructive hover:text-destructive"
                aria-label="删除附件"
                title="删除附件"
                @click="(e: MouseEvent) => removal.open(e, a.id)"
              />
            </template>
          </div>
        </Card>
      </div>

      <div class="flex justify-center pt-2">
        <Button v-if="cursor.hasMore" variant="secondary" :disabled="status.loading" @click="void cursor.next()">
          <Spinner v-if="status.loading" aria-hidden="true" />
          加载更多
        </Button>
        <span v-else class="text-xs text-muted-foreground">没有更多了</span>
      </div>
    </div>
  </PageEntry>
</template>
