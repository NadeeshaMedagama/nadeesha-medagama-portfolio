import type { Metadata } from "next";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Education } from "@/components/sections/Education";
import { Experience } from "@/components/sections/Experience";
import { Hero } from "@/components/sections/Hero";
import { Projects } from "@/components/sections/Projects";
import { Research } from "@/components/sections/Research";
import { Skills } from "@/components/sections/Skills";
import { Writing } from "@/components/sections/Writing";
import { ImmersiveWorld } from "@/components/immersive/ImmersiveWorld";
import { ScrollChoreography } from "@/components/immersive/ScrollChoreography";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { homeSeoPage } from "@/lib/seo/pages";
import { profilePageGraph } from "@/lib/seo/schema";

const seo = homeSeoPage();

export const metadata: Metadata = pageMetadata(seo);

export default function HomePage() {
  return (
    <>
      <JsonLd graph={profilePageGraph(seo)} />
      {/* The 3D world behind the page (immersive view only) and the page's scroll motion. */}
      <ImmersiveWorld />
      <ScrollChoreography />
      <Hero />
      <About />
      <Experience />
      <Projects />
      <Skills />
      <Research />
      <Education />
      <Writing />
      <Contact />
    </>
  );
}
