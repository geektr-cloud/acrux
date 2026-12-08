<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { PageEntry, BackBtn } from "@geektr.cloud/acrux-ui/page";
import { CopyBtn, DownloadBtn, Icon, IconBtn, Text } from "@geektr.cloud/acrux-ui/base";
import { Separator } from "@geektr.cloud/acrux-ui/ui/separator";
import { RemovalBtn, useFormModel } from "@geektr.cloud/acrux-ui/actions";
import {
  AsyncError,
  Card as AcruxCard,
  CodeBlock,
  CopyTag,
  DataItem,
  DataView,
  DateFormatter,
  Disclosure,
  Link,
  MultiLine,
  Notice,
  Pem,
  QrBtn,
  Route,
  Token,
  UUID,
} from "@geektr.cloud/acrux-ui/display";
import { ChoiceGroup, ChoiceItem, EntitySelect, MultiLineInput, Select, TextArea } from "@geektr.cloud/acrux-ui/fields";
import { Button } from "@geektr.cloud/acrux-ui/ui/button";
import { Card, CardContent } from "@geektr.cloud/acrux-ui/ui/card";
import { Switch } from "@geektr.cloud/acrux-ui/ui/switch";
import { Field, FieldLabel, FieldTitle } from "@geektr.cloud/acrux-ui/ui/field";
import { Pencil, RotateCcw, SquarePen, Trash2 } from "@lucide/vue";
import type { Removal } from "@geektr.cloud/acrux-core";
import PasskeyDemo from "./PasskeyDemo.vue";
import PubKeyClientDemo from "./PubKeyClientDemo.vue";
import PubKeyPasskeyDemo from "./PubKeyPasskeyDemo.vue";

type DemoState = "content" | "loading" | "error" | "empty";

const demoState = ref<DemoState>("content");
const demoStates: { value: DemoState; label: string }[] = [
  { value: "content", label: "正常" },
  { value: "loading", label: "加载" },
  { value: "error", label: "错误" },
  { value: "empty", label: "空态" },
];
const demoItems = computed(() => (demoState.value === "empty" ? [] : [1, 2, 3]));
const demoError = computed(() =>
  demoState.value === "error" ? new Error("示例错误：数据加载失败，可点击重试恢复。") : undefined,
);

const longText = "acrux-ui-demo-示例长文本-用于验证截断与复制按钮不会挤压相邻内容";
const PEM = `-----BEGIN EXAMPLE-----
aGVsbG8gYWNydXgtdWk=
-----END EXAMPLE-----`;
const UUID_VALUE = "0192f3a4-5b6c-7d8e-9f00-a1b2c3d4e5f6";
const CODE_SNIPPET = [
  'import { Notice } from "@geektr.cloud/acrux-ui/display";',
  "",
  'const response = await fetch("/api/auth/pubkey/keys", { headers: { accept: "application/json" } });',
  'if (!response.ok) throw new Error("公钥加载失败：" + response.status);',
].join("\n");
const JSON_SNIPPET = JSON.stringify({ name: "acrux-ui", enabled: true, groups: ["base", "display"] }, null, 2);
const MARKDOWN_SNIPPET = "# 渐进高亮\n\n默认保留**纯文本**，指定语言时才加载语法。";

const tokenValue = ref("sk_live_0123456789abcdefghijklmnopqrstuvwxyz");
const rotateFail = ref(false);
const rotateToken = async () => {
  await new Promise((resolve) => setTimeout(resolve, 600));
  if (rotateFail.value) throw new Error("模拟轮换失败");
  tokenValue.value = `sk_live_${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`;
};

const selectItems = [
  { value: "a", label: "选项 A（默认）" },
  { value: "b", label: "选项 B" },
  { value: "c", label: "选项 C" },
];
const selectedOption = ref<string | null>("a");
const selectedChoices = ref<string[]>(["a"]);
const fieldsDisabled = ref(false);
const disclosureOpen = ref(true);
const noticeFilled = ref(false);
const asyncErrorVisible = ref(true);
const asyncDemoError = new Error("示例：异步分块请求超时");

type DemoEntity = { id: string; name: string; description: string };
const entityItems: DemoEntity[] = [
  { id: "ent-1", name: "附件目录", description: "示例实体一" },
  { id: "ent-2", name: "备忘录归档", description: "示例实体二" },
  { id: "ent-3", name: "超长名称的示例实体用于验证截断表现是否稳定", description: "示例实体三" },
];
const selectedEntities = ref<string[]>(["ent-1", "ent-missing"]);
const transformEntity = (item: DemoEntity) => ({
  id: item.id,
  searchText: `${item.name} ${item.description}`,
  title: item.name,
  summary: item.description,
});

