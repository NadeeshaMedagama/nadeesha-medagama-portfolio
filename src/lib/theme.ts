/** localStorage key for the visitor's chosen theme. */
export const THEME_STORAGE_KEY = "theme";

/** localStorage key for the visitor's chosen way to view the home page. */
export const EXPERIENCE_STORAGE_KEY = "experience";

/**
 * sessionStorage key for what draws WebGL in this browser ("gpu", "software"
 * or "none", from lib/immersive/webgl.ts), found on the first home page of a
 * visit, so later ones pick the right view before first paint.
 */
export const WEBGL_SESSION_KEY = "webgl";

/**
 * Runs in <head> before first paint and sets two attributes on <html>:
 *
 * - data-theme: the saved theme, or the system's light or dark setting when
 *   nothing is saved, so a dark-mode visitor never sees a flash of light.
 * - data-experience: "immersive" (the 3D scroll journey) or "standard" (the
 *   plain page). A saved choice wins. Otherwise visitors who ask for reduced
 *   motion or reduced data, and browsers without WebGL, get the standard page,
 *   as do browsers found earlier in the visit to draw WebGL without a GPU or
 *   not at all (WEBGL_SESSION_KEY). A browser drawing without a GPU still gets
 *   3D if the visitor chose it; one that cannot draw WebGL never does.
 *
 * On the home page in the immersive view it also preloads the hero poster
 * for the current theme and screen shape (the same file globals.css picks),
 * so the largest image starts downloading at once.
 *
 * Without JavaScript neither attribute is set, and the CSS shows the light,
 * standard page with every piece of content.
 *
 * Kept in a plain module: a "use client" module would hand server components a
 * reference instead of this string. tests/scripts.spec.ts allows exactly this
 * inline script, so any change here is covered there.
 */
export const themeScript = `(function(){var d=document.documentElement,m=function(q){return !!(window.matchMedia&&matchMedia(q).matches)},g=function(k){try{return localStorage.getItem(k)}catch(e){return null}};var t=g("${THEME_STORAGE_KEY}");d.dataset.theme=t==="dark"||t==="light"?t:m("(prefers-color-scheme: dark)")?"dark":"light";var x=g("${EXPERIENCE_STORAGE_KEY}"),w=null,c=navigator.connection;try{w=sessionStorage.getItem("${WEBGL_SESSION_KEY}")}catch(e){}var gl=!!(window.WebGL2RenderingContext||window.WebGLRenderingContext)&&w!=="none";if(x!=="immersive"&&x!=="standard")x=m("(prefers-reduced-motion: reduce)")||(c&&c.saveData)||w==="software"?"standard":"immersive";d.dataset.experience=gl?x:"standard";if(d.dataset.experience==="immersive"&&location.pathname==="/"){var l=document.createElement("link");l.rel="preload";l.as="image";l.fetchPriority="high";l.href="/images/scene/hero-"+(d.dataset.theme==="dark"?"night":"day")+"-"+(m("(orientation: portrait)")?480:960)+".webp";document.head.appendChild(l)}})();`;
