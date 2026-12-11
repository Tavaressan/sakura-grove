/**
 * Inline in the page, to run before its first paint. `html[data-loading]` is what
 * shows the loading screen, until LoadingScreen.tsx takes it over.
 */
export const LOADING_SCRIPT = `(() => {
  const root = document.documentElement.dataset;
  // Nothing of the scene shows at these.
  if (/^#(about|main)$/.test(location.hash)) return;

  let seen = false;
  try {
    seen = "groveSeen" in sessionStorage;
  } catch {}
  root.loading = seen ? "wait" : "show";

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

  addEventListener("click", ({ target }) => {
    if (target.closest("[data-loading-close]")) delete root.loading;
  });
})()`;
