# M04.3 — Tools content for approval

Issue #78, blueprint milestone 3 (D5, D9, D13-D15). Source: `src/content/tools/index.ts`, drafted from the `stack` and the case studies of the five projects. The build fails on a tool with no project, an unknown project, an unknown domain, or a source section that a cited project does not render. A tool backed by two or more projects is main (D13), as a strict rule the owner approved. Names only, no logos (D14).

33 tools in 11 domains.

## List

| Domain | Tool | Role | Projects | Source section |
|---|---|---|---|---|
| Languages | TypeScript | main | Vetor, Delphos, Gisele Tavares Portfolio | stack |
| Languages | Kotlin | main | Caféy, UP Barber | architecture |
| Languages | Java | main | Delphos, UP Barber | architecture |
| Languages | Rust | supporting | Delphos | architecture |
| Languages | Python | supporting | Delphos | architecture |
| Languages | C++ | supporting | Caféy | architecture |
| Front end | Next.js | main | Delphos, Gisele Tavares Portfolio | architecture |
| Front end | React | main | Delphos, Gisele Tavares Portfolio | architecture |
| Front end | Tailwind CSS | supporting | Gisele Tavares Portfolio | architecture |
| Back end | Spring Boot | main | Caféy, Delphos, UP Barber | architecture |
| Data and messaging | PostgreSQL | main | Caféy, Delphos, UP Barber | architecture |
| Data and messaging | pgvector | supporting | Delphos | architecture |
| Data and messaging | Flyway | supporting | Caféy | stack |
| Data and messaging | RabbitMQ | supporting | Delphos | architecture |
| AI | Google Vertex AI (Gemini) | supporting | Delphos | architecture |
| AI | Ollama | supporting | Delphos | architecture |
| Cross-platform apps | Kotlin Multiplatform | main | Caféy, UP Barber | architecture |
| Cross-platform apps | Ktor | supporting | UP Barber | architecture |
| Embedded and hardware | ESP32 | supporting | Caféy | architecture |
| Embedded and hardware | ESP-IDF | supporting | Caféy | architecture |
| Embedded and hardware | FreeRTOS | supporting | Caféy | architecture |
| Embedded and hardware | MQTT | supporting | Caféy | architecture |
| Embedded and hardware | KiCad | supporting | Caféy | stack |
| Cloud and delivery | AWS IoT Core | supporting | Caféy | architecture |
| Cloud and delivery | Docker | main | Caféy, Delphos, UP Barber | stack |
| Cloud and delivery | GitHub Actions | main | Caféy, Delphos | stack |
| Cloud and delivery | Vercel | supporting | Gisele Tavares Portfolio | stack |
| Content | Sanity | supporting | Gisele Tavares Portfolio | architecture |
| Testing | JUnit | supporting | UP Barber | role |
| Testing | JaCoCo | supporting | UP Barber | role |
| Agent tooling | Deno | supporting | Vetor | stack |
| Agent tooling | GitHub CLI (gh) | supporting | Vetor | stack |
| Agent tooling | git worktree | supporting | Vetor | architecture |

## Hidden domains (D9)

No evidenced tool in the five projects, so no constellation: Design, Observability.

## Usage texts

### Languages

- **TypeScript** (source: stack): Gisele Tavares Portfolio is a Next.js 16 site in TypeScript with React 19, and the Delphos frontend pairs it with Next.js and React. The Vetor repository is TypeScript too.
- **Kotlin** (source: architecture): Caféy's backend is a Kotlin Spring Boot service, and its apps share one Kotlin Multiplatform codebase. UP Barber's manager dashboard is a Kotlin Multiplatform Compose app.
- **Java** (source: architecture): In Delphos the core API is Java with Spring Boot and handles JWT authentication, role-based access and metadata. UP Barber's REST API is Java with Spring Boot as well.
- **Rust** (source: architecture): Rust services handle ingestion, embeddings, retrieval and answers in Delphos.
- **Python** (source: architecture): A Python worker runs the agents in Delphos.
- **C++** (source: architecture): The firmware of the Caféy base is C++, running on an ESP32.

### Front end

