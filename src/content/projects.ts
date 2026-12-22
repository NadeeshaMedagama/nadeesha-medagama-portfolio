import type { Architecture, ArchiveEntry, Project } from "@/types/content";

/**
 * Every project below is public on GitHub, except AdaptUI (private research,
 * described at a high level only, as agreed). The PineGen AI work at Ranga
 * Technologies appears only in the Experience section, at Nadeesha's request.
 *
 * Sources per project are noted inline. Lessons appear only where Nadeesha
 * wrote them in a published article; none are invented for other projects.
 */

const GH = "https://github.com/NadeeshaMedagama";
const MEDIUM = "https://medium.com/@nadeeshamedagama";

// Based on the public DevChoreo architecture diagram. Shared by the project
// card and the case study, so the two never disagree.
const DEVCHOREO_ARCHITECTURE: Architecture = {
  caption: "DevChoreo system architecture, based on the public architecture diagram.",
  layers: [
    { label: "Client", nodes: [{ name: "Web browser", detail: "HTTPS" }] },
    {
      label: "Frontend",
      nodes: [
        { name: "Chat interface", detail: "React 18, Vite, Tailwind CSS" },
        { name: "Message renderer", detail: "Server-Sent Events, Mermaid diagrams" },
      ],
    },
    {
      label: "API gateway",
      nodes: [
        { name: "Query endpoints", detail: "/api/ask, /api/ask/stream, /api/ask_graph" },
        {
          name: "Ingestion endpoints",
          detail: "/api/ingest/github, /api/ingest/org, /api/webhook/github",
        },
        { name: "Operations", detail: "/api/health, /metrics" },
      ],
    },
    {
      label: "Core services",
      nodes: [
        { name: "AI and RAG pipeline" },
        { name: "Data processing" },
        { name: "Quality and validation" },
      ],
    },
    {
      label: "External services",
      nodes: [
        { name: "Azure OpenAI" },
        { name: "Milvus Cloud" },
        { name: "GitHub API" },
        { name: "Google Vision", detail: "Text in images" },
      ],
    },
    {
      label: "Observability",
      nodes: [{ name: "Prometheus" }, { name: "Grafana" }, { name: "Alertmanager" }],
    },
  ],
};

