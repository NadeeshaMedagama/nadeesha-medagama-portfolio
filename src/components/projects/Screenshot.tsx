/* eslint-disable @next/next/no-img-element -- static export: images are pre-sized WebP files, so a plain <img> with srcset is the optimised path. */
import { cn } from "@/lib/cn";

interface ScreenshotProps {
  /** Path without the width suffix, e.g. /images/projects/cinema */
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  priority?: boolean;
  className?: string;
}

/** A real screenshot of a deployed project, served at 640 or 1280 pixels wide. */
export function Screenshot({
  src,
  alt,
  width,
  height,
  sizes,
  priority = false,
  className,
}: ScreenshotProps) {
  return (
    <img
      src={`${src}-1280.webp`}
      srcSet={`${src}-640.webp 640w, ${src}-1280.webp 1280w`}
      sizes={sizes}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      {...(priority && { fetchPriority: "high" as const })}
      className={cn(
        "block h-auto w-full rounded-xl border border-rule bg-surface object-cover object-top",
        className,
      )}
    />
  );
}
