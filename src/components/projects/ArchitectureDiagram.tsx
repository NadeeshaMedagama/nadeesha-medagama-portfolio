import type { Architecture } from "@/types/content";
import { cn } from "@/lib/cn";

interface ArchitectureDiagramProps {
  architecture: Architecture;
  /** Compact diagrams drop node details and the caption, for cards. */
  compact?: boolean;
  figure?: number;
  className?: string;
}

/**
 * A layered architecture diagram built from data, so it stays accurate and
 * reads as an ordered list of layers to screen readers. Layers run top to
 * bottom in the direction a request travels; an accent connector joins each
 * layer to the next.
 *
 * Each layer is a two-column grid row (label, nodes). The connector sits in
 * the nodes column of its own row, so it never runs into a label.
 */
export function ArchitectureDiagram({
  architecture,
  compact = false,
  figure,
  className,
}: ArchitectureDiagramProps) {
  return (
    <figure className={cn(compact ? "" : "card p-5 sm:p-8", className)}>
      <ol className="flex flex-col">
        {architecture.layers.map((layer, index) => (
          <li
            key={layer.label}
            className={cn(
              "grid items-start",
              compact ? "grid-cols-[5.5rem_1fr] gap-x-3" : "gap-x-5 sm:grid-cols-[9rem_1fr]",
            )}
          >
            {index > 0 && (
              <span
                aria-hidden
                className={cn("flex", compact ? "col-start-2 h-4 pl-4" : "h-7 pl-4 sm:col-start-2")}
              >
                <span className="relative block w-px bg-accent">
                  <span className="absolute bottom-0 left-1/2 size-1.5 -translate-x-1/2 rotate-45 border-r border-b border-accent" />
                </span>
              </span>
            )}
            <p
              className={cn(
                "font-semibold text-muted",
                compact ? "pt-1.5 text-[0.75rem] leading-tight" : "pb-2 meta sm:pt-2.5 sm:pb-0",
              )}
            >
              {layer.label}
            </p>
            <ul className={cn("flex flex-wrap", compact ? "gap-1.5" : "gap-2")}>
              {layer.nodes.map((node) => (
                <li
                  key={node.name}
                  className={cn(
                    "rounded-lg border border-rule bg-surface",
                    compact ? "px-2.5 py-1 text-[0.8125rem] font-semibold" : "px-3.5 py-2.5",
                  )}
                >
                  {compact ? (
                    node.name
                  ) : (
                    <>
                      <span className="block text-[0.9375rem] leading-snug font-semibold">
                        {node.name}
                      </span>
                      {node.detail && (
                        <span className="mt-0.5 block font-mono text-[0.75rem] text-muted">
                          {node.detail}
                        </span>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <figcaption
        className={cn(
          "text-muted",
          compact ? "sr-only" : "mt-6 border-t border-rule pt-4 text-[0.9375rem]",
        )}
      >
        {figure !== undefined && <span className="font-semibold text-fg">Figure {figure}. </span>}
        {architecture.caption}
        {architecture.note && <> {architecture.note}</>}
      </figcaption>
    </figure>
  );
}
