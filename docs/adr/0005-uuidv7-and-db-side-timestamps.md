# D1 主键使用应用层 UUIDv7，时间戳由数据库生成

**Status**: accepted

业务实体表（`Type`、`Memo`、`Attachment`）使用 `text` 主键，由应用层 `uuidv7()` 生成，而不是自增整数或随机 UUIDv4。UUIDv7 时间有序，`ORDER BY id` 近似创建顺序，主键 B-tree 写入保持局部性，cursor 分页也可以直接以 id 为游标而不额外维护排序列。代价是 id 由应用生成、需要 `uuid` 依赖，并且 id 本身会泄露大致创建时间。纯关联表 `MemoAttachment` 不设 `id`，用 `(memoId, attachmentId)` 复合主键。

实体表的 `createdAt` / `updatedAt` 由 SQLite 的 `strftime('%Y-%m-%dT%H:%M:%fZ', 'now')` 生成，得到严格毫秒精度的 ISO-8601 字符串，避免客户端时钟与格式不一致；`updatedAt` 依赖 drizzle 的 `$onUpdate`，绕过 `db.update()` 的原始 SQL 不会自动更新。改这些约定需要迁移全部表、索引与 cursor 语义，因此记录在此。
