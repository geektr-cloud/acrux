export { default as AuthLogin } from "./components/AuthLogin.vue";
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
export type {
  AuthLoginActionSlotProps,
  AuthLoginEmits,
  AuthLoginErrorSlotProps,
  AuthLoginFieldSlotProps,
  AuthLoginProps,
  AuthLoginProvider,
  AuthLoginProviderSlotProps,
  AuthLoginSlots,
  AuthLoginSubmitPayload,
} from "./types";
