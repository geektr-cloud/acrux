import { z } from "zod";
import { type Equals, assert } from "tsafe";
import type { Type } from "@server/db/schema";

// ── field definitions ─────────────────────────────────────────────────────────

const id = z.uuid();
const name = z.string().nonempty("名称不能为空");
const color = z.string();
const createdAt = z.string();
const updatedAt = z.string();

// ── base schema ───────────────────────────────────────────────────────────────

export const type = z.object({ id, name, color, createdAt, updatedAt });
assert<Equals<z.infer<typeof type>, Type>>();
export type { Type };

export const newItem = (): Type => ({
  id: "",
  name: "",
  color: "",
  createdAt: "",
  updatedAt: "",
});

// ── api schemas ───────────────────────────────────────────────────────────────

export const create = {
  body: type.omit({ id: true, createdAt: true, updatedAt: true }),
};

export const upsert = {
  body: type.extend({ id: z.union([id, z.literal("")]).optional() }).omit({ createdAt: true, updatedAt: true }),
};
