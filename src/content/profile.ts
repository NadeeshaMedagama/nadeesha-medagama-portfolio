import type { Profile } from "@/types/content";

/**
 * Sources: CV (docs/, March 2026), GitHub profile, Medium articles, and
 * Nadeesha's answers on 22 and 23 December 2026.
 */

const ARTICLE_JSON_LD =
  "https://medium.com/@nadeeshamedagama/json-ld-structured-data-at-scale-590-flagged-urls-to-zero-deac83c4c3bb";
const ARTICLE_GO_K8S =
  "https://medium.com/@nadeeshamedagama/how-i-built-a-production-ready-microservices-system-using-go-and-kubernetes-a-complete-engineering-af0daba89cb3";

export const profile: Profile = {
  name: "Nadeesha Medagama",
  // Nadeesha's handle (confirmed 23 December 2026), the name in nadeesham.dev.
  handle: "nadeesham",
  initials: "NM",
  role: "Software Engineering Undergraduate",
  university: "University of Kelaniya",
  location: "Sri Lanka",
  email: "nadeeshamedagama123@gmail.com",
  intro:
    "I build full-stack applications, automate how they are tested and delivered, and run them on cloud-native infrastructure. My recent work brings these together with applied AI.",
  social: {
    github: "https://github.com/NadeeshaMedagama",
    linkedin: "https://www.linkedin.com/in/nadeesha-medagama-5aa827287/",
    medium: "https://medium.com/@nadeeshamedagama",
    // Added at Nadeesha's request on 23 December 2026: linked from the footer
    // only, and listed in the JSON-LD sameAs.
    instagram: "https://www.instagram.com/nadeesha_medagama/",
    facebook: "https://www.facebook.com/nadeesha.medagama/",
  },
  // Nadeesha's own copy on Google Drive, so it can be updated without a redeploy.
  cv: {
    href: "https://drive.google.com/file/d/1f3nLzimh_N_tuHoFph6xW_oaBbeawDE2/view?usp=sharing",
    label: "View CV",
  },
  disciplines: [
    "Full-stack development",
    "Cloud and DevOps",
    "CI/CD automation",
    "Applied AI and RAG",
  ],
  bio: [
    "I am a Software Engineering undergraduate at the University of Kelaniya. I spent six months at WSO2 with the Choreo engineering team, where I built an AI assistant that answers developer questions from the platform's own documentation.",
    "I started with web development: HTML, CSS, JavaScript, PHP and then the MERN stack. Over time I became more interested in how software is built, shipped and kept running. That led me to containers and Kubernetes, CI/CD pipelines, infrastructure as code on AWS, and monitoring with Prometheus and Grafana.",
    "Much of my recent work is where those interests meet AI: retrieval-augmented generation systems, and the services that keep their knowledge bases up to date. I also contribute to AdaptUI, a research project at CogNet Lab on interfaces that adapt to the person using them, and I write about what I learn on Medium.",
  ],
  glance: [
    {
      term: "Studying",
      detail: "BSc (Hons) in Software Engineering, University of Kelaniya",
      icon: "education",
    },
    { term: "Experience", detail: "Software Engineering Intern at WSO2", icon: "experience" },
    {
      term: "Research",
      detail: "AdaptUI at CogNet Lab",
      href: "/projects/adaptui/",
      icon: "research",
    },
    { term: "Based in", detail: "Sri Lanka", icon: "location" },
  ],
  principles: [
    {
      text: "Draw the architecture first",
      detail:
        "A ten-minute service map saves hours of debugging. I want to know which service talks to which, on what port, and where the Ingress sits before I touch a Dockerfile.",
      source: { title: "Go and Kubernetes engineering breakdown", href: ARTICLE_GO_K8S },
    },
    {
      text: "Give every value one source",
      detail:
        "Prices, dates and names come from the data the page already shows. Nothing that matters is typed by hand.",
      source: { title: "JSON-LD structured data at scale", href: ARTICLE_JSON_LD },
    },
    {
      text: "Fail quietly",
      detail: "Drop the bad value, log it and keep the page working for the person using it.",
      source: { title: "JSON-LD structured data at scale", href: ARTICLE_JSON_LD },
    },
    {
      text: "Read the logs before searching",
      detail:
        "kubectl logs and kubectl describe usually name the exact error. Most CrashLoopBackOff problems are explained in the last five lines.",
      source: { title: "Go and Kubernetes engineering breakdown", href: ARTICLE_GO_K8S },
    },
  ],
};
