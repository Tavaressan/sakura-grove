# Injeta no Tanabata.tsx do checkout atual uma sonda (só para medir, nunca commitada): quanto a
# borda de baixo da folha se afasta, em px CSS, do ponto onde o link foi posto (a folha em repouso).
import re, sys
p = sys.argv[1]
s = open(p).read()
probe = '''
const __atRest = new Vector3();
const __moved = new Vector3();
const __probe = { max: 0, sum: 0, n: 0 };
function __probeOffset(paper: Paper, camera: Camera, size: { height: number }) {
  const { node } = paper;
  __atRest.set(node.position.x, node.position.y + paper.bottom, node.position.z);
  __moved.set(0, paper.bottom, 0);
  node.updateMatrixWorld();
  node.localToWorld(__moved);
  __atRest.project(camera);
  __moved.project(camera);
  const px = (Math.hypot(__atRest.x - __moved.x, __atRest.y - __moved.y) * size.height) / 2;
  __probe.max = Math.max(__probe.max, px);
  __probe.sum += px;
  __probe.n++;
  (window as unknown as { __paperProbe: typeof __probe }).__paperProbe = __probe;
}
'''
s = s.replace("/** Over its current pose", probe + "\n/** Over its current pose", 1)
s = s.replace("const edge = placeLink(paper, camera, size);",
              "const edge = placeLink(paper, camera, size);\n      if (edge > 0) __probeOffset(paper, camera, size);", 1)
open(p, "w").write(s)
