import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // React Three Fiber's model: Three.js objects (materials, uniforms, meshes)
    // are created once and mutated inside the frame loop and theme callbacks,
    // never through React state. The React Compiler's immutability rule cannot
    // tell those objects from React values, so it is off for the scene only.
    files: ["src/components/immersive/scene/**"],
    rules: { "react-hooks/immutability": "off" },
  },
  globalIgnores([".next/**", "out/**", "next-env.d.ts", "playwright-report/**", "test-results/**"]),
]);
