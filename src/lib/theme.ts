/** localStorage key for the visitor's chosen theme. Light is the default when nothing is saved. */
export const THEME_STORAGE_KEY = "theme";

/**
 * Runs in <head> before first paint, so a saved dark theme never flashes light.
 * Kept in a plain module: a "use client" module would hand server components a
 * reference instead of this string.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t}}catch(e){}})();`;
