// Gera src/components/experience/scene/skyCatalog.ts, as estrelas do firmamento, a partir do
// Bright Star Catalogue, 5ª edição revisada (Hoffleit e Warren, 1991):
// http://tdc-www.harvard.edu/catalogs/bsc5.dat.gz (formato em bsc5.readme, no mesmo lugar).
//
//   node scripts/sky/build-catalog.mjs caminho/para/bsc5.dat.gz
//
// Guarda as COUNT estrelas mais brilhantes que se veem do sul do céu de São Paulo, da mais
// brilhante à mais fraca, em 6 bytes cada: ascensão reta, declinação, magnitude e cor.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const COUNT = 3600;
/** Ao norte disto, a estrela não chega à vista, que olha para o sul durante a noite toda. */
const NORTHMOST = 45;
const OUT = new URL(
  "../../src/components/experience/scene/skyCatalog.ts",
  import.meta.url,
);

const file = process.argv[2];
if (!file) throw new Error("Informe o caminho do bsc5.dat.gz");
const source = readFileSync(file);
const sha256 = createHash("sha256").update(source).digest("hex");

const stars = gunzipSync(source)
  .toString("latin1")
  .split("\n")
  .flatMap((l) => {
    const n = (from, to) => Number(l.slice(from, to).trim() || NaN);
    const ra = n(75, 77) + n(77, 79) / 60 + n(79, 83) / 3600;
    const dec =
      (l[83] === "-" ? -1 : 1) * (n(84, 86) + n(86, 88) / 60 + n(88, 90) / 3600);
    const magnitude = n(102, 107);
    // Os poucos registros sem posição são novas e objetos que não são estrelas.
    if (Number.isNaN(ra + dec + magnitude) || dec > NORTHMOST) return [];
    return [{ ra, dec, magnitude, color: n(109, 114) || 0 }];
  })
  .sort((a, b) => a.magnitude - b.magnitude)
  .slice(0, COUNT);

const bytes = Buffer.alloc(stars.length * 6);
stars.forEach(({ ra, dec, magnitude, color }, i) => {
  bytes.writeUInt16LE(Math.round((ra / 24) * 65535), i * 6);
  bytes.writeInt16LE(Math.round((dec / 90) * 32767), i * 6 + 2);
  bytes.writeUInt8(Math.round((magnitude + 2) * 25), i * 6 + 4);
  bytes.writeUInt8(
    Math.round(Math.min(2.4, Math.max(0, color + 0.4)) * 100),
    i * 6 + 5,
  );
});
const rows = bytes.toString("base64").match(/.{1,96}/g);

writeFileSync(
  OUT,
  `// Gerado por scripts/sky/build-catalog.mjs: não edite à mão.
// ${stars.length} estrelas do Bright Star Catalogue, 5ª edição revisada (Hoffleit e Warren, 1991),
// J2000, até a magnitude ${stars.at(-1).magnitude}, da mais brilhante à mais fraca.
// Fonte: bsc5.dat.gz, sha256 ${sha256}.
export const CATALOG =
${rows.map((r) => `  "${r}"`).join(" +\n")};
`,
);
console.log(`${stars.length} estrelas, até a magnitude ${stars.at(-1).magnitude}`);
