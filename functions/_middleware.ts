// O Cloudflare Pages responde 200, com o arquivo inteiro, a um pedido de trecho (Range),
// e o Safari do iPhone precisa de trechos (206) para tocar música e vídeo.
// `public/_routes.json` só chama esta função nesses arquivos.

interface Context {
  readonly request: Request;
  readonly next: () => Promise<Response>;
}

export async function onRequestGet({ request, next }: Context): Promise<Response> {
  const response = await next();
  if (response.status !== 200) return response;

  const headers = new Headers(response.headers);
  headers.set("Accept-Ranges", "bytes");
  const whole = () => new Response(response.body, { headers });

  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") ?? "");
  if (!range || (!range[1] && !range[2])) return whole();
  // O trecho é de outra versão do arquivo: o navegador precisa do novo inteiro.
  const version = request.headers.get("If-Range");
  if (version && version !== headers.get("ETag")) return whole();

  const file = await response.arrayBuffer();
  const size = file.byteLength;
  const last = size - 1;
  // Sem o começo, o número é a quantidade de bytes do fim.
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), last) : last;
  headers.delete("Content-Length");
  if (start > end) {
    headers.set("Content-Range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  return new Response(file.slice(start, end + 1), { status: 206, headers });
}
