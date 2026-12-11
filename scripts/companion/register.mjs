// Lets plain Node (type stripping) run the TypeScript content modules, which
// import each other without file extensions. No dependency involved.
import { register } from "node:module";

register("./resolve-hook.mjs", import.meta.url);
