// oxlint-disable effecttsgo/node-builtin-import -- lit les fichiers source de T3.
// [Atlas] A3 : échoue si les quotas disparaissent du bas de la barre.
import * as NodeFS from "node:fs";
import { expect, it } from "vite-plus/test";

import { LIMIT_BARS } from "./limitBars";
import { weekElapsed, weekPace } from "./weekPace";

it("la semaine suit la remise à zéro de chaque compte", () => {
  const reset = Date.UTC(2026, 10, 20);
  const resetsAt = new Date(reset).toISOString();
  const day = 86_400_000;
  expect(weekElapsed(resetsAt, reset - 7 * day)).toBe(0);
  expect(weekElapsed(resetsAt, reset - 3.5 * day)).toBeCloseTo(0.5);
  expect(weekElapsed(resetsAt, reset + day)).toBeNull();
  expect(weekElapsed(undefined, reset)).toBeNull();
  const weeks = [60, 50, 40].map((used) => ({ used, resetsAt }));
  expect(weekPace(weeks, reset - 3.5 * day)).toMatchObject({ total: 150, max: 300, delta: 0 });
  expect(weekPace([{ used: 10, resetsAt: undefined }], reset)).toBeNull();
});

it("le pied de la barre affiche les quotas", () => {
  const src = NodeFS.readFileSync(
    new URL("../../components/sidebar/SidebarChrome.tsx", import.meta.url),
    "utf8",
  );
  expect(src).toContain("<AtlasQuotaFooter />");
});

it("le détail de session garde une barre par limite, comptée en utilisé", () => {
  const src = NodeFS.readFileSync(
    new URL("../../components/chat/ThreadDetailsUsage.tsx", import.meta.url),
    "utf8",
  );
  expect(LIMIT_BARS).toBe(true);
  expect(src).toContain("usageLimitsShowUsed) || LIMIT_BARS");
  expect(src.match(/if \(LIMIT_BARS\)/g)).toHaveLength(2);
});
