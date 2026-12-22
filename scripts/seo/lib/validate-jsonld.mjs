/**
 * Validates one page's JSON-LD against the schema.org vocabulary.
 *
 * Every finding has a level. In strict mode (this project's build) every
 * finding is an error and the site's own conventions apply too. In standard
 * mode (the Marketplace action's default) conventions are not checked, and
 * findings that do not make the markup wrong are warnings.
 *
 * Vocabulary rules
 * - every @type is a schema.org type, in the stable core (warning in standard
 *   mode for pending or retired terms)
 * - every property exists, applies to the node's type (domain), and every value
 *   fits the property's expected types (range): text, URL, date, number,
 *   boolean, or a node of a matching type. Roles may stand in for a value.
 *
 * Graph rules
 * - every { "@id" } reference resolves to a node on the same page (search
 *   engines read each page on its own)
 * - strict only: the document is { "@context": "https://schema.org",
 *   "@graph": [...] }, every top-level node has an absolute @id, exactly one
 *   node is the page itself (a WebPage or subtype), and every other top-level
 *   node is reachable from it
 *
 * Value rules
 * - no empty strings, empty lists, nulls, or leftovers such as "undefined"
 * - URLs are absolute; https on this site (strict mode: everywhere), and
 *   links to this site use the canonical host
 * - dates are ISO 8601
 */
import {
  isDataType,
  isSubtypeOf,
  propertyApplies,
  propertyInfo,
  typeInfo,
  typeMatchesRange,
} from "./vocabulary.mjs";

const ISO_DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const ISO_DATETIME =
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d+)?)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/;
const LEFTOVER = /\b(undefined|null|NaN)\b|\[object Object\]/;
const SCHEMA_CONTEXT = /^https?:\/\/schema\.org\/?$/;

const asList = (value) => (Array.isArray(value) ? value : [value]);
const typesOf = (node) => asList(node["@type"]).filter((type) => typeof type === "string");
const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const isReference = (value) => isObject(value) && Object.keys(value).join() === "@id";

/**
 * Checks one URL string. Returns a problem description, or null.
 * Standard mode allows plain http links to other sites.
 */
export function urlProblem(value, origin, { strict = true } = {}) {
  if (value.startsWith("/")) return "is a relative URL; use an absolute https URL";
  let url;
  try {
    url = new URL(value);
  } catch {
    return "is not a valid URL";
  }
  if (url.protocol === "mailto:" || (!strict && url.protocol === "tel:")) return null;
  const site = new URL(origin);
  const sameSite = url.hostname.replace(/^www\./, "") === site.hostname.replace(/^www\./, "");
  if (url.protocol !== "https:") {
    const allowed =
      !strict && url.protocol === "http:" && !(sameSite && site.protocol === "https:");
    if (!allowed) return `uses ${url.protocol} instead of https:`;
  }
  if (sameSite && url.host !== site.host) return `points at ${url.host} instead of ${site.host}`;
  return null;
}

/**
 * @param {unknown[]} documents  the parsed content of each JSON-LD script on the page
 * @param {{ origin: string, strict?: boolean }} options
 */