export const projects: Project[] = [
  // Source: public README of choreo_developer_assistant and the public
  // architecture diagram (dev-choreo-architecture.netlify.app); CV.
  {
    slug: "devchoreo",
    title: "DevChoreo",
    subtitle: "An AI assistant for developers on WSO2 Choreo",
    category: "Industry",
    context: "WSO2 internship",
    period: "2025 – 2026",
    summary:
      "A retrieval-augmented assistant that answers developer questions about WSO2 Choreo from the platform's documentation, with streamed answers, cited sources and generated diagrams.",
    role: "Implemented the RAG solution, backend and chat interface",
    team: "Built with the Choreo Business Unit team at WSO2",
    status: "Completed during the internship",
    stack: [
      "Python",
      "FastAPI",
      "LangChain",
      "LangGraph",
      "Azure OpenAI",
      "Milvus",
      "React",
      "Vite",
      "Tailwind CSS",
      "Mermaid",
      "Prometheus",
      "Grafana",
      "Docker",
    ],
    links: [
      { kind: "repo", label: "View the code", href: `${GH}/choreo_developer_assistant` },
      {
        kind: "diagram",
        label: "Explore the architecture",
        href: "https://dev-choreo-architecture.netlify.app/",
      },
    ],
    // The interactive diagram itself is linked above. Its screenshot is not
    // legible at card size, so the card shows the same layers natively.
    visual: { type: "diagram", architecture: DEVCHOREO_ARCHITECTURE },
    featured: true,
    caseStudy: {
      overview: [
        "DevChoreo is an AI assistant for developers who use WSO2 Choreo, an internal developer platform. It ingests Choreo documentation from GitHub into a Milvus vector database and answers questions with Azure OpenAI, showing the documents each answer came from.",
        "I built it during my internship with the Choreo Business Unit, as a retrieval-augmented generation (RAG) solution for developer support.",
      ],
      problem: [
        "Answers to Choreo questions are spread across documentation repositories. A general-purpose chatbot cannot be trusted to answer from Choreo's own material, and it can easily confuse Choreo with OpenChoreo, a separate open-source project with a similar name.",
      ],
      objectives: [
        "Answer only from Choreo documentation, and show the sources behind every answer.",
        "Keep the knowledge base current as the documentation changes, without re-processing everything.",
        "Run reliably on the Choreo platform itself, with fast start-up and health checks.",
        "Make the service observable from the first deployment.",
      ],
      contribution: {
        individual: [
          "Implemented the ingestion pipeline from GitHub into Milvus, including change detection and a GitHub push webhook.",
          "Built the FastAPI backend with standard, streaming and LangGraph-based query endpoints.",
          "Built the React chat interface: multiple conversations, source citations, streamed answers and Mermaid diagrams with zoom and full-screen view.",
          "Added Prometheus metrics, a Grafana dashboard, alert rules and structured JSON logging.",
        ],
        team: [
          "The Choreo Business Unit team defined the support use case and worked with me on the assistant.",
        ],
      },
      architecture: DEVCHOREO_ARCHITECTURE,
      decisions: [
        {
          title: "Stream answers as they are generated",
          body: "Answers arrive over Server-Sent Events, so the first words appear before the full answer is ready. If streaming fails, the interface falls back to the standard endpoint.",
        },
        {
          title: "Summarise long conversations instead of cutting them off",
          body: "The last six messages stay word for word. Older ones are summarised by the model, with topics and key questions kept as metadata. When the model is unavailable, a simpler summary is used instead.",
        },
        {
          title: "Use the conversation to improve retrieval",
          body: "The vector search query is enriched with recent history and the conversation summary, and results are filtered by relevance score before they reach the prompt.",
        },
        {
          title: "Filter out OpenChoreo at every stage",
          body: "Content about OpenChoreo is removed during retrieval, when the context is built, and again before sources are shown, so answers stay about the Choreo platform.",
        },
        {
          title: "Check every link before showing it",
          body: "URLs in answers and sources are validated concurrently, with cached results, and broken links are removed before the user sees them.",
        },
        {
          title: "Start fast on the platform",
          body: "Services initialise on first request and the health check responds immediately, so the platform's probes and gateway do not time out while the assistant starts.",
        },
      ],
      challenges: [
        {
          problem: "Rendering or zooming a large diagram made the chat layout shake.",
          fix: "CSS containment and isolation keep diagram rendering from forcing a layout of the whole conversation.",
        },
        {
          problem: "Model-generated Mermaid code sometimes had syntax errors.",
          fix: "Automatic syntax fixes run before rendering, with a graceful fallback when a diagram still cannot be drawn.",
        },
        {
          problem: "Generated answers could include links that no longer work.",
          fix: "Concurrent URL validation with caching removes broken links from answers and sources.",
        },
      ],
      testing: [
        "Backend tests check service initialisation and GitHub connectivity.",
        "A deployment test script runs the service locally under Choreo's configuration before anything is pushed.",
      ],
      results: [
        "A working RAG assistant for Choreo developer support, packaged for deployment on the Choreo platform.",
        "More than 23 Prometheus metrics, an eight-panel Grafana dashboard and seven alert rules cover the infrastructure, the application, the model, the vector database and ingestion.",
      ],
    },
  },

  // Source: public README of MicroRepoSync (sole contributor).
  {
    slug: "reposync",
    title: "RepoSync",
    subtitle: "Keeping a RAG knowledge base in sync with a GitHub organisation",
    category: "AI & RAG",
    context: "Personal project",
    period: "Jan 2026",
    summary:
      "Six Spring Boot microservices that fetch READMEs and API definitions from a GitHub organisation, chunk and embed them, and upsert them into Milvus every day, with Prometheus and Grafana watching every service.",
    role: "Sole developer",
    team: "Individual project",
    status: "Complete",
    stack: [
      "Java 21",
      "Spring Boot",
      "Azure OpenAI",
      "Milvus",
      "Prometheus",
      "Grafana",
      "Docker",
      "Kubernetes",
      "GitHub Actions",
    ],
    links: [{ kind: "repo", label: "View the code", href: `${GH}/MicroRepoSync` }],
    visual: {
      type: "diagram",
      architecture: {
        caption: "RepoSync services and the systems they call.",
        layers: [
          {
            label: "Coordination",
            nodes: [{ name: "Orchestrator", detail: "Schedules, triggers, retries" }],
          },
          {
            label: "Services",
            nodes: [
              { name: "GitHub" },
              { name: "Document processor" },
              { name: "Embedding" },
              { name: "Milvus" },
              { name: "Monitoring" },
            ],
          },
          {
            label: "External",
            nodes: [
              { name: "GitHub API" },
              { name: "Azure OpenAI" },
              { name: "Zilliz Cloud" },
              { name: "Prometheus, Grafana" },
            ],
          },
        ],
      },
    },
    featured: true,
    caseStudy: {
      overview: [
        "A RAG assistant is only as good as its knowledge base. When the source repositories change, the stored embeddings go stale unless someone ingests the documents again.",
        "RepoSync automates that for a whole GitHub organisation. It fetches README files and API definitions, splits them into chunks, generates embeddings with Azure OpenAI and stores them in a Milvus vector database, on startup, every day, or on demand.",
      ],
      objectives: [
        "Sync an entire organisation without manual steps.",
        "Keep each concern in its own service, so parts can be scaled or replaced independently.",
        "Make failures visible quickly, with metrics, dashboards and alerts from day one.",
      ],
      contribution: {
        individual: [
          "Designed and built all six services, the monitoring stack, the Docker and Kubernetes configuration and the CI/CD workflows.",
        ],
      },
      architecture: {
        caption: "RepoSync services, their ports and the external systems they call.",
        layers: [
          {
            label: "Coordination",
            nodes: [
              {
                name: "Orchestrator service",
                detail: "Port 8086. Scheduled and on-demand sync, retries",
              },
            ],
          },
          {
            label: "Services",
            nodes: [
              {
                name: "GitHub service",
                detail: "Port 8081. Repositories, READMEs, API definitions",
              },
              { name: "Document processor", detail: "Port 8082. Recursive chunking with overlap" },
              {
                name: "Embedding service",
                detail: "Port 8083. Batched calls, rate-limit handling",
              },
              { name: "Milvus service", detail: "Port 8084. Collections and upserts" },
              { name: "Monitoring service", detail: "Port 8085. Health checks every 30 seconds" },
            ],
          },
          {
            label: "External systems",
            nodes: [
              { name: "GitHub API" },
              { name: "Azure OpenAI" },
              { name: "Milvus on Zilliz Cloud" },
              { name: "Prometheus and Grafana", detail: "Scraped every 15 seconds" },
            ],
          },
        ],
      },
      workflow: [
        {
          title: "Fetch",
          body: "The GitHub service retrieves the organisation's repositories, filtered by keyword.",
        },
        {
          title: "Extract",
          body: "README files and API definition files are pulled from each repository.",
        },
        {
          title: "Chunk",
          body: "Documents are split into 1,000-character chunks with a 200-character overlap, keeping metadata for each chunk.",
        },
        {
          title: "Embed",
          body: "The embedding service sends chunks to Azure OpenAI in batches, retrying on rate limits and failures.",
        },
        {
          title: "Store",
          body: "Vectors and metadata are upserted into a Milvus collection, which is created automatically if it does not exist.",
        },
      ],
      decisions: [
        {
          title: "One responsibility per service",
          body: "Each service owns one step and talks to the others through REST APIs, so an implementation can be replaced without changing its callers.",
        },
        {
          title: "Three ways to trigger a sync",
          body: "A sync runs automatically when the orchestrator starts, every day at 08:00 UTC through a scheduled job and a GitHub Actions workflow, or on demand through a REST endpoint.",
        },
        {
          title: "Monitoring as its own service",
          body: "A dedicated monitoring service checks every service's health every 30 seconds and exposes the results to Prometheus.",
        },
      ],
      testing: [
        "The CI/CD pipeline builds and tests every service on each push to main or develop, then builds and pushes Docker images and deploys to Kubernetes.",
        "A weekly workflow checks dependencies and security updates.",
      ],
      results: [
        "An eight-panel Grafana dashboard and eight alert rules, covering services going down, memory, CPU, error rate, garbage collection and thread count.",
        "The most-starred repository on my GitHub profile, with 35 stars as of December 2026.",
      ],
      related: [
        {
          kind: "repo",
          label: "RepoSync in Python, with commit-hash change detection",
          href: `${GH}/Repo_Sync`,
        },
        {
          kind: "repo",
          label: "RepoSync in Go, targeting Pinecone",
          href: `${GH}/go_repo_sync_micro`,
        },
      ],
    },
  },

  // Source: public merged pull requests #180, #222 and #228 in
  // TeamNova-SRI-KO-LMS/app, authored by Nadeesha.
  {
    slug: "sri-ko-lms",
    title: "SRI-KO LMS",
    subtitle: "A learning platform for a Korean-language institute",
    category: "Full-stack",
    context: "Team project",
    period: "2026",
    summary:
      "A MERN learning platform built by a team of four. My merged work added the test suites and CI pipeline, fixed the security defects they exposed, and rebuilt the support assistant.",
    role: "Testing, CI, security fixes and the support assistant",
    team: "Team of four (TeamNova)",
    status: "Live",
    stack: [
      "MongoDB",
      "Express",
      "React",
      "Node.js",
      "Jest",
      "Vitest",
      "Playwright",
      "GitHub Actions",
      "Vercel",
    ],
    links: [
      { kind: "live", label: "Open the live site", href: "https://app-t7u8.vercel.app/" },
      { kind: "repo", label: "View the code", href: "https://github.com/TeamNova-SRI-KO-LMS/app" },
    ],
    visual: {
      type: "screenshot",
      src: "/images/projects/sri-ko-lms",
      alt: "The SRI-KO LMS home page, as deployed on Vercel.",
      width: 1280,
      height: 800,
    },
    featured: true,
    caseStudy: {
      overview: [
        "SRI-KO LMS is the learning platform for an institute that teaches the Korean language. Students browse and enrol in courses, follow lessons and track their progress, and administrators manage courses, payments and attendance.",
        "It was built by a team of four. This page describes the parts I contributed through my merged pull requests.",
      ],
      problem: [
        "The application had no automated tests and no CI, and several endpoints could be abused. A student could mark their own payment as paid, and any self-registered instructor could publish a forged course.",
      ],
      contribution: {
        individual: [
          "Testing and CI: a Jest harness on in-memory MongoDB, integration tests for every route module, OWASP and access-control tests, Vitest unit tests for the frontend logic, Playwright journeys for desktop and phone, a load-test script and the CI pipeline.",
          "Security fixes for the defects those suites found, and for regressions caught when the develop branch was merged.",
          "Sprint 8 release work: attendance monitoring with filters and CSV export in the admin portal, and deployment of the backend and frontend as two Vercel projects.",
          "The support assistant: it now understands free-form questions and answers from live platform data.",
        ],
        team: [
          "The course, enrolment, lesson and progress-tracking features were built across the team.",
        ],
      },
      decisions: [
        {
          title: "Tests on in-memory MongoDB",
          body: "Backend suites run against an in-memory database, so they are fast, isolated and need no shared test server. An 80% coverage gate keeps the suites from shrinking.",
        },
        {
          title: "Keep the free assistant engine instead of Gemini",
          body: "The Gemini API was evaluated and not adopted. Its terms exclude services likely to be used by people under 18, and the Join Us form accepts applicants from 16. Free-tier prompts may also be used for training and read by reviewers. The reasons are documented in the README.",
        },
        {
          title: "Two Vercel projects",
          body: "The backend and frontend deploy as separate Vercel projects, with the API URL configured in one place on the frontend.",
        },
      ],
      challenges: [
        {
          problem: "A student could mark their own payment as complete and unlock a paid course.",
          fix: "Completing a payment is now an admin-only action.",
        },
        {
          problem:
            "Course create and update accepted any field, so a course could be forged or self-published.",
          fix: "Both endpoints accept whitelisted fields only.",
        },
        {
          problem: "Public registration accepted an admin role sent by the client.",
          fix: "Client-supplied roles are rejected at registration.",
        },
        {
          problem:
            "Stored secrets appeared in settings responses, and password reset revealed which emails were registered.",
          fix: "Secrets are masked in every settings response, and password reset gives the same answer for every email.",
        },
        {
          problem:
            "The assistant only recognised exact phrasings, so common questions got the fallback answer with outdated contact details.",
          fix: "Questions now match in any word order, with chat shorthand, plurals and small typos, and answers use the Contact page's details.",
        },
      ],
      testing: [
        "Backend: 26 suites and 531 tests pass behind an 80% coverage gate.",
        "Frontend: 8 test files and 60 tests pass.",
        "End to end: 29 Playwright tests pass across desktop and phone layouts.",
      ],
      results: ["The platform is live on Vercel, with automated tests and CI on every change."],
    },
  },

  // Source: public README and Nadeesha's Medium article of 24 March 2026.
  {
    slug: "go-task-orchestrator",
    title: "Go Task Orchestrator",
    subtitle: "Go microservices on Kubernetes, from service map to Ingress",
    category: "Cloud & DevOps",
    context: "Personal project",
    period: "Mar 2026",
    summary:
      "A task platform split into a Go API gateway, auth and task services and a Next.js frontend, packaged with multi-stage Docker builds and deployed to Kubernetes with Kustomize and NGINX Ingress.",
    role: "Sole developer",
    team: "Individual project",
    status: "Complete",
    stack: [
      "Go",
      "Next.js",
      "Docker",
      "Docker Buildx",
      "Kubernetes",
      "Kustomize",
      "NGINX Ingress",
      "GitHub Actions",
      "JWT",
    ],
    links: [
      { kind: "repo", label: "View the code", href: `${GH}/go_task_orchestrator` },
      {
        kind: "article",
        label: "Read the engineering breakdown",
        href: `${MEDIUM}/how-i-built-a-production-ready-microservices-system-using-go-and-kubernetes-a-complete-engineering-af0daba89cb3`,
      },
    ],
    visual: {
      type: "diagram",
      architecture: {
        caption: "Traffic flow through the cluster.",
        layers: [
          { label: "Edge", nodes: [{ name: "NGINX Ingress" }] },
          { label: "Entry", nodes: [{ name: "Frontend" }, { name: "API gateway" }] },
          { label: "Internal", nodes: [{ name: "Auth service" }, { name: "Task service" }] },
        ],
      },
    },
    caseStudy: {
      overview: [
        "Most DevOps tutorials stop at deploying a single container. Real systems have several services talking to each other, an authentication layer, a gateway routing traffic, and an orchestrator restarting whatever fails.",
        "Go Task Orchestrator closes that gap. It is a task management system built as Go microservices with a Next.js frontend, containerised with Docker and orchestrated on Kubernetes.",
      ],
      contribution: {
        individual: [
          "Designed and built the services, the container images, the Kubernetes manifests and the CI/CD pipeline.",
        ],
      },
      architecture: {
        caption:
          "Go Task Orchestrator in the cluster. The frontend never calls the internal services directly.",
        layers: [
          { label: "Client", nodes: [{ name: "Browser", detail: "go-task-orchestrator.local" }] },
          {
            label: "Edge",
            nodes: [{ name: "NGINX Ingress", detail: "/ to the frontend, /api to the gateway" }],
          },
          {
            label: "Entry",
            nodes: [
              { name: "Frontend", detail: "Next.js, port 3000" },
              { name: "API gateway", detail: "Go, port 8080. JWT validation and routing" },
            ],
          },
          {
            label: "Internal (ClusterIP)",
            nodes: [
              { name: "Auth service", detail: "Go, port 8081. Users, roles, tokens" },
              { name: "Task service", detail: "Go, port 8082. Task CRUD, filters, pagination" },
            ],
          },
          {
            label: "Configuration",
            nodes: [
              { name: "ConfigMaps", detail: "Non-sensitive settings" },
              { name: "Secrets", detail: "JWT keys and credentials, injected at runtime" },
            ],
          },
        ],
      },
      decisions: [
        {
          title: "The gateway is the only front door",
          body: "Internal services use ClusterIP, so they cannot be reached from outside the cluster. Every request goes through the API gateway, which validates the JWT and routes it.",
        },
        {
          title: "Multi-stage builds with static binaries",
          body: "Stage one compiles the service with CGO_ENABLED=0. Stage two copies only the binary into a minimal Alpine image, which keeps images under 20 MB and removes a whole class of dynamic-linking crashes.",
        },
        {
          title: "Secrets from the first commit",
          body: "JWT signing keys and credentials live in Kubernetes Secrets and are injected as environment variables. They never appear in a Docker image.",
        },
        {
          title: "One command to deploy",
          body: "kubectl apply -k k8s applies the namespace, Deployments, Services, ConfigMaps, Secrets and Ingress in the right order with Kustomize.",
        },
      ],
      challenges: [
        {
          problem:
            "Every pod went into CrashLoopBackOff seconds after deployment, with an exec format error in the logs.",
          fix: "The images had been built for ARM64 on an Apple Silicon Mac and the node expected AMD64. Building with Docker Buildx and an explicit --platform fixed it.",
        },
        {
          problem:
            "The frontend could not reach the backend because it called localhost:8080, which inside a pod means the pod itself.",
          fix: "The API base URL now uses the Kubernetes service name, http://api-gateway:8080.",
        },
        {
          problem: "The custom hostname did not resolve in the browser.",
          fix: "Enabling the Minikube Ingress add-on and mapping the Minikube IP in /etc/hosts.",
        },
      ],
      results: [
        "All four services run healthy. The frontend is reachable through the Ingress and the gateway routes backend calls correctly.",
        "Docker images are built for both AMD64 and ARM64.",
      ],
      lessons: [
        "Draw your architecture before writing code.",
        "Always set --platform explicitly. Never assume your machine matches the deployment environment.",
        "Services talk by name, not by IP.",
        "Secrets are not optional from day one.",
        "Read the logs fully before searching online.",
      ],
      lessonsSource: {
        title: "How I Built a Production-Ready Microservices System Using Go and Kubernetes",
        href: `${MEDIUM}/how-i-built-a-production-ready-microservices-system-using-go-and-kubernetes-a-complete-engineering-af0daba89cb3`,
      },
      next: [
        "Move from Minikube to a managed cluster such as EKS, GKE or AKS.",
        "Add cert-manager for automatic HTTPS.",
      ],
    },
  },

  // Source: public README and Nadeesha's Medium article of 18 March 2026.
  {
    slug: "adaptive-tasks-k8s",
    title: "Adaptive Tasks",
    subtitle: "A Spring Boot platform on Kubernetes, with nine GitHub Actions workflows",
    category: "Cloud & DevOps",
    context: "Personal project",
    period: "Mar 2026",
    summary:
      "A Spring Boot, Next.js and PostgreSQL task manager deployed on Kubernetes behind NGINX Ingress, with nine GitHub Actions workflows for testing, security scanning, dependency updates and releases.",
    role: "Sole developer",
    team: "Individual project",
    status: "Complete",
    stack: [
      "Java 21",
      "Spring Boot",
      "Spring Security",
      "PostgreSQL",
      "Next.js",
      "Kubernetes",
      "NGINX Ingress",
      "GitHub Actions",
      "CodeQL",
      "Dependabot",
    ],
    links: [
      { kind: "repo", label: "View the code", href: `${GH}/adaptive_tasks_k8s` },
      {
        kind: "article",
        label: "Read the deployment guide",
        href: `${MEDIUM}/orchestrating-a-full-stack-application-on-kubernetes-a-production-grade-deployment-guide-54c1318f8ac8`,
      },
    ],
    visual: {
      type: "code",
      filename: ".github/",
      code: [
        "├── dependabot.yml",
        "└── workflows/",
        "    ├── ci-cd.yml",
        "    ├── codeql.yml",
        "    ├── copilot-review.yml",
        "    ├── dependabot-auto-merge.yml",
        "    ├── dependency-updates.yml",
        "    ├── release.yml",
        "    ├── publish-packages.yml",
        "    └── publish-marketplace.yml",
      ].join("\n"),
    },
    caseStudy: {
      overview: [
        "Building a task app is simple. Running it reliably, so it handles many users, survives crashes and stays secure, is a different problem.",
        "Adaptive Tasks takes a full-stack task manager and runs it as a cloud-native application on Kubernetes, with the delivery pipeline automated end to end in GitHub Actions.",
      ],
      contribution: {
        individual: [
          "Built the application, the container images, the Kubernetes manifests and all nine workflows.",
        ],
      },
      architecture: {
        caption: "Adaptive Tasks on a local Kubernetes cluster.",
        layers: [
          {
            label: "Edge",
            nodes: [{ name: "NGINX Ingress", detail: "taskmanager.local. / and /api" }],
          },
          {
            label: "Application",
            nodes: [
              { name: "Frontend", detail: "Next.js 14, TypeScript, Tailwind CSS" },
              { name: "Backend API", detail: "Spring Boot 3.2, Java 21, JWT" },
            ],
          },
          { label: "Data", nodes: [{ name: "PostgreSQL", detail: "Persistent Volume Claim" }] },
          {
            label: "Configuration",
            nodes: [{ name: "Kubernetes Secrets", detail: "Database password, JWT secret" }],
          },
        ],
      },
      decisions: [
        {
          title: "Role-based access in the API",
          body: "Passwords are hashed with BCrypt and requests carry a JWT. Admins see every task, and users manage only their own.",
        },
        {
          title: "Consistent errors",
          body: "Validation runs on both the frontend and the backend, and a global exception handler returns JSON errors with the correct HTTP status codes.",
        },
        {
          title: "Automate the boring parts of maintenance",
          body: "Dependabot opens weekly updates, minor and patch updates merge automatically, and scheduled audits run the OWASP dependency check on the backend and npm audit on the frontend.",
        },
      ],
      challenges: [
        {
          problem: "Backend pods went into CrashLoopBackOff.",
          fix: "The database secrets were missing at startup. Creating them before the Deployment fixed it.",
        },
        {
          problem: "The Ingress returned 404 for API routes.",
          fix: "Corrected the path prefix rules in the NGINX controller configuration.",
        },
        {
          problem: "Health probes kept failing.",
          fix: "Aligned the Spring Boot Actuator endpoint with the Kubernetes liveness probe.",
        },
        {
          problem: "Authenticated calls returned 401.",
          fix: "Fixed how the JWT is passed from the frontend to the backend.",
        },
        {
          problem: "PostgreSQL failed to start reliably.",
          fix: "Provisioned Persistent Volume Claims for durable database storage.",
        },
      ],
      testing: [
        "Verified end to end in the browser, with Postman and with curl.",
        "CodeQL scans the Java backend and the TypeScript frontend on every push and pull request, and on a weekly schedule.",
      ],
      results: [
        "A fully containerised platform on a local Kubernetes cluster, reachable through a single Ingress entry point, with every API secured by JWT.",
      ],
    },
  },

  // Source: public README and releases of branch_aware_ci.
  {
    slug: "branch-aware-ci",
    title: "Branch-Aware CI",
    subtitle: "A GitHub Action that decides where a branch should deploy",
    category: "Cloud & DevOps",
    context: "Personal project",
    period: "Feb 2026",
    summary:
      "A Go command-line tool and GitHub Action that detects the branch, maps it to an environment and decides whether the workflow should deploy, so pipelines stop hard-coding branch names.",
    role: "Sole developer",
    team: "Individual project",
    status: "Released (v0.0.3)",
    stack: ["Go", "GitHub Actions", "YAML"],
    links: [{ kind: "repo", label: "View the code", href: `${GH}/branch_aware_ci` }],
    visual: {
      type: "code",
      filename: ".github/workflows/deploy.yml",
      code: [
        "- name: Detect branch and environment",
        "  id: branch",
        "  uses: NadeeshaMedagama/branch_aware_ci@v1",
        "",
        "- name: Deploy",
        "  if: steps.branch.outputs.should_deploy == 'true'",
        '  run: echo "Deploying to ${{ steps.branch.outputs.environment }}"',
      ].join("\n"),
    },
    caseStudy: {
      overview: [
        "Teams often maintain separate workflow files per environment, or forget to update branch names when their branching model changes. Branch-Aware CI moves that decision into one tool.",
        "It detects the current Git branch, maps it to an environment, and outputs a structured decision that later workflow steps can use. By default, main deploys to production, staging deploys to staging, and feature branches only run tests.",
      ],
      contribution: {
        individual: ["Designed and built the tool, the action and the release workflow."],
      },
      architecture: {
        caption: "How a decision is made, one package per stage.",
        layers: [
          {
            label: "1. Detect",
            nodes: [
              {
                name: "Branch detection",
                detail: "pkg/git. Branch type, ticket numbers, protected branches",
              },
            ],
          },
          {
            label: "2. Configure",
            nodes: [
              { name: "Configuration loading", detail: "pkg/config. Defaults or .branchci.yml" },
            ],
          },
          {
            label: "3. Decide",
            nodes: [
              { name: "Policy evaluation", detail: "pkg/policy. Priority-based pattern matching" },
            ],
          },
          {
            label: "4. Output",
            nodes: [
              {
                name: "Decision formatting",
                detail: "pkg/output. Action outputs, JSON, YAML, environment variables",
              },
            ],
          },
        ],
      },
      decisions: [
        {
          title: "Useful with no configuration",
          body: "Common mappings for main, staging, release, hotfix and feature branches work out of the box. A .branchci.yml file overrides them when a team needs something different.",
        },
        {
          title: "A CLI as well as an action",
          body: "The same Go binary runs locally, so a decision can be checked before a workflow ever runs.",
        },
      ],
    },
  },

  // Source: public README and repository tree of feedpulse_cloud_native_platform.
  {
    slug: "feedpulse",
    title: "FeedPulse",
    category: "AI & RAG",
    context: "Personal project",
    period: "Apr 2026",
    summary:
      "An AI-assisted product feedback platform: Go microservices behind a gateway, Gemini for analysis and weekly trend summaries, MongoDB Atlas, and Kustomize overlays for Kubernetes.",
    role: "Sole developer",
    team: "Individual project",
    status: "Complete",
    stack: [
      "Go",
      "Gemini API",
      "MongoDB Atlas",
      "Next.js",
      "Docker Compose",
      "Kubernetes",
      "Kustomize",
      "GitHub Actions",
    ],
    links: [
      { kind: "repo", label: "View the code", href: `${GH}/feedpulse_cloud_native_platform` },
    ],
    visual: {
      type: "diagram",
      architecture: {
        caption: "FeedPulse services.",
        layers: [
          { label: "Entry", nodes: [{ name: "API gateway" }] },
          {
            label: "Services",
            nodes: [{ name: "Auth" }, { name: "Feedback" }, { name: "AI (Gemini)" }],
          },
          { label: "Data", nodes: [{ name: "MongoDB Atlas" }] },
        ],
      },
    },
  },

  // Source: CV (individual project, Apr – May 2025) and public README.
  {
    slug: "novalearn",
    title: "NovaLearn",
    category: "Full-stack",
    context: "Personal project",
    period: "Apr – May 2025",
    summary:
      "A MERN learning management system with course enrolment, JWT authentication, role-based dashboards for admins, instructors and students, and progress tracking.",
    role: "Sole developer",
    team: "Individual project",
    status: "Live",
    stack: ["MongoDB", "Express", "React", "Node.js", "JWT"],
    links: [
      {
        kind: "live",
        label: "Open the live site",
        href: "https://nova-learn-lms-nadeeshamedagama.netlify.app/",
      },
      { kind: "repo", label: "View the code", href: `${GH}/LMS_platform_with_MERN_stack` },
    ],
    visual: {
      type: "screenshot",
      src: "/images/projects/novalearn",
      alt: "The NovaLearn home page, as deployed on Netlify.",
      width: 1280,
      height: 800,
    },
  },

  // Source: public README of cinema_management_system.
  // The live demo (https://cinema-management-system-tan.vercel.app/) returned
  // Vercel's 404 NOT_FOUND on 22 December 2026, so it is not linked and has no
  // screenshot. After redeploying, add the live link back and run
  // `PW_CHANNEL=chrome node scripts/capture-project-screenshots.mjs cinema`.
  {
    slug: "cinema",
    title: "Cinema Management System",
    category: "Full-stack",
    context: "Personal project",
    period: "Feb 2026",
    summary:
      "Movie browsing, seat selection, food ordering and Stripe payments for customers, with movie, showtime and inventory management for administrators.",
    role: "Sole developer",
    team: "Individual project",
    status: "Code available",
    stack: ["Java 21", "Spring Boot", "Spring Security", "MongoDB", "React", "Stripe"],
    links: [{ kind: "repo", label: "View the code", href: `${GH}/cinema_management_system` }],
  },

  // Source: public README of ModGoviya_farmer_assistance_MERN_platform.
  {
    slug: "modgoviya",
    title: "ModGoviya",
    category: "Full-stack",
    context: "Personal project",
    period: "Jun – Aug 2025",
    summary:
      "A MERN platform for farmers in Sri Lanka: crop tracking, weather forecasts, a marketplace, a community forum and support for Sinhala, Tamil and English.",
    role: "Sole developer",
    team: "Individual project",
    status: "Live",
    stack: ["MongoDB", "Express", "React", "Node.js", "Tailwind CSS"],
    links: [
      {
        kind: "live",
        label: "Open the live site",
        href: "https://mod-goviya-farmer-assistance-mern-p.vercel.app/",
      },
      {
        kind: "repo",
        label: "View the code",
        href: `${GH}/ModGoviya_farmer_assistance_MERN_platform`,
      },
    ],
    visual: {
      type: "screenshot",
      src: "/images/projects/modgoviya",
      alt: "The ModGoviya home page, as deployed on Vercel.",
      width: 1280,
      height: 800,
    },
  },

  // Source: CV projects section and the LinkedIn posts linked from the
  // previous portfolio.
  {
    slug: "cloud-labs",
    title: "AWS and Kubernetes labs",
    category: "Cloud & DevOps",
    context: "Hands-on practice",
    period: "Apr – Jun 2025",
    summary:
      "Provisioned an AWS VPC, subnets, security groups and an EC2 instance with Terraform and deployed a Flask app to it. Installed Jenkins on EC2 with a CI/CD pipeline. Ran a scalable NGINX deployment on Minikube with ReplicaSets and Services.",
    role: "Individual",
    team: "Individual",
    status: "Documented on LinkedIn",
    stack: ["AWS EC2", "AWS VPC", "Terraform", "Jenkins", "Kubernetes", "Minikube", "Linux"],
    links: [
      {
        kind: "post",
        label: "Terraform and Flask on EC2",
        href: "https://www.linkedin.com/feed/update/urn:li:activity:7337880774865506304/",
      },
      {
        kind: "post",
        label: "Jenkins on EC2",
        href: "https://www.linkedin.com/posts/nadeesha-medagama-5aa827287_aws-ec2-jenkins-activity-7324357455994388480-SZuU",
      },
      {
        kind: "post",
        label: "Python server on EC2",
        href: "https://www.linkedin.com/posts/nadeesha-medagama-5aa827287_aws-ec2-python-activity-7325389815011573761-dZDz",
      },
    ],
  },

  // Private research. High-level only: no metrics, no participant data and no
  // link to the private repository (agreed with Nadeesha, 22 December 2026).
  {
    slug: "adaptui",
    title: "AdaptUI",
    subtitle:
      "A cognitive- and context-aware intelligent interface framework for personalised and adaptive human–computer interaction",
    category: "Research",
    context: "CogNet Lab",
    period: "2026 – Present",
    summary:
      "A research framework that explores how an interface can adapt to the person using it and the context they are working in. I work on the engineering that runs its pilot studies and on parts of the adaptive system.",
    role: "Engineering contributor",
    team: "CogNet Lab research team",
    status: "Ongoing research, not yet published",
    stack: [],
    links: [],
    caseStudy: {
      notice:
        "This research is ongoing and has not been published. This page describes my engineering contribution only. It does not report results, measurements or anything about study participants.",
      overview: [
        "Most software gives every user the same layout and the same help. AdaptUI is a research framework at CogNet Lab that explores interfaces which adapt to the person using them and to the context they are working in, for example by offering a hint at the right moment.",
        "My part is engineering: the infrastructure that runs the project's pilot studies, and parts of the adaptive system itself.",
      ],
      contribution: {
        individual: [
          "Pilot-study operations: automatic A/B group assignment, study ID storage, verified task completion and reliable session data collection.",
          "A task-agnostic adaptive hint system with hints written in plain language.",
          "Offline hint models, with a safe process for training a new model and promoting it into use.",
          "Database failover, so a study session keeps working if the primary database becomes unavailable.",
          "CI hardening, including the check that must pass on a clean run before a model is promoted.",
          "A purpose-built task-manager application used as the probe in a pilot study.",
        ],
        team: ["The research questions, study design and analysis belong to the research team."],
      },
    },
  },
];

