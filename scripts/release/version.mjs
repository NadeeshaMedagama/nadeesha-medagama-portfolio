/**
 * Works out the version a Release run releases (.github/workflows/release.yml).
 *
 * The tag is the version: package.json's version is not checked or changed
 * (the site does not use it). The rules:
 *
 * - By hand, from main: type any version (1.2.0, v1.2.0, 1.2.0-beta.1), or
 *   leave it empty and pick patch, minor or major to bump the latest release
 *   tag (v1.0.0 to v1.0.1, v1.1.0 or v2.0.0). With no release yet, the first is
 *   package.json's version.
 * - With a pushed tag: the tag, which must be a version and on main.
 * - Either way the version must be newer than every other release tag, so
 *   Docker's latest, the action's major tag and GitHub's Latest release always
 *   point at the newest. A tag already on this very commit is a re-run of the
 *   same release, and continues it.
 *
 * The workflow runs plan-release.mjs, which reads the tags from git and calls
 * planRelease. These rules are tested in tests/release-version.spec.ts.
 */

/** Semantic Versioning 2.0.0 (without build metadata), with an optional leading v. */
const VERSION =
  /^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?$/;

export const BUMPS = ["patch", "minor", "major"];

/** A release could not be planned: the message says why and what to do. */
export class ReleaseError extends Error {}

/** The version's parts, or null if it is not a version such as 1.2.0 or v1.2.0-beta.1. */
export function parseVersion(text) {
  const match = VERSION.exec(String(text).trim());
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ? match[4].split(".") : [],
  };
}

/** The version without its v, such as 1.2.0-beta.1. */
export function format({ major, minor, patch, prerelease }) {
  return `${major}.${minor}.${patch}${prerelease.length ? `-${prerelease.join(".")}` : ""}`;
}

/** Below 0 if a comes before b, 0 if equal, above 0 if after (semver precedence). */
export function compareVersions(a, b) {
  for (const part of ["major", "minor", "patch"]) {
    if (a[part] !== b[part]) return a[part] - b[part];
  }
  // A pre-release comes before its release: 1.0.0-beta < 1.0.0.
  if (!a.prerelease.length || !b.prerelease.length) {
    return b.prerelease.length - a.prerelease.length;
  }
  const length = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < length; i++) {
    const x = a.prerelease[i];
    const y = b.prerelease[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    const xNumber = /^\d+$/.test(x);
    const yNumber = /^\d+$/.test(y);
    if (xNumber && yNumber) return Number(x) - Number(y);
    if (xNumber) return -1;
    if (yNumber) return 1;
    return x < y ? -1 : 1;
  }
  return 0;
}

/** The next version, as npm version patch, minor or major would make it. */
export function bumpVersion(from, kind) {
  const { major, minor, patch } = from;
  const pre = from.prerelease.length > 0;
  if (kind === "major") {
    return pre && minor === 0 && patch === 0
      ? { major, minor, patch, prerelease: [] }
      : { major: major + 1, minor: 0, patch: 0, prerelease: [] };
  }
  if (kind === "minor") {
    return pre && patch === 0
      ? { major, minor, patch, prerelease: [] }
      : { major, minor: minor + 1, patch: 0, prerelease: [] };
  }
  if (kind === "patch") {
    return pre
      ? { major, minor, patch, prerelease: [] }
      : { major, minor, patch: patch + 1, prerelease: [] };
  }
  throw new ReleaseError(`Pick patch, minor or major, not "${kind}".`);
}

/** The highest release tag, or null when there is none. Tags such as v1 (the action's major tag) are not releases. */
export function latestRelease(tags) {
  let latest = null;
  for (const tag of tags) {
    const version = parseVersion(tag.name);
    if (!version || !tag.name.startsWith("v")) continue;
    if (!latest || compareVersions(version, latest.version) > 0) latest = { ...tag, version };
  }
  return latest;
}

/**
 * Plans the release, or throws a ReleaseError.
 *
 * input: event ("workflow_dispatch" or "push"), wanted (the typed version, or
 * ""), bump (patch, minor or major), refName (the tag pushed), sha (the commit
 * being released), defaultBranch, onDefaultBranch (by hand: the run is on the
 * default branch; tag pushed: the commit is on it), packageVersion, and tags:
 * every tag as { name, commit }.
 */
export function planRelease(input) {
  const { event, wanted = "", bump = "patch", sha, defaultBranch, tags } = input;
  const short = (commit) => commit.slice(0, 7);
  let version;
  let note = "";

  if (event === "workflow_dispatch") {
    if (!input.onDefaultBranch) {
      throw new ReleaseError(
        `Run Release from ${defaultBranch} (Use workflow from: ${defaultBranch}), not ${input.refName}.`,
      );
    }
    if (wanted.trim()) {
      version = parseVersion(wanted);
      if (!version) {
        throw new ReleaseError(
          `"${wanted.trim()}" is not a version. Type one such as 1.2.0, v1.2.0 or 1.2.0-beta.1.`,
        );
      }
    } else {
      if (!BUMPS.includes(bump))
        throw new ReleaseError(`Pick patch, minor or major, not "${bump}".`);
      const latest = latestRelease(tags);
      if (!latest) {
        version = parseVersion(input.packageVersion);
        if (!version) {
          throw new ReleaseError(
            `There is no release yet and package.json's version "${input.packageVersion}" is not a version. Type the version to release.`,
          );
        }
        note = `No release yet, so the first is package.json's version.`;
      } else if (latest.commit === sha) {
        // Re-run of the release that tagged this commit: continue it.
        version = latest.version;
        note = `${latest.name} already marks this commit, so this run continues that release. Type a version to release it as another one.`;
      } else {
        version = bumpVersion(latest.version, bump);
        note = `Next ${bump} version after ${latest.name}.`;
      }
    }
  } else if (event === "push") {
    version = input.refName.startsWith("v") ? parseVersion(input.refName) : null;
    if (!version) {
      throw new ReleaseError(
        `Tag ${input.refName} is not a version tag. Use one such as v1.2.0 or v1.2.0-beta.1.`,
      );
    }
    if (!input.onDefaultBranch) {
      throw new ReleaseError(
        `${input.refName} is not on ${defaultBranch}. Release only commits on ${defaultBranch}: delete the tag and tag a commit on ${defaultBranch}.`,
      );
    }
  } else {
    throw new ReleaseError(`Release runs by hand or when a tag is pushed, not on ${event}.`);
  }

  const tag = `v${format(version)}`;
  const existing = tags.find((each) => each.name === tag);
  if (existing && existing.commit !== sha) {
    throw new ReleaseError(
      `${tag} already marks another commit (${short(existing.commit)}). Pick a new version.`,
    );
  }
  const previous = latestRelease(tags.filter((each) => each.name !== tag));
  if (previous && compareVersions(version, previous.version) <= 0) {
    const next = format(bumpVersion(previous.version, "patch"));
    throw new ReleaseError(
      `${tag} is not newer than the latest release ${previous.name}. Release a higher version, such as v${next}.`,
    );
  }
  return {
    version: format(version),
    tag,
    prerelease: version.prerelease.length > 0,
    previous: previous?.name ?? "",
    note,
  };
}
