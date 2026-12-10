import { fact, known, missing, type Project } from "./schema";

const SHA = "55cb972c2d9814bafa47d1231cde41b4e1a11454";
const BLOB = `https://github.com/Tavaressan/arara-carioca-react-native/blob/${SHA}`;

export const araraCarioca: Project = {
  id: "arara-carioca",
  slug: "arara-carioca",
  name: "Arara Carioca",
  oneLiner:
    "A Rio de Janeiro arcade game built with React Native, playable in the browser.",
  primaryEvidence: "repo",
  context: known(
    fact(
      "The README describes a mobile arcade game inspired by Flappy Bird, set in historic Rio de Janeiro, built with React Native and Expo.",
      "readme",
    ),
    fact(
      "It was written for the Mobile Development (React Native) course at Fatec.",
      "readme",
    ),
  ),
  objective: known(
    fact(
      "The player steers a macaw through pillars; reaching 50 points unlocks a victory screen. The background changes with the score and the soundtrack changes with the game state.",
      "readme",
    ),
  ),
  role: known(
    fact(
      "GitHub lists this account as the only contributor (24 contributions).",
      "contributors",
    ),
  ),
  architecture: known(
    fact(
      "Source is split into screens (welcome, instructions, game, credits), a navigation layer, small components (bird, obstacle, score) and hooks for the game loop, physics, high score and background music.",
      "tree",
    ),
    fact(
      "Physics is a pure function, independent of platform and frame rate, normalised by delta time.",
      "physics",
    ),
  ),
  stack: known(
    { name: "React Native", evidence: ["package"] },
    { name: "Expo", evidence: ["package"] },
    { name: "TypeScript", evidence: ["package"] },
    { name: "React Navigation", evidence: ["package"] },
    { name: "React Native Reanimated", evidence: ["package"] },
    { name: "React Native Web", evidence: ["package"] },
    { name: "Jest and Testing Library", evidence: ["package"] },
  ),
  decisions: known(
    fact(
      "Physics was extracted into its own module so it can be normalised by delta time and unit-tested in isolation (stated in the source comment).",
      "physics",
    ),
    fact(
      "The score thresholds that start each difficulty phase live in one constants file shared by the game logic and the UI so the two cannot drift apart (stated in the source comment).",
      "phases",
    ),
  ),
  implementation: known(
    fact(
      "The game loop supports easy, normal and hard difficulty, which change the obstacle gap size per phase.",
      "game-loop",
    ),
    fact(
      "Tests exist for the physics step, the game-state machine, the high score, the background music hook, the game loop dimensions and the score component.",
      "tree",
    ),
    fact(
      "The package scripts export the web build and deploy it with EAS Hosting, and build an Android preview with EAS Build.",
      "package",
    ),
  ),
  results: known(
    fact(
      "The README links a web build, and that address answered HTTP 200 when checked on 2026-12-10.",
      "readme",
      "live",
    ),
    fact(
      "The README also links an Android preview build page. That page was not checked.",
      "readme",
    ),
  ),
  limitations: missing(
    "The repository documents no known limitations and no player metrics, so none are claimed.",
  ),
  evidence: [
    {
      id: "repo",
      kind: "repository",
      label: "Arara Carioca repository",
      url: "https://github.com/Tavaressan/arara-carioca-react-native",
    },
    {
      id: "readme",
      kind: "documentation",
      label: "README",
      url: `${BLOB}/README.md`,
    },
    {
      id: "live",
      kind: "live-demo",
      label: "Play in the browser",
      url: "https://arara-carioca.expo.app",
      checkedOn: "2026-12-10",
    },
    {
      id: "package",
      kind: "source-file",
      label: "package.json",
      url: `${BLOB}/package.json`,
    },
    {
      id: "physics",
      kind: "source-file",
      label: "src/hooks/physics.ts",
      url: `${BLOB}/src/hooks/physics.ts`,
    },
    {
      id: "phases",
      kind: "source-file",
      label: "src/constants/gamePhases.ts",
      url: `${BLOB}/src/constants/gamePhases.ts`,
    },
    {
      id: "game-loop",
      kind: "source-file",
      label: "src/hooks/useGameLoop.ts",
      url: `${BLOB}/src/hooks/useGameLoop.ts`,
    },
    {
      id: "tree",
      kind: "source-file",
      label: "src directory",
      url: `${BLOB.replace("/blob/", "/tree/")}/src`,
    },
    {
      id: "contributors",
      kind: "repository",
      label: "Contributor graph",
      url: "https://github.com/Tavaressan/arara-carioca-react-native/graphs/contributors",
      checkedOn: "2026-12-10",
    },
  ],
};
