import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { expect, test } from "@playwright/test";
import {
  bumpVersion,
  compareVersions,
  format,
  parseVersion,
  planRelease,
  type ReleaseInput,
  type Tag,
} from "../scripts/release/version.mjs";

/**
 * How Release picks its version (scripts/release/version.mjs, run through plan-release.mjs by
 * .github/workflows/release.yml): any newer version, typed or bumped, from
 * main; package.json's version only for the very first release.
 */

test.skip(({ isMobile }) => isMobile, "No page involved: run once");

const HEAD = "a".repeat(40);
const OLD = "b".repeat(40);

function byHand(input: Partial<ReleaseInput> = {}): ReleaseInput {
  return {
    event: "workflow_dispatch",
    wanted: "",
    bump: "patch",
    refName: "main",
    sha: HEAD,
    defaultBranch: "main",
    onDefaultBranch: true,
    packageVersion: "1.0.0",
    tags: [],
    ...input,
  };
}

function pushed(tag: string, input: Partial<ReleaseInput> = {}): ReleaseInput {
  return byHand({
    event: "push",
    refName: tag,
    tags: [{ name: tag, commit: HEAD }],
    ...input,
  });
}

const released = (...names: string[]): Tag[] => names.map((name) => ({ name, commit: OLD }));

function v(text: string) {
  const version = parseVersion(text);
  if (!version) throw new Error(`not a version: ${text}`);
  return version;
}

