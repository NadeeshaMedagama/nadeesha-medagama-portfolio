import type { ProjectVisual as Visual } from "@/types/content";
import { ArchitectureDiagram } from "./ArchitectureDiagram";
import { CodeFigure } from "./CodeFigure";
import { MetricFigure } from "./MetricFigure";
import { Screenshot } from "./Screenshot";

/** Renders whichever kind of visual a project has: screenshot, diagram, code or metrics. */
export function ProjectVisual({
  visual,
  sizes,
  className,
}: {
  visual: Visual;
  sizes: string;
  className?: string;
}) {
  switch (visual.type) {
    case "screenshot":
      return <Screenshot {...visual} sizes={sizes} className={className} />;
    case "diagram":
      return (
        <ArchitectureDiagram architecture={visual.architecture} compact className={className} />
      );
    case "code":
      return <CodeFigure filename={visual.filename} code={visual.code} className={className} />;
    case "metric":
      return <MetricFigure items={visual.items} className={className} />;
  }
}
