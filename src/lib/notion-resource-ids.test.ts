import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

const EXPECTED_RESOURCE_IDS = [
  "alex-notion-space",
  "japan-trip-teamspace",
  "japan-trip-hub",
  "days-db",
  "days-ds",
  "days-name-prop",
  "days-date-prop",
  "days-city-prop",
  "days-status-prop",
  "places-db",
  "places-ds",
  "places-name-prop",
  "places-type-prop",
  "places-maps-prop",
  "places-notes-prop",
  "places-visited-prop",
  "places-skipped-prop",
  "places-day-prop",
  "places-start-prop",
  "places-lat-prop",
  "places-lng-prop",
  "stays-db",
  "stays-ds",
  "stays-name-prop",
  "stays-checkin-prop",
  "stays-checkout-prop",
  "stays-address-prop",
  "stays-booking-prop",
  "stays-confirmation-prop",
  "stays-maps-prop",
  "stays-lat-prop",
  "stays-lng-prop",
  "transit-db",
  "transit-ds",
  "transit-name-prop",
  "transit-mode-prop",
  "transit-from-prop",
  "transit-to-prop",
  "transit-notes-prop",
  "transit-date-prop",
  "transit-booking-prop",
  "transit-day-prop",
  "transit-start-prop",
  "transit-order-prop",
  "transit-visited-prop",
  "transit-skipped-prop",
  "spend-db",
  "spend-ds",
  "spend-name-prop",
  "spend-amount-prop",
  "spend-currency-prop",
  "spend-kind-prop",
  "spend-category-prop",
  "spend-day-prop",
  "spend-start-prop",
  "spend-paid-by-prop",
  "spend-each-paid-own-prop",
  "spend-notes-prop",
  "spend-place-prop",
  "spend-transit-prop",
  "editors-db",
  "editors-ds",
  "editors-name-prop",
  "editors-pin-prop",
  "prep-db",
  "prep-ds",
  "prep-name-prop",
  "prep-done-prop",
  "prep-order-prop",
] as const;

describe("Notion resourceIds", () => {
  it("pins every resourceId in notion/src/main.ts", () => {
    const source = readFileSync(
      path.join(repoRoot, "notion/src/main.ts"),
      "utf8",
    );
    const found = [...source.matchAll(/resourceId:\s*"([^"]+)"/g)].map(
      (match) => match[1],
    );
    expect(found).toEqual([...EXPECTED_RESOURCE_IDS]);
    expect(new Set(found).size).toBe(found.length);
  });
});
