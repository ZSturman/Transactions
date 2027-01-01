/**
 * Playwright global setup — runs once after the web servers are confirmed up,
 * before any test file executes.
 *
 * Clears all emulator data so each test suite starts from a clean slate.
 */

import { clearAllEmulatorData } from "./helpers";

export default async function globalSetup() {
  await clearAllEmulatorData();
}
