import { Mail } from "lucide-react";
import { profile } from "@/content/profile";
import { GitHubIcon, LinkedInIcon, MediumIcon } from "@/components/ui/BrandIcons";
import { cn } from "@/lib/cn";

const links = [
  { href: profile.social.github, label: "GitHub", Icon: GitHubIcon },
  { href: profile.social.linkedin, label: "LinkedIn", Icon: LinkedInIcon },
  { href: profile.social.medium, label: "Medium", Icon: MediumIcon },
];

/** GitHub, LinkedIn, Medium and email as icon buttons. */
export function SocialLinks({ className, large = false }: { className?: string; large?: boolean }) {
  const button = cn(
    "inline-flex items-center justify-center rounded-lg text-muted transition-colors hover:bg-sunken hover:text-fg",
    large ? "size-12 border border-rule" : "size-10",
  );
  return (
    <ul aria-label="Profiles and email" className={cn("flex items-center gap-1", className)}>
      {links.map(({ href, label, Icon }) => (
        <li key={label}>
          <a href={href} target="_blank" rel="noopener noreferrer" className={button}>
            <Icon size={large ? 20 : 18} />
            <span className="sr-only">{label} (opens in a new tab)</span>
          </a>
        </li>
      ))}
      <li>
        <a href={`mailto:${profile.email}`} className={button}>
          <Mail aria-hidden className={large ? "size-5" : "size-[18px]"} />
          <span className="sr-only">Email {profile.email}</span>
        </a>
      </li>
    </ul>
  );
}
