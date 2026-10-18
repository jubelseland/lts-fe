import { z } from "zod";

export const passkeyCredentialSchema = z
  .object({
    id: z.union([z.string(), z.number()]).transform(String),
    credential_id: z.string().optional(),
    name: z.string().nullable().optional(),
    device_name: z.string().nullable().optional(),
    last_used_at: z.string().nullable().optional(),
    created_at: z.string().nullable().optional(),
  })
  .passthrough();

export const passkeyListSchema = z.array(passkeyCredentialSchema);

export const passkeyLoginOptionsSchema = z
  .object({
    challenge: z.string().min(1),
    rpId: z.string().optional(),
    timeout: z.number().optional(),
    allowCredentials: z.array(z.unknown()).optional(),
    userVerification: z.string().optional(),
  })
  .passthrough();

export type PasskeyCredential = z.infer<typeof passkeyCredentialSchema>;
export type PasskeyLoginOptions = z.infer<typeof passkeyLoginOptionsSchema>;
