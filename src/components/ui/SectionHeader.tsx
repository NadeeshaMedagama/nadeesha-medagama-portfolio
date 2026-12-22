import type { ReactNode } from "react";
import { sectionIcons } from "./icons";
import { cn } from "@/lib/cn";

interface SectionHeaderProps {
  id: string;
  title: string;
  children?: ReactNode;
  className?: string;
}

/** Opens a home-page section: its icon (the same one as in the navigation), title and intro. */
export function SectionHeader({ id, title, children, className }: SectionHeaderProps) {
  const Icon = sectionIcons[id];
  return (
    <header className={cn("max-w-[44rem]", className)}>
      <div className="flex items-center gap-3.5">
        {Icon && (
          <span
            aria-hidden
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"
          >
            <Icon className="size-5" strokeWidth={1.75} />
          </span>
        )}
        <h2 id={`${id}-heading`} className="heading-section">
          {title}
        </h2>
      </div>
      {children && <div className="mt-4 text-lead text-muted">{children}</div>}
    </header>
  );
}
