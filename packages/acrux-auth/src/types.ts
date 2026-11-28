/** 前端 provider 入口。只包含安全公开字段，绝不放 client secret。 */
export interface AuthLoginProvider {
  id: string;
  label: string;
  href: string;
}

export interface AuthLoginSubmitPayload {
  username: string;
  password: string;
}

export interface AuthLoginProps {
  /** v-model:username；未绑定时默认空字符串，由 app 显式给出初始用户。 */
  username?: string;
  /** v-model:password。 */
  password?: string;
  loading?: boolean;
  disabled?: boolean;
  error?: string | null;
  title?: string;
  description?: string;
  usernameLabel?: string;
  passwordLabel?: string;
  submitLabel?: string;
  loadingLabel?: string;
  providersLabel?: string;
  separatorLabel?: string;
  /** 表单 name / id 前缀，默认 `auth`。 */
  name?: string;
  providers?: AuthLoginProvider[];
}

export interface AuthLoginFieldSlotProps {
  id: string;
  fieldName: string;
  value: string;
  setValue: (value: string) => void;
  disabled: boolean;
  invalid: boolean;
}

export interface AuthLoginActionSlotProps {
  loading: boolean;
  disabled: boolean;
}

export interface AuthLoginErrorSlotProps {
  message: string;
}

export interface AuthLoginProviderSlotProps {
  provider: AuthLoginProvider;
  index: number;
}

/**
 * AuthLogin 的插槽约定。除 `header` / `providers` 等整体插槽外，
 * `username` / `password` / `userpass-actions` 都有可用 fallback，不是全替换黑盒。
 */
export interface AuthLoginSlots {
  before?: () => unknown;
  header?: () => unknown;
  title?: () => unknown;
  description?: () => unknown;
  error?: (props: AuthLoginErrorSlotProps) => unknown;
  username?: (props: AuthLoginFieldSlotProps) => unknown;
  password?: (props: AuthLoginFieldSlotProps) => unknown;
  userpass?: (props: AuthLoginActionSlotProps) => unknown;
  "userpass-actions"?: (props: AuthLoginActionSlotProps) => unknown;
  separator?: () => unknown;
  providers?: () => unknown;
  provider?: (props: AuthLoginProviderSlotProps) => unknown;
  footer?: () => unknown;
  after?: () => unknown;
  "before-form"?: () => unknown;
  "after-form"?: () => unknown;
}

export interface AuthLoginEmits {
  submit: [payload: AuthLoginSubmitPayload];
}
