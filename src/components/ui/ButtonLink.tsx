import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary";

const variants: Record<Variant, string> = {
  // White on deep blue (7.8:1) in light; dark navy on light blue (8.4:1) in dark.
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "border border-rule-strong bg-surface text-fg hover:border-accent hover:text-accent",
};

interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  variant?: Variant;
  external?: boolean;
  icon?: ReactNode;
  className?: string;
}

/** A link styled as a button. Every one of these navigates somewhere real. */
export function ButtonLink({
  href,
  children,
  variant = "secondary",
  external = false,
  icon,
  className,
}: ButtonLinkProps) {
  const classes = cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-[0.9375rem] font-semibold transition-colors duration-150",
    variants[variant],
    className,
  );

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes} data-magnetic>
        {icon}
        {children}
        <ArrowUpRight aria-hidden className="size-4" />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }

  if (href.startsWith("mailto:")) {
    return (
      <a href={href} className={classes} data-magnetic>
        {icon}
        {children}
      </a>
    );
  }

  return (
    // Links back to the home page skip prefetching: on the home page itself it
    // would download the page the visitor is already reading.
    <Link
      href={href}
      prefetch={href === "/" || href.startsWith("/#") ? false : undefined}
      className={classes}
      data-magnetic
    >
      {icon}
      {children}
    </Link>
  );
}
