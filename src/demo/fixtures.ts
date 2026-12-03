/**
 * Made-up Make data for demo mode (Store screenshots). Every name is fictional,
 * emails use example.com, and webhook ids are generated, so no URL points anywhere real. Response shapes match the Make API endpoints the
 * extension calls.
 */

interface DemoOrg {
  id: number;
  name: string;
  zone: string;
  teams: Array<{ id: number; name: string }>;
}

const ORGS: DemoOrg[] = [
  {
    id: 410001,
    name: "Northwind Logistics",
    zone: "eu1.make.com",
    teams: [
      { id: 51001, name: "Operations" },
      { id: 51002, name: "Finance" },
    ],
  },
  {
    id: 410002,
    name: "Bluebird Bakery",
    zone: "eu2.make.com",
    teams: [{ id: 52001, name: "My Team" }],
  },
  {
    id: 410003,
    name: "Acme Studio",
    zone: "us1.make.com",
    teams: [
      { id: 53001, name: "Marketing" },
      { id: 53002, name: "Client Services" },
    ],
  },
];

const USERS = [
  { id: 7001, name: "Dana Levi", email: "dana@example.com" },
  { id: 7002, name: "Sam Carter", email: "sam@example.com" },
  { id: 7003, name: "Noa Klein", email: "noa@example.com" },
];

const FOLDERS: Record<number, Array<{ id: number; name: string }>> = {
  51001: [
    { id: 9101, name: "Shipping" },
    { id: 9102, name: "Customer updates" },
  ],
  51002: [{ id: 9201, name: "Invoices" }],
  52001: [{ id: 9301, name: "Orders" }],
  53001: [{ id: 9401, name: "Leads" }],
  53002: [{ id: 9501, name: "Onboarding" }],
};

const SCENARIO_NAMES: Record<
  number,
  Array<[string, number | null, boolean]>
> = {
  // [name, folderId, isPaused]
  51001: [
    ["New shipment → notify customer on WhatsApp", 9101, false],
    ["Carrier tracking sync (hourly)", 9101, false],
    ["Delivery delay alert to Slack", 9102, false],
    ["Weekly delivery report to Google Sheets", null, true],
  ],
  51002: [
    ["Invoice PDF → accounting system", 9201, false],
    ["Overdue invoice reminder emails", 9201, false],
    ["Monthly expenses digest", null, true],
  ],
  52001: [
    ["Shopify order → kitchen board", 9301, false],
    ["Daily bake list to Telegram", 9301, false],
    ["Supplier price list import", null, false],
  ],
  53001: [
    ["Website form lead → CRM + Slack", 9401, false],
    ["Facebook lead ads → CRM", 9401, false],
    ["Newsletter signup → Mailchimp", null, true],
  ],
  53002: [
    ["New client onboarding checklist", 9501, false],
    ["Signed proposal → create project", 9501, false],
    ["Client NPS survey follow-up", null, false],
  ],
};

const DAY = 24 * 60 * 60 * 1000;
const BASE_TIME = Date.parse("2026-12-03T09:00:00Z");

interface DemoScenario {
  id: number;
  name: string;
  description: string;
  islinked: boolean;
  isPaused: boolean;
  teamId: number;
  hookId: number | null;
  folderId: number | null;
  lastEdit: string;
  updatedByUser: { id: number; name: string; email: string } | null;
}

function scenariosForTeam(teamId: number): DemoScenario[] {
  const rows = SCENARIO_NAMES[teamId] ?? [];
  return rows.map(([name, folderId, isPaused], index) => {
    const id = teamId * 10 + index + 1;
    const hasHook = /→|form|order|lead|signup/i.test(name);
    return {
      id,
      name,
      description: "",
      islinked: true,
      isPaused,
      teamId,
      hookId: hasHook ? id + 100000 : null,
      folderId,
      lastEdit: new Date(
        BASE_TIME - (index * 3 + (teamId % 7)) * DAY,
      ).toISOString(),
      updatedByUser: USERS[(index + teamId) % USERS.length],
    };
  });
}

