"use client";

import { useEffect, useState } from "react";
import type { WorldLayout } from "@/lib/immersive/layout";
import type { Quality } from "@/lib/immersive/quality";
import { Atmosphere } from "./Atmosphere";
import { CameraRig } from "./CameraRig";
import { Exhibition } from "./Exhibition";
import { ExperienceNodes } from "./ExperienceNodes";
import { LightPath } from "./LightPath";
import { Monogram } from "./Monogram";
import { PointerField } from "./PointerField";
import { Portal } from "./Portal";
import { ResearchLab } from "./ResearchLab";
import { Shards } from "./Shards";
import { SkillNetwork } from "./SkillNetwork";
import { Workspace } from "./Workspace";

/**
 * The whole world, scene by scene, in the order the camera meets them.
 *
 * Built in three steps a few frames apart, nearest first, so no single task
 * blocks the page for long while it starts: the opening (sky, path, logo and
 * workspace), then experience and projects, then the rest.
 */
export function World({ layout, quality }: { layout: WorldLayout; quality: Quality }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step >= 2) return;
    let timer = 0;
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => setStep((value) => value + 1), 60);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [step]);

  return (
    <>
      <CameraRig layout={layout} />
      <PointerField />
      <Atmosphere layout={layout} quality={quality} />
      <LightPath layout={layout} />
      <Shards layout={layout} count={quality.shards} />
      <Monogram layout={layout} />
      <Workspace layout={layout} details={quality.details} />
      {step >= 1 && (
        <>
          <ExperienceNodes layout={layout} />
          <Exhibition layout={layout} />
        </>
      )}
      {step >= 2 && (
        <>
          <SkillNetwork layout={layout} details={quality.details} />
          <ResearchLab layout={layout} />
          <Portal layout={layout} />
        </>
      )}
    </>
  );
}
