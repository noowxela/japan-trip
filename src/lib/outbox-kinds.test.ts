import { describe, expect, it } from "vitest";
import { OUTBOX_KINDS } from "@/lib/outbox-core";

describe("OUTBOX_KINDS", () => {
  it("lists every offline write the outbox can replay", () => {
    expect([...OUTBOX_KINDS]).toEqual([
      "toggleVisited",
      "toggleSkipped",
      "addSpend",
      "togglePrep",
    ]);
  });
});
