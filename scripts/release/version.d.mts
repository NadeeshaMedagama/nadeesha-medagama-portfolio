/** Types for version.mjs, so the TypeScript tests can use it. */

export interface Version {
  major: number;
  minor: number;
  patch: number;
  prerelease: string[];
}

export interface Tag {
  name: string;
  commit: string;
}

export interface ReleaseInput {
  event: string;
  wanted?: string;
  bump?: string;
  refName: string;
  sha: string;
  defaultBranch: string;
  onDefaultBranch: boolean;
  packageVersion: string;
  tags: Tag[];
}

export interface ReleasePlan {
  version: string;
  tag: string;
  prerelease: boolean;
  previous: string;
  note: string;
}

export const BUMPS: string[];
export class ReleaseError extends Error {}
export function parseVersion(text: string): Version | null;
export function format(version: Version): string;
export function compareVersions(a: Version, b: Version): number;
export function bumpVersion(from: Version, kind: string): Version;
export function latestRelease(tags: Tag[]): (Tag & { version: Version }) | null;
export function planRelease(input: ReleaseInput): ReleasePlan;
