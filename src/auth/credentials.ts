import { Zone } from "../api/types.js";

/**
 * A Make API token. "organization": organization-scoped, works only in its own
 * organization and zone. "user": the legacy global token from the extension
 * preferences, which reaches every organization until Make retires global tokens.
 */
export interface Credential {
  token: string;
  kind: "organization" | "user";
  organizationId: number | null;
  organizationName: string | null;
  zone: Zone;
}

export function normalizeToken(raw: string): string {
  const token = raw.trim();
  return token.toLowerCase().startsWith("token ")
    ? token.slice(6).trim()
    : token;
}

/**
 * The token for a request: the organization's own token, else the legacy global
 * token. Org-less calls (such as /users/me, which every token can make in its own
 * zone) take the global token or any organization token.
 */
export function pickCredential(
  credentials: Credential[],
  organizationId?: number,
): Credential | null {
  if (organizationId != null) {
    const own = credentials.find(
      (c) => c.kind === "organization" && c.organizationId === organizationId,
    );
    if (own) return own;
  }
  return credentials.find((c) => c.kind === "user") ?? credentials[0] ?? null;
}
