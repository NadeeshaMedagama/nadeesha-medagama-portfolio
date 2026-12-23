import type { AnchorHTMLAttributes, ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

interface ExternalLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  children: ReactNode;
  /** Show the arrow that marks a link leaving the site. */
  showIcon?: boolean;
}

/**
 * A link to another site. Opens in a new tab and says so to screen readers.
 * The arrow is kept on the same line as the last word, so it never wraps alone.
 */
export function ExternalLink({ href, children, showIcon = true, ...props }: ExternalLinkProps) {
  const arrow = showIcon ? (
    <ArrowUpRight
      aria-hidden
      className="ml-1 inline-block size-[0.95em] align-[-0.12em]"
      strokeWidth={2}
    />
  ) : null;

  let content: ReactNode = (
    <>
      {children}
      {arrow}
    </>
  );
  if (showIcon && typeof children === "string") {
    const split = children.lastIndexOf(" ") + 1;
    content = (
      <>
        {children.slice(0, split)}
        <span className="whitespace-nowrap">
          {children.slice(split)}
          {arrow}
        </span>
      </>
    );
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
      {content}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
