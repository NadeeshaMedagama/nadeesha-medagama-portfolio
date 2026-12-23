import { cn } from "@/lib/cn";

/**
 * A short excerpt of real project code or configuration.
 *
 * Long lines wrap instead of scrolling, with a hanging indent so a wrapped
 * line still reads as the continuation of the one above. Leading spaces are
 * kept, so YAML indentation survives.
 */
export function CodeFigure({
  filename,
  code,
  className,
}: {
  filename: string;
  code: string;
  className?: string;
}) {
  return (
    <figure
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border border-rule bg-surface",
        className,
      )}
    >
      <figcaption className="border-b border-rule bg-sunken px-4 py-2.5 font-mono text-[0.75rem] text-muted">
        {filename}
      </figcaption>
      <pre className="p-4 font-mono text-[0.78rem] leading-relaxed text-fg sm:p-5">
        <code className="block">
          {code.split("\n").map((line, index) => (
            <span
              key={index}
              className="block min-h-[1lh] pl-[4ch] -indent-[4ch] break-words whitespace-pre-wrap"
            >
              {line}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}
