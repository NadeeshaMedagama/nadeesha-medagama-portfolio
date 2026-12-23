import { ArrowUpRight } from "lucide-react";
import { articles } from "@/content/articles";
import { profile } from "@/content/profile";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { BEAT } from "@/lib/immersive/layout";
import { ChapterHeader } from "./ChapterHeader";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** Chapter 07. Recent Medium articles, newest first. Each card links to the article. */
export function Writing() {
  const recent = articles.slice(0, 6);
  return (
    <section
      id="writing"
      aria-labelledby="writing-heading"
      data-beat={BEAT.writing}
      className="chapter"
    >
      <div className="container-page">
        <ChapterHeader id="writing" kicker="Writing" title="Notes from the build">
          <p>I write on Medium about the systems I build and the computer science behind them.</p>
        </ChapterHeader>

        <ol className="mt-10 grid gap-5 md:grid-cols-2">
          {recent.map((article) => (
            <li key={article.href} data-reveal className="flex">
              <a
                href={article.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group panel flex w-full flex-col p-6 transition-colors hover:border-accent"
              >
                <span className="flex flex-wrap items-center gap-x-3 gap-y-2 meta text-muted">
                  <time dateTime={article.date}>{dateFormat.format(new Date(article.date))}</time>
                  <span className="rounded-full bg-sunken px-2.5 py-0.5 font-medium">
                    {article.topic}
                  </span>
                </span>
                <span className="mt-3 block text-[1.125rem] leading-snug font-bold tracking-[-0.01em] group-hover:text-accent">
                  {article.title}
                </span>
                <span className="mt-2 block text-[0.9375rem] text-muted">{article.summary}</span>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[0.9375rem] font-semibold text-accent">
                  Read on Medium
                  <ArrowUpRight
                    aria-hidden
                    className="size-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ol>

        <p className="mt-8 font-semibold">
          <ExternalLink href={profile.social.medium} className="text-accent link-underline">
            Read all articles on Medium
          </ExternalLink>
        </p>
      </div>
    </section>
  );
}
