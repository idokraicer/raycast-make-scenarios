import { describe, expect, it } from "vitest";
import { normalizeToken, pickCredential } from "./credentials.js";

const org = (organizationId: number, zone = "eu1.make.com") => ({
  token: `t${organizationId}`,
  kind: "organization" as const,
  organizationId,
  organizationName: null,
  zone,
});
const user = {
  token: "user",
  kind: "user" as const,
  organizationId: null,
  organizationName: null,
  zone: "us2.make.com",
};

describe("pickCredential", () => {
  it("uses the organization's own token when one is stored", () => {
    expect(pickCredential([org(1), org(2), user], 2)?.token).toBe("t2");
  });

  it("falls back to a user-level token for organizations without one", () => {
    expect(pickCredential([org(1), user], 9)?.token).toBe("user");
  });

  it("uses any token for org-less calls when there is no user-level token", () => {
    expect(pickCredential([org(1)])?.token).toBe("t1");
  });

  it("returns null when there are no tokens", () => {
    expect(pickCredential([], 1)).toBeNull();
  });
});

describe("normalizeToken", () => {
  it("strips a pasted 'Token ' prefix and whitespace", () => {
    expect(normalizeToken("  Token abc-123 ")).toBe("abc-123");
  });
});
