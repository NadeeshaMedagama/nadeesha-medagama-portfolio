import type { Graph } from "schema-dts";
import { serializeJsonLd } from "@/lib/seo/schema";

/** Prints a page's structured data. Build the graph with src/lib/seo/schema.ts. */
export function JsonLd({ graph }: { graph: Graph }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(graph) }}
    />
  );
}
