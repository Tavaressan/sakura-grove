// O sino de cada estrela de ferramenta: uma nota só dela, mais aguda quanto mais alta ela
// está no céu, e o timbre de uma lâmina de metal pequena.
import { FIGURES } from "../experience/constellations/skyMap";

/** O céu da cena: a latitude de São Paulo e a hora sideral (experience/scene/skyTurn.ts). */
const LATITUDE = -23.5;
const SIDEREAL_TIME = 10;

/**
 * Ré maior sem o sol, de lá5 a fá#7: o tom da música do site (Gymnopédie No. 1). Quaisquer
 * duas soam bem em seguida, e sobre a música também.
 */
export const SCALE = [
  880, 987.77, 1108.73, 1174.66, 1318.51, 1479.98, 1760, 1975.53, 2217.46, 2349.32, 2637.02,
  2959.96,
] as const;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Quanto uma estrela está acima do horizonte (o seno da altura). */
export const heightInSky = (ra: number, dec: number) =>
  Math.sin(rad(LATITUDE)) * Math.sin(rad(dec)) +
  Math.cos(rad(LATITUDE)) * Math.cos(rad(dec)) * Math.cos(rad((SIDEREAL_TIME - ra) * 15));

/** A nota (Hz) de cada ferramenta. Numa constelação não há duas iguais. */
export const STAR_NOTES: ReadonlyMap<string, number> = (() => {
  const stars = Object.values(FIGURES).flatMap((figure) =>
    Object.entries(figure.tools).map(([slug, letter]) => ({
      slug,
      figure,
      height: heightInSky(...figure.stars[letter]),
    })),
  );
  stars.sort((a, b) => a.height - b.height);
  const notes = new Map<string, number>();
  const taken = new Map<object, Set<number>>();
  stars.forEach(({ slug, figure }, i) => {
    const used = taken.get(figure) ?? new Set<number>();
    taken.set(figure, used);
    const ideal = Math.round((i / (stars.length - 1)) * (SCALE.length - 1));
    const free = SCALE.map((_, n) => n).filter((n) => !used.has(n));
    const note = free.reduce((a, b) => (Math.abs(b - ideal) < Math.abs(a - ideal) ? b : a));
    used.add(note);
    notes.set(slug, SCALE[note]);
  });
  return notes;
})();

/**
 * O timbre, de um crótalo (um pequeno prato afinado): dois tons quase iguais, que tremulam
 * juntos, e parciais que não são harmônicos e somem antes. [razão, força, segundos].
 */
const PARTIALS = [
  [0.9994, 0.55, 2.8],
  [1.0006, 0.55, 2.6],
  [2, 0.1, 1.1],
  [2.94, 0.2, 0.8],
  [5.2, 0.05, 0.2],
] as const;
const ATTACK = 0.003;
/** Quanto do som vai para o ar em volta, e por quantos segundos ele fica. */
const AIR = 0.38;
const AIR_SECONDS = 2.4;
/** Acima disto (Hz) um parcial só arranha. */
const HIGHEST = 15000;

/** Os ecos de um lugar aberto e calmo: um ruído abafado que se apaga. */
function airBuffer(ctx: BaseAudioContext) {
  const length = Math.floor(ctx.sampleRate * AIR_SECONDS);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let low = 0;
    for (let i = 0; i < length; i++) {
      low += 0.45 * (Math.random() * 2 - 1 - low);
      data[i] = low * Math.exp((-6.4 * i) / length);
    }
  }
  return buffer;
}

/** Os sinos, tocados em `to`: a nota (Hz), quando (s), a força e o lado (-1 a 1). */
export function createChimes(ctx: BaseAudioContext, to: AudioNode) {
  const air = ctx.createConvolver();
  air.buffer = airBuffer(ctx);
  const send = ctx.createGain();
  send.gain.value = AIR;
  send.connect(air).connect(to);

  return (note: number, at: number, peak: number, pan: number) => {
    // As mais agudas soam mais fortes ao ouvido, e um sino menor soa por menos tempo.
    const small = Math.sqrt(1200 / Math.max(700, note));
    const side = ctx.createStereoPanner();
    side.pan.value = pan;
    side.connect(to);
    side.connect(send);
    for (const [ratio, level, seconds] of PARTIALS) {
      if (note * ratio > HIGHEST) continue;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.frequency.value = note * ratio;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(peak * small * level, at + ATTACK);
      env.gain.setTargetAtTime(0, at + ATTACK, (seconds * small) / 5);
      osc.connect(env).connect(side);
      osc.start(at);
      osc.stop(at + seconds * small * 1.6);
    }
  };
}
