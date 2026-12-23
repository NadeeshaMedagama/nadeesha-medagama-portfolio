"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { focusWithoutScroll, scrollToTop } from "@/lib/smoothScroll";

type HomeLinkProps = Omit<ComponentProps<typeof Link>, "href" | "prefetch">;

/**
 * The logo link to the home page, in the rail, the phone header and the
 * footer. From another page it opens the home page as usual. On the home page
 * it goes back to the top: Next.js keeps the scroll position when the page
 * linked to is already on screen, so a plain link to "/" would do nothing
 * there. Either way, focus moves to the top of the page, as a fresh page
 * load would put it. A click with a modifier key (new tab, new window) is
 * left alone.
 */
export function HomeLink({ onClick, ...props }: HomeLinkProps) {
  const pathname = usePathname();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (pathname === "/") {
      event.preventDefault();
      scrollToTop();
    } else {
      // Next.js opens the home page; focus starts from its top, as on a fresh
      // page, and leaves the rail, which folds away.
      focusWithoutScroll(document.body);
    }
  };

  return <Link {...props} href="/" prefetch={false} onClick={handleClick} />;
}
