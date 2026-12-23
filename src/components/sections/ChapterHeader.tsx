import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { chapterNumber } from "@/lib/site";

interface ChapterHeaderProps {
  /** The section id; also gives the chapter number and the heading id. */
  id: string;
  /** The short label after the number, e.g. "Experience". */
  kicker: string;
  title: string;
  children?: ReactNode;
  className?: string;
  align?: "start" | "center";
}

/**
 * Opens a home-page chapter: a numbered kicker with an amber rule, the title,
 * and an optional lead. In the immersive view the title is set large over the
 * 3D scene, and its words rise in one after another (ScrollChoreography).
 */
export function ChapterHeader({
  id,
  kicker,
  title,
  children,
  className,
  align = "start",
}: ChapterHeaderProps) {
  const words = title.split(" ");
  return (
    <header
      className={cn(
        "max-w-[46rem]",
        align === "center" && "mx-auto text-center",
        "immersive:max-w-[52rem]",
        className,
      )}
    >
      <p
        className={cn(
          "flex items-center gap-3 kicker text-amber",
          align === "center" && "justify-center",
        )}
      >
        <span className="font-semibold">{chapterNumber(id)}</span>
        <span aria-hidden data-rule className="h-px w-10 origin-left bg-glow" />
        <span>{kicker}</span>
      </p>
      <h2 id={`${id}-heading`} data-words className="mt-4 chapter-title">
        {words.map((word, index) => (
          <span key={index}>
            {/* Each word in a clipping box, so it can rise into view. */}
            <span className="inline-block overflow-hidden pb-[0.08em] align-bottom">
              <span data-word className="inline-block">
                {word}
              </span>
            </span>
            {index < words.length - 1 && " "}
          </span>
        ))}
      </h2>
      {children && (
        <div data-reveal className="mt-5 max-w-[42rem] text-lead text-muted immersive:text-fg/80">
          {children}
        </div>
      )}
    </header>
  );
}