test.describe("release version", () => {
  test("reads versions with or without a v, and refuses anything else", () => {
    for (const ok of ["1.0.1", "v1.0.1", " v2.10.0 ", "0.1.0", "1.2.0-beta.1", "v1.2.0-rc.0"]) {
      expect(parseVersion(ok), ok).not.toBeNull();
    }
    for (const bad of ["", "1", "v1", "1.0", "1.0.0.0", "01.0.0", "1.0.0-", "1.0.0+build", "x"]) {
      expect(parseVersion(bad), bad).toBeNull();
    }
    expect(format(v("v1.2.0-beta.1"))).toBe("1.2.0-beta.1");
  });

  test("orders versions as Semantic Versioning does", () => {
    const ordered = [
      "1.0.0-alpha",
      "1.0.0-alpha.1",
      "1.0.0-alpha.beta",
      "1.0.0-beta",
      "1.0.0-beta.2",
      "1.0.0-beta.11",
      "1.0.0-rc.1",
      "1.0.0",
      "1.0.1",
      "1.1.0",
      "1.10.0",
      "2.0.0",
    ];
    for (let i = 1; i < ordered.length; i++) {
      expect(compareVersions(v(ordered[i - 1]!), v(ordered[i]!)), ordered[i]).toBeLessThan(0);
      expect(compareVersions(v(ordered[i]!), v(ordered[i - 1]!)), ordered[i]).toBeGreaterThan(0);
    }
    expect(compareVersions(v("v1.2.3"), v("1.2.3"))).toBe(0);
  });

  test("bumps as npm version does", () => {
    const cases: [string, string, string][] = [
      ["1.0.0", "patch", "1.0.1"],
      ["1.0.0", "minor", "1.1.0"],
      ["1.0.0", "major", "2.0.0"],
      ["1.4.9", "minor", "1.5.0"],
      ["1.1.0-beta.1", "patch", "1.1.0"],
      ["1.1.0-beta.1", "minor", "1.1.0"],
      ["1.1.1-beta.1", "minor", "1.2.0"],
      ["2.0.0-rc.1", "major", "2.0.0"],
    ];
    for (const [from, kind, to] of cases) {
      expect(format(bumpVersion(v(from), kind)), `${from} ${kind}`).toBe(to);
    }
  });

  test("by hand: any typed version newer than the latest release", () => {
    const tags = released("v1.0.0", "v1");
    const cases: [string, string][] = [
      ["1.0.1", "v1.0.1"],
      ["v1.0.1", "v1.0.1"],
      ["1.1.0", "v1.1.0"],
      ["v2.0.0", "v2.0.0"],
      ["15.3.7", "v15.3.7"],
      ["1.0.1-beta.1", "v1.0.1-beta.1"],
    ];
    for (const [wanted, tag] of cases) {
      const plan = planRelease(byHand({ wanted, tags }));
      expect(plan.tag, wanted).toBe(tag);
      expect(plan.previous).toBe("v1.0.0");
      expect(plan.prerelease).toBe(tag.includes("-"));
    }
    // package.json's version does not matter.
    expect(planRelease(byHand({ wanted: "3.0.0", packageVersion: "1.0.0" })).tag).toBe("v3.0.0");
  });

  test("by hand with no version: bumps the latest release", () => {
    const tags = released("v1.0.0", "v1.2.3", "v1.10.0", "v1", "not-a-version");
    expect(planRelease(byHand({ tags, bump: "patch" })).tag).toBe("v1.10.1");
    expect(planRelease(byHand({ tags, bump: "minor" })).tag).toBe("v1.11.0");
    expect(planRelease(byHand({ tags, bump: "major" })).tag).toBe("v2.0.0");
    expect(planRelease(byHand({ tags: released("v1.0.0", "v1.1.0-beta.1") })).tag).toBe("v1.1.0");
    expect(() => planRelease(byHand({ tags, bump: "huge" }))).toThrow(/patch, minor or major/);
  });

  test("the very first release is package.json's version unless one is typed", () => {
    const plan = planRelease(byHand({ packageVersion: "1.0.0", bump: "minor" }));
    expect(plan).toMatchObject({ tag: "v1.0.0", previous: "" });
    expect(plan.note).toMatch(/first/);
    expect(planRelease(byHand({ wanted: "1.0.1" })).tag).toBe("v1.0.1");
    expect(() => planRelease(byHand({ packageVersion: "dev" }))).toThrow(/Type the version/);
  });

  test("refuses versions that are not newer, and says which would do", () => {
    const tags = released("v1.0.0", "v1.2.0");
    for (const wanted of ["1.2.0-beta.1", "1.1.0", "1.0.5", "v0.9.0"]) {
      expect(() => planRelease(byHand({ wanted, tags })), wanted).toThrow(
        /is not newer than the latest release v1\.2\.0\. Release a higher version, such as v1\.2\.1\./,
      );
    }
    expect(() => planRelease(byHand({ wanted: "1.2.0", tags }))).toThrow(
      /v1\.2\.0 already marks another commit \(bbbbbbb\)/,
    );
  });

  test("a re-run of the same release continues it", () => {
    const tags: Tag[] = [...released("v1.0.0"), { name: "v1.0.1", commit: HEAD }];
    // Typed again, or bumped again: the tag made by the first attempt is kept.
    expect(planRelease(byHand({ wanted: "1.0.1", tags }))).toMatchObject({
      tag: "v1.0.1",
      previous: "v1.0.0",
    });
    const again = planRelease(byHand({ tags, bump: "minor" }));
    expect(again).toMatchObject({ tag: "v1.0.1", previous: "v1.0.0" });
    expect(again.note).toMatch(/continues that release/);
  });

  test("by hand only from main, and nothing that is not a version", () => {
    expect(() => planRelease(byHand({ onDefaultBranch: false, refName: "develop" }))).toThrow(
      "Run Release from main (Use workflow from: main), not develop.",
    );
    for (const wanted of ["latest", "1.2", "v1.2.0.1", "1.0.0\n::set-output name=x::y"]) {
      expect(() => planRelease(byHand({ wanted })), wanted).toThrow(/is not a version/);
    }
  });

  test("a pushed tag: any newer version tag on main", () => {
    expect(
      planRelease(
        pushed("v1.0.1", { tags: [...released("v1.0.0"), { name: "v1.0.1", commit: HEAD }] }),
      ),
    ).toMatchObject({ tag: "v1.0.1", version: "1.0.1", previous: "v1.0.0", prerelease: false });
    expect(planRelease(pushed("v4.0.0-rc.1"))).toMatchObject({
      tag: "v4.0.0-rc.1",
      prerelease: true,
    });
    expect(() => planRelease(pushed("v1.2.3.4"))).toThrow(/is not a version tag/);
    expect(() => planRelease(pushed("1.2.3"))).toThrow(/is not a version tag/);
    expect(() => planRelease(pushed("v1.0.1", { onDefaultBranch: false }))).toThrow(
      /v1\.0\.1 is not on main/,
    );
    expect(() =>
      planRelease(
        pushed("v1.0.1", { tags: [...released("v2.0.0"), { name: "v1.0.1", commit: HEAD }] }),
      ),
    ).toThrow(/not newer than the latest release v2\.0\.0/);
  });

  test("the workflow's run: reads tags from git and writes the step outputs", () => {
    const script = resolve("scripts/release/plan-release.mjs");
    const dir = mkdtempSync(join(tmpdir(), "release-version-"));
    try {
      const run = (cmd: string, ...args: string[]) =>
        execFileSync(cmd, args, {
          cwd: dir,
          encoding: "utf8",
          env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null" },
        });
      const git = (...args: string[]) =>
        run("git", "-c", "user.name=Test", "-c", "user.email=test@example.com", ...args);
      git("init", "-q", "-b", "main");
      writeFileSync(join(dir, "package.json"), JSON.stringify({ version: "1.0.0" }));
      git("add", ".");
      git("commit", "-q", "-m", "one");
      git("tag", "-a", "v1.0.0", "-m", "annotated");
      git("commit", "-q", "--allow-empty", "-m", "two");
      const sha = git("rev-parse", "HEAD").trim();
      git("update-ref", "refs/remotes/origin/main", sha);

      const output = join(dir, "output.txt");
      const summary = join(dir, "summary.md");
      const start = (env: Record<string, string>) => {
        writeFileSync(output, "");
        writeFileSync(summary, "");
        try {
          return execFileSync(process.execPath, [script], {
            cwd: dir,
            encoding: "utf8",
            env: {
              ...process.env,
              GITHUB_OUTPUT: output,
              GITHUB_STEP_SUMMARY: summary,
              GITHUB_SHA: sha,
              GITHUB_REF: "refs/heads/main",
              GITHUB_REF_NAME: "main",
              DEFAULT_BRANCH: "main",
              ...env,
            },
          });
        } catch (error) {
          return String((error as { stdout?: string }).stdout ?? error);
        }
      };

      start({ EVENT: "workflow_dispatch", WANTED: "", BUMP: "minor" });
      expect(readFileSync(output, "utf8")).toBe(
        "version=1.1.0\ntag=v1.1.0\nprerelease=false\nprevious=v1.0.0\n",
      );
      expect(readFileSync(summary, "utf8")).toContain("## Releasing v1.1.0");

      expect(start({ EVENT: "workflow_dispatch", WANTED: "0.9.0" })).toContain(
        "::error title=Release::v0.9.0 is not newer than the latest release v1.0.0.",
      );
      expect(readFileSync(output, "utf8")).toBe("");

      // A tag pushed on main, and one on a commit that is not.
      git("tag", "v2.0.0");
      start({ EVENT: "push", GITHUB_REF: "refs/tags/v2.0.0", GITHUB_REF_NAME: "v2.0.0" });
      expect(readFileSync(output, "utf8")).toContain("tag=v2.0.0\n");
      git("checkout", "-q", "-b", "develop");
      git("commit", "-q", "--allow-empty", "-m", "three");
      git("tag", "v2.0.1");
      const elsewhere = git("rev-parse", "HEAD").trim();
      expect(
        start({
          EVENT: "push",
          GITHUB_SHA: elsewhere,
          GITHUB_REF: "refs/tags/v2.0.1",
          GITHUB_REF_NAME: "v2.0.1",
        }),
      ).toContain("::error title=Release::v2.0.1 is not on main.");
      // Typed text can only ever be one line of the error.
      expect(start({ EVENT: "workflow_dispatch", WANTED: "1.0.0\n::warning::x" })).toContain(
        "%0A::warning::x",
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
