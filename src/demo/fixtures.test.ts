import { describe, expect, it } from "vitest";
import { DEMO_TOKENS, demoResponse } from "./fixtures.js";

describe("demo fixtures", () => {
  it("serve organizations with teams and scenarios for each team", () => {
    const { organizations } = demoResponse("/organizations") as {
      organizations: Array<{ id: number; zone: string }>;
    };
    expect(organizations.length).toBeGreaterThan(1);

    for (const org of organizations) {
      const { teams } = demoResponse("/teams", {
        organizationId: String(org.id),
      }) as { teams: Array<{ id: number; organizationId: number }> };
      expect(teams.length).toBeGreaterThan(0);
      expect(teams.every((t) => t.organizationId === org.id)).toBe(true);

      const { scenarios } = demoResponse("/scenarios", {
        teamId: String(teams[0].id),
      }) as { scenarios: unknown[] };
      expect(scenarios.length).toBeGreaterThan(0);
    }
  });

  it("pages results like the API so pagination ends", () => {
    const { scenarios } = demoResponse("/scenarios", {
      teamId: "51001",
      "pg[offset]": "100",
      "pg[limit]": "100",
    }) as { scenarios: unknown[] };
    expect(scenarios).toEqual([]);
  });

  it("serves scenario logs with success, warning and error runs", () => {
    const { scenarioLogs } = demoResponse("/scenarios/510011/logs") as {
      scenarioLogs: Array<{ status: number }>;
    };
    expect(new Set(scenarioLogs.map((l) => l.status))).toEqual(
      new Set([1, 2, 3]),
    );
  });

  it("uses only example domains and returns null for unknown paths", () => {
    const { hooks } = demoResponse("/hooks", { teamId: "51001" }) as {
      hooks: Array<{ url: string }>;
    };
    expect(
      hooks.every((h) => h.url.startsWith("https://hook.example.com/")),
    ).toBe(true);
    expect(demoResponse("/unknown")).toBeNull();
    expect(DEMO_TOKENS.every((t) => t.token.startsWith("demo-token-"))).toBe(
      true,
    );
  });
});
