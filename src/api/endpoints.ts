import {
  apiFetch,
  apiFetchAllPages,
  apiFetchAllPagesIterator,
  FetchOptions,
  isApiErrorWithStatus,
} from "./client.js";
import {
  Folder,
  Hook,
  Organization,
  Scenario,
  ScenarioLog,
  ScenarioUser,
  Team,
  Zone,
} from "./types.js";
import {
  NoTokenError,
  getCredentials,
  pickCredential,
} from "../auth/tokens.js";

type RequestOptions = Pick<
  FetchOptions,
  "signal" | "timeoutMs" | "organizationId"
>;
type OrganizationRequestOptions = RequestOptions & { bypassCache?: boolean };

function isForbiddenError(error: unknown): boolean {
  return isApiErrorWithStatus(error, 403);
}

export async function fetchCurrentUserId(
  options?: RequestOptions,
): Promise<number> {
  // Every token, organization-scoped or not, can read /users/me in its own zone.
  const credential = pickCredential(await getCredentials());
  if (!credential) throw new NoTokenError();
  const data = await apiFetch<{ authUser: { id: number } }>({
    zone: credential.zone,
    path: "/users/me",
    token: credential.token,
    signal: options?.signal,
    timeoutMs: options?.timeoutMs,
  });
  return data.authUser.id;
}

let cachedOrgs: { data: Organization[]; timestamp: number } | null = null;
const ORG_CACHE_TTL_MS = 10_000;

/**
 * Every organization the tokens reach: each organization-scoped token lists its own
 * organization; the legacy global token lists all of the user's organizations.
 */
export async function fetchOrganizations(
  options?: OrganizationRequestOptions,
): Promise<Organization[]> {
  if (
    !options?.bypassCache &&
    cachedOrgs &&
    Date.now() - cachedOrgs.timestamp < ORG_CACHE_TTL_MS
  ) {
    return cachedOrgs.data;
  }
  const credentials = await getCredentials();
  if (credentials.length === 0) throw new NoTokenError();

  const byKey = new Map<string, Organization>();
  let firstError: unknown = null;
  for (const credential of credentials) {
    try {
      const orgs = await apiFetchAllPages<Organization>(
        {
          zone: credential.zone,
          path: "/organizations",
          token: credential.token,
          signal: options?.signal,
          timeoutMs: options?.timeoutMs,
        },
        "organizations",
      );
      for (const org of orgs) {
        const zone = org.zone || credential.zone;
        byKey.set(`${zone}:${org.id}`, { ...org, zone });
      }
    } catch (error) {
      firstError ??= error;
      // An organization token that cannot list organizations still names its org.
      if (credential.kind === "organization" && credential.organizationId) {
        const key = `${credential.zone}:${credential.organizationId}`;
        if (!byKey.has(key)) {
          byKey.set(key, {
            id: credential.organizationId,
            name:
              credential.organizationName ??
              `Organization ${credential.organizationId}`,
            zone: credential.zone,
          });
        }
      }
    }
  }
  if (byKey.size === 0 && firstError) throw firstError;
  const data = [...byKey.values()];
  cachedOrgs = { data, timestamp: Date.now() };
  return data;
}

export async function fetchTeams(
  zone: Zone,
  organizationId: number,
  options?: RequestOptions,
): Promise<Team[]> {
  return apiFetchAllPages<Team>(
    {
      zone,
      path: "/teams",
      params: { organizationId: String(organizationId) },
      organizationId,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs,
    },
    "teams",
  );
}

export async function fetchScenarios(
  zone: Zone,
  teamId: number,
  options?: RequestOptions,
): Promise<Scenario[]> {
  return apiFetchAllPages<Scenario>(
    {
      zone,
      path: "/scenarios",
      params: { teamId: String(teamId) },
      organizationId: options?.organizationId,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs,
    },
    "scenarios",
  );
}

export function fetchScenarioPages(
  zone: Zone,
  teamId: number,
  options?: RequestOptions,
): AsyncGenerator<Scenario[], void, void> {
  return (async function* () {
    try {
      yield* apiFetchAllPagesIterator<Scenario>(
        {
          zone,
          path: "/scenarios",
          params: { teamId: String(teamId) },
          organizationId: options?.organizationId,
          signal: options?.signal,
          timeoutMs: options?.timeoutMs,
        },
        "scenarios",
      );
    } catch (error) {
      if (isForbiddenError(error)) {
        return;
      }
      throw error;
    }
  })();
}

export async function fetchHooks(
  zone: Zone,
  teamId: number,
  options?: RequestOptions,
): Promise<Hook[]> {
  try {
    return await apiFetchAllPages<Hook>(
      {
        zone,
        path: "/hooks",
        params: { teamId: String(teamId) },
        organizationId: options?.organizationId,
        signal: options?.signal,
        timeoutMs: options?.timeoutMs,
      },
      "hooks",
    );
  } catch (error) {
    if (isForbiddenError(error)) {
      return [];
    }
    throw error;
  }
}

export async function fetchFolders(
  zone: Zone,
  teamId: number,
  options?: RequestOptions,
): Promise<Folder[]> {
  try {
    return await apiFetchAllPages<Folder>(
      {
        zone,
        path: "/scenarios-folders",
        params: { teamId: String(teamId) },
        organizationId: options?.organizationId,
        signal: options?.signal,
        timeoutMs: options?.timeoutMs,
      },
      "scenariosFolders",
    );
  } catch (error) {
    if (isForbiddenError(error)) {
      return [];
    }
    throw error;
  }
}

export async function fetchUsers(
  zone: Zone,
  teamId: number,
  options?: RequestOptions,
): Promise<ScenarioUser[]> {
  try {
    return await apiFetchAllPages<ScenarioUser>(
      {
        zone,
        path: "/users",
        params: { teamId: String(teamId) },
        organizationId: options?.organizationId,
        signal: options?.signal,
        timeoutMs: options?.timeoutMs,
      },
      "users",
    );
  } catch (error) {
    if (isForbiddenError(error)) {
      return [];
    }
    throw error;
  }
}

export async function fetchScenarioLogs(
  zone: Zone,
  scenarioId: number,
  options?: RequestOptions,
): Promise<ScenarioLog[]> {
  try {
    const data = await apiFetch<{ scenarioLogs: ScenarioLog[] }>({
      zone,
      path: `/scenarios/${scenarioId}/logs`,
      params: {
        "pg[sortDir]": "desc",
        "pg[limit]": "50",
      },
      organizationId: options?.organizationId,
      signal: options?.signal,
      timeoutMs: options?.timeoutMs,
    });
    return data.scenarioLogs;
  } catch (error) {
    if (isForbiddenError(error)) {
      return [];
    }
    throw error;
  }
}
