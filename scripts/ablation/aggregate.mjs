#!/usr/bin/env node
/**
 * Join sealed conditions to real score files and apply the prune rule.
 *
 * Usage:
 *   node scripts/ablation/aggregate.mjs --dir /tmp/ablation --out scorecard.json
 *
 * Refuses to run if any expected score file is missing. Never fills gaps.
 */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { BLOCKS, PRUNE_DELTA_MIN, REPLICATES } from "./config.mjs";
import {
  inventory,
  median,
  readJson,
  verdictForDelta,
  writeJson,
} from "./lib.mjs";

function arg(name, fallback = null) {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  return process.argv[index + 1] ?? fallback;
}

const dir = arg("--dir");
const out = arg("--out");
if (!dir || !out) {
  console.error("usage: aggregate.mjs --dir DIR --out FILE");
  process.exit(1);
}

const seals = readdirSync(dir)
  .filter((name) => name.endsWith(".seal.json"))
  .map((name) => readJson(path.join(dir, name)));

function scoresFor(condition, blockId = null) {
  const rows = seals.filter(
    (seal) =>
      seal.condition === condition &&
      (condition !== "B" || seal.blockId === blockId),
  );
  if (rows.length !== REPLICATES) {
    throw new Error(
      `expected ${REPLICATES} replicates for ${condition}${blockId ? `/${blockId}` : ""}, found ${rows.length}`,
    );
  }
  return rows.map((seal) => {
    const scoreFile = path.join(dir, `${seal.runId}.score.json`);
    if (!existsSync(scoreFile)) {
      throw new Error(`missing real score file ${scoreFile}`);
    }
    const scored = readJson(scoreFile);
    if (typeof scored.replicateScore !== "number") {
      throw new Error(`score file ${scoreFile} has no replicateScore`);
    }
    return scored.replicateScore;
  });
}

const medianA = median(scoresFor("A"));
const medianC = median(scoresFor("C"));
const bytesById = Object.fromEntries(
  inventory().primary.map((block) => [block.id, block.bytes]),
);
const blocks = BLOCKS.filter((block) => block.inPrimaryInventory).map(
  (block) => {
    const bScores = scoresFor("B", block.id);
    const medianB = median(bScores);
    const delta = medianA - medianB;
    return {
      block: block.id,
      bytes: bytesById[block.id],
      medianA,
      medianB,
      medianC,
      delta,
      verdict: verdictForDelta(delta),
      threshold: PRUNE_DELTA_MIN,
      replicatesB: bScores,
    };
  },
);

const scorecard = {
  medianA,
  medianC,
  replicatesA: scoresFor("A"),
  replicatesC: scoresFor("C"),
  pruneRule: `KEEP only if median Δ ≥ +${PRUNE_DELTA_MIN.toFixed(1)}`,
  blocks,
};

writeJson(out, scorecard);
console.log(JSON.stringify(scorecard, null, 2));
