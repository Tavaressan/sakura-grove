import { fact, known, type Project } from "./schema";

const CHECKED = "2026-12-10";

export const cafey: Project = {
  id: "cafey",
  slug: "cafey",
  name: "Caféy",
  oneLiner:
    "A connected base that adds scheduling and remote control to an ordinary coffee maker.",
  summary: {
    role: "Solo capstone project",
    technologies: "Kotlin, ESP32 and C++, PostgreSQL",
    status: "Study prototype",
  },
  primaryEvidence: "repo",
  context: known(
    fact(
      "Caféy is a base that sits between the wall socket and an ordinary mechanical-switch coffee maker, so the appliance is never opened or modified.",
      "readme",
    ),
    fact(
      "It has four parts: the base hardware, ESP32 firmware, a cloud backend, and apps for Android, web and desktop. It was my individual capstone project for the sixth semester of a software development degree.",
      "readme",
    ),
  ),
  objective: known(
    fact(
      "I wanted to add remote switching and recurring schedules to a working appliance instead of replacing it, with an automatic shut-off after a configurable time.",
      "readme",
    ),
    fact(
      "Schedules run on the device itself, so a brew still starts when Wi-Fi or the internet is down.",
      "readme",
      "firmware",
    ),
  ),
  role: known(
    fact(
      "I did it on my own: the backend, the shared app code, the firmware, the electronic schematic and the assembly.",
      "readme",
      "firmware",
    ),
  ),
  architecture: known(
    fact(
      "The device is an ESP32 running C++ firmware on ESP-IDF and FreeRTOS. It drives a solid-state relay, reads a button with an RGB light ring and a temperature and humidity sensor, and plays sounds on a buzzer.",
      "firmware",
      "hardware",
    ),
    fact(
      "It talks to AWS IoT Core over MQTT with mutual TLS, publishing state, health and brew events and receiving commands and schedules. A Kotlin Spring Boot backend with PostgreSQL ingests those messages and serves the REST API.",
      "readme",
      "firmware",
    ),
    fact(
      "The apps share one Kotlin Multiplatform codebase for Android, desktop and web, and can also command the base over Bluetooth Low Energy without internet.",
      "readme",
      "repo",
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
    fact(
      "Schedules are stored in the device's non-volatile memory and run locally, so the cloud is not on the critical path of a brew. At boot the firmware forces the relay output low, and a pull-down resistor keeps the load off while the pin is undefined.",
      "readme",
      "firmware",
      "status",
    ),
    fact(
      "Hardware revision B swapped the relay module, on-board mains supply and fuse for a solid-state relay, a commercial USB charger and a 10 A breaker.",
      "status",
      "hardware",
    ),
    fact(
      "I moved the enclosure from bent sheet metal to a single 3D-printed body, for reasons the notes give as bending, fastening, wall thickness, ventilation and strength under load.",
      "physical",
      "mechanical",
    ),
  ),
  implementation: known(
    fact(
      "CI builds the firmware in an ESP-IDF container, tests the backend and apps, and lints. Deploy workflows exist for the backend and the web app.",
      "ci",
    ),
    fact(
      "The apps include a demo mode with mocked data, so the product can be presented without a backend or hardware.",
      "status",
    ),
    fact(
      "I checked the schematic with KiCad's command-line tools, and the notes record zero electrical-rule errors for revision B.",
      "status",
    ),
  ),
  results: known(
    fact(
      "I validated an end-to-end command on a bench ESP32 with a relay module from the first hardware revision: a secure connection to AWS IoT Core, published health and state, and received retained schedules. That was not the assembled revision-B module.",
      "status",
    ),
    fact(
      "A backend and a web app were deployed for the course delivery.",
      "readme",
    ),
  ),
  limitations: known(
    fact(
      "It is a study prototype; mains-side safety validation is still pending.",
      "hardware",
    ),
    fact(
      "The enclosure is a design that has not been tested, and the material choice still needs thermal and load tests.",
      "physical",
      "mechanical",
    ),
    fact(
      "Over-the-air firmware updates are not implemented; I flash the firmware manually over USB.",
      "spike-ota",
    ),
  ),
  figures: [
    {
      src: "/projects/cafey/bench-prototype.avif",
      width: 1000,
      height: 481,
      alt: "A breadboard holding an ESP32 board, a push button and LEDs, wired with jumper wires to a two-channel relay module.",
      caption:
        "Bench prototype with a relay module from the first hardware revision. It is a prototype, not the assembled product.",
      evidence: ["article-figures"],
    },
    {
      src: "/projects/cafey/app-home-prototype.avif",
      width: 500,
      height: 915,
      alt: "Prototype of the Caféy phone app home screen: the base shown online and ready, a brew-now button, the next scheduled brew and two care counters.",
      caption:
        "Prototype screen of the app home, from the project article. It is a design prototype with illustrative data.",
      evidence: ["article-figures"],
    },
    {
      src: "/projects/cafey/app-schedule-prototype.avif",
      width: 481,
      height: 911,
      alt: "Prototype of the Caféy schedules screen: three scheduled brews with weekday chips and toggles, and a new-schedule sheet opening below.",
      caption:
        "Prototype screen of the schedules list, from the project article. It is a design prototype with illustrative data.",
      evidence: ["article-figures"],
    },
    {
      src: "/projects/cafey/symbol.avif",
      width: 342,
      height: 468,
      alt: "The Caféy symbol: an orange outline of a coffee bean with a small blue four-pointed star at its centre.",
      caption: "The Caféy symbol.",
      evidence: ["brand-assets"],
    },
  ],
  evidence: [
    {
      id: "repo",
      kind: "private-repository",
      label: "Private repository",
      checkedOn: CHECKED,
    },
    {
      id: "readme",
      kind: "private-document",
      label: "README of the course delivery",
      checkedOn: CHECKED,
    },
    {
      id: "status",
      kind: "private-document",
      label: "Project status notes (STATUS.md)",
      checkedOn: CHECKED,
    },
    {
      id: "physical",
      kind: "private-document",
      label: "Physical module notes",
      checkedOn: CHECKED,
    },
    {
      id: "hardware",
      kind: "private-document",
      label: "Hardware README: schematic, pinout and safety checklist",
      checkedOn: CHECKED,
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
      checkedOn: CHECKED,
    },
    {
      id: "spike-ota",
      kind: "private-document",
      label: "Over-the-air update assessment",
      checkedOn: CHECKED,
    },
    {
      id: "ci",
      kind: "private-repository",
      label: "CI and deploy workflow definitions",
      checkedOn: CHECKED,
    },
    {
      id: "article-figures",
      kind: "private-document",
      label: "Figures from the project article",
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