- **Next.js** (source: architecture): Delphos has a Next.js frontend that talks through a reverse proxy to its core API. Gisele Tavares Portfolio is a Next.js 16 App Router site.
- **React** (source: architecture): Gisele Tavares Portfolio runs React 19 on the Next.js 16 App Router, and the Delphos frontend is a Next.js and React app that talks to the core API through a reverse proxy.
- **Tailwind CSS** (source: architecture): Gisele Tavares Portfolio uses Tailwind CSS 4 with React 19 and TypeScript.

### Back end

- **Spring Boot** (source: architecture): Caféy has a Kotlin Spring Boot backend that ingests the device's messages and serves the REST API. In Delphos a Java Spring Boot core API handles JWT authentication, role-based access and metadata. UP Barber has a Spring Boot REST API.

### Data and messaging

- **PostgreSQL** (source: architecture): Caféy's Kotlin Spring Boot backend ingests the device's messages into PostgreSQL. Delphos keeps its data and embeddings in PostgreSQL with pgvector, and UP Barber's API uses it as its relational database.
- **pgvector** (source: architecture): Delphos uses PostgreSQL with pgvector to store data and embeddings.
- **Flyway** (source: stack): Versions the PostgreSQL schema of Caféy's Kotlin Spring Boot backend.
- **RabbitMQ** (source: architecture): RabbitMQ carries the jobs in Delphos.

### AI

- **Google Vertex AI (Gemini)** (source: architecture): Embeddings and answers in Delphos come from Google Vertex AI (Gemini), with a documented fallback through Google AI Studio.
- **Ollama** (source: architecture): Delphos documents an optional local Ollama provider as the last fallback for embeddings and answers.

### Cross-platform apps

- **Kotlin Multiplatform** (source: architecture): The Caféy apps share one Kotlin Multiplatform codebase for Android, desktop and web. The UP Barber dashboard is a Kotlin Multiplatform Compose app compiled to WebAssembly.
- **Ktor** (source: architecture): The UP Barber dashboard reads services and barbers from the API with a typed Ktor client.

### Embedded and hardware

- **ESP32** (source: architecture): The Caféy device is an ESP32. It drives a solid-state relay and reads a button with an RGB light ring and a temperature and humidity sensor.
- **ESP-IDF** (source: architecture): The Caféy firmware is C++ on ESP-IDF.
- **FreeRTOS** (source: architecture): The Caféy firmware runs on FreeRTOS.
- **MQTT** (source: architecture): The Caféy device talks over MQTT with mutual TLS, publishing state, health and brew events and receiving commands and schedules.
- **KiCad** (source: stack): The Caféy electronic schematic was drawn in KiCad.

### Cloud and delivery

- **AWS IoT Core** (source: architecture): The Caféy device connects to AWS IoT Core, which carries the MQTT messages that the backend ingests.
- **Docker** (source: stack): Caféy's CI builds the firmware in an ESP-IDF container. Delphos builds a Docker image for every service and runs on Docker Compose, and UP Barber's API runs with Docker and PostgreSQL.
- **GitHub Actions** (source: stack): Caféy's CI builds the firmware, tests the backend and apps, lints, and deploys the backend and web app. In Delphos it builds and tests each module and deploys with short-lived OIDC credentials instead of stored keys.
- **Vercel** (source: stack): Hosts the public Gisele Tavares Portfolio site.

### Content

- **Sanity** (source: architecture): The content of Gisele Tavares Portfolio lives in Sanity and is read through next-sanity.

### Testing

- **JUnit** (source: role): The unit tests for the service layer of UP Barber's API are written with JUnit.
- **JaCoCo** (source: role): Measures the coverage of the unit tests for the service layer of UP Barber's API.

### Agent tooling

- **Deno** (source: stack): The runtime for Vetor's skills and inspection scripts.
- **GitHub CLI (gh)** (source: stack): Connects Vetor to GitHub issues and pull requests.
- **git worktree** (source: architecture): In Vetor each issue worker works in a worktree prepared by the worktree-create skill.

## Owner approval

Approved by the owner on 2026-12-15: the list, the texts and the domain names as they stand above. D13 stays a strict rule: a tool backed by two or more projects is main, and the build fails otherwise.

- 2026-12-15: the owner confirmed three texts that went beyond the literal case study: Vercel hosts the Gisele Tavares Portfolio site, Flyway versions Caféy's PostgreSQL schema, and the CI of Caféy and Delphos runs on GitHub Actions.
- 2026-12-15: the owner set the KiCad text: the Caféy schematic was drawn in KiCad, without the revision B check.
