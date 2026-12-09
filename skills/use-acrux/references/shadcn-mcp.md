# 配置 shadcn-vue MCP

本文供 agent 在 Acrux 消费项目中规划和执行 shadcn-vue MCP 集成；只有获得用户明确授权后才写入配置。完成后，当前 MCP client 能浏览、搜索并按任务安装 `components.json` 中的 `@acrux` registry；本文不替代组件安装后的依赖、样式和本地修改合并检查。

## 1. 确认环境

1. 在目标项目根目录操作，识别当前 MCP client，并读取该 client 的现有配置和连接状态。配置存在但当前会话没有 shadcn 工具时，按“待重连”处理。
2. 确认 `components.json` 包含生产 Acrux registry；缺失时先按主技能的 registry 配置补齐：

   ```json
   {
     "registries": {
       "@acrux": "https://acrux.geektr.cloud/r/acrux-ui/v0/{name}.json"
     }
   }
   ```

3. 默认使用项目级配置。只有用户明确选择全局集成时才修改用户级配置；Codex 的官方 shadcn-vue 引导使用 `~/.codex/config.toml`，授权时说明这一范围。
4. 记录已有 server 名称和配置，后续合并同名条目并保留其他 server。已有可用的 shadcn server 时复用它，不创建重复连接。
5. 查阅当前 client 的官方 MCP 文档。shadcn-vue 的初始化模板可能落后于 client 配置格式，以 client 当前文档和实际校验结果为准。

Acrux 是公开 registry，不需要 token。不要在 MCP 配置中加入认证头或凭据。

## 2. 初始化配置

Claude Code、Cursor 和 VS Code 在目标项目运行与包管理器匹配的命令：

```sh
pnpm dlx shadcn-vue@latest mcp init --client CLIENT
```

Bun 项目改用：

```sh
bunx shadcn-vue@latest mcp init --client CLIENT
```

将 `CLIENT` 替换为 `claude`、`cursor` 或 `vscode`。这些值和 Codex/OpenCode 分支来自 `shadcn-vue mcp init --help`。

初始化后检查实际写入内容。CLI 模板中的 `npx` 在非 Bun 项目改为 `pnpx`，Bun 项目改为 `bunx`；只修改 shadcn server 的启动命令。OpenCode 优先使用下面当前 client 自带的添加命令；Codex 按官方说明手动合并配置，不运行会写入用户级文件的初始化步骤。

## 3. 合并 client 配置

以下示例统一使用 `pnpx`；Bun 项目将它替换为 `bunx`。将示例合并进现有文件，保留文件格式和其他配置。

### Claude Code

合并到项目根目录的 `.mcp.json`：

```json
{
  "mcpServers": {
    "shadcnVue": {
      "command": "pnpx",
      "args": ["shadcn-vue@latest", "mcp"]
    }
  }
}
```

### Cursor

合并到 `.cursor/mcp.json`：

```json
{
  "mcpServers": {
    "shadcnVue": {
      "command": "pnpx",
      "args": ["shadcn-vue@latest", "mcp"]
    }
  }
}
```

### VS Code

合并到 `.vscode/mcp.json`。VS Code 使用 `servers`，不是 Claude/Cursor 的 `mcpServers`：

```json
{
  "servers": {
    "shadcnVue": {
      "command": "pnpx",
      "args": ["shadcn-vue@latest", "mcp"]
    }
  }
}
```

### OpenCode

在项目根目录运行当前 client 的添加命令：

```sh
opencode mcp add shadcnVue -- pnpx shadcn-vue@latest mcp
```

Bun 项目将 `pnpx` 替换为 `bunx`。命令写入项目的 `opencode.json` 或 `opencode.jsonc`；检查它合并后的配置，server 应位于 `mcp.servers`：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "shadcnVue": {
        "type": "local",
        "command": ["pnpx", "shadcn-vue@latest", "mcp"]
      }
    }
  }
}
```

如果 `mcp init --client opencode` 生成 `mcp.shadcnVue`、`enabled` 或 `npx`，将该条目迁移到上述当前结构；使用 `disabled` 控制停用，不保留 `enabled`。保留已有的 `$schema`、其他 server 和项目设置。

### Codex

经用户确认用户级配置范围后，合并到 `~/.codex/config.toml`：

```toml
[mcp_servers.shadcnVue]
command = "pnpx"
args = ["shadcn-vue@latest", "mcp"]
```

## 4. 重连并验证

1. 校验修改后的 JSON/JSONC 或 TOML，并确认 diff 只包含已授权的 shadcn 配置和必要的 `@acrux` registry 配置。
2. 确认非 Bun 环境的 `pnpx` 或 Bun 环境的 `bunx` 可由 client 启动。GUI client 的连接失败时，检查它继承的 `PATH`，不要静默改用另一种包管理器。
3. 按 client 重连：

   | Client      | 重连与状态检查                                                        |
   | ----------- | --------------------------------------------------------------------- |
   | Claude Code | 重启后运行 `/mcp`，确认 shadcn server 为 Connected。                  |
   | Cursor      | 在 MCP 设置中启用 server，确认连接状态和工具列表。                    |
   | VS Code     | 打开 `.vscode/mcp.json`，启动 shadcn server。                         |
   | OpenCode    | 重连后运行 `opencode mcp list` 或打开 `/mcps`，确认状态为 connected。 |
   | Codex       | 重启 Codex 后检查 MCP server 和工具列表。                             |

4. 在新会话或已重连会话中列出 shadcn 工具，再执行只读的 `@acrux` 浏览或搜索，确认能发现 `base`、`display`、`fields`、`page`、`actions`。
5. 只有任务本身要求安装组件时才执行写入。安装后继续主技能的依赖、Tailwind、类型检查、生产构建和本地修改合并流程。

配置写入不代表当前会话已经加载工具。需要用户重启或重新连接时，明确报告“已配置，待重连验证”；验证完成前不声称 MCP 已可用。

## 5. 排错与回退

- **CLI 无法启动**：运行 `pnpx shadcn-vue@latest mcp --help`（Bun 用 `bunx`）检查命令和包管理器环境。
- **Server 已配置但没有工具**：检查配置层级、server 是否启用、client 是否重连及 client 日志。
- **找不到 `@acrux`**：检查启动工作目录中的 `components.json`、namespace 和生产 registry URL，再直接检查 registry 是否可访问。
- **用户不安装或 client 不支持**：使用 `pnpx shadcn-vue add @acrux/<group>`（Bun 用 `bunx`）继续，不反复询问。

## 官方来源

- [shadcn MCP Server](https://ui.shadcn.com/docs/mcp)
- [shadcn-vue MCP Server](https://www.shadcn-vue.com/docs/mcp.html)
- [OpenCode MCP servers](https://opencode.ai/docs/mcp-servers/)
- [Model Context Protocol](https://modelcontextprotocol.io)
