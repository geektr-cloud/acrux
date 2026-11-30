export { PubKeyError, type PubKeyErrorCode, type PubKeyErrorOptions } from "./errors";
export {
  createPubKeyResolver,
  type PubKeyResolver,
  type PubKeyResolverOptions,
  type PubKeyResolverStatus,
} from "./resolver";
export { resolvePubKey, type ResolvePubKeyOptions } from "./resolve";
export { verifyDetachedSignature, type VerifyDetachedSignatureOptions } from "./verify";
export type { ResolvedPubKey } from "../../pubkey-types";
