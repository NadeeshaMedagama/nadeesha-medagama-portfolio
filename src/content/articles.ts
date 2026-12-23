import type { Article } from "@/types/content";

/**
 * Source: Nadeesha's Medium RSS feed, read on 22 December 2026. Titles are as
 * published. Medium's feed returns the latest ten articles only.
 */
const M = "https://medium.com/@nadeeshamedagama";

export const articles: Article[] = [
  {
    title: "JSON-LD structured data at scale: 590 flagged URLs to zero",
    href: `${M}/json-ld-structured-data-at-scale-590-flagged-urls-to-zero-deac83c4c3bb`,
    date: "2026-12-12",
    topic: "Web platforms",
    summary: "How a specification-first rebuild made every schema label match its page.",
  },
  {
    title: "Secure Digest Functions — The Digital Fingerprint That Can Never Be Forged",
    href: `${M}/secure-digest-functions-the-digital-fingerprint-that-can-never-be-forged-c9a3b2c3cc2d`,
    date: "2026-07-01",
    topic: "Security",
    summary: "What cryptographic hash functions guarantee, explained through fingerprints.",
  },
  {
    title:
      "Public Key Algorithms in Cryptography — The Lock Anyone Can Close, But Only You Can Open",
    href: `${M}/public-key-algorithms-in-cryptography-the-lock-anyone-can-close-but-only-you-can-open-293d1b2937bb`,
    date: "2026-06-30",
    topic: "Security",
    summary: "Public-key cryptography through the picture of a glass mailbox.",
  },
  {
    title: "Secret Key Algorithms in Cryptography — The Lock That Only You Can Open",
    href: `${M}/secret-key-algorithms-in-cryptography-the-lock-that-only-you-can-open-d147b80902ef`,
    date: "2026-06-30",
    topic: "Security",
    summary:
      "How symmetric encryption works, starting from a secret language shared by two friends.",
  },
  {
    title: "Why Your Application Needs a Waiting Room — Understanding Message Queues with RabbitMQ",
    href: `${M}/why-your-application-needs-a-waiting-room-understanding-message-queues-with-rabbitmq-80aeb672e81b`,
    date: "2026-06-29",
    topic: "Distributed systems",
    summary: "Message queues and RabbitMQ, explained with a busy coffee shop.",
  },
  {
    title:
      "How Computers Talk to Each Other: External Data Representation and Marshalling Explained",
    href: `${M}/how-computers-talk-to-each-other-external-data-representation-and-marshalling-explained-2d39bf603148`,
    date: "2026-06-29",
    topic: "Distributed systems",
    summary: "A two-minute read on how data is packaged to cross machines.",
  },
  {
    title:
      "Modernizing the Backbone: A Comprehensive Guide to Legacy Information Systems — Migration, Methods, and the Road Ahead",
    href: `${M}/modernizing-the-backbone-a-comprehensive-guide-to-legacy-information-systems-migration-methods-ac8d74278bf2`,
    date: "2026-04-30",
    topic: "Software engineering",
    summary: "Why legacy systems persist, and the methods for migrating away from them.",
  },
  {
    title:
      "How I Built a Production-Ready Microservices System Using Go and Kubernetes; A Complete Engineering Breakdown",
    href: `${M}/how-i-built-a-production-ready-microservices-system-using-go-and-kubernetes-a-complete-engineering-af0daba89cb3`,
    date: "2026-03-24",
    topic: "Kubernetes",
    summary:
      "Architecture, multi-stage builds and the CrashLoopBackOff fixes behind Go Task Orchestrator.",
  },
  {
    title: "Redis Clustering: How the World’s Fastest Data Store Stays Reliable at Scale",
    href: `${M}/redis-clustering-how-the-worlds-fastest-data-store-stays-reliable-at-scale-10f026b0504e`,
    date: "2026-03-20",
    topic: "Distributed systems",
    summary: "Redis Cluster explained through a lemonade stand that outgrows one cashier.",
  },
  {
    title:
      "Orchestrating a Full-Stack Application on Kubernetes: A Production-Grade Deployment Guide",
    href: `${M}/orchestrating-a-full-stack-application-on-kubernetes-a-production-grade-deployment-guide-54c1318f8ac8`,
    date: "2026-03-18",
    topic: "Kubernetes",
    summary:
      "Deploying Adaptive Tasks with Ingress, Secrets and probes, and the five problems on the way.",
  },
];
