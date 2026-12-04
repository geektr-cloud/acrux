import { z } from "zod";

const MAX_ATTESTATION_FORMAT_LENGTH = 64;
const MAX_TRANSPORTS = 16;
const MAX_TRANSPORT_LENGTH = 64;

/**
 * 注册验证后可公开传递的 WebAuthn 凭据元数据。
 * 不包含 attestationObject、clientDataJSON、extensions、origin 等原始或请求上下文数据。
 */
export interface PasskeyRegistrationMetadata {
  /** Authenticator Attestation GUID；全零 UUID 表示未提供 AAGUID。 */
  aaguid: string;
  /** 实际注册验证返回的 attestation format。 */
  fmt: string;
  /** 注册时 authenticator 报告的 signature counter。 */
  counter: number;
  /** 认证器声明的传输方式；未提供时保持缺省，不转换为空数组。 */
  transports?: string[];
  /** WebAuthn Backup Eligibility（BE）标志。 */
  backup_eligible: boolean;
  /** WebAuthn Backup State（BS）标志。 */
  backed_up: boolean;
  /** SimpleWebAuthn 原始 credentialDeviceType 值。 */
  device_type: "singleDevice" | "multiDevice";
}

/** OpenPGP 注册请求的严格边界校验；只依赖 client-safe 的 zod。 */
export const passkeyRegistrationMetadataSchema = z
  .strictObject({
    // AAGUID is an arbitrary 128-bit identifier, not necessarily an RFC UUID version.
    aaguid: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i),
    fmt: z.string().min(1).max(MAX_ATTESTATION_FORMAT_LENGTH),
    counter: z.uint32(),
    transports: z.array(z.string().min(1).max(MAX_TRANSPORT_LENGTH)).max(MAX_TRANSPORTS).optional(),
    backup_eligible: z.boolean(),
    backed_up: z.boolean(),
    device_type: z.enum(["singleDevice", "multiDevice"]),
  })
  .superRefine((metadata, context) => {
    const expectedBackupEligible = metadata.device_type === "multiDevice";
    if (metadata.backup_eligible !== expectedBackupEligible) {
      context.addIssue({
        code: "custom",
        path: ["backup_eligible"],
        message: "backup_eligible must match device_type",
      });
    }
    if (!metadata.backup_eligible && metadata.backed_up) {
      context.addIssue({
        code: "custom",
        path: ["backed_up"],
        message: "backed_up requires backup_eligible",
      });
    }
  });
