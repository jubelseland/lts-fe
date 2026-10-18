import { unwrapApiData, type LoginResponse } from "./auth.schemas";
import { AuthError, toLoginResponse } from "./auth.handlers";
import {
  passkeyCredentialSchema,
  passkeyListSchema,
  passkeyLoginOptionsSchema,
  type PasskeyCredential,
  type PasskeyLoginOptions,
} from "./passkeys.schemas";
import { passkeysService } from "./passkeys.service";

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  throw new AuthError("Respon passkey tidak valid.");
}

export function unwrapPasskeyOptions(payload: unknown): Record<string, unknown> {
  const root = asRecord(unwrapApiData(payload));
  if (typeof root.options === "string") {
    return asRecord(JSON.parse(root.options));
  }
  if (root.publicKey && typeof root.publicKey === "object") {
    return asRecord(root.publicKey);
  }
  return root;
}

export async function passkeyLoginOptionsRequest(
  login?: string,
): Promise<PasskeyLoginOptions> {
  const payload = await passkeysService.loginOptions(login);
  return passkeyLoginOptionsSchema.parse(unwrapPasskeyOptions(payload));
}

export async function passkeyLoginRequest(
  credential: Record<string, unknown>,
  activeActor?: string,
): Promise<LoginResponse> {
  try {
    const payload = await passkeysService.login(credential, activeActor);
    return toLoginResponse(payload);
  } catch (error) {
    if (error instanceof AuthError) throw error;
    throw new AuthError(
      error instanceof Error ? error.message : "Gagal masuk dengan kunci perangkat.",
    );
  }
}

export async function passkeyRegisterOptionsRequest(): Promise<Record<string, unknown>> {
  const payload = await passkeysService.registerOptions();
  return unwrapPasskeyOptions(payload);
}

export async function passkeyRegisterRequest(
  credential: Record<string, unknown>,
  name?: string,
  options?: Record<string, unknown>,
): Promise<PasskeyCredential | null> {
  const payload = await passkeysService.register(credential, name, options);
  const data = unwrapApiData(payload);
  if (!data) return null;
  if (typeof data === "object" && data && "id" in data) {
    return passkeyCredentialSchema.parse(data);
  }
  return null;
}

export async function listPasskeysRequest(): Promise<PasskeyCredential[]> {
  const payload = await passkeysService.list();
  const data = unwrapApiData(payload);
  return passkeyListSchema.parse(Array.isArray(data) ? data : []);
}

export async function deletePasskeyRequest(id: string): Promise<void> {
  await passkeysService.remove(id);
}
