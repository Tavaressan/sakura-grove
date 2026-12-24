import {
  CanvasTexture,
  SRGBColorSpace,
  Vector4,
  type Material,
  type Mesh,
} from "three";

/** What the back of a paper shows: the project's logo (a file in public/, with the
    base path), or its name where it has none. */
export type PaperBack =
  | {
      readonly src: string;
      readonly width: number;
      readonly height: number;
      readonly opaqueBackground: boolean;
    }
  | { readonly name: string };

/** One paper on the branch: its project, and what its back shows. */
export type HungPaper = { readonly slug: string; readonly back: PaperBack };

// The sheet at the end of the cord, in meters (WIDTH and HEIGHT in
// assets/blender/environment/build_tanabata.py).
export const SHEET_WIDTH = 0.075;
export const SHEET_HEIGHT = 0.27;

/** Where the back is printed, in fractions of the sheet: its width, centred, and from
    under the band (which ends at 0.156 from the top) to near the lower edge. */
export const PRINT = { width: 0.8, top: 0.2, bottom: 0.956 };

const AREA_WIDTH = SHEET_WIDTH * PRINT.width;
const AREA_HEIGHT = SHEET_HEIGHT * (PRINT.bottom - PRINT.top);

/** Pixels of each back's texture, in the shape of the printed area. About twice the
    width of the printed area on a phone at its revealed framing. */
export const BACK_CELL = {
  width: 128,
  height: Math.round((128 * AREA_HEIGHT) / AREA_WIDTH),
};

type Rect = { x: number; y: number; width: number; height: number };

/** The largest rectangle of this aspect (width / height) in the box, centred. */
export function fitInside(
  box: { width: number; height: number },
  aspect: number,
): Rect {
  const width = Math.min(box.width, box.height * aspect);
  const height = width / aspect;
  return {
    x: (box.width - width) / 2,
    y: (box.height - height) / 2,
    width,
    height,
  };
}

/** Raio dos cantos de um selo de fundo opaco, em fração da largura e da altura (o mesmo
    `border-radius: 20%` do topo das páginas de projeto, case-study.css). */
export const BADGE_RADIUS = 0.2;

// Transparent around what is printed, so that its edge does not smear when sampled.
const MARGIN = 3;

/** Draws one back. The name, with no logo, runs down the paper in the site's display
    face, in the ink of the card (globals.css). */
async function drawBack(back: PaperBack): Promise<CanvasTexture> {
  const canvas = document.createElement("canvas");
  canvas.width = BACK_CELL.width;
  canvas.height = BACK_CELL.height;
  const context = canvas.getContext("2d")!;
  const box = {
    width: canvas.width - 2 * MARGIN,
    height: canvas.height - 2 * MARGIN,
  };
  if ("src" in back) {
    const image = new Image();
    image.src = back.src;
    await image.decode();
    const r = fitInside(box, back.width / back.height);
    context.drawImage(image, MARGIN + r.x, MARGIN + r.y, r.width, r.height);
    if (back.opaqueBackground) {
      // Recorta os cantos: o retângulo arredondado guarda o que já foi desenhado, com borda
      // suavizada.
      context.globalCompositeOperation = "destination-in";
      context.beginPath();
      context.roundRect(MARGIN + r.x, MARGIN + r.y, r.width, r.height, {
        x: r.width * BADGE_RADIUS,
        y: r.height * BADGE_RADIUS,
      });
      context.fill();
    }
  } else {
    const style = getComputedStyle(document.body);
    const face = style.getPropertyValue("--font-display");
    // Only the site's face: a fallback of the list (a local font) may be missing, and
    // that would fail the whole load. Without it, the fallbacks draw the name.
    await document.fonts
      .load(`600 100px ${face.split(",")[0]}`, back.name)
      .catch(() => {});
    // Turned a quarter clockwise: it reads from the top down, along the paper.
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate(Math.PI / 2);
    context.font = `600 100px ${face}`;
    const size = Math.min(
      (100 * box.height * 0.9) / context.measureText(back.name).width,
      box.width * 0.8,
    );
    context.font = `600 ${size}px ${face}`;
    context.fillStyle = style.getPropertyValue("--bark");
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(back.name, 0, 0);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  // Mipmaps of a transparent edge without the dark fringe of unpremultiplied black.
  texture.premultiplyAlpha = true;
  return texture;
}

/**
 * Imprime o verso na superfície do próprio papel, num material só dele, sem mesh nem draw
 * call a mais. A tinta guarda as cores da marca (#202): fica fora da névoa, do tone mapping
 * e do brilho do papel, e da luz só leva a sombra difusa, sem cor, no máximo a cor do
 * arquivo; não brilha sozinha. As faces de trás são o lado que o papel revelado vira para
 * o visitante. `bottom` é a borda de baixo da folha no espaço do nó; o cordão pende em x = 0.
 */
function printBack(mesh: Mesh, bottom: number, map: CanvasTexture) {
  const paper = mesh.material as Material;
  const ink = paper.clone();
  const top = bottom + SHEET_HEIGHT;
  const centre = top - (SHEET_HEIGHT * (PRINT.top + PRINT.bottom)) / 2;
  const uniforms = {
    backMap: { value: map },
    backArea: { value: new Vector4(0, centre, AREA_WIDTH, AREA_HEIGHT) },
  };
  ink.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec4 backArea;\nvarying vec2 vBack;",
      )
      .replace(
        "#include <begin_vertex>",
        // Seen from behind, the paper's x runs right to left.
        `#include <begin_vertex>
        vBack = vec2(0.5 - (position.x - backArea.x) / backArea.z,
          0.5 + (position.y - backArea.y) / backArea.w);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform sampler2D backMap;\nvarying vec2 vBack;",
      )
      .replace(
        "vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;",
        // A sombra da luz difusa no papel, de 0 (escuro) a 1 (luz plena), sem cor.
        `vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
        const vec3 luma = vec3(0.2126, 0.7152, 0.0722);
        float backShade = clamp(dot(totalDiffuse, luma) / max(dot(material.diffuseColor, luma), 1e-4), 0.0, 1.0);`,
      )
      .replace(
        "#include <fog_fragment>",
        // Depois da névoa e do tone mapping, e sem o brilho do papel: a cor da marca
        // como é, só sombreada pela luz.
        `#include <fog_fragment>
        vec4 backInk = texture2D(backMap, clamp(vBack, 0.0, 1.0));
        vec2 inside = step(0.0, vBack) * step(vBack, vec2(1.0));
        float printed = backInk.a * inside.x * inside.y * (gl_FrontFacing ? 0.0 : 1.0);
        vec3 backColor = backInk.rgb / max(backInk.a, 1e-4) * backShade;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(backColor, 1.0)).rgb, printed);`,
      );
  };
  mesh.material = ink;
  return () => {
    mesh.material = paper;
    ink.dispose();
    map.dispose();
  };
}

/**
 * Draws the backs and prints each on its paper, in the order given. A back that cannot
 * be drawn (its logo failed to load) stays blank. Returns what puts the papers back:
 * call it also before the backs are ready, and nothing is printed.
 */
export function printBacks(
  papers: readonly { mesh: Mesh; bottom: number; back: PaperBack }[],
): () => void {
  let gone = false;
  const undo: (() => void)[] = [];
  papers.forEach(({ mesh, bottom, back }) => {
    drawBack(back).then(
      (map) => {
        if (gone) map.dispose();
        else undo.push(printBack(mesh, bottom, map));
      },
      () => {},
    );
  });
  return () => {
    gone = true;
    undo.forEach((restore) => restore());
  };
}
