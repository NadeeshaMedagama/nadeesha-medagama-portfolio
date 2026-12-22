/**
 * Refreshes the pinned schema.org vocabulary the schema validator checks against.
 *
 *   npm run seo:vocabulary                 download the latest release
 *   npm run seo:vocabulary -- <file>       use a schemaorg-current-https.jsonld you already have
 *
 * The full vocabulary is 1.5 MB of JSON-LD. This keeps only what validation needs
 * (types and their parents, properties with their domains and ranges, enumeration
 * members, and which layer each term belongs to) in scripts/seo/schemaorg-vocabulary.json.
 * The file is committed, so builds never depend on schema.org being reachable.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const RELEASE_URL = "https://schema.org/version/latest/schemaorg-current-https.jsonld";
const RELEASES_PAGE = "https://schema.org/docs/releases.html";
const OUT = join(import.meta.dirname, "schemaorg-vocabulary.json");

const strip = (id) => id.replace(/^schema:/, "");
const ids = (value) =>
  value === undefined ? [] : [].concat(value).map((ref) => strip(ref["@id"]));

/** Terms outside the core vocabulary carry schema:isPartOf, e.g. https://pending.schema.org. */
function layerOf(node) {
  const part = node["schema:isPartOf"];
  if (!part) return "core";
  return new URL(part["@id"]).hostname.split(".")[0];
}

async function loadSource(path) {
  if (path) return { text: await readFile(path, "utf8"), version: process.env.SCHEMA_VERSION };
  const response = await fetch(RELEASE_URL);
  if (!response.ok) throw new Error(`Download failed: ${response.status} ${RELEASE_URL}`);
  const text = await response.text();
  // The release file does not state its own version; the releases page lists it.
  const page = await (await fetch(RELEASES_PAGE)).text();
  const versions = [...page.matchAll(/\bV(\d+)\.(\d+)\b/g)].map(([, major, minor]) => [
    Number(major),
    Number(minor),
  ]);
  versions.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  return { text, version: versions[0] ? versions[0].join(".") : undefined };
}

const { text, version } = await loadSource(process.argv[2]);
const graph = JSON.parse(text)["@graph"];

const types = {};
const properties = {};
const members = {};

for (const node of graph) {
  const kinds = [].concat(node["@type"]);
  const name = strip(node["@id"]);
  if (kinds.includes("rdfs:Class")) {
    types[name] = {
      parents: ids(node["rdfs:subClassOf"]).filter((parent) => !parent.includes(":")),
      layer: layerOf(node),
      ...(kinds.includes("schema:DataType") && { dataType: true }),
      ...(node["schema:supersededBy"] && { supersededBy: ids(node["schema:supersededBy"])[0] }),
    };
  } else if (kinds.includes("rdf:Property")) {
    properties[name] = {
      domain: ids(node["schema:domainIncludes"]),
      range: ids(node["schema:rangeIncludes"]),
      layer: layerOf(node),
      ...(node["schema:supersededBy"] && { supersededBy: ids(node["schema:supersededBy"])[0] }),
    };
  } else {
    // Enumeration members, e.g. schema:True is a schema:Boolean.
    members[name] = kinds.map(strip);
  }
}

// DataTypes are declared directly (Text, Number, Date...) or inherited (URL is a Text).
for (const [name, type] of Object.entries(types)) {
  let current = type;
  while (current && !current.dataType && current.parents.length)
    current = types[current.parents[0]];
  if (current?.dataType) types[name].dataType = true;
}

const sorted = (object) =>
  Object.fromEntries(Object.entries(object).sort(([a], [b]) => (a < b ? -1 : 1)));
const vocabulary = {
  version: version ?? "unknown",
  source: RELEASE_URL,
  retrieved: new Date().toISOString().slice(0, 10),
  types: sorted(types),
  properties: sorted(properties),
  members: sorted(members),
};
await writeFile(OUT, `${JSON.stringify(vocabulary)}\n`);
console.log(
  `schema.org ${vocabulary.version}: ${Object.keys(types).length} types, ` +
    `${Object.keys(properties).length} properties, ${Object.keys(members).length} members -> ${OUT}`,
);
