import { apiFetch, isApiErrorWithStatus } from "../api/client.js";
import { Organization } from "../api/types.js";
import { StoredToken, ZONES, normalizeToken } from "./tokens.js";

export type DetectedToken = Omit<StoredToken, "id" | "addedAt">;

/**
 * Finds the organization and zone of a pasted organization-scoped token. Such a token
 * works only in its own zone (401 elsewhere) and lists only its own organization.
 */
export async function detectToken(rawToken: string): Promise<DetectedToken> {
  const token = normalizeToken(rawToken);
  if (!token) throw new Error("Paste a Make API token.");

  for (const zone of ZONES) {
    let organizations: Organization[];
    try {
      const data = await apiFetch<{ organizations?: Organization[] }>({
        zone,
        path: "/organizations",
        token,
        timeoutMs: 15_000,
      });
      organizations = data.organizations ?? [];
    } catch (error) {
      // 401: not this zone. Anything else is a real problem worth reporting.
      if (isApiErrorWithStatus(error, 401)) continue;
      throw error;
    }

    if (organizations.length > 1) {
      throw new Error(
        "This is a legacy global token that reaches several organizations. Put it in the extension preferences (Global API Token), or create an organization-scoped token in Make.",
      );
    }
    if (organizations.length === 1) {
      const org = organizations[0];
      return {
        token,
        organizationId: org.id,
        organizationName: org.name,
        zone: org.zone || zone,
      };
    }
  }

  throw new Error(
    "Make rejected this token in every zone. Check that it was copied in full and has the organizations:read scope.",
  );
}
