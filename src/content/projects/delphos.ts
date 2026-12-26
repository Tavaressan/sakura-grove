import { SITE_URL } from "../../basePath";
import { fact, known, lead, type Project } from "./schema";

const CHECKED = "2026-12-10";

export const delphos: Project = {
  id: "delphos",
  slug: "delphos",
  name: "Delphos",
  oneLiner:
    "A platform that orchestrates AI agents over private documents with retrieval-augmented generation.",
  summary: {
    role: "Solo work during an internship",
    technologies: "Rust, Java, Python",
    status: "Deployed as a pilot",
  },
  primaryEvidence: "repo",
  context: known(
    lead(
      "RAG with AI agents",
      fact(
        "Delphos is a platform for semantic search over private documents (retrieval-augmented generation, RAG), combined with orchestration of AI agents.",
        "readme",
      ),
    ),
    lead(
      "An internship pilot",
      fact(
        "I built it during my software engineering internship at Alfabra Elevadores, where it was deployed as a pilot.",
        "resume",
      ),
    ),
    lead(
      "Upload, configure, chat",
      fact(
        "A user uploads documents, configures an agent with behaviour instructions and chats with it. Answers are meant to be grounded in the indexed documents, with traceability and an audit trail.",
        "rebuild-docs",
      ),
    ),
  ),
  objective: known(
    lead(
      "Answers that cite their sources",
      fact(
        "I wanted people to query a knowledge base through agents they configure, with answers that cite the documents they came from.",
        "rebuild-docs",
        "specs",
      ),
    ),
  ),
  role: known(
    lead(
      "Solo, under supervision",
      fact(
        "I developed the system on my own, under supervision.",
        "repo",
        "resume",
      ),
    ),
  ),
  architecture: known(
    lead(
      "Next.js and a Java core API",
      fact(
        "A Next.js frontend talks through a reverse proxy to a Java Spring Boot core API that handles JWT authentication, role-based access and metadata.",
        "readme",
      ),
    ),
    lead(
      "Queues, vectors and Rust services",
      fact(
        "PostgreSQL with pgvector stores data and embeddings, an S3-compatible store holds uploads and RabbitMQ carries jobs. Rust services handle ingestion, embeddings, retrieval and answers, and a Python worker runs the agents.",
        "readme",
        "repo",
      ),
    ),
    lead(
      "Vertex AI, with fallbacks",
      fact(
        "Embeddings and answers come from Google Vertex AI (Gemini), with a documented fallback through Google AI Studio to an optional local Ollama provider.",
        "readme",
        "repo",
      ),
    ),
  ),
  stack: known(
    { name: "Next.js, React and TypeScript", evidence: ["readme"] },
    { name: "Java and Spring Boot", evidence: ["readme"] },
    { name: "Rust", evidence: ["readme", "repo"] },
    { name: "Python", evidence: ["readme", "repo"] },
    { name: "PostgreSQL and pgvector", evidence: ["readme"] },
    { name: "RabbitMQ", evidence: ["readme"] },
    { name: "Docker Compose", evidence: ["readme"] },
    { name: "Google Vertex AI (Gemini)", evidence: ["readme"] },
    { name: "GitHub Actions", evidence: ["ci"] },
  ),
  decisions: known(
    lead(
      "Prompt-injection checks",
      fact(
        "I added protection against prompt injection: a local rule-based check and explicit delimiters that keep user and retrieved text apart from instructions, rejecting suspicious input before any model call.",
        "specs",
        "repo",
      ),
    ),
    lead(
      "A dead-letter path",
      fact(
        "Failed ingestion jobs go to a dead-letter path with an API to inspect them, so a bad document does not silently block the pipeline.",
        "specs",
      ),
    ),
    lead(
      "CI per module, OIDC deploys",
      fact(
        "CI builds and tests each module and builds a Docker image for every service. The deploy pipeline authenticates through short-lived OIDC credentials instead of stored keys.",
        "ci",
        "deploy-docs",
      ),
    ),
  ),
  implementation: known(
    lead(
      "A spec before each feature",
      fact(
        "I wrote each feature as a spec with requirements, a roadmap and a progress log before building it.",
        "specs",
      ),
    ),
    lead(
      "Code for both providers",
      fact(
        "The Rust retrieval and embedding services include provider code for Vertex AI and Ollama, matching the documented fallback.",
        "repo",
      ),
    ),
  ),
  results: known(
    lead(
      "Proved in about two months",
      fact(
        "My rebuild plan notes that the multi-language version proved the product in about two months.",
        "rebuild-docs",
      ),
    ),
  ),
  limitations: known(
    lead(
      "A rebuild in planning",
      fact(
        "A rebuild of Delphos in Python on Google ADK is planned; its repository holds documentation only and no application code.",
        "rebuild-repo",
      ),
    ),
  ),
  figures: [
    {
      src: "/projects/delphos/architecture.avif",
      width: 1600,
      height: 960,
      alt: "Diagram: a web app calls the core API, which stores uploads in object storage and sends jobs through RabbitMQ to Rust workers for ingestion and retrieval and a Python worker for agents. The Rust workers use PostgreSQL with pgvector, and the workers call Vertex AI, with Google AI Studio and Ollama as fallback.",
      caption: "A simplified view of the architecture.",
      evidence: ["readme"],
    },
  ],
  highlights: [
    {
      icon: "file-search",
      lead: "Answers that cite sources",
      text: "Agents answer from indexed private documents, meant to cite where each answer came from.",
      evidence: ["rebuild-docs", "specs"],
    },
    {
      icon: "shield-check",
      lead: "Prompt-injection checks",
      text: "A local rule-based check rejects suspicious input before any model call.",
      evidence: ["specs", "repo"],
    },
    {
      icon: "boxes",
      lead: "Rust, Java and Python",
      text: "Rust services ingest and retrieve, a Java API handles access, a Python worker runs the agents.",
      evidence: ["readme", "repo"],
    },
    {
      icon: "building-2",
      lead: "Piloted at Alfabra",
      text: "I built it during my internship at Alfabra Elevadores, where it was deployed as a pilot.",
      evidence: ["resume"],
    },
  ],
  // A marca do projeto, desenhada aqui (assets/brand/delphos.svg) e aprovada em 2026-12-26:
  // não vem de outra fonte, e por isso não cita evidência.
  logo: {
    src: "/projects/delphos/symbol.avif",
    width: 320,
    height: 472,
    alt: "The Delphos symbol: a Greek column whose flutes rise as vapor and curl into its capital.",
    evidence: [],
  },
  evidence: [
    {
      id: "resume",
      kind: "documentation",
      label: "Résumé (PDF)",
      url: `${SITE_URL}resume-portfolio-en.pdf`,
      checkedOn: "2026-12-22",
    },
    {
      id: "repo",
      kind: "private-repository",
      label: "Private repository",
      checkedOn: CHECKED,
    },
    {
      id: "readme",
      kind: "private-document",
      label: "README",
      checkedOn: CHECKED,
    },
    {
      id: "specs",
      kind: "private-document",
      label: "Feature specs, roadmaps and progress logs",
      checkedOn: CHECKED,
    },
    {
      id: "ci",
      kind: "private-repository",
      label: "CI and deploy workflow definitions",
      checkedOn: CHECKED,
    },
    {
      id: "deploy-docs",
      kind: "private-document",
      label: "Deployment notes",
      checkedOn: CHECKED,
    },
    {
      id: "rebuild-repo",
      kind: "private-repository",
      label: "Private repository",
      checkedOn: CHECKED,
    },
    {
      id: "rebuild-docs",
      kind: "private-document",
      label: "Rebuild plan: overview, domain and roadmap",
      checkedOn: CHECKED,
    },
  ],
};
