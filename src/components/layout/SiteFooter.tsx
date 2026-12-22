import { ArrowUp } from "lucide-react";
import { profile } from "@/content/profile";
import { SocialLinks } from "./SocialLinks";

/** Footer: copyright, every profile, and a way back to the top. */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-rule">
      <div className="container-page flex flex-col gap-5 py-10 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[0.9375rem] text-muted">
          © {year} {profile.name}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <SocialLinks className="-ml-2 sm:ml-0" />
          <a
            href="#top"
            className="inline-flex min-h-10 items-center gap-2 text-[0.9375rem] font-semibold"
          >
            <span className="link-underline">Back to top</span>
            <ArrowUp aria-hidden className="size-4" />
          </a>
        </div>
      </div>
    </footer>
  );
}