const jsonValue = ref<unknown>({ name: "acrux-ui", enabled: true, tags: ["base", "display"] });
const lines = ref<string[]>(["第一行示例", "第二行示例"]);

const deleteStatus = reactive({ loading: false, error: null as unknown });
const deleteSource = ref<unknown>(undefined);
const deleteSourceStatus = reactive({ loading: false, error: null as unknown });
const deleteFail = ref(false);
const removedMessage = ref("");
const noop = async () => {};
const mockRemoval: Removal<unknown> = [
  deleteStatus,
  async () => {
    deleteStatus.loading = true;
    deleteStatus.error = null;
    await new Promise((resolve) => setTimeout(resolve, 500));
    if (deleteFail.value) {
      deleteStatus.error = new Error("示例：删除失败，确认框保持打开。");
    }
    deleteStatus.loading = false;
  },
  [deleteSource, deleteSourceStatus, noop],
];
const onRemoved = () => {
  removedMessage.value = `示例记录已删除（本地模拟 ${new Date().toLocaleTimeString()}）`;
};

const { create: openCreate, update: openUpdate } = useFormModel(() => import("./DemoForm.vue"), {
  title: "示例模态表单",
});
</script>

<template>
  <PageEntry
    title="组件示例"
    description="acrux-ui 五组的可执行示例；顶部按钮切换页面外壳的 loading / error / empty 状态。"
    :loading="demoState === 'loading'"
    :error="demoError"
    :items="demoItems"
    @retry="demoState = 'content'"
  >
    <template #actions>
      <Button
        v-for="state in demoStates"
        :key="state.value"
        :variant="demoState === state.value ? 'default' : 'secondary'"
        size="sm"
        @click="demoState = state.value"
      >
        {{ state.label }}
      </Button>
    </template>

    <div class="flex flex-col gap-4">
      <Card>
        <CardContent class="flex flex-col gap-3">
          <Text variant="section">base · 基础原语</Text>
          <div class="flex flex-wrap items-center gap-3 text-xs">
            <span class="inline-flex items-center gap-1">
              <Icon :icon="Pencil" />
              <span>装饰图标</span>
            </span>
            <span class="inline-flex items-center gap-1">
              <Icon :icon="Pencil" aria-label="示例铅笔图标" />
              <span>可访问图标</span>
            </span>
            <Separator as="span" orientation="vertical" data-slot="v-separator" class="mx-1" />
            <span>Separator（上游原语）</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <IconBtn :icon="SquarePen" aria-label="编辑示例" title="编辑示例" />
            <IconBtn :icon="Trash2" variant="destructive" aria-label="删除示例" title="删除示例" />
            <IconBtn :icon="RotateCcw" aria-label="禁用的示例按钮" title="禁用的示例按钮" disabled />
            <CopyBtn :value="longText" label="复制示例文本" />
            <DownloadBtn :value="longText" filename="acrux-demo.txt" label="下载示例文本" />
            <span class="text-muted-foreground text-xs">← 复制含 aria-live 反馈；下载生成同名文本</span>
          </div>
          <div class="grid gap-2 border-t border-border pt-3">
            <Text variant="h1" as="div">Text / h1（as 覆盖为 div）</Text>
            <Text variant="h2">Text / h2</Text>
            <Text variant="h3">Text / h3</Text>
            <Text variant="h4">Text / h4</Text>
            <Text variant="section">section：14px 卡片/区块标题，默认 h2。</Text>
            <Text variant="section" as="h3">section + as=h3：仍为 14px 的下一级区块标题。</Text>
            <Text variant="subsection">subsection：12px 子区块标题，默认 h3。</Text>
            <Text>body：默认正文变体与 p 标签。</Text>
            <Text variant="lead">lead：页面引导或描述。</Text>
            <Text variant="large">large：强调的大号文本。</Text>
            <div><Text variant="small">small：紧凑型辅助文本。</Text></div>
            <Text variant="muted">muted：低对比辅助信息。</Text>
            <Text variant="blockquote">blockquote：紧凑引用，不带大段落 margin。</Text>
            <Text variant="list">
              <li>list：保留 ul 语义</li>
              <li>li 使用紧凑间距</li>
            </Text>
            <Text>inlineCode：<Text variant="inlineCode">pnpm --filter @geektr.cloud/acrux-ui test:run</Text></Text>
          </div>
        </CardContent>
      </Card>

      <AcruxCard title="display · 数据呈现" description="应用级 Card 提供紧凑标题、描述、操作区与内容间距。">
        <DataView>
          <DataItem label="PEM">
            <Pem :value="PEM" variant="outline" copy download="acrux-demo.pem" />
          </DataItem>
          <DataItem label="Token">
            <Token :value="tokenValue" variant="secondary" :on-rotate="rotateToken" />
          </DataItem>
          <DataItem label="UUID">
            <UUID :value="UUID_VALUE" variant="ghost" />
          </DataItem>
          <DataItem label="标签">
            <CopyTag value="acrux-ui" variant="secondary" />
            <CopyTag value="dogfood" />
          </DataItem>
          <DataItem label="长文本">
            <div class="w-48 min-w-0">
              <CopyTag :value="longText" :label="longText" />
            </div>
          </DataItem>
          <DataItem label="链接">
            <Link href="https://example.com/acrux-ui" label="示例链接" />
            <Separator as="span" orientation="vertical" data-slot="v-separator" class="mx-1" />
            <QrBtn value="https://example.com/acrux-ui" small label="查看示例链接二维码" />
          </DataItem>
          <DataItem label="路由">
            <Route :to="{ name: 'home' }" variant="secondary">返回 Memos 列表</Route>
          </DataItem>
          <DataItem label="日期">
            <DateFormatter :value="new Date()" addition-distance />
          </DataItem>
          <DataItem label="多行">
            <MultiLine value="第一行&#10;第二行&#10;第三行" />
          </DataItem>
          <DataItem label="空值">
            <MultiLine :value="null" />
          </DataItem>
        </DataView>
        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2 text-xs">
            <Switch v-model="rotateFail" aria-label="模拟令牌轮换失败" />
            <span>模拟轮换失败</span>
          </div>
          <QrBtn value="" small label="二维码不可用" />
          <span class="text-muted-foreground text-xs">← 空值时二维码按钮禁用</span>
        </div>
        <div class="grid gap-2 border-t border-border pt-3">
          <Text variant="subsection" class="text-muted-foreground">CodeBlock · 只读文本、按需高亮与下载</Text>
          <div class="grid gap-3 sm:grid-cols-2">
            <CodeBlock :value="CODE_SNIPPET" label="自动换行" />
            <CodeBlock :value="CODE_SNIPPET" label="默认折叠" collapsible :max-height="'6rem'" />
            <CodeBlock
              :value="JSON_SNIPPET"
              language="json"
              label="JSON 高亮与下载"
              download
              download-filename="acrux.json"
            />
            <CodeBlock :value="MARKDOWN_SNIPPET" language="markdown" label="Markdown 高亮" />
            <CodeBlock :value="CODE_SNIPPET" language="json" label="超过阈值时保留纯文本" :max-highlight-length="8" />
            <CodeBlock :value="null" label="空值初始展开" collapsible default-expanded />
          </div>
        </div>
        <div class="grid gap-2 border-t border-border pt-3">
          <Text variant="subsection" class="text-muted-foreground">Disclosure · 折叠内容</Text>
          <div class="grid gap-3 sm:grid-cols-2">
            <Disclosure summary="默认折叠">默认插槽中的补充内容。</Disclosure>
            <Disclosure v-model:open="disclosureOpen" summary="初始展开">
              通过 v-model:open 控制，当前为{{ disclosureOpen ? "展开" : "折叠" }}。
            </Disclosure>
          </div>
        </div>
        <div class="grid gap-2 border-t border-border pt-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <Text variant="subsection" class="text-muted-foreground">Notice · 状态提示</Text>
            <div class="flex items-center gap-1.5">
              <Switch id="notice-filled" v-model="noticeFilled" />
              <label for="notice-filled" class="text-xs">填充背景</label>
            </div>
          </div>
          <Notice tone="info" title="信息" :filled="noticeFilled">公钥解析完成前，列表保持只读。</Notice>
          <Notice tone="success" title="成功" :filled="noticeFilled">凭据已加入当前 Worker 内存。</Notice>
          <Notice tone="warning" title="警告" :filled="noticeFilled">Worker 重启后内存凭据失效，需要重新注册。</Notice>
          <Notice tone="error" title="错误" :filled="noticeFilled">
            公钥列表加载失败，请检查 INITIAL_PUBLIC_KEY 与网络连接。
            <template #actions>
              <Button size="sm" variant="secondary" @click="demoState = 'loading'">重试</Button>
              <Button size="sm" variant="ghost">查看日志</Button>
            </template>
          </Notice>
          <AsyncError
            v-if="asyncErrorVisible"
            :error="asyncDemoError"
            title="异步内容加载失败"
            retry-label="重新加载"
            @retry="asyncErrorVisible = false"
          />
          <Notice v-else tone="success" title="重试完成">异步错误示例已恢复。</Notice>
        </div>
      </AcruxCard>

      <Card>
        <CardContent class="flex flex-col gap-3">
          <Text variant="section">fields · 受控编辑</Text>
          <div class="flex items-center gap-2 text-xs">
            <Switch v-model="fieldsDisabled" aria-label="禁用字段示例" />
            <span>禁用字段</span>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel for="demo-select">下拉选择（可清除）</FieldLabel>
              <Select
                id="demo-select"
                v-model="selectedOption"
                :items="selectItems"
                :disabled="fieldsDisabled"
                placeholder="请选择"
                clearable
              />
            </Field>
            <Field>
              <FieldLabel for="demo-select-loading">下拉选择（加载中）</FieldLabel>
              <Select id="demo-select-loading" :items="selectItems" :status="{ loading: true, error: null }" />
            </Field>
            <Field>
              <FieldLabel for="demo-select-error">下拉选择（加载失败）</FieldLabel>
              <Select
                id="demo-select-error"
                :items="selectItems"
                :status="{ loading: false, error: new Error('示例错误') }"
                :disabled="fieldsDisabled"
              />
            </Field>
            <Field>
              <FieldLabel for="demo-json">JSON 编辑</FieldLabel>
              <TextArea id="demo-json" v-model="jsonValue" codec="json" :disabled="fieldsDisabled" />
            </Field>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <Field>
              <FieldTitle>可见单选</FieldTitle>
              <ChoiceGroup v-model="selectedOption" name="demo-choice" :disabled="fieldsDisabled">
                <ChoiceItem v-for="item in selectItems" :key="item.value" :value="item.value" :label="item.label" />
              </ChoiceGroup>
            </Field>
            <Field>
              <FieldTitle>可见多选</FieldTitle>
              <ChoiceGroup v-model="selectedChoices" multiple name="demo-choices" :disabled="fieldsDisabled">
                <ChoiceItem v-for="item in selectItems" :key="item.value" :value="item.value" :label="item.label" />
              </ChoiceGroup>
            </Field>
          </div>
          <div class="flex flex-col gap-2">
            <FieldTitle><span id="demo-entity-label">实体多选（含失效项清理）</span></FieldTitle>
            <div role="group" aria-labelledby="demo-entity-label">
              <EntitySelect
                v-model="selectedEntities"
                :items="entityItems"
                :transform-fn="transformEntity"
                :editable="!fieldsDisabled"
                placeholder="选择示例实体"
              />
            </div>
          </div>
          <Field>
            <FieldTitle>多行输入</FieldTitle>
            <MultiLineInput v-model="lines" placeholder="输入一行内容" add-text="添加一行" :disabled="fieldsDisabled" />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="flex flex-col gap-3">
          <Text variant="section">actions · 操作流程</Text>
          <div class="flex flex-wrap items-center gap-2">
            <RemovalBtn
              :ctx="mockRemoval"
              message="确定删除这条示例记录？"
              trigger-label="删除示例记录"
              @removed="onRemoved"
            />
            <Button variant="secondary" size="sm" @click="openCreate">打开新建模态</Button>
            <Button variant="secondary" size="sm" @click="openUpdate('demo-id')">打开编辑模态</Button>
            <div class="flex items-center gap-2 text-xs">
              <Switch v-model="deleteFail" aria-label="模拟删除失败" />
              <span>模拟删除失败</span>
            </div>
          </div>
          <Text v-if="removedMessage" variant="muted" role="status">{{ removedMessage }}</Text>
        </CardContent>
      </Card>

      <Card>
        <CardContent class="flex flex-wrap items-center gap-3">
          <Text variant="section">page · 页面外壳</Text>
          <BackBtn :to="{ name: 'home' }" label="返回 Memos（显式 fallback）" />
          <span class="text-muted-foreground text-xs">本页由 PageEntry 承载，顶部按钮演示四态互斥。</span>
        </CardContent>
      </Card>

      <PubKeyClientDemo />

      <PubKeyPasskeyDemo />

      <PasskeyDemo />
    </div>
  </PageEntry>
</template>
