<script setup lang="ts">
import { ref } from "vue";
import { useAttachmentStore, MAX_SIZE } from "@/stores/attachments";
import AttachmentEditor from "./AttachmentEditor.vue";
import { Icon, IconBtn } from "@/components/acrux-ui/base";
import { useConfirmPopover, useFormModel } from "@/components/acrux-ui/actions";
import { CopyBtn, DateFormatter } from "@/components/acrux-ui/display";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Card } from "@/components/ui/card";
import { Upload, SquarePen, Trash2, FileX, FileText, RotateCcw } from "@lucide/vue";
import { attachment } from "@server/core/attachments";

const store = useAttachmentStore();
const { useAll, useRemoval, upload, blobUrl, previewUrl } = store;
const [items, status, refresh, cursor] = useAll();
const { update } = useFormModel(AttachmentEditor);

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
  <main class="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8">
    <header class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-semibold">附件</h1>
        <p class="mt-1 text-sm text-zinc-500">
          文件库（cursor 分页浏览，单文件上限 {{ Math.round(MAX_SIZE / 1024) }}KB）
        </p>
      </div>
      <div class="flex items-center gap-2">
        <Button :disabled="uploading" @click="pickFile">
          <Spinner v-if="uploading" />
          <Upload v-else />
          上传
        </Button>
        <input ref="fileInput" type="file" class="hidden" @change="onFile" />
        <div class="bg-border mx-1 h-6 w-px" aria-hidden="true"></div>
        <IconBtn variant="secondary" aria-label="刷新" :disabled="status.loading" @click="void refresh()">
          <Spinner v-if="status.loading" />
          <Icon v-else :as="RotateCcw" />
        </IconBtn>
      </div>
    </header>

    <p v-if="uploadError" class="text-sm text-red-500">{{ uploadError }}</p>

    <removal.ConfirmPopover />

    <Empty v-if="!status.loading && items.length === 0" class="py-24 text-ring">
      <EmptyHeader>
        <EmptyMedia>
          <FileX class="size-10" />
        </EmptyMedia>
        <EmptyTitle>暂无附件</EmptyTitle>
      </EmptyHeader>
    </Empty>

    <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      <Card v-for="a in items" :key="a.id" class="flex flex-col gap-2 overflow-hidden p-3">
        <div class="flex h-28 items-center justify-center overflow-hidden rounded bg-zinc-900">
          <img
            v-if="kindOf(a.mime) === 'image'"
            :src="previewUrl(a.id)"
            :alt="a.filename"
            class="h-full w-full object-contain"
          />
          <audio v-else-if="kindOf(a.mime) === 'audio'" :src="previewUrl(a.id)" controls class="w-full px-2" />
          <FileText v-else class="size-10 text-zinc-500" />
        </div>
        <div class="min-w-0">
          <a :href="blobUrl(a.id)" target="_blank" class="block truncate text-xs hover:underline" :title="a.filename">
            {{ a.filename || a.id.slice(0, 8) }}
          </a>
          <div class="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
            <span class="rounded bg-zinc-800 px-1 text-zinc-300">{{ kindLabel[kindOf(a.mime)] }}</span>
            <span>{{ Math.round(a.size / 1024) }}KB</span>
            <span>·</span>
            <DateFormatter :value="a.createdAt" format="distance" />
          </div>
        </div>
        <div class="flex items-center justify-end gap-1">
          <CopyBtn :value="a.id" />
          <IconBtn :as="SquarePen" @click="update(a.id)" />
          <IconBtn
            :as="Trash2"
            class="text-destructive hover:text-destructive"
            @click="(e: MouseEvent) => removal.open(e, a.id)"
          />
        </div>
      </Card>
    </div>

    <div v-if="items.length > 0" class="flex justify-center pt-2">
      <Button v-if="cursor.hasMore" variant="secondary" :disabled="status.loading" @click="void cursor.next()">
        <Spinner v-if="status.loading" />
        加载更多
      </Button>
      <span v-else class="text-xs text-zinc-500">没有更多了</span>
    </div>
  </main>
</template>