function allScenarios(): DemoScenario[] {
  return ORGS.flatMap((org) =>
    org.teams.flatMap((team) => scenariosForTeam(team.id)),
  );
}

function logsForScenario(scenarioId: number) {
  const scenario = allScenarios().find((s) => s.id === scenarioId);
  const org = ORGS.find((o) => o.teams.some((t) => t.id === scenario?.teamId));
  // Mostly successes, with a warning and an error so the filters have something to show.
  const statuses = [1, 1, 3, 1, 1, 2, 1, 1, 1, 3, 1, 1];
  return statuses.map((status, index) => ({
    imtId: `demo-${scenarioId}-${index}`,
    id: scenarioId * 100 + index,
    timestamp: new Date(BASE_TIME - index * 47 * 60 * 1000).toISOString(),
    duration: 800 + ((index * 937) % 5200),
    operations: 3 + ((index * 5) % 11),
    transfer: 2048 + index * 512,
    centicredits: 300 + index * 100,
    organizationId: org?.id ?? 0,
    teamId: scenario?.teamId ?? 0,
    status,
    type: index % 4 === 0 ? "manual" : "auto",
    authorId: USERS[0].id,
    instant: Boolean(scenario?.hookId),
  }));
}

/** A made-up 32-character webhook id that looks like Make's, derived from the hook id. */
function fakeHookId(hookId: number): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let seed = hookId;
  let out = "";
  for (let i = 0; i < 32; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    out += alphabet[(seed >>> 16) % alphabet.length];
  }
  return out;
}

function page<T>(items: T[], params: Record<string, string> = {}): T[] {
  const offset = Number(params["pg[offset]"] ?? 0) || 0;
  const limit = Number(params["pg[limit]"] ?? items.length) || items.length;
  return items.slice(offset, offset + limit);
}

/** The demo response for a Make API path, or null when the path is not covered. */
export function demoResponse(
  path: string,
  params: Record<string, string> = {},
): unknown | null {
  if (path === "/users/me") {
    return { authUser: { id: USERS[0].id } };
  }
  if (path === "/organizations") {
    return {
      organizations: page(
        ORGS.map(({ id, name, zone }) => ({ id, name, zone })),
        params,
      ),
    };
  }
  if (path === "/teams") {
    const org = ORGS.find((o) => String(o.id) === params.organizationId);
    return {
      teams: page(
        (org?.teams ?? []).map((t) => ({ ...t, organizationId: org!.id })),
        params,
      ),
    };
  }
  if (path === "/scenarios") {
    return { scenarios: page(scenariosForTeam(Number(params.teamId)), params) };
  }
  if (path === "/hooks") {
    const org = ORGS.find((o) =>
      o.teams.some((t) => String(t.id) === params.teamId),
    );
    const hooks = scenariosForTeam(Number(params.teamId))
      .filter((s) => s.hookId)
      .map((s) => ({
        id: s.hookId,
        url: `https://hook.${org?.zone ?? "eu1.make.com"}/${fakeHookId(s.hookId!)}`,
      }));
    return { hooks: page(hooks, params) };
  }
  if (path === "/scenarios-folders") {
    return {
      scenariosFolders: page(FOLDERS[Number(params.teamId)] ?? [], params),
    };
  }
  if (path === "/users") {
    return { users: page(USERS, params) };
  }
  const logs = path.match(/^\/scenarios\/(\d+)\/logs$/);
  if (logs) {
    return { scenarioLogs: logsForScenario(Number(logs[1])) };
  }
  return null;
}

/** Organization tokens shown in Manage Make Tokens while in demo mode. */
export const DEMO_TOKENS = ORGS.map((org, index) => ({
  id: `demo:${org.id}`,
  token: `demo-token-${org.id}`,
  organizationId: org.id,
  organizationName: org.name,
  zone: org.zone,
  addedAt: BASE_TIME - (index + 1) * 9 * DAY,
}));
