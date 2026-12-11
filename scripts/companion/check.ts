// Validates the companion corpus and that every repository file it cites exists.
// Run: npm run companion:check
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { CORPUS } from "../../src/content/companion";

const print = (line: string) => process.stdout.write(`${line}\n`);

const root = resolve(import.meta.dirname, "../..");
let missing = 0;
for (const entry of CORPUS) {
  for (const s of entry.sources) {
    if (s.repoPath && !existsSync(resolve(root, s.repoPath))) {
      console.error(`${entry.id}: source file not found: ${s.repoPath}`);
      missing += 1;
    }
  }
}
// Importing CORPUS already ran validateCorpus (ids, dates, sources).
const unknown = CORPUS.filter((e) => e.state === "unknown").length;
print(`corpus ok: ${CORPUS.length} entries (${unknown} documented gaps)`);
if (missing > 0) process.exit(1);
