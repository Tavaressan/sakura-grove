import { SITE_URL } from "../../basePath";
import { fact, known, lead, type Project } from "./schema";

const CHECKED = "2026-12-10";
// Re-read on the repository's main branch for the review of #178.
const RECHECKED = "2026-12-23";

export const cafey: Project = {
  id: "cafey",
  slug: "cafey",
  name: "Caféy",
  oneLiner:
    "A connected base that adds scheduling and remote control to an ordinary coffee maker.",
  summary: {
    role: "Capstone: software solo, hardware with Alfabra Elevadores",
    technologies: "Kotlin, ESP32 and C++, PostgreSQL",
    status: "Research prototype, assembled and demonstrated",
  },
  primaryEvidence: "repo",
  context: known(
    lead(
      "Between the socket and the appliance",
      fact(
        "Caféy is a base that sits between the wall socket and an ordinary mechanical-switch coffee maker, so the appliance is never opened or modified.",
        "readme",
      ),
    ),
    lead(
      "A capstone, presented at EnGeTec",
      fact(
        "It was my capstone for the sixth semester of a software development degree, and I presented it as a paper at EnGeTec 2026.",
        "readme",
        "resume",
      ),
    ),
  ),
  objective: known(
    lead(
      "Add to an appliance, not replace it",
      fact(
        "I wanted to add remote switching and recurring schedules to a working appliance instead of replacing it, with an automatic shut-off after a configurable time.",
        "readme",
      ),
    ),
    lead(
      "Brews without the internet",
      fact(
        "Schedules run on the device itself, so once its clock has synced a brew still starts when Wi-Fi or the internet is down.",
        "readme",
        "firmware",
        "talk-notes",
      ),
    ),
  ),
  role: known(
    lead(
      "Software on my own",
      fact(
        "I built the software on my own: the firmware, the backend, the apps and the cloud setup.",
        "readme",
        "owner-credit",
      ),
    ),
    lead(
      "Hardware with Alfabra Elevadores",
      fact(
        "The hardware was built with major support from Alfabra Elevadores: my mentor, Alexandre Carobelli, Alfabra's CEO, and its engineers Ismael Lucena and Adalton Teixeira.",
        "owner-credit",
      ),
    ),
  ),
  architecture: known(
    lead(
      "An ESP32 that switches and measures",
      fact(
        "An ESP32 with C++ firmware on ESP-IDF and FreeRTOS switches the coffee maker through a 15 A relay and measures its power with an HLW8032 meter. A button with an RGB ring, a temperature and humidity sensor and a buzzer are the local interface.",
        "firmware",
        "hardware",
        "talk-notes",
      ),
    ),
    lead(
      "AWS IoT Core and a Kotlin backend",
      fact(
        "It talks to AWS IoT Core over MQTT with mutual TLS, publishing state, health and brew events and receiving commands and schedules. A Kotlin Spring Boot backend with PostgreSQL ingests those messages and serves the REST API.",
        "readme",
        "firmware",
      ),
    ),
    lead(
      "One app for three platforms",
      fact(
        "The apps share one Kotlin Multiplatform codebase for Android, desktop and web, and can also command the base over Bluetooth Low Energy without internet.",
        "readme",
        "repo",
      ),
    ),
  ),
  stack: known(
    { name: "Kotlin", evidence: ["readme"] },
    { name: "Spring Boot", evidence: ["readme"] },
    { name: "Kotlin Multiplatform and Compose Multiplatform", evidence: ["readme"] },
    { name: "PostgreSQL and Flyway", evidence: ["readme"] },
    { name: "ESP32, ESP-IDF, C++ and FreeRTOS", evidence: ["readme", "firmware"] },
    { name: "MQTT over mutual TLS on AWS IoT Core", evidence: ["readme"] },
    { name: "KiCad", evidence: ["readme", "hardware"] },
    { name: "GitHub Actions and Docker", evidence: ["readme", "ci"] },
  ),
  decisions: known(
    lead(
      "Local schedules, a safe boot",
      fact(
        "Schedules are stored in the device's non-volatile memory and run locally, so the cloud is not on the critical path of a brew. At boot the firmware holds the relay output low, so the load stays off.",
        "readme",
        "firmware",
      ),
    ),
    lead(
      "Three hardware versions",
      fact(
        "The hardware went through three versions: a relay module on a breadboard, a solid-state relay, and the assembled R3 board with a 15 A relay, two fuses, a varistor and an energy meter.",
        "status",
        "hardware",
        "talk-notes",
      ),
    ),
    lead(
      "A 3D-printed enclosure",
      fact(
        "I moved the enclosure from bent sheet metal to a single 3D-printed body, for reasons the notes give as bending, fastening, wall thickness, ventilation and strength under load.",
        "physical",
        "mechanical",
      ),
    ),
  ),
  implementation: known(
    lead(
      "CI for firmware, backend and apps",
      fact(
        "CI builds the firmware in an ESP-IDF container, tests the backend and apps, and lints. Deploy workflows exist for the backend and the web app.",
        "ci",
      ),
    ),
    lead(
      "A demo mode",
      fact(
        "The apps include a demo mode with mocked data, so the product can be presented without a backend or hardware.",
        "status",
      ),
    ),
    lead(
      "Power confirms each command",
      fact(
        "The power reading also checks each command: the app warns when a brew was started but no power is drawn.",
        "talk-notes",
        "repo",
      ),
    ),
  ),
  results: known(
    lead(
      "It brews, and it is bivolt",
      fact(
        "The assembled module brewed coffee in a real coffee maker from the app, from its button and from a schedule. Alfabra's engineers validated it on 127 V and 220 V: the module is bivolt, though the coffee maker must match the outlet.",
        "talk-notes",
        "lab-videos",
        "hardware",
      ),
    ),
    lead(
      "Accepted at EnGeTec 2026",
      fact(
        "I presented it at EnGeTec 2026, where the paper was accepted, and to the examining board at my college.",
        "resume",
        "talk-videos",
      ),
    ),
    lead(
      "Deployed for the course",
      fact(
        "A backend and a web app were deployed for the course delivery.",
        "readme",
      ),
    ),
  ),
  limitations: known(
    lead(
      "Reviewed, not certified",
      fact(
        "Its electrical safety was reviewed by Alfabra's engineers; it is still a research prototype, not a certified product.",
        "talk-notes",
        "owner-credit",
      ),
    ),
    lead(
      "Tests on a PC, a fixed brew time",
      fact(
        "The automated tests run on a PC with mocks, not on the ESP32. The brew time is fixed, because the coffee maker's extraction time was not measured.",
        "talk-notes",
      ),
    ),
    lead(
      "No over-the-air updates",
      fact(
        "Over-the-air firmware updates are not implemented; I flash the firmware manually over USB.",
        "spike-ota",
      ),
    ),
  ),
  figures: [
    {
      src: "/projects/cafey/base-with-coffee-maker.avif",
      width: 478,
      height: 850,
      alt: "A black and steel coffee maker standing on the red 3D-printed Caféy base, on a lab bench. The base has a metal plate with the project's name and a round push button.",
      caption: "The assembled base with the coffee maker on it.",
      evidence: ["lab-videos"],
    },
    {
      src: "/projects/cafey/app-brewing.avif",
      width: 478,
      height: 850,
      alt: "A hand holding a phone with the Caféy app counting down a brew, 4:55 left, with a cancel button. The coffee maker on the base is behind it.",
      caption: "The app during a brew, with the coffee maker behind.",
      evidence: ["lab-videos"],
    },
    {
      src: "/projects/cafey/base-button.avif",
      width: 478,
      height: 850,
      alt: "A finger pressing the lit push button on the front of the red base, under the coffee maker.",
      caption: "The button on the base starts a brew without a phone.",
      evidence: ["lab-videos"],
    },
  ],
  logo: {
    src: "/projects/cafey/symbol.avif",
    width: 342,
    height: 468,
    alt: "The Caféy symbol: an orange outline of a coffee bean with a small blue four-pointed star at its centre.",
    evidence: ["brand-assets"],
  },
  highlights: [
    {
      icon: "plug-zap",
      lead: "Bivolt",
      text: "Validated on 127 V and 220 V by Alfabra's engineers.",
      evidence: ["hardware"],
    },
    {
      icon: "calendar-clock",
      lead: "Brews without the internet",
      text: "Schedules run on the device itself, so a synced base still brews when Wi-Fi is down.",
      evidence: ["readme", "firmware"],
    },
    {
      icon: "smartphone",
      lead: "One app, three platforms",
      text: "Android, desktop and web share one Kotlin codebase, and Bluetooth works without internet.",
      evidence: ["readme", "repo"],
    },
    {
      icon: "presentation",
      lead: "Accepted at EnGeTec 2026",
      text: "I presented the paper there and to the examining board at my college.",
      evidence: ["resume", "talk-videos"],
    },
  ],
  video: {
    src: "/projects/cafey/brew-from-app.mp4",
    poster: "/projects/cafey/brew-from-app-poster.avif",
    captions: "/projects/cafey/brew-from-app.en.vtt",
    width: 478,
    height: 850,
    description:
      "A 33-second phone video, narrated in Portuguese with English captions. A hand presses the brew button in the Caféy app, the coffee maker on the red base switches on and the app starts counting down the brew.",
    caption: "A brew started from the app. Narrated in Portuguese, with English captions.",
    evidence: ["lab-videos"],
  },
  evidence: [
    {
      id: "repo",
      kind: "private-repository",
      label: "Private repository",
      checkedOn: RECHECKED,
    },
    {
      id: "readme",
      kind: "private-document",
      label: "README of the course delivery",
      checkedOn: RECHECKED,
    },
    {
      id: "resume",
      kind: "documentation",
      label: "Résumé (PDF)",
      url: `${SITE_URL}resume-portfolio-en.pdf`,
      checkedOn: RECHECKED,
    },
    {
      id: "owner-credit",
      kind: "private-document",
      label: "The author's own statement of the credit, given on 2026-12-23",
      checkedOn: RECHECKED,
    },
    {
      id: "status",
      kind: "private-document",
      label: "Project status notes (STATUS.md)",
      checkedOn: RECHECKED,
    },
    {
      id: "talk-notes",
      kind: "private-document",
      label: "Presentation script and notes",
      checkedOn: RECHECKED,
    },
    {
      id: "talk-videos",
      kind: "private-document",
      label: "Recordings of the presentations",
      checkedOn: RECHECKED,
    },
    {
      id: "lab-videos",
      kind: "private-document",
      label: "Videos of the assembled module",
      checkedOn: RECHECKED,
    },
    {
      id: "physical",
      kind: "private-document",
      label: "Physical module notes",
      checkedOn: RECHECKED,
    },
    {
      id: "hardware",
      kind: "private-document",
      label: "Hardware README: schematic, pinout and safety checklist",
      checkedOn: RECHECKED,
    },
    {
      id: "mechanical",
      kind: "private-document",
      label: "Mechanical design README",
      checkedOn: CHECKED,
    },
    {
      id: "firmware",
      kind: "private-document",
      label: "Firmware README and sources",
      checkedOn: RECHECKED,
    },
    {
      id: "spike-ota",
      kind: "private-document",
      label: "Over-the-air update assessment",
      checkedOn: RECHECKED,
    },
    {
      id: "ci",
      kind: "private-repository",
      label: "CI and deploy workflow definitions",
      checkedOn: CHECKED,
    },
    {
      id: "brand-assets",
      kind: "private-document",
      label: "Brand assets",
      checkedOn: CHECKED,
    },
  ],
};
