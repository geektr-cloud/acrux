import { parsePasskeyCredential, type PasskeyCredentialConfig, type ResolvedPasskeyCredential } from "./config";

/** 内存凭据记录：只保留协议需要的字段，不保存 username 或账户关系。 */
export interface PasskeyCredentialRecord extends ResolvedPasskeyCredential {
  /** 固定 0；当前流程不做克隆检测。 */
  counter: number;
}

/**
 * per-isolate 内存凭据集合。
 *
 * 启动时可传入静态凭据作为 seed，之后由应用（例如 PGP proof 路由）运行时 `add`。
 * 进程结束后失效；不持久化，也不与账户绑定。
 */
export interface PasskeyCredentialStore {
  /** 当前快照，按插入顺序；返回副本，调用方不能改到内部状态。 */
  list(): PasskeyCredentialRecord[];
  /** 校验并加入凭据；同 id 同 publicKey 幂等返回已有记录，同 id 不同 publicKey 抛 Conflict。 */
  add(credential: PasskeyCredentialConfig): PasskeyCredentialRecord;
}

export type PasskeyCredentialCollection = PasskeyCredentialStore;

/** 同一 credential id 携带了不同 publicKey。 */
export class PasskeyCredentialConflictError extends Error {
  readonly code = "PASSKEY_CREDENTIAL_CONFLICT";
  readonly id: string;

  constructor(id: string) {
    super(`Passkey credential conflict: "${id}" already exists with a different public key`);
    this.name = "PasskeyCredentialConflictError";
    this.id = id;
  }
}

const cloneRecord = (record: PasskeyCredentialRecord): PasskeyCredentialRecord => ({
  id: record.id,
  publicKey: record.publicKey.slice(),
  counter: record.counter,
});

const samePublicKey = (a: ResolvedPasskeyCredential, b: ResolvedPasskeyCredential): boolean =>
  a.publicKey.length === b.publicKey.length && a.publicKey.every((byte, index) => byte === b.publicKey[index]);

const toRecord = (credential: PasskeyCredentialConfig): PasskeyCredentialRecord => {
  const parsed = parsePasskeyCredential(credential);
  if (!parsed) throw new Error("createPasskeyCredentialStore: credential is required");
  return { ...parsed, counter: 0 };
};

/**
 * 创建 per-isolate 内存凭据集合，可接收 0..n 个静态凭据作为 seed。
 *
 * `undefined` 会跳过，便于直接传入可选的 env 配置；静态 seed 与运行时 `add`
 * 走同一套 canonical base64url / COSE 校验，非法配置在构造时抛出。
 */
export const createPasskeyCredentialStore = (
  ...credentials: (PasskeyCredentialConfig | undefined)[]
): PasskeyCredentialStore => {
  const records = new Map<string, PasskeyCredentialRecord>();

  const store: PasskeyCredentialStore = {
    list: () => [...records.values()].map(cloneRecord),
    add: (credential) => {
      const record = toRecord(credential);
      const existing = records.get(record.id);
      if (existing) {
        if (!samePublicKey(existing, record)) throw new PasskeyCredentialConflictError(record.id);
        return cloneRecord(existing);
      }
      records.set(record.id, record);
      return cloneRecord(record);
    },
  };

  for (const credential of credentials) {
    if (credential) store.add(credential);
  }

  return store;
};

/** `createPasskeyCredentialStore` 的同义名，对齐领域里的「凭据集合」。 */
export const createPasskeyCredentialCollection = createPasskeyCredentialStore;
