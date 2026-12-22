import { cn } from "@/lib/cn";

/** The technologies a piece of work used, as chips. */
export function StackList({
  items,
  label = "Built with",
  className,
}: {
  items: string[];
  label?: string;
  className?: string;
}) {
  if (!items.length) return null;
  return (
    <ul aria-label={label} className={cn("flex flex-wrap gap-1.5", className)}>
      {items.map((item) => (
        <li key={item} className="chip">
          {item}
        </li>
      ))}
    </ul>
  );
}