/** Smaller or earlier work, listed in the archive table on the home page. */
export const archive: ArchiveEntry[] = [
  {
    year: 2026,
    title: "Cloud-Native Task Manager",
    description:
      "Six Spring Boot and Spring Cloud services with Eureka discovery, an API gateway and three PostgreSQL databases.",
    stack: ["Spring Cloud", "PostgreSQL", "Next.js", "Kustomize"],
    href: `${GH}/cloud_native_task_manager`,
  },
  {
    year: 2026,
    title: "Ceyntics Inventory",
    description:
      "Five Laravel microservices behind a gateway, with token auth, borrowing records and an audit service.",
    stack: ["Laravel", "Next.js", "PostgreSQL", "Docker"],
    href: `${GH}/ceyntics_inventory_stack`,
  },
  {
    year: 2026,
    title: "RepoSync in Go",
    description:
      "Seven Go microservices that sync GitHub repositories to Pinecone, processing only files that changed.",
    stack: ["Go", "Pinecone", "Azure OpenAI", "Docker"],
    href: `${GH}/go_repo_sync_micro`,
  },
  {
    year: 2026,
    title: "Go K8s Pipeline",
    description:
      "A Go service with multi-stage builds, CodeQL and Trivy scans, Dependabot and Kubernetes deployment.",
    stack: ["Go", "GitHub Actions", "Trivy", "Kubernetes"],
    href: `${GH}/go_k8s_pipeline`,
  },
  {
    year: 2026,
    title: "RepoGraph AI",
    description:
      "Turns images, diagrams, documents and code into a searchable knowledge base with cited answers.",
    stack: ["Python", "Azure OpenAI", "Google Vision"],
    href: `${GH}/RepoGraph_AI`,
  },
  {
    year: 2026,
    title: "Lanka Travel Guide",
    description: "A mobile web app for exploring Sri Lankan tourist attractions, with geolocation.",
    stack: ["JavaScript"],
    href: `${GH}/lanka_travel_guide`,
    live: "https://lanka-travel-guide.vercel.app",
  },
  {
    year: 2025,
    title: "RAG with Milvus and LangGraph",
    description:
      "Ingests GitHub Markdown and many other file types, embeds them with Azure OpenAI and stores them in Milvus Cloud.",
    stack: ["Python", "LangGraph", "Milvus"],
    href: `${GH}/rag-milvus-vision-pipeline`,
  },
  {
    year: 2025,
    title: "RepoSync in Python",
    description:
      "Keeps RAG knowledge bases current with commit-hash change detection, scheduled by GitHub Actions.",
    stack: ["Python", "Milvus", "GitHub Actions"],
    href: `${GH}/Repo_Sync`,
  },
  {
    year: 2025,
    title: "Habit Tracker",
    description:
      "A React Native app with local authentication, habit tracking and offline storage.",
    stack: ["React Native", "TypeScript"],
    href: `${GH}/HabitTracker_mobile_application_with_react-native`,
    live: "https://habit-tracker-mobile-app-demo-video.netlify.app/",
  },
  {
    year: 2024,
    title: "Fuel Quota Management System",
    description:
      "A group project: a quota system with real-time tracking, JWT authentication and role-based access.",
    stack: ["React", "Spring Boot", "MySQL"],
    href: `${GH}/fuel-quota-management-system`,
  },
  {
    year: 2024,
    title: "FloraVista",
    description: "A flower shop with product listings, a cart, checkout and order management.",
    stack: ["PHP", "MySQL"],
    href: `${GH}/kln_php_project_floraVista`,
  },
];

export function getProject(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

/** Projects with a case-study page, in the order they appear on the site. */
export const caseStudies = projects.filter((project) => project.caseStudy);
