import { cn } from "@/lib/cn";

interface MetricFigureProps {
  items: { label: string; before: string; after: string }[];
  className?: string;
  caption?: string;
}

/** Measured before-and-after results. Only used where the numbers were actually measured. */
export function MetricFigure({ items, className, caption }: MetricFigureProps) {
  return (
    <figure className={cn("card p-5 sm:p-8", className)}>
      <dl className="grid gap-6">
        {items.map((item) => (
          <div
            key={item.label}
            className="grid grid-cols-[1fr_auto] items-end gap-x-6 gap-y-1 border-b border-rule pb-5 last:border-b-0 last:pb-0"
          >
            <dt className="col-span-2 text-[0.9375rem] text-muted">{item.label}</dt>
            <dd className="text-[clamp(2rem,1.6rem+1.6vw,3rem)] leading-tight font-bold tracking-[-0.02em] tabular-nums">
              <span className="sr-only">
                From {item.before} to {item.after}
              </span>
              <span aria-hidden className="text-muted line-through decoration-2">
                {item.before}
              </span>
              <span aria-hidden className="mx-3 text-muted">
                to
              </span>
              <span aria-hidden className="text-accent">
                {item.after}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {caption && (
        <figcaption className="mt-6 border-t border-rule pt-4 text-[0.9375rem] text-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
