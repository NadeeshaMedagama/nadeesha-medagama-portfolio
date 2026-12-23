/**
 * Whether this browser can draw the 3D world well.
 *
 * Some browsers have WebGL but no GPU to run it on, and draw it on the
 * processor instead: Chrome's SwiftShader (a GPU turned off or blocked, many
 * virtual machines and remote desktops, servers like GitHub's), Mesa's
 * llvmpipe and softpipe on Linux, Windows' Basic Render Driver. There the
 * scene runs at a few frames a second and slows the whole page, so these
 * visitors get the standard view unless they choose 3D themselves.
 *
 * Chrome still creates a context with failIfMajorPerformanceCaveat in that
 * case, so the renderer's name is the reliable sign. It is read here and never
 * leaves the browser.
 */

export type WebGLSupport = "gpu" | "software" | "none";

/** Renderer names of WebGL drawn without a GPU. */
export const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|software|basic render driver/i;

/** The renderer's name: unmasked where the browser masks it (Chrome, Safari). */
function rendererName(gl: WebGLRenderingContext): string {
  const name = String(gl.getParameter(gl.RENDERER) ?? "");
  if (name && name !== "WebKit WebGL") return name;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? "") : name;
}

/** Creates and at once releases a throwaway context, and says what drew it. */
export function webglSupport(): WebGLSupport {
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") ??
      canvas.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return "none";
    const software = SOFTWARE_RENDERER.test(rendererName(gl));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return software ? "software" : "gpu";
  } catch {
    return "none";
  }
}
