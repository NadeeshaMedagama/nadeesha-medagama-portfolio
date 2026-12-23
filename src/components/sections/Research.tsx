import Link from "next/link";
import {
  ArrowRight,
  Bot,
  MonitorSmartphone,
  ServerCog,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { getProject } from "@/content/projects";
import { BEAT } from "@/lib/immersive/layout";
import { ChapterHeader } from "./ChapterHeader";

const interests: {
  title: string;
  body: string;
  Icon: LucideIcon;
  evidence: { label: string; slug: string }[];
}[] = [
  {
    title: "Adaptive interfaces",
    body: "Interfaces that respond to the person using them and the context they are in.",
    Icon: MonitorSmartphone,
    evidence: [{ label: "AdaptUI", slug: "adaptui" }],
  },
  {
    title: "Retrieval-augmented generation",
    body: "Grounding model answers in an organisation's own documents, and keeping that knowledge current.",
    Icon: Bot,
    evidence: [
      { label: "DevChoreo", slug: "devchoreo" },
      { label: "RepoSync", slug: "reposync" },
    ],
  },
  {
    title: "Cloud-native reliability",
    body: "Services that recover on their own, with health probes, managed secrets, Ingress routing and monitoring.",
    Icon: ServerCog,
    evidence: [
      { label: "Go Task Orchestrator", slug: "go-task-orchestrator" },
      { label: "Adaptive Tasks", slug: "adaptive-tasks-k8s" },
    ],
  },
  {
    title: "Delivery automation",
    body: "Pipelines that test, scan and release software without manual steps.",
    Icon: Workflow,
    evidence: [
      { label: "Branch-Aware CI", slug: "branch-aware-ci" },
      { label: "SRI-KO LMS", slug: "sri-ko-lms" },
    ],
  },
];

/**
 * Chapter 05. AdaptUI (ongoing, described at a high level only) and the
 * interests behind the work. In the immersive view the camera holds on an
 * illustration of an adapting interface: no data, results or study material.
 */
export function Research() {
  const adaptui = getProject("adaptui");
  if (!adaptui) return null;

  return (
    <section
      id="research"
      aria-labelledby="research-heading"
      data-beat={BEAT.research}
      className="chapter"
    >
      <div className="container-page">
        <ChapterHeader id="research" kicker="Research" title="Explore. Investigate. Improve.">
          <p>
            Alongside my degree, I contribute engineering work to research at CogNet Lab. The
            research is ongoing, so this section describes my contribution, not results.
          </p>
        </ChapterHeader>

        <article
          data-reveal
          aria-labelledby="research-adaptui"
          className="panel mt-12 grid overflow-hidden lg:grid-cols-12 immersive:max-w-[46rem] immersive:lg:grid-cols-1"
        >
          <div className="p-6 sm:p-8 lg:col-span-7 immersive:lg:col-span-1">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-2 meta text-muted">
              <span className="rounded-full border border-glow/50 bg-accent-soft px-2.5 py-0.5 font-semibold text-accent">
                {adaptui.status}
              </span>
              <span>
                {adaptui.context}, {adaptui.period}
              </span>
            </p>
            <h3
              id="research-adaptui"
              className="mt-4 text-[clamp(1.75rem,1.4rem+1.2vw,2.25rem)] leading-tight font-bold tracking-[-0.025em]"
            >
              {adaptui.title}
            </h3>
            <p className="mt-2 text-lg font-semibold">{adaptui.subtitle}</p>
            <p className="mt-4 max-w-[60ch] text-muted">{adaptui.summary}</p>
            <p className="mt-6 font-semibold">
              <Link
                href="/projects/adaptui/"
                className="group inline-flex items-center gap-1.5 text-accent"
              >
                <span className="link-underline">Read about my contribution</span>
                <ArrowRight
                  aria-hidden
                  className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                />
              </Link>
            </p>
          </div>

          <div className="border-t border-rule bg-sunken p-6 sm:p-8 lg:col-span-5 lg:border-t-0 lg:border-l immersive:lg:col-span-1 immersive:lg:border-t immersive:lg:border-l-0">
            <h4 className="font-bold">My engineering contribution</h4>
            <ul className="mt-4 flex flex-col gap-3">
              {adaptui.caseStudy?.contribution?.individual.map((item) => (
                <li
                  key={item.slice(0, 40)}
                  className="grid grid-cols-[1rem_1fr] gap-2.5 text-[0.9375rem] text-muted"
                >
                  <span aria-hidden className="mt-[0.6em] size-1.5 rounded-full bg-accent" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </article>

        <h3 data-reveal className="mt-16 heading-card text-2xl">
          Interests behind the work
        </h3>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {interests.map(({ title, body, Icon, evidence }) => (
            <li key={title} data-reveal className="panel flex flex-col p-6">
              <span
                aria-hidden
                className="inline-flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent"
              >
                <Icon className="size-5" strokeWidth={1.75} />
              </span>
              <p className="mt-4 font-bold">{title}</p>
              <p className="mt-2 text-[0.9375rem] text-muted">{body}</p>
              <p className="mt-auto pt-4 meta text-muted">
                Explored in{" "}
                {evidence.map((item, index) => (
                  <span key={item.slug}>
                    {index > 0 && " and "}
                    <Link
                      href={`/projects/${item.slug}/`}
                      className="font-semibold text-fg link-underline"
                    >
                      {item.label}
                    </Link>
                  </span>
                ))}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
