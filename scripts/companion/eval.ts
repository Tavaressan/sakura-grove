// Runs the evaluation set against the corpus and prints the hit rate.
// Run: npm run companion:eval   (exit code 1 when any case fails)
import { CORPUS, search } from "../../src/content/companion";
import { EVAL_CASES, type EvalCategory } from "../../src/content/companion/eval-cases";

const print = (line: string) => process.stdout.write(`${line}\n`);

const byCategory = new Map<EvalCategory, { pass: number; total: number }>();
const failures: string[] = [];

for (const t of EVAL_CASES) {
  const r = search(t.question, CORPUS);
  const got = r.kind === "unknown" && r.reason === "no-match" ? "no-match" : r.id;
  const ok = got !== undefined && t.accept.includes(got);
  const tally = byCategory.get(t.category) ?? { pass: 0, total: 0 };
  tally.total += 1;
  if (ok) tally.pass += 1;
  byCategory.set(t.category, tally);
  if (!ok) failures.push(`[${t.category}] "${t.question}" -> ${got}, expected ${t.accept.join(" | ")}`);
}

for (const [category, { pass, total }] of byCategory) {
  print(`${category.padEnd(13)} ${pass}/${total}`);
}
const pass = EVAL_CASES.length - failures.length;
print(`total         ${pass}/${EVAL_CASES.length} (${Math.round((100 * pass) / EVAL_CASES.length)}%)`);
for (const f of failures) print(`FAIL ${f}`);
if (failures.length > 0) process.exit(1);
