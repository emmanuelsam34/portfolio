/**
 * Resolves once the opening loader has finished (or immediately when there is
 * no loader: reduced motion, no JS, later client-side navigations). Page
 * entrances wait on this so they play after the reveal, not underneath it.
 */
export function whenSiteLoaded(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof document === "undefined" || document.documentElement.dataset.siteLoaded) return resolve();
    const done = () => resolve();
    window.addEventListener("site:loaded", done, { once: true });
    // never leave a page waiting if something goes wrong
    window.setTimeout(done, 14000); // loader is ~6s, plus up to 4s waiting for images, plus the exit
  });
}

export function markSiteLoaded() {
  document.documentElement.dataset.siteLoaded = "1";
  document.documentElement.removeAttribute("data-loading");
  window.dispatchEvent(new Event("site:loaded"));
}
