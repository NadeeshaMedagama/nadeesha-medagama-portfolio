/** Types for security-headers.mjs, so the TypeScript tests can use it. */
export const CONTENT_SECURITY_POLICY: string;
export const SECURITY_HEADERS: Record<string, string>;
export const CACHE_HEADERS: { source: string; value: string }[];
export function localHeaders(): Record<string, string>;
