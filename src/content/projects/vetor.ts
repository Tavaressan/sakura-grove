import { fact, known, missing, type Project } from "./schema";

const SHA = "2c85e8fcd4004ec687624d49317e80b04635646c";
const BLOB = `https://github.com/Tavaressan/Vetor/blob/${SHA}`;

export const vetor: Project = {
  id: "vetor",
  slug: "vetor",
  name: "Vetor",
  oneLiner:
    "A plugin that coordinates AI coding agents through isolated git worktrees.",
  summary: {
    role: "Main author",
    technologies: "TypeScript, Deno, GitHub CLI",
    status: "Open source, on npm",
  },
  primaryEvidence: "repo",
  context: known(
    fact(
      "Vetor is a skills plugin for coordinating AI coding agents through isolated git worktrees. It is native to Claude Code, with partial compatibility for Antigravity, Codex, OpenCode and Cursor.",
      "readme",
    ),
    fact(
      "I install it once and use it in any repository. It ships as a Claude Code plugin and as an npm installer.",
      "readme",
      "npm",
    ),
  ),
  objective: known(
    fact(
      "It covers the full development cycle: ideation, backlog, isolated worktree, autonomous fix, ship and guard.",
      "readme",
    ),
  ),
  role: known(
    fact(
      "I am its main author, with 400 contributions credited on GitHub.",
      "contributors",
    ),
  ),
  architecture: known(
    fact(
      "The coordinator skill dispatches one native `issue-worker` subagent per issue. Each one preloads the `fix` skill and works in a worktree prepared by `worktree-create`.",
      "wiki-architecture",
    ),
    fact(
      "A separate read-only `code-review` subagent runs after CI is green and comments on the pull request without ever blocking the merge.",
      "wiki-architecture",
    ),
    fact(
      "Per-project test commands live in a module-to-test map generated at install time.",
      "wiki-architecture",
    ),
  ),
  stack: known(
    { name: "TypeScript", evidence: ["repo"] },
    { name: "Deno", evidence: ["readme"] },
    { name: "GitHub CLI (gh)", evidence: ["readme"] },
    { name: "git worktree", evidence: ["readme"] },
    { name: "npm package", evidence: ["npm"] },
  ),
  decisions: known(
    fact(
      "I built my own orchestration instead of using claude-squad or vibe-kanban. Both are interactive supervision tools, while the coordinator dispatches autonomously and involves a human only when it is blocked.",
      "wiki-decisions",
    ),
    fact(
      "Agent progress lives in a status file on disk, not in memory, so a restart can resume from it.",
      "wiki-decisions",
    ),
    fact(
      "Hooks that fire inside subagents enforce the policy, because an instruction in a prompt can be ignored. They block pushes to protected branches and push or PR attempts from a worker that is not green.",
      "wiki-hooks",
    ),
  ),
  implementation: known(
    fact(
      "Each skill lives in its own folder under `skills/`, with shared references, a subagent definition and hook scripts alongside.",
      "repo",
      "wiki-architecture",
    ),
    fact(
      "It installs through Claude Code's marketplace or through the `@tavaressan/vetor` CLI, which targets several agent harnesses.",
      "readme",
    ),
  ),
  results: missing("Not documented."),
  limitations: known(
    fact(
      "Compatibility outside Claude Code is partial: hook coverage is reduced on Antigravity, and the Codex equivalent is documented as not validated in production.",
      "wiki-hooks",
    ),
    fact(
      "Two platform behaviours are documented as known limitations: a sandbox message that can block a worker's write to the status file, and a working directory that can leak between parallel workers.",
      "wiki-decisions",
    ),
  ),
  figures: [
    {
      src: "/projects/vetor/cli.avif",
      width: 838,
      height: 454,
      alt: "A terminal running the vetor command with the help option: the word VETOR in block letters and the install, update, status and uninstall commands.",
      caption: "The installer's command line.",
      evidence: ["repo"],
    },
    {
      src: "/projects/vetor/logo.avif",
      width: 922,
      height: 374,
      alt: "The Vetor logo: two parallel checkmark-shaped arrows in a blue to cyan gradient beside the word Vetor, on dark blue.",
      caption: "The Vetor logo.",
      evidence: ["repo"],
    },
  ],
  evidence: [
    {
      id: "repo",
      kind: "repository",
      label: "Vetor repository",
      url: "https://github.com/Tavaressan/Vetor",
    },
    {
      id: "readme",
      kind: "documentation",
      label: "README",
      url: `${BLOB}/README.md`,
    },
    {
      id: "wiki-architecture",
      kind: "documentation",
      label: "Wiki: Arquitetura",
      url: `${BLOB}/wiki/Arquitetura.md`,
    },
    {
      id: "wiki-decisions",
      kind: "documentation",
      label: "Wiki: Decisoes-de-Design",
      url: `${BLOB}/wiki/Decisoes-de-Design.md`,
    },
    {
      id: "wiki-hooks",
      kind: "documentation",
      label: "Wiki: Hooks",
      url: `${BLOB}/wiki/Hooks.md`,
    },
    {
      id: "contributors",
      kind: "repository",
      label: "Contributor graph",
      url: "https://github.com/Tavaressan/Vetor/graphs/contributors",
      checkedOn: "2026-12-10",
    },
    {
      id: "npm",
      kind: "package",
      label: "@tavaressan/vetor on npm",
      url: "https://www.npmjs.com/package/@tavaressan/vetor",
      checkedOn: "2026-12-10",
    },
  ],
};
