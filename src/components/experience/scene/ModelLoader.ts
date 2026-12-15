import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const ATTEMPTS = 3;
/** With no data for this long, a download has stalled. */
const STALL_MS = 10_000;

type OnProgress = (event: ProgressEvent) => void;

/** Tries again when the network or the server fails, or the download stalls. */
async function download(url: string, onProgress?: OnProgress) {
  for (let attempt = 1; ; attempt += 1) {
    const stall = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const restartTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => stall.abort(), STALL_MS);
    };
    try {
      restartTimer();
      const response = await fetch(url, { signal: stall.signal });
      if (!response.ok || !response.body) {
        // A missing file will still be missing.
        if (response.status < 500) attempt = ATTEMPTS;
        throw new Error(`HTTP ${response.status}`);
      }
      const reader = response.body.getReader();
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let loaded = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) return await new Blob(chunks).arrayBuffer();
        restartTimer();
        chunks.push(value);
        loaded += value.byteLength;
        onProgress?.(new ProgressEvent("progress", { loaded }));
      }
    } catch (error) {
      if (attempt >= ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, attempt * 1_000));
    } finally {
      clearTimeout(timer);
    }
  }
}

/** For models in a single file. */
export class ModelLoader extends GLTFLoader {
  constructor() {
    super();
    this.setMeshoptDecoder(MeshoptDecoder);
  }

  override load(
    url: string,
    onLoad: (model: GLTF) => void,
    onProgress?: OnProgress,
    onError?: (error: unknown) => void,
  ) {
    download(url, onProgress)
      .then((data) => this.parse(data, "", onLoad, onError))
      .catch((error: unknown) => onError?.(error));
  }
}
