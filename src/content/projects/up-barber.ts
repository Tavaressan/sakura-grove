import { fact, known, lead, missing, type Project } from "./schema";

const DASH = "9d3ce4aae95b73b7cd5861b4e463a1db424ce4eb";
const DASH_BLOB = `https://github.com/Tavaressan/PI-5SM-DASHBOARD/blob/${DASH}`;

export const upBarber: Project = {
  id: "up-barber",
  slug: "up-barber",
  name: "UP Barber",
  oneLiner:
    "A team project for a self-service barbershop: a payment API and a revenue dashboard.",
  summary: {
    role: "Team project: manager dashboard, tests and documentation",
    technologies: "Kotlin Multiplatform, Java, JUnit",
    status: "Course project, dashboard on sample data",
  },
  primaryEvidence: "dash-repo",
  context: known(
    lead(
      "A self-service barbershop",
      fact(
        "UP Barber is a self-service system for barbershops, inspired by fast-food kiosks: customers book and pay through a mobile app that consumes a REST API.",
        "back-readme",
      ),
    ),
    lead(
      "A team project",
      fact(
        "It was a team project, the fifth-semester integrative project of my software development degree. I built the manager dashboard and wrote the tests and the documentation; the API and the mobile app are the team's work.",
        "back-readme",
        "dash-contributors",
        "back-commits",
        "owner-statement",
      ),
    ),
  ),
  objective: known(
    lead(
      "Booking, Pix and revenue",
      fact(
        "The aim was autonomous booking and Pix payment for customers, and a revenue view for the business.",
        "back-readme",
        "dash-vm",
      ),
    ),
  ),
  role: known(
    lead(
      "The manager dashboard",
      fact(
        "I wrote the web dashboard for managers; its repository holds only my commits.",
        "dash-contributors",
      ),
    ),
    lead(
      "Tests and documentation",
      fact(
        "In the API I added unit tests for the service layer and a JaCoCo coverage setup, and I wrote the project documentation.",
        "back-commits",
        "back-test",
        "owner-statement",
      ),
    ),
    lead(
      "The team's API and app",
      fact(
        "The API itself and the mobile app are the team's work.",
        "back-readme",
        "back-commits",
      ),
    ),
  ),
  architecture: known(
    lead(
      "Three pieces",
      fact(
        "The system has three pieces: a Spring Boot REST API with a relational database and Pix payments through a provider SDK, a customer mobile app, and the dashboard.",
        "back-readme",
        "dash-repo",
      ),
    ),
    lead(
      "Kotlin compiled to WebAssembly",
      fact(
        "The dashboard is a Kotlin Multiplatform Compose app compiled to WebAssembly. It reads services and barbers from the API with a typed Ktor client.",
        "dash-build",
        "dash-vm",
      ),
    ),
  ),
  stack: known(
    { name: "Java and Spring Boot (API)", evidence: ["back-readme"] },
    { name: "PostgreSQL and Docker (API)", evidence: ["back-readme"] },
    { name: "JUnit and JaCoCo (API tests)", evidence: ["back-test", "back-commits"] },
    { name: "Kotlin Multiplatform and Compose (dashboard)", evidence: ["dash-build"] },
    { name: "Ktor client (dashboard)", evidence: ["dash-build"] },
  ),
  decisions: known(
    lead(
      "Immutable screen state",
      fact(
        "Each dashboard screen has a view model that exposes its loading, error and data state as an immutable object over a coroutine flow.",
        "dash-vm",
      ),
    ),
    lead(
      "Charts on the canvas",
      fact(
        "I draw the charts directly on the Compose canvas instead of using a charting library. The source comment says this renders identically on web, Android and iOS without heavy external dependencies.",
        "dash-charts",
      ),
    ),
  ),
  implementation: known(
    lead(
      "Revenue and payment views",
      fact(
        "The dashboard shows the day's revenue, the number of services, the average ticket and a pie chart of revenue by payment method. The weekly bar chart still uses sample data.",
        "dash-vm",
        "dash-charts",
      ),
    ),
    lead(
      "Barbers and history",
      fact(
        "It also lists, adds and removes barbers, and shows a service history from newest to oldest with a delete action.",
        "dash-barbers",
        "dash-vm",
      ),
    ),
    lead(
      "A browser UI test",
      fact(
        "A browser-driven UI test checks that the dashboard loads its main elements and expects a locally running dashboard.",
        "dash-test",
      ),
    ),
  ),
  results: missing("Not documented."),
  limitations: missing("Not documented."),
  figures: [
    {
      src: "/projects/up-barber/dashboard.avif",
      width: 1200,
      height: 600,
      alt: "The manager dashboard on a dark background with yellow accents: cards for the day's revenue, services and average ticket, a weekly revenue bar chart and a payment methods ring chart.",
      caption: "The manager dashboard, running with sample data.",
      evidence: ["dash-repo"],
    },
    {
      src: "/projects/up-barber/history.avif",
      width: 1200,
      height: 750,
      alt: "The service history screen: a table with date, client, service, payment method, price and status for each service.",
      caption: "The service history, running with sample data.",
      evidence: ["dash-repo"],
    },
  ],
  // O "up" dourado do repositório do painel (assets/images/logo_upbarber.png).
  logo: {
    src: "/projects/up-barber/logo.avif",
    width: 157,
    height: 152,
    alt: "The UP Barber logo: the letters u and p joined in one gold stroke.",
    evidence: ["dash-repo"],
  },
  highlights: [
    {
      icon: "users",
      lead: "My part of a team project",
      text: "I built the manager dashboard and wrote the tests and the documentation.",
      evidence: ["dash-contributors", "owner-statement"],
    },
    {
      icon: "app-window",
      lead: "Kotlin in the browser",
      text: "A Compose Multiplatform dashboard compiled to WebAssembly, with a typed Ktor client.",
      evidence: ["dash-build", "dash-vm"],
    },
    {
      icon: "chart-pie",
      lead: "Charts without a library",
      text: "Drawn on the Compose canvas, so they render the same on web, Android and iOS.",
      evidence: ["dash-charts"],
    },
    {
      icon: "flask-conical",
      lead: "Tested API services",
      text: "Unit tests for the API's service layer, with JaCoCo coverage.",
      evidence: ["back-test", "back-commits"],
    },
  ],
  evidence: [
    {
      id: "owner-statement",
      kind: "private-document",
      label: "The author's own statement of his part, given on 2026-12-22",
      checkedOn: "2026-12-22",
    },
    {
      id: "back-repo",
      kind: "private-repository",
      label: "API repository",
      checkedOn: "2026-12-10",
    },
    {
      id: "back-readme",
      kind: "private-document",
      label: "API README",
      checkedOn: "2026-12-10",
    },
    {
      id: "back-commits",
      kind: "private-repository",
      label: "API commits",
      checkedOn: "2026-12-10",
    },
    {
      id: "back-test",
      kind: "private-document",
      label: "Service-layer test file",
      checkedOn: "2026-12-10",
    },
    {
      id: "dash-repo",
      kind: "repository",
      label: "Dashboard repository",
      url: "https://github.com/Tavaressan/PI-5SM-DASHBOARD",
    },
    {
      id: "dash-contributors",
      kind: "repository",
      label: "Dashboard contributor graph",
      url: "https://github.com/Tavaressan/PI-5SM-DASHBOARD/graphs/contributors",
      checkedOn: "2026-12-10",
    },
    {
      id: "dash-build",
      kind: "source-file",
      label: "Dashboard build file",
      url: `${DASH_BLOB}/build.gradle.kts`,
    },
    {
      id: "dash-client",
      kind: "source-file",
      label: "Dashboard HTTP client",
      url: `${DASH_BLOB}/src/commonMain/kotlin/br/fatec/dashboard/network/KtorClient.kt`,
    },
    {
      id: "dash-vm",
      kind: "source-file",
      label: "Dashboard view model",
      url: `${DASH_BLOB}/src/commonMain/kotlin/br/fatec/dashboard/viewmodels/DashboardViewModel.kt`,
    },
    {
      id: "dash-charts",
      kind: "source-file",
      label: "Dashboard charts",
      url: `${DASH_BLOB}/src/commonMain/kotlin/br/fatec/dashboard/ui/components/Charts.kt`,
    },
    {
      id: "dash-barbers",
      kind: "source-file",
      label: "Dashboard barbers screen",
      url: `${DASH_BLOB}/src/commonMain/kotlin/br/fatec/dashboard/ui/screens/BarbeirosScreen.kt`,
    },
    {
      id: "dash-test",
      kind: "source-file",
      label: "Dashboard UI test",
      url: `${DASH_BLOB}/src/test/kotlin/br/fatec/dashboard/ui/DashboardUiTest.kt`,
    },
  ],
};
