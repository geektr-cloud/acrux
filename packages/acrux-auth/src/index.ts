export { sanitizeNext } from "./next";
export {
  authenticatePasskey,
  getPasskeyStatus,
  PasskeyRequestError,
  registerPasskey,
  supportsPasskeys,
  type PasskeyAuthenticationResult,
  type PasskeyClientOptions,
  type PasskeyRegistrationResult,
  type PasskeyStatus,
} from "./passkey-client";
export type { PasskeyRegistrationMetadata } from "./passkey-metadata";
export {
  buildPubKeyCredentialProofMessage,
  buildPubKeyProofMessage,
  parsePubKeyCredentialProofMessage,
  parsePubKeyProofMessage,
  PUBKEY_PROOF_CREDENTIAL_ID_MAX_LENGTH,
  PUBKEY_PROOF_CREDENTIAL_PUBLIC_KEY_MAX_LENGTH,
  PUBKEY_PROOF_MAX_AGE_MS,
  PUBKEY_PROOF_MAX_FUTURE_MS,
  PUBKEY_PROOF_MESSAGE_MAX_LENGTH,
  PUBKEY_PROOF_USERNAME_MAX_LENGTH,
  PubKeyProofError,
  type ParsedPubKeyCredentialProofMessage,
  type ParsedPubKeyProofMessage,
  type PubKeyProofCredential,
  type PubKeyProofErrorCode,
  type PubKeyProofMode,
} from "./pubkey-proof";
export {
  getPubKeyPasskeyKeys,
  PubKeyPasskeyRequestError,
  refreshPubKeyPasskeyKeys,
  registerPubKeyPasskey,
  type PubKeyPasskeyClientOptions,
  type PubKeyPasskeyKeysResult,
} from "./pubkey-transport";
export type {
  PubKeyPasskeyCredential,
  PubKeyPasskeyKeysResponse,
  PubKeyPasskeyRefreshResponse,
  PubKeyPasskeyRegisterRequest,
  PubKeyPasskeyRegisterResponse,
  PubKeyResolverStatus,
  ResolvedPubKey,
} from "./pubkey-types";
