/** The visitor's choice, in the storage of the visit (version.ts). */
export const VERSION_KEY = "groveVersion";
export const SIMPLE = "simple";

/**
 * Inline in the page, to run before its first paint. `html[data-loading]` is what
 * shows the loading screen, until LoadingScreen.tsx takes it over. The page comes in its
 * simple version (`html[data-scene="static"]`, Shell.tsx), which stays without scripts
 * and for the visitor who chose it (version.ts).
 */
export const LOADING_SCRIPT = `(() => {
  const root = document.documentElement.dataset;
  let seen = false;
  try {
    if (sessionStorage.${VERSION_KEY} === "${SIMPLE}") return;
    seen = "groveSeen" in sessionStorage;
  } catch {}
  delete root.scene;
  // Nothing of the scene shows at these.
  if (/^#main$/.test(location.hash)) return;

  // A visitor who has seen the scene waits for it over the still of the opening, which is
  // the same view. Anywhere else there is only the page to show, and the scene would take
  // its place under their eyes: they get the screen at once.
  const [visit] = performance.getEntriesByType("navigation");
  const opening = /^(#arrival)?$/.test(location.hash) && visit?.type === "navigate";
  root.loading = seen && opening ? "wait" : "show";

  // The code of the page is still not here: do not hold the visitor.
  setTimeout(() => {
    if (!root.loadingOwned && root.loading !== "failed") delete root.loading;
  }, 12000);

  // It all downloaded, or failed to, and none of it ran. The page may be older than
  // the last deployment: reload it, once.
  addEventListener("load", () => setTimeout(() => {
    if (root.loadingOwned || !root.loading) return;
    try {
      if (!sessionStorage.groveReloaded) {
        sessionStorage.groveReloaded = "1";
        location.reload();
        return;
      }
    } catch {}
    root.loading = "failed";
  }, 3000));

  // Until LoadingScreen.tsx has the button.
  addEventListener("click", ({ target }) => {
    if (root.loadingOwned || !target.closest("[data-loading-close]")) return;
    delete root.loading;
    root.scene = "static";
    try {
      sessionStorage.${VERSION_KEY} = "${SIMPLE}";
    } catch {}
  });
})()`;
