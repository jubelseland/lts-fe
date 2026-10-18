import {
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";

export async function hasPlatformPasskey(): Promise<boolean> {
  if (typeof window === "undefined" || !browserSupportsWebAuthn()) return false;
  try {
    return await platformAuthenticatorIsAvailable();
  } catch {
    return false;
  }
}

export function isWebAuthnCancel(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const name = "name" in error ? String(error.name) : "";
  return name === "NotAllowedError" || name === "AbortError";
}

export function deviceLabel(): string {
  if (typeof navigator === "undefined") return "Perangkat";
  const ua = navigator.userAgent;
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Mac/.test(ua)) return "Mac";
  if (/Android/.test(ua)) return "Android";
  if (/Windows/.test(ua)) return "Windows";
  return "Perangkat ini";
}

export function sameCredentialId(
  left?: string | null,
  right?: string | null,
): boolean {
  if (!left || !right) return false;
  const norm = (value: string) =>
    value.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  return norm(left) === norm(right);
}

export async function createPlatformPasskey(
  options: Record<string, unknown>,
  excludeCredentialIds: string[] = [],
): Promise<Record<string, unknown>> {
  const existingExclude = Array.isArray(options.excludeCredentials)
    ? options.excludeCredentials
    : [];
  const excludeCredentials = [
    ...existingExclude,
    ...excludeCredentialIds.map((id) => ({
      id,
      type: "public-key",
      transports: ["internal"],
    })),
  ];
  const authenticatorSelection = {
    residentKey: "preferred",
    requireResidentKey: false,
    userVerification: "required",
    ...(options.authenticatorSelection &&
    typeof options.authenticatorSelection === "object"
      ? options.authenticatorSelection
      : {}),
    authenticatorAttachment: "platform",
  };
  const credential = await startRegistration({
    optionsJSON: {
      ...options,
      authenticatorSelection,
      hints: ["client-device"],
      ...(excludeCredentials.length > 0 ? { excludeCredentials } : {}),
    } as unknown as PublicKeyCredentialCreationOptionsJSON,
  });
  return credential as unknown as Record<string, unknown>;
}

export function toAssertionCredential(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const response =
    raw.response && typeof raw.response === "object"
      ? (raw.response as Record<string, unknown>)
      : {};
  return {
    id: String(raw.id ?? ""),
    rawId: String(raw.rawId ?? raw.id ?? ""),
    type: raw.type ?? "public-key",
    authenticatorAttachment: raw.authenticatorAttachment ?? null,
    clientExtensionResults: raw.clientExtensionResults ?? {},
    response: {
      clientDataJSON: response.clientDataJSON,
      authenticatorData: response.authenticatorData,
      signature: response.signature,
      userHandle: response.userHandle ?? null,
    },
  };
}

export async function getPlatformPasskey(
  options: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const next: Record<string, unknown> = {
    timeout: 60_000,
    ...options,
    userVerification: options.userVerification || "required",
  };
  if (
    Array.isArray(next.allowCredentials) &&
    next.allowCredentials.length === 0
  ) {
    delete next.allowCredentials;
  }
  const credential = await startAuthentication({
    optionsJSON: next as unknown as PublicKeyCredentialRequestOptionsJSON,
  });
  return credential as unknown as Record<string, unknown>;
}
