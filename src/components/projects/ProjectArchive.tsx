import type { ArchiveEntry } from "@/types/content";
import { ExternalLink } from "@/components/ui/ExternalLink";

/** Earlier and smaller projects as a compact table, newest first. */
export function ProjectArchive({ entries }: { entries: ArchiveEntry[] }) {
  return (
    // relative: the sr-only labels are absolutely positioned and would otherwise widen the page.
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-left">
        <caption className="sr-only">More projects, newest first</caption>
        <thead>
          <tr className="border-b border-rule bg-sunken meta font-semibold text-muted">
            <th scope="col" className="py-3 pr-6 pl-5 sm:pl-6">
              Year
            </th>
            <th scope="col" className="py-3 pr-6">
              Project
            </th>
            <th scope="col" className="hidden py-3 pr-6 md:table-cell">
              Built with
            </th>
            <th scope="col" className="py-3 pr-5 sm:pr-6">
              <span className="sr-only">Links</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.href} className="border-b border-rule align-top last:border-b-0">
              <td className="py-4 pr-6 pl-5 meta text-muted sm:pl-6">{entry.year}</td>
              <td className="py-4 pr-6">
                <span className="block font-semibold">{entry.title}</span>
                <span className="mt-0.5 block max-w-[52ch] text-[0.9375rem] text-muted">
                  {entry.description}
                </span>
              </td>
              <td className="hidden py-4 pr-6 font-mono text-[0.75rem] leading-relaxed text-muted md:table-cell">
                {entry.stack.join(", ")}
              </td>
              <td className="py-4 pr-5 text-right text-[0.9375rem] font-semibold whitespace-nowrap sm:pr-6">
                <span className="flex flex-col items-end gap-1">
                  <ExternalLink href={entry.href} className="link-underline">
                    Code<span className="sr-only"> for {entry.title}</span>
                  </ExternalLink>
                  {entry.live && (
                    <ExternalLink href={entry.live} className="link-underline">
                      Live<span className="sr-only"> site for {entry.title}</span>
                    </ExternalLink>
                  )}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
