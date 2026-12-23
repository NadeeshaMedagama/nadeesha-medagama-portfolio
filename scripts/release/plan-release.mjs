/**
 * The Verify step of .github/workflows/release.yml: reads every tag from git,
 * plans the release with the rules in version.mjs, and writes version, tag,
 * prerelease and previous to GITHUB_OUTPUT (and a line to the run's summary).
 *
 * Reads EVENT, WANTED (the typed version), BUMP, DEFAULT_BRANCH and GitHub's
 * own GITHUB_SHA, GITHUB_REF and GITHUB_REF_NAME. Needs a checkout with every
 * tag and the default branch (fetch-depth: 0).
 *
 *   node scripts/release/plan-release.mjs
 */

import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { planRelease, ReleaseError } from "./version.mjs";

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

/** Every tag and the commit it marks (annotated tags are followed to their commit). */
function readTags() {
  const lines = git(
    "for-each-ref",
    "--format=%(refname:strip=2)%09%(objectname)%09%(*objectname)",
    "refs/tags",
  );
  return lines
    ? lines.split("\n").map((line) => {
        const [name, object, commit] = line.split("\t");
        return { name, commit: commit || object };
      })
    : [];
}

function isOnBranch(sha, branch) {
  try {
    git("merge-base", "--is-ancestor", sha, `origin/${branch}`);
    return true;
  } catch {
    return false;
  }
}

function main() {
  const env = process.env;
  const event = env.EVENT ?? env.GITHUB_EVENT_NAME ?? "";
  const defaultBranch = env.DEFAULT_BRANCH || "main";
  const sha = env.GITHUB_SHA || git("rev-parse", "HEAD");
  try {
    const plan = planRelease({
      event,
      wanted: env.WANTED ?? "",
      bump: env.BUMP || "patch",
      refName: env.GITHUB_REF_NAME ?? "",
      sha,
      defaultBranch,
      onDefaultBranch:
        event === "workflow_dispatch"
          ? env.GITHUB_REF === `refs/heads/${defaultBranch}`
          : isOnBranch(sha, defaultBranch),
      packageVersion: JSON.parse(readFileSync("package.json", "utf8")).version,
      tags: readTags(),
    });
    const lines = [
      `version=${plan.version}`,
      `tag=${plan.tag}`,
      `prerelease=${plan.prerelease}`,
      `previous=${plan.previous}`,
    ];
    if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, `${lines.join("\n")}\n`);
    const summary = [
      `## Releasing ${plan.tag}${plan.prerelease ? " (pre-release)" : ""}`,
      "",
      plan.previous ? `Latest release before it: ${plan.previous}.` : "The first release.",
      plan.note,
    ]
      .filter(Boolean)
      .join("\n");
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `${summary}\n`);
    console.log(lines.join("\n"));
    if (plan.note) console.log(plan.note);
  } catch (error) {
    if (!(error instanceof ReleaseError)) throw error;
    // Escaped as GitHub's workflow commands need, so typed text cannot start a command.
    const message = error.message.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
    console.log(`::error title=Release::${message}`);
    process.exitCode = 1;
  }
}

main();
