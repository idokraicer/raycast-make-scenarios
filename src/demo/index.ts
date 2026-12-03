import { environment } from "@raycast/api";
import { existsSync } from "node:fs";
import { join } from "node:path";

/**
 * Demo mode feeds every command made-up data, for Store screenshots. It is on only in
 * development (`ray develop`) and only while a `demo-mode` file exists in the
 * extension's support folder, so a Store install can never enter it.
 */
export const DEMO_FLAG_PATH = join(environment.supportPath, "demo-mode");

let cached: boolean | null = null;

export function isDemoMode(): boolean {
  if (cached === null) {
    cached = environment.isDevelopment && existsSync(DEMO_FLAG_PATH);
  }
  return cached;
}
