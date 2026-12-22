/**
 * Lookups over the pinned schema.org vocabulary (scripts/seo/schemaorg-vocabulary.json).
 * Refresh that file with `npm run seo:vocabulary`.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * Finds the vocabulary: in the GitHub Action's own folder when this runs as the
 * Marketplace action, otherwise from the working directory upwards. (Not
 * import.meta: the Playwright tests load this file as CommonJS, where it does
 * not exist.)
 */
function vocabularyFile() {
  const roots = [process.env.SEO_CHECK_HOME, process.env.GITHUB_ACTION_PATH].filter(Boolean);
  for (const root of roots) {
    const candidate = join(root, "scripts", "seo", "schemaorg-vocabulary.json");
    if (existsSync(candidate)) return candidate;
  }
  for (let dir = process.cwd(); ; dir = dirname(dir)) {
    const candidate = join(dir, "scripts", "seo", "schemaorg-vocabulary.json");
    if (existsSync(candidate)) return candidate;
    if (dirname(dir) === dir) {
      throw new Error(
        "scripts/seo/schemaorg-vocabulary.json not found; run from the project folder.",
      );
    }
  }
}

const vocabulary = JSON.parse(readFileSync(vocabularyFile(), "utf8"));

export const vocabularyVersion = vocabulary.version;

/** The type, or undefined if schema.org has no such type. */
export function typeInfo(name) {
  return Object.hasOwn(vocabulary.types, name) ? vocabulary.types[name] : undefined;
}

/** The property, or undefined if schema.org has no such property. */
export function propertyInfo(name) {
  return Object.hasOwn(vocabulary.properties, name) ? vocabulary.properties[name] : undefined;
}

/** The type itself and every type it inherits from. */
export function ancestors(name) {
  const seen = new Set();
  const queue = [name];
  while (queue.length) {
    const current = queue.shift();
    if (seen.has(current)) continue;
    seen.add(current);
    queue.push(...(typeInfo(current)?.parents ?? []));
  }
  return seen;
}

export function isSubtypeOf(name, of) {
  return ancestors(name).has(of);
}

export function isDataType(name) {
  return Boolean(typeInfo(name)?.dataType);
}

/** True when a node of these types may carry this property (schema:domainIncludes). */
export function propertyApplies(property, types) {
  const info = propertyInfo(property);
  if (!info) return false;
  return types.some((type) => info.domain.some((domain) => isSubtypeOf(type, domain)));
}

/** True when a node of these types is an acceptable value for a range. */
export function typeMatchesRange(types, range) {
  return types.some((type) => range.some((expected) => isSubtypeOf(type, expected)));
}
