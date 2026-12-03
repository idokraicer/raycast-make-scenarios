import { LocalStorage, getPreferenceValues } from "@raycast/api";
import { Zone } from "../api/types.js";
import { Credential, normalizeToken } from "./credentials.js";
import { isDemoMode } from "../demo/index.js";
import { DEMO_TOKENS } from "../demo/fixtures.js";

export type { Credential } from "./credentials.js";
export { normalizeToken, pickCredential } from "./credentials.js";

/**
 * Make issues API tokens bound to one organization (and one zone). The user keeps one
 * token per organization here, in Raycast's encrypted LocalStorage.
 */
export interface StoredToken {
  id: string;
  token: string;
  organizationId: number;
  organizationName: string | null;
  /** Zone domain the token works in, e.g. "eu1.make.com". */
  zone: Zone;
  addedAt: number;
}

export const ZONES: Zone[] = [
  "eu1.make.com",
  "eu2.make.com",
  "us1.make.com",
  "us2.make.com",
  "eu1.make.celonis.com",
  "us1.make.celonis.com",
];

const TOKENS_KEY = "make-api-tokens";
const TOKENS_UPDATED_AT_KEY = "make-api-tokens-updated-at";
const CACHE_TTL_MS = 5_000;

let cache: { credentials: Credential[]; at: number } | null = null;

export async function loadStoredTokens(): Promise<StoredToken[]> {
  if (isDemoMode()) return DEMO_TOKENS;
  const raw = await LocalStorage.getItem<string>(TOKENS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    // Only organization-scoped tokens are supported.
    return Array.isArray(parsed)
      ? parsed.filter((t) => typeof t?.organizationId === "number")
      : [];
  } catch {
    return [];
  }
}

async function writeStoredTokens(tokens: StoredToken[]): Promise<void> {
  await LocalStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
  await LocalStorage.setItem(TOKENS_UPDATED_AT_KEY, String(Date.now()));
  cache = null;
}

/** Adds a token, replacing any earlier token for the same organization. */
export async function addStoredToken(
  entry: Omit<StoredToken, "id" | "addedAt">,
): Promise<StoredToken> {
  const tokens = await loadStoredTokens();
  const stored: StoredToken = {
    ...entry,
    id: `org:${entry.organizationId}:${Date.now()}`,
    addedAt: Date.now(),
  };
  const kept = tokens.filter((t) => t.organizationId !== entry.organizationId);
  await writeStoredTokens([...kept, stored]);
  return stored;
}

export async function removeStoredToken(id: string): Promise<void> {
  const tokens = await loadStoredTokens();
  await writeStoredTokens(tokens.filter((t) => t.id !== id));
}

/** When the token list last changed, so the catalog can resync after a change. */
export async function getTokensUpdatedAt(): Promise<number> {
  const raw = await LocalStorage.getItem<string>(TOKENS_UPDATED_AT_KEY);
  return raw ? Number(raw) || 0 : 0;
}

/** The legacy global token from the extension preferences, if one is set. */
export function getLegacyCredential(): Credential | null {
  if (isDemoMode()) return null;
  const { apiToken, zone } = getPreferenceValues<{
    apiToken?: string;
    zone?: Zone;
  }>();
  const token = normalizeToken(apiToken ?? "");
  if (!token) return null;
  return {
    token,
    kind: "user",
    organizationId: null,
    organizationName: null,
    zone: zone || "eu1.make.com",
  };
}

/** Organization tokens first, then the legacy global token (until Make retires it). */
export async function getCredentials(): Promise<Credential[]> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.credentials;
  const stored = (await loadStoredTokens()).map(
    (t): Credential => ({
      token: t.token,
      kind: "organization",
      organizationId: t.organizationId,
      organizationName: t.organizationName,
      zone: t.zone,
    }),
  );
  const legacy = getLegacyCredential();
  const credentials = legacy ? [...stored, legacy] : stored;
  cache = { credentials, at: Date.now() };
  return credentials;
}

export class NoTokenError extends Error {
  constructor() {
    super(
      "No Make API token. Add an organization-scoped token with the Manage Make Tokens command.",
    );
    this.name = "NoTokenError";
  }
}
