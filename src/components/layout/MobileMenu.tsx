"use client";

import { FileText, Menu, X } from "lucide-react";
import { useRef } from "react";
import { profile } from "@/content/profile";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ExperienceToggle } from "@/components/navigation/ExperienceToggle";
import { Logo } from "./Logo";
import { NavList } from "./NavList";
import { SocialLinks } from "./SocialLinks";

/**
 * Full-screen menu for small screens. A native modal <dialog> provides the
 * focus trap, Escape to close, and an inert page behind it.
 */
export function MobileMenu() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-rule bg-surface text-[0.9375rem] font-semibold text-fg sm:px-3.5"
      >
        <Menu aria-hidden className="size-[18px]" />
        {/* Icon only on phones, so the name in the header has room. */}
        <span className="sr-only sm:not-sr-only">Menu</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Site menu"
        // Wheel scrolling inside the menu scrolls the menu, not the page behind it.
        data-lenis-prevent
        className="m-0 h-dvh max-h-none w-full max-w-none bg-bg p-0 text-fg"
        onClick={(event) => {
          // A click on the dialog itself (not its content) closes it.
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className="flex min-h-full flex-col px-[clamp(1.25rem,0.5rem+3vw,3rem)] pb-8">
          <div className="flex h-16 items-center justify-between gap-3 border-b border-rule">
            <span className="flex min-w-0 items-center gap-3">
              <Logo size={36} />
              <span className="truncate font-bold tracking-[-0.01em]">{profile.name}</span>
            </span>
            <button
              type="button"
              onClick={close}
              autoFocus
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-rule bg-surface px-3.5 text-[0.9375rem] font-semibold"
            >
              <X aria-hidden className="size-[18px]" />
              Close
            </button>
          </div>

          <NavList variant="menu" onNavigate={close} className="mt-6" />

          <div className="mt-auto flex flex-col gap-5 pt-10">
            <ButtonLink
              href={profile.cv.href}
              external
              variant="primary"
              className="min-h-12 w-full"
              icon={<FileText aria-hidden className="size-4" />}
            >
              {profile.cv.label}
            </ButtonLink>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SocialLinks large className="gap-2" />
              <ExperienceToggle labelled className="min-h-12" />
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
