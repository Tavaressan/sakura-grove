import { fact, interpretation, known, missing, type Project } from "./schema";

const SHA = "71a21a3ef435fae55b73a645d5d2a24d26d6f6e7";
const BLOB = `https://github.com/Tavaressan/esp32-iot-app/blob/${SHA}`;

export const esp32IotApp: Project = {
  id: "esp32-iot-app",
  slug: "esp32-iot-app",
  name: "ESP32 IoT App",
  oneLiner:
    "ESP32 firmware with a local dashboard, OTA updates and AWS IoT Core publishing.",
  primaryEvidence: "repo",
  context: known(
    fact(
      "The README describes a complete IoT solution on the ESP32 microcontroller: a local web server with a captive portal, temperature and humidity monitoring, over-the-air firmware updates and cloud connectivity through AWS IoT Core over MQTT.",
      "readme",
    ),
    fact(
      "It was developed as the capstone project of an ESP32 application development course.",
      "readme",
    ),
  ),
  objective: known(
    fact(
      "Provision Wi-Fi from a web page, show live sensor readings locally, update firmware wirelessly and publish readings securely to the cloud.",
      "readme",
    ),
  ),
  role: known(
    fact(
      "GitHub lists this account as the only contributor (6 contributions), and the README is signed by Vitor Tavares.",
      "contributors",
      "readme",
    ),
    fact(
      "The firmware includes third-party code. The MQTT client it compiles, `mqtt_demo_mutual_auth.c`, and `demo_config.h` carry Amazon copyright headers from the AWS IoT Device SDK for Embedded C demo, and the sensor driver `DHT22.c` is credited in its header to Ricardo Timmermann. `aws_iot.c`, an adapted AWS SDK sample, is in the repository but is not compiled.",
      "aws-demo-mqtt",
      "aws-demo-config",
      "dht22-driver",
      "aws-iot-c",
      "cmake-main",
    ),
    interpretation(
      "The other modules carry no author header and the project comes from a course, so authorship of each module is not claimed.",
    ),
  ),
  architecture: known(
    fact(
      "The firmware is split into one C module per concern: Wi-Fi, HTTP server with its web page, DHT22 sensor, RGB LED, SNTP time sync, AWS IoT, non-volatile storage and a Wi-Fi reset button. The AWS IoT client and the sensor driver come from third-party code (see Role).",
      "main",
    ),
    fact(
      "When the device has no Wi-Fi credentials it starts an access point; the user opens a page on the device to enter the router's SSID and password, then the device publishes sensor data to the configured AWS MQTT topic.",
      "readme",
    ),
  ),
  stack: known(
    { name: "C", evidence: ["repo"] },
    { name: "ESP-IDF", evidence: ["readme"] },
    { name: "AWS IoT Core (MQTT)", evidence: ["readme"] },
    { name: "DHT11/DHT22 sensor", evidence: ["readme"] },
    { name: "jQuery (AJAX)", evidence: ["readme"] },
    { name: "CMake and Kconfig", evidence: ["readme"] },
  ),
  decisions: known(
    fact(
      "AWS certificates and Wi-Fi credentials are deliberately left out of the repository. They are supplied locally through a certificate folder and Kconfig settings.",
      "readme",
    ),
    fact(
      "The device synchronises time over SNTP, which the README ties to accurate timestamps and to validating TLS certificates.",
      "readme",
    ),
  ),
  implementation: known(
    fact(
      "An RGB LED shows the state of Wi-Fi, the HTTP server and the MQTT connection.",
      "readme",
    ),
    fact(
      "The local page uses AJAX to refresh readings without reloading, and firmware can be updated over the air from the same page.",
      "readme",
    ),
    fact(
      "The repository includes a dev container configuration for building.",
      "repo",
    ),
  ),
  results: known(
    fact(
      "The README shows photos and screenshots of the physical setup, the local dashboard, the AWS MQTT test client receiving data and the serial monitor output. These are the author's own demonstration; the device was not run or independently verified.",
      "readme",
      "aws-console",
    ),
  ),
  limitations: missing(
    "The repository documents no performance figures, test coverage or known limitations, so none are claimed.",
  ),
  evidence: [
    {
      id: "repo",
      kind: "repository",
      label: "ESP32 IoT App repository",
      url: "https://github.com/Tavaressan/esp32-iot-app",
    },
    {
      id: "readme",
      kind: "documentation",
      label: "README",
      url: `${BLOB}/README.md`,
    },
    {
      id: "main",
      kind: "source-file",
      label: "main directory (firmware modules)",
      url: `${BLOB.replace("/blob/", "/tree/")}/main`,
    },
    {
      id: "aws-iot-c",
      kind: "source-file",
      label: "main/aws_iot.c (Amazon and Espressif headers)",
      url: `${BLOB}/main/aws_iot.c`,
    },
    {
      id: "aws-demo-config",
      kind: "source-file",
      label: "main/demo_config.h (AWS SDK demo header)",
      url: `${BLOB}/main/demo_config.h`,
    },
    {
      id: "aws-demo-mqtt",
      kind: "source-file",
      label: "main/mqtt_demo_mutual_auth.c (AWS SDK demo)",
      url: `${BLOB}/main/mqtt_demo_mutual_auth.c`,
    },
    {
      id: "dht22-driver",
      kind: "source-file",
      label: "main/DHT22.c (third-party driver header)",
      url: `${BLOB}/main/DHT22.c`,
    },
    {
      id: "cmake-main",
      kind: "source-file",
      label: "main/CMakeLists.txt (compiled sources)",
      url: `${BLOB}/main/CMakeLists.txt`,
    },
    {
      id: "aws-console",
      kind: "screenshot",
      label: "AWS MQTT test client screenshot",
      url: `${BLOB}/assets/aws_console.png`,
    },
    {
      id: "contributors",
      kind: "repository",
      label: "Contributor graph",
      url: "https://github.com/Tavaressan/esp32-iot-app/graphs/contributors",
      checkedOn: "2026-12-10",
    },
  ],
};
