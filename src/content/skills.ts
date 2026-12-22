import type { SkillGroup } from "@/types/content";

/**
 * Levels (the legend on the page says the same):
 * - hands-on: used regularly in the projects and roles on this site.
 * - working:  on the CV and used occasionally, in smaller archive projects,
 *             coursework, labs or certification, not in the main work shown.
 *
 * No percentages. Add a "currently exploring" level only with Nadeesha's input.
 */
export const skills: SkillGroup[] = [
  {
    name: "Languages",
    items: [
      { name: "Java", level: "hands-on" },
      { name: "Python", level: "hands-on" },
      { name: "TypeScript", level: "hands-on" },
      { name: "JavaScript", level: "hands-on" },
      { name: "Go", level: "hands-on" },
      { name: "Bash", level: "hands-on" },
      { name: "PHP", level: "working" },
    ],
    evidence: ["RepoSync", "DevChoreo", "Go Task Orchestrator"],
  },
  {
    name: "Frontend",
    items: [
      { name: "React", level: "hands-on" },
      { name: "Next.js", level: "hands-on" },
      { name: "Tailwind CSS", level: "hands-on" },
      { name: "Vite", level: "hands-on" },
      { name: "React Native", level: "hands-on" },
      { name: "HTML and CSS", level: "hands-on" },
    ],
    evidence: ["DevChoreo", "SRI-KO LMS", "Habit Tracker"],
  },
  {
    name: "Backend",
    items: [
      { name: "Spring Boot", level: "hands-on" },
      { name: "Spring Cloud", level: "hands-on" },
      { name: "Node.js and Express", level: "hands-on" },
      { name: "FastAPI", level: "hands-on" },
      { name: "REST and JWT auth", level: "hands-on" },
      { name: "Laravel", level: "working" },
    ],
    evidence: ["Adaptive Tasks", "NovaLearn", "DevChoreo"],
  },
  {
    name: "Data",
    items: [
      { name: "PostgreSQL", level: "hands-on" },
      { name: "MongoDB", level: "hands-on" },
      { name: "MySQL", level: "hands-on" },
      { name: "Milvus", level: "hands-on" },
      { name: "Pinecone", level: "hands-on" },
      { name: "SQLite", level: "working" },
      { name: "Supabase", level: "working" },
    ],
    evidence: ["Adaptive Tasks", "SRI-KO LMS", "RepoSync"],
  },
  {
    name: "AI and retrieval",
    items: [
      { name: "RAG pipelines", level: "hands-on" },
      { name: "Azure OpenAI", level: "hands-on" },
      { name: "LangChain", level: "hands-on" },
      { name: "LangGraph", level: "hands-on" },
      { name: "Embeddings and vector search", level: "hands-on" },
      { name: "Gemini API", level: "hands-on" },
      { name: "Google Vision API", level: "hands-on" },
    ],
    evidence: ["DevChoreo", "RepoSync", "FeedPulse"],
  },
  {
    name: "Containers and orchestration",
    items: [
      { name: "Docker", level: "hands-on" },
      { name: "Docker Compose", level: "hands-on" },
      { name: "Kubernetes", level: "hands-on" },
      { name: "Kustomize", level: "hands-on" },
      { name: "NGINX Ingress", level: "hands-on" },
      { name: "Minikube", level: "hands-on" },
      { name: "Argo CD", level: "working" },
    ],
    evidence: ["Go Task Orchestrator", "Adaptive Tasks", "FeedPulse"],
  },
  {
    name: "CI/CD and automation",
    items: [
      { name: "GitHub Actions", level: "hands-on" },
      { name: "Jenkins", level: "hands-on" },
      { name: "Dependabot", level: "hands-on" },
      { name: "Bash scripting", level: "hands-on" },
      { name: "Azure DevOps", level: "working" },
    ],
    evidence: ["Branch-Aware CI", "Adaptive Tasks", "AWS and Kubernetes labs"],
  },
  {
    name: "Cloud and infrastructure",
    items: [
      { name: "AWS EC2 and VPC", level: "hands-on" },
      { name: "Terraform", level: "hands-on" },
      { name: "Linux (Ubuntu)", level: "hands-on" },
      { name: "Vercel and Netlify", level: "hands-on" },
      { name: "Microsoft Azure", level: "working" },
      { name: "Google Cloud Run", level: "working" },
    ],
    evidence: ["AWS and Kubernetes labs", "SRI-KO LMS"],
  },
  {
    name: "Observability and quality",
    items: [
      { name: "Prometheus", level: "hands-on" },
      { name: "Grafana", level: "hands-on" },
      { name: "Alertmanager", level: "hands-on" },
      { name: "CodeQL", level: "hands-on" },
      { name: "Trivy", level: "hands-on" },
      { name: "Jest, Vitest, Playwright", level: "hands-on" },
      { name: "SonarQube", level: "working" },
      { name: "Power BI", level: "working" },
    ],
    evidence: ["RepoSync", "DevChoreo", "SRI-KO LMS"],
  },
  {
    name: "Tools",
    items: [
      { name: "Git and GitHub", level: "hands-on" },
      { name: "Postman", level: "hands-on" },
      { name: "Figma", level: "working" },
      { name: "Photoshop", level: "working" },
      { name: "Canva", level: "working" },
    ],
  },
];