export function validateJsonLd(documents, { origin, strict = true }) {
  const issues = [];
  const report = (rule, message, at, level = "error") => issues.push({ rule, message, at, level });
  // Findings that are a convention or a doubt, not broken markup: warnings outside strict mode.
  const soft = (rule, message, at) => report(rule, message, at, strict ? "error" : "warning");
  const empty = { issues, nodes: [], index: new Map(), pageNode: null };

  // ---- The top-level nodes of every script ----
  const topLevel = [];
  documents.forEach((document, number) => {
    const prefix = documents.length > 1 ? `script ${number + 1} › ` : "";
    if (strict) {
      if (!isObject(document)) {
        report("structure.document", "JSON-LD must be a single JSON object.", `${prefix}document`);
        return;
      }
      if (document["@context"] !== "https://schema.org") {
        report(
          "structure.context",
          `"@context" must be "https://schema.org" (found ${JSON.stringify(document["@context"])}).`,
          `${prefix}document`,
        );
      }
      const graph = document["@graph"];
      if (!Array.isArray(graph) || graph.length === 0) {
        report(
          "structure.graph",
          'Use a non-empty "@graph" array to hold the page\'s entities.',
          `${prefix}document`,
        );
        return;
      }
      for (const key of Object.keys(document)) {
        if (!["@context", "@graph"].includes(key)) {
          report("structure.document", `Unexpected top-level key "${key}".`, `${prefix}document`);
        }
      }
      graph.forEach((node, position) =>
        topLevel.push({ node, at: `${prefix}@graph[${position}]` }),
      );
      return;
    }

    // Standard mode: a single node, a { "@graph": [...] } document, or an array of either.
    const items = Array.isArray(document) ? document : [document];
    items.forEach((item, position) => {
      const at = `${prefix}${Array.isArray(document) ? `[${position}]` : "document"}`;
      if (!isObject(item)) {
        report("structure.node", "Each JSON-LD entry must be an object.", at);
        return;
      }
      const context = item["@context"];
      if (typeof context !== "string" || !SCHEMA_CONTEXT.test(context)) {
        report(
          "structure.context",
          context === undefined
            ? 'Add "@context": "https://schema.org".'
            : `"@context" ${JSON.stringify(context)} is not schema.org; only schema.org markup is checked.`,
          at,
        );
        return;
      }
      if (Array.isArray(item["@graph"])) {
        item["@graph"].forEach((node, index) =>
          topLevel.push({ node, at: `${at} › @graph[${index}]` }),
        );
      } else {
        const node = Object.fromEntries(Object.entries(item).filter(([key]) => key !== "@context"));
        topLevel.push({ node, at });
      }
    });
  });
  if (topLevel.length === 0) return empty;

  // ---- Index the top-level nodes (by @id, or by position when they have none) ----
  const index = new Map();
  const where = new Map();
  topLevel.forEach(({ node, at }, position) => {
    if (!isObject(node)) {
      report("structure.node", "Each @graph entry must be an object.", at);
      return;
    }
    const id = node["@id"];
    if (typeof id !== "string" || !id) {
      if (strict) {
        report("graph.id-missing", 'Every top-level node needs an "@id".', at);
        return;
      }
      index.set(`_:node${position}`, node);
      where.set(`_:node${position}`, at);
      return;
    }
    if (strict) {
      const problem = urlProblem(id, origin);
      if (problem) report("graph.id-invalid", `@id ${problem}.`, at);
    }
    if (index.has(id)) soft("graph.id-duplicate", `@id ${id} is used by more than one node.`, at);
    index.set(id, node);
    where.set(id, at);
  });

  // Every node with an @id, nested ones included, for resolving references.
  const byId = new Map();
  const collect = (value) => {
    if (Array.isArray(value)) return value.forEach(collect);
    if (!isObject(value) || isReference(value)) return;
    if (typeof value["@id"] === "string" && !byId.has(value["@id"])) byId.set(value["@id"], value);
    Object.values(value).forEach(collect);
  };
  for (const [key, node] of index) {
    if (!key.startsWith("_:")) byId.set(key, node);
  }
  index.forEach((node) => collect(node));

  const labelOf = (node, key) => {
    const types = typesOf(node).join("/") || "node";
    const id = typeof node["@id"] === "string" ? node["@id"].replace(/^.*#/, "#") : "";
    return id ? `${types} ${id}` : `${types} (${where.get(key) ?? key})`;
  };

  function checkString(value, range, at) {
    if (value.trim() === "") return soft("value.empty", "Empty text.", at);
    if (value !== value.trim())
      soft("value.whitespace", "Text starts or ends with whitespace.", at);
    if (LEFTOVER.test(value))
      report("value.leftover", `Looks like a template leftover: "${value}".`, at);

    // schema.org lets a URL stand for any Thing (Google's breadcrumbs use this for ListItem.item).
    // Narrower ranges, such as author (Person or Organization), still need a node.
    if (range.includes("Thing") && /^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
      const problem = urlProblem(value, origin, { strict });
      if (problem) report("value.url", `URL "${value}" ${problem}.`, at);
      return;
    }
    const dataTypes = range.filter(isDataType);
    if (dataTypes.length === 0) {
      return soft(
        "range.expects-node",
        `Expected ${range.join(" or ")} (an object), found text "${value}".`,
        at,
      );
    }
    const hasText = dataTypes.includes("Text");
    const hasUrl = dataTypes.includes("URL");
    const hasDate = dataTypes.includes("Date");
    const hasDateTime = dataTypes.includes("DateTime");
    const looksLikeUrl = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) || value.startsWith("/");

    if (hasUrl && (!hasText || looksLikeUrl)) {
      const problem = urlProblem(value, origin, { strict });
      if (problem) report("value.url", `URL "${value}" ${problem}.`, at);
      return;
    }
    if (hasDate || hasDateTime) {
      if ((hasDate && ISO_DATE.test(value)) || (hasDateTime && ISO_DATETIME.test(value))) return;
      if (!hasText) {
        const format = hasDate ? "YYYY-MM-DD" : "YYYY-MM-DDThh:mm:ss+hh:mm";
        return report("value.date", `"${value}" is not an ISO 8601 date (${format}).`, at);
      }
    }
    if (hasText) {
      if (value.startsWith("/")) soft("value.url", `"${value}" looks like a relative URL.`, at);
      return;
    }
    soft("range.mismatch", `Text "${value}" does not fit ${range.join(" or ")}.`, at);
  }

  function checkValue(value, range, property, at) {
    if (value === null || value === undefined) return soft("value.null", "Value is null.", at);
    if (Array.isArray(value)) {
      if (value.length === 0) return soft("value.empty", "Empty list.", at);
      value.forEach((item, position) => checkValue(item, range, property, `${at}[${position}]`));
      return;
    }
    if (typeof value === "string") return checkString(value, range, at);
    if (typeof value === "number") {
      const fits = range.some(
        (type) =>
          isSubtypeOf("Number", type) ||
          isSubtypeOf(type, "Number") ||
          (type === "Integer" && Number.isInteger(value)),
      );
      if (!Number.isFinite(value)) report("value.number", "Number is not finite.", at);
      else if (!fits)
        soft("range.mismatch", `Number ${value} does not fit ${range.join(" or ")}.`, at);
      else if (range.includes("Integer") && !range.includes("Number") && !Number.isInteger(value)) {
        report("value.integer", `${value} must be a whole number.`, at);
      }
      return;
    }
    if (typeof value === "boolean") {
      if (!range.includes("Boolean")) {
        soft("range.mismatch", `Boolean does not fit ${range.join(" or ")}.`, at);
      }
      return;
    }
    if (typeof value !== "object") {
      return report("value.type", `Unsupported value type ${typeof value}.`, at);
    }

    if (isReference(value)) {
      const target = byId.get(value["@id"]);
      referenced.add(value["@id"]);
      if (!target) {
        return soft(
          "graph.unresolved",
          `Reference ${value["@id"]} does not match any node on this page; search engines read each page on its own.`,
          at,
        );
      }
      if (!typeMatchesRange(typesOf(target), range)) {
        soft(
          "range.mismatch",
          `${labelOf(target, value["@id"])} is not a ${range.join(" or ")}, which ${property} expects.`,
          at,
        );
      }
      return;
    }

    const types = typesOf(value);
    if (types.length === 0) return soft("node.type-missing", 'Nested object has no "@type".', at);
    // A Role may stand in for any value; the real value sits under the same property inside it.
    if (types.some((type) => isSubtypeOf(type, "Role"))) {
      if (!(property in value)) {
        report(
          "role.value-missing",
          `A ${types.join("/")} used for ${property} must contain ${property}.`,
          at,
        );
      }
      checkNode(value, at, { roleProperty: property, roleRange: range });
      return;
    }
    if (!typeMatchesRange(types, range)) {
      soft(
        "range.mismatch",
        `${types.join("/")} is not a ${range.join(" or ")}, which ${property} expects.`,
        at,
      );
    }
    checkNode(value, at);
  }

  function checkNode(node, at, role = null) {
    const types = typesOf(node);
    if (types.length === 0) report("node.type-missing", 'Node has no "@type".', at);
    for (const type of types) {
      const info = typeInfo(type);
      if (!info) report("vocabulary.unknown-type", `"${type}" is not a schema.org type.`, at);
      else if (info.dataType)
        report("vocabulary.datatype-node", `"${type}" is a data type, not a node type.`, at);
      else if (info.layer !== "core") {
        soft(
          "vocabulary.not-core",
          `"${type}" is in schema.org's "${info.layer}" area, not the stable core.`,
          at,
        );
      } else if (info.supersededBy) {
        soft("vocabulary.superseded", `"${type}" is retired; use "${info.supersededBy}".`, at);
      }
    }

    for (const [key, value] of Object.entries(node)) {
      const at2 = `${at} › ${key}`;
      if (key === "@type") continue;
      if (key === "@id") {
        if (typeof value !== "string") report("graph.id-invalid", "@id must be a string.", at2);
        continue;
      }
      if (key.startsWith("@")) {
        soft("structure.keyword", `"${key}" is not allowed inside a node.`, at2);
        continue;
      }
      if (role && key === role.roleProperty) {
        checkValue(value, role.roleRange, key, at2);
        continue;
      }
      const info = propertyInfo(key);
      if (!info) {
        report("vocabulary.unknown-property", `"${key}" is not a schema.org property.`, at2);
        continue;
      }
      if (info.layer !== "core") {
        soft(
          "vocabulary.not-core",
          `"${key}" is in schema.org's "${info.layer}" area, not the stable core.`,
          at2,
        );
      }
      if (info.supersededBy) {
        soft("vocabulary.superseded", `"${key}" is retired; use "${info.supersededBy}".`, at2);
      }
      if (types.length && !propertyApplies(key, types)) {
        report(
          "vocabulary.domain",
          `"${key}" does not apply to ${types.join("/")} (it applies to ${info.domain.join(", ")}).`,
          at2,
        );
      }
      checkValue(value, info.range, key, at2);
    }
  }

  const referenced = new Set();
  for (const [key, node] of index) checkNode(node, labelOf(node, key));

  // The page node, and (strict mode) everything reachable from it.
  const pageNodes = [...index.values()].filter((node) =>
    typesOf(node).some((type) => isSubtypeOf(type, "WebPage")),
  );
  if (strict && pageNodes.length !== 1) {
    report(
      "graph.page-node",
      `Expected exactly one WebPage (or subtype) node describing the page, found ${pageNodes.length}.`,
      "document",
    );
  }
  const pageNode = pageNodes[0] ?? null;
  if (strict && pageNode) {
    const reachable = new Set([pageNode["@id"]]);
    const queue = [pageNode];
    const visit = (value) => {
      if (Array.isArray(value)) return value.forEach(visit);
      if (!value || typeof value !== "object") return;
      if (isReference(value)) {
        const target = index.get(value["@id"]);
        if (target && !reachable.has(value["@id"])) {
          reachable.add(value["@id"]);
          queue.push(target);
        }
        return;
      }
      Object.values(value).forEach(visit);
    };
    while (queue.length) Object.values(queue.shift()).forEach(visit);
    for (const [id, node] of index) {
      if (!reachable.has(id)) {
        report(
          "graph.orphan",
          `${labelOf(node, id)} is not connected to the page node; link it or remove it.`,
          labelOf(node, id),
        );
      }
    }
  }

  return {
    issues,
    nodes: [...index.values()],
    labels: [...index.entries()].map(([key, node]) => labelOf(node, key)),
    index,
    byId,
    pageNode,
  };
}
