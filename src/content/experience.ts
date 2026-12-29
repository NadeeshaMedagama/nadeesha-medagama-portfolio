import type { Experience } from "@/types/content";

/**
 * In the order Nadeesha chose, not by date: WSO2 is 01, Ranga Technologies 02.
 *
 * Sources:
 * - Ranga Technologies: Nadeesha's answers (title, organisation, Nov – Dec
 *   2026, about one month, now ended) and the public Medium article on the
 *   structured-data work. Kept short on purpose, at Nadeesha's request: it
 *   appears only here, not in the hero, biography or projects.
 * - WSO2: CV (Sep 2025 – Feb 2026, ended 27 February 2026) and the public
 *   choreo_developer_assistant repository. Nothing internal is described.
 */
export const experience: Experience[] = [
  {
    id: "wso2",
    organisation: "WSO2 LLC",
    unit: "Choreo Business Unit",
    role: "Software Engineering Intern",
    period: "Sep 2025 – Feb 2026",
    start: "2025-09",
    end: "2026-02-27",
    duration: "6 months",
    summary:
      "I joined the Choreo engineering organisation, the team behind WSO2's internal developer platform, and worked with them on an internal AI assistant for developer support.",
    highlights: [
      "Implemented DevChoreo, a retrieval-augmented generation (RAG) assistant that answers questions about Choreo from its documentation and cites its sources.",
      "Built the ingestion pipeline from GitHub into a Milvus vector database, with change detection so only new or modified content is processed again.",
      "Built the FastAPI backend and the React chat interface, with streamed answers, conversation memory and generated Mermaid diagrams.",
      "Added production monitoring with Prometheus metrics, a Grafana dashboard and alert rules, and prepared the service for deployment on Choreo itself.",
    ],
    stack: [
      "Python",
      "FastAPI",
      "LangChain",
      "LangGraph",
      "Azure OpenAI",
      "Milvus",
      "React",
      "Prometheus",
      "Grafana",
    ],
    links: [{ kind: "case-study", label: "Read the DevChoreo case study", slug: "devchoreo" }],
  },
  {
    id: "ranga-technologies",
    organisation: "Ranga Technologies",
    unit: "PineGen AI",
    role: "Software Engineering Intern",
    period: "Nov – Dec 2026",
    start: "2026-11",
    end: "2026-12",
    summary:
      "I worked on the PineGen AI web platform, a Next.js application that turns plain-language trading ideas into Pine Script code for TradingView.",
    highlights: [
      "Rebuilt the site's JSON-LD structured data so every value comes from the data the page renders. schema.org validator errors went from 590 to 0 across the audited URLs.",
      "Wrote the specification and decision log before any code, and covered the work with automated tests.",
    ],
    stack: ["Next.js", "TypeScript", "JSON-LD", "schema.org"],
    links: [
      {
        kind: "article",
        label: "Read the article on Medium",
        href: "https://medium.com/@nadeeshamedagama/json-ld-structured-data-at-scale-590-flagged-urls-to-zero-deac83c4c3bb",
      },
    ],
  },
];
