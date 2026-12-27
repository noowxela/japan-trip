#!/usr/bin/env node
import { inventory } from "./lib.mjs";

const result = inventory();
console.log(JSON.stringify(result, null, 2));
if (!result.rulesDirExists) {
  console.error("note: .cursor/rules is absent on this baseline");
}
for (const block of [...result.primary, ...result.adjacent]) {
  for (const file of block.files) {
    if (file.missing) {
      console.error(`missing inventoried file: ${file.path}`);
      process.exitCode = 1;
    }
  }
}
