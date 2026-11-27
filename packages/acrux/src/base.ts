import { type Reactive, type Ref } from "vue";
import { type AsyncState, type AsyncStatus } from "./async";
import { type UseValidation } from "./issues";

/**
 * 实体主键类型
 */
export type BaseId = string;
export type BaseData = { id: BaseId };

/**
 * 分页信息结构（offset 式）。
 * 驱动状态是 page / limit / total；pages / hasPrev / hasNext 由这三者 compute。
 * offset 不属于状态——仅在调接口时由 fetchFn 从 page/limit 计算。
 */
export type Pagination = Reactive<{
  page: number; // 当前页码（驱动状态，从 1 开始）
  limit: number; // 每页大小（驱动状态）
  total: number; // 总条目数（驱动状态）
  pages: number; // 总页数 = ceil(total / limit)（compute）
  hasPrev: boolean; // 是否有上一页（compute）
  hasNext: boolean; // 是否有下一页（compute）
  go(page: number): void; // 跳转到指定页码
}>;

/**
 * 异步分页列表
 * @template T
 * @typedef {[...AsyncState<T>, Pagination]}
 */
export type AsyncPaginatedList<T> = [...AsyncState<T>, page: Pagination];

/**
 * 游标分页结构（cursor 式）。
 * 核心状态是 cursor / limit / hasMore，贯穿 query 与状态。
 */
export type Cursor = {
  cursor: BaseId | null; // 下一页游标，null 表示从头（核心状态）
  limit: number; // 单次获取数量限制（核心状态）
  hasMore: boolean; // 是否还有更多数据（核心状态）
  next(): Promise<void>; // 获取下一页（累积追加）
};

/**
 * 基于游标的异步列表
 * @template T
 * @typedef {[...AsyncState<T>, Cursor]}
 */
export type AsyncCursorList<T> = [...AsyncState<T>, cursor: Cursor];

/**
 * 删除操作元组
 * @template T
 * @typedef {[AsyncStatus, () => Promise<void>, AsyncState<T | undefined>]}
 *   - status: 删除过程的异步状态 (AsyncStatus)
 *   - remove: 执行删除操作的函数 (() => Promise<void>)
 *   - source: 被删除实体的异步状态 (AsyncState<T | undefined>)
 */
export type Removal<T> = [status: AsyncStatus, remove: () => Promise<void>, source: AsyncState<T | undefined>];

/**
 * UseRemoval 类型，参数为实体主键 Ref，返回 Removal 元组
 * @template T
 */
export type UseRemoval<T> = (id: Ref<BaseId | undefined>) => Removal<T | undefined>;

export type Upsert<T> = [
  form: Reactive<T>,
  issues: UseValidation,
  status: AsyncStatus,
  execute: () => Promise<void>,
  source: AsyncState<T | undefined>,
];
export type UseUpsert<T> = (id: Ref<BaseId | undefined>) => Upsert<T | undefined>;
