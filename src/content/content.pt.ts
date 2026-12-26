import type { Catalog } from "../i18n/translate";

/**
 * The case studies and the tools in Portuguese: each English phrase and its translation.
 * A phrase missing here fails the build (i18n/translate.ts).
 */
export const CONTENT_PT: Catalog = {
  // vetor
  "A plugin that coordinates AI coding agents through isolated git worktrees.":
    "Um plugin que coordena agentes de código com IA em worktrees Git isoladas.",
  "Main author": "Autor principal",
  "TypeScript, Deno, GitHub CLI": "TypeScript, Deno, GitHub CLI",
  "Open source, on npm": "Código aberto, no npm",
  "Vetor is a skills plugin for coordinating AI coding agents through isolated git worktrees. It is native to Claude Code, with partial compatibility for Antigravity, Codex, OpenCode and Cursor.":
    "O Vetor é um plugin de skills para coordenar agentes de código com IA em worktrees Git isoladas. É nativo do Claude Code, com compatibilidade parcial com Antigravity, Codex, OpenCode e Cursor.",
  "A plugin for AI coding agents": "Um plugin para agentes de código com IA",
  "I install it once and use it in any repository. It ships as a Claude Code plugin and as an npm installer.":
    "Instalo uma vez e uso em qualquer repositório. É distribuído como plugin do Claude Code e como instalador npm.",
  "Install once, use anywhere": "Instala uma vez, usa em qualquer lugar",
  "It covers the full development cycle: ideation, backlog, isolated worktree, autonomous fix, ship and guard.":
    "Cobre o ciclo completo de desenvolvimento: ideação, backlog, worktree isolada, correção autônoma, entrega e proteção.",
  "The full development cycle": "O ciclo completo de desenvolvimento",
  "I am its main author, as GitHub's contributor graph shows.":
    "Sou o autor principal, como mostra o gráfico de contribuidores do GitHub.",
  "The coordinator skill dispatches one native `issue-worker` subagent per issue. Each one preloads the `fix` skill and works in a worktree prepared by `worktree-create`.":
    "A skill do coordenador despacha um subagente nativo `issue-worker` por issue. Cada um já carrega a skill `fix` e trabalha em uma worktree preparada por `worktree-create`.",
  "One subagent per issue": "Um subagente por issue",
  "A separate read-only `code-review` subagent runs after CI is green and comments on the pull request without ever blocking the merge.":
    "Um subagente `code-review` separado, só de leitura, roda depois que o CI passa e comenta no pull request sem nunca bloquear o merge.",
  "A review that never blocks": "Uma revisão que nunca bloqueia",
  "Per-project test commands live in a module-to-test map generated at install time.":
    "Os comandos de teste de cada projeto ficam em um mapa de módulos para testes, gerado na instalação.",
  "Test commands per module": "Comandos de teste por módulo",
  "I built my own orchestration instead of using claude-squad or vibe-kanban. Both are interactive supervision tools, while the coordinator dispatches autonomously and involves a human only when it is blocked.":
    "Construí minha própria orquestração em vez de usar o claude-squad ou o vibe-kanban. Os dois são ferramentas de supervisão interativa, enquanto o coordenador despacha de forma autônoma e só envolve uma pessoa quando está bloqueado.",
  "My own orchestration": "Minha própria orquestração",
  "Agent progress lives in a status file on disk, not in memory, so a restart can resume from it.":
    "O progresso dos agentes fica em um arquivo de status no disco, não na memória, então é possível retomar dali depois de uma reinicialização.",
  "Progress on disk": "Progresso em disco",
  "Hooks that fire inside subagents enforce the policy, because an instruction in a prompt can be ignored. They block pushes to protected branches and push or PR attempts from a worker that is not green.":
    "Hooks que disparam dentro dos subagentes fazem cumprir a política, porque uma instrução em um prompt pode ser ignorada. Eles bloqueiam pushes para branches protegidas e tentativas de push ou de PR de um worker que não está verde.",
  "Hooks over prompts": "Hooks em vez de prompts",
  "Each skill lives in its own folder under `skills/`, with shared references, a subagent definition and hook scripts alongside.":
    "Cada skill fica na própria pasta em `skills/`, com referências compartilhadas, uma definição de subagente e scripts de hooks ao lado.",
  "One folder per skill": "Uma pasta por skill",
  "It installs through Claude Code's marketplace or through the `@tavaressan/vetor` CLI, which targets several agent harnesses.":
    "Instala pelo marketplace do Claude Code ou pela CLI `@tavaressan/vetor`, que atende a vários ambientes de agentes.",
  "Marketplace or npm": "Marketplace ou npm",
  "Compatibility outside Claude Code is partial: hook coverage is reduced on Antigravity, and the Codex equivalent is documented as not validated in production.":
    "A compatibilidade fora do Claude Code é parcial: a cobertura dos hooks é menor no Antigravity, e o equivalente para o Codex está documentado como não validado em produção.",
  "Partial outside Claude Code": "Parcial fora do Claude Code",
  "Two platform behaviours are documented as known limitations: a sandbox message that can block a worker's write to the status file, and a working directory that can leak between parallel workers.":
    "Dois comportamentos da plataforma estão documentados como limitações conhecidas: uma mensagem do sandbox que pode impedir um worker de gravar o arquivo de status e um diretório de trabalho que pode vazar entre workers paralelos.",
  "Two known platform issues": "Dois problemas conhecidos da plataforma",
  "A terminal running the vetor command with the help option: the word VETOR in block letters and the install, update, status and uninstall commands.":
    "Um terminal com o comando vetor e a opção de ajuda: a palavra VETOR em letras de bloco e os comandos install, update, status e uninstall.",
  "The installer's command line.": "A linha de comando do instalador.",
  "The Vetor symbol: two parallel checkmark-shaped arrows in a blue to cyan gradient, on dark navy.":
    "O símbolo do Vetor: duas setas paralelas em forma de sinal de visto, em degradê de azul para ciano, sobre azul-marinho escuro.",
  "One worktree per issue": "Uma worktree por issue",
  "The coordinator dispatches one subagent per issue, each in its own git worktree.":
    "O coordenador despacha um subagente por issue, cada um na própria worktree Git.",
  "They block pushes to protected branches, and pushes or PRs from a worker that is not green.":
    "Eles bloqueiam pushes para branches protegidas e pushes ou PRs de um worker que não está verde.",
  "Resumes after a restart": "Retoma depois de reiniciar",
  "Agent progress lives in a status file on disk, not in memory.":
    "O progresso dos agentes fica em um arquivo de status no disco, não na memória.",
  "It installs through Claude Code's marketplace or the `@tavaressan/vetor` CLI.":
    "Instala pelo marketplace do Claude Code ou pela CLI `@tavaressan/vetor`.",
  "Vetor repository": "Repositório do Vetor",
  README: "README",
  "Wiki: Arquitetura": "Wiki: Arquitetura",
  "Wiki: Decisoes-de-Design": "Wiki: Decisoes-de-Design",
  "Wiki: Hooks": "Wiki: Hooks",
  "Contributor graph": "Gráfico de contribuidores",
  "@tavaressan/vetor on npm": "@tavaressan/vetor no npm",
  // cafey
  "A connected base that adds scheduling and remote control to an ordinary coffee maker.":
    "Uma base conectada que acrescenta agendamento e controle remoto a uma cafeteira comum.",
  "Capstone: software solo, hardware with Alfabra Elevadores":
    "Trabalho de conclusão: software individual, hardware com a Alfabra Elevadores",
  "Kotlin, ESP32 and C++, PostgreSQL": "Kotlin, ESP32 e C++, PostgreSQL",
  "Research prototype, assembled and demonstrated":
    "Protótipo de pesquisa, montado e demonstrado",
  "Caféy is a base that sits between the wall socket and an ordinary mechanical-switch coffee maker, so the appliance is never opened or modified.":
    "O Caféy é uma base que fica entre a tomada e uma cafeteira comum de botão mecânico, então o aparelho nunca é aberto nem modificado.",
  "Between the socket and the appliance": "Entre a tomada e o aparelho",
  "It was my capstone for the sixth semester of a software development degree, and I presented it as a paper at EnGeTec 2026.":
    "Foi meu trabalho de conclusão, no sexto semestre do curso de desenvolvimento de software, e eu o apresentei como artigo no EnGeTec 2026.",
  "A capstone, presented at EnGeTec":
    "Um trabalho de conclusão, apresentado no EnGeTec",
  "I wanted to add remote switching and recurring schedules to a working appliance instead of replacing it, with an automatic shut-off after a configurable time.":
    "Quis acrescentar acionamento remoto e agendamentos recorrentes a um aparelho que já funciona, em vez de substituí-lo, com desligamento automático após um tempo configurável.",
  "Add to an appliance, not replace it":
    "Acrescentar ao aparelho, não substituí-lo",
  "Schedules run on the device itself, so once its clock has synced a brew still starts when Wi-Fi or the internet is down.":
    "Os agendamentos rodam no próprio dispositivo. Depois que o relógio sincroniza, o café ainda começa mesmo sem Wi-Fi ou internet.",
  "Brews without the internet": "Faz café sem internet",
  "I built the software on my own: the firmware, the backend, the apps and the cloud setup.":
    "Construí o software sozinho: o firmware, o backend, os aplicativos e a configuração da nuvem.",
  "Software on my own": "Software individual",
  "The hardware was built with major support from Alfabra Elevadores: my mentor, Alexandre Carobelli, Alfabra's CEO, and its engineers Ismael Lucena and Adalton Teixeira.":
    "O hardware foi construído com grande apoio da Alfabra Elevadores: meu mentor, Alexandre Carobelli, CEO da Alfabra, e os engenheiros Ismael Lucena e Adalton Teixeira.",
  "Hardware with Alfabra Elevadores": "Hardware com a Alfabra Elevadores",
  "An ESP32 with C++ firmware on ESP-IDF and FreeRTOS switches the coffee maker through a 15 A relay and measures its power with an HLW8032 meter. A button with an RGB ring, a temperature and humidity sensor and a buzzer are the local interface.":
    "Um ESP32 com firmware em C++, sobre ESP-IDF e FreeRTOS, aciona a cafeteira por um relé de 15 A e mede a potência com um medidor HLW8032. Um botão com anel RGB, um sensor de temperatura e umidade e um buzzer formam a interface local.",
  "An ESP32 that switches and measures": "Um ESP32 que aciona e mede",
  "It talks to AWS IoT Core over MQTT with mutual TLS, publishing state, health and brew events and receiving commands and schedules. A Kotlin Spring Boot backend with PostgreSQL ingests those messages and serves the REST API.":
    "Ele fala com o AWS IoT Core por MQTT com TLS mútuo, publica estado, saúde e eventos de preparo e recebe comandos e agendamentos. Um backend em Kotlin e Spring Boot com PostgreSQL ingere essas mensagens e serve a API REST.",
  "AWS IoT Core and a Kotlin backend": "AWS IoT Core e um backend em Kotlin",
  "The apps share one Kotlin Multiplatform codebase for Android, desktop and web, and can also command the base over Bluetooth Low Energy without internet.":
    "Os aplicativos compartilham uma base de código em Kotlin Multiplatform para Android, desktop e web, e também comandam a base por Bluetooth Low Energy, sem internet.",
  "One app for three platforms": "Um aplicativo para três plataformas",
  "Schedules are stored in the device's non-volatile memory and run locally, so the cloud is not on the critical path of a brew. At boot the firmware holds the relay output low, so the load stays off.":
    "Os agendamentos ficam na memória não volátil do dispositivo e rodam localmente, então a nuvem não está no caminho crítico de um preparo. Na inicialização, o firmware mantém a saída do relé em nível baixo, e a carga continua desligada.",
  "Local schedules, a safe boot": "Agendamentos locais, inicialização segura",
  "The hardware went through three versions: a relay module on a breadboard, a solid-state relay, and the assembled R3 board with a 15 A relay, two fuses, a varistor and an energy meter.":
    "O hardware passou por três versões: um módulo de relé em protoboard, um relé de estado sólido e a placa R3 montada, com relé de 15 A, dois fusíveis, um varistor e um medidor de energia.",
  "Three hardware versions": "Três versões do hardware",
  "I moved the enclosure from bent sheet metal to a single 3D-printed body, for reasons the notes give as bending, fastening, wall thickness, ventilation and strength under load.":
    "Troquei o gabinete de chapa dobrada por um corpo único impresso em 3D, por motivos que as anotações registram: dobra, fixação, espessura das paredes, ventilação e resistência sob carga.",
  "A 3D-printed enclosure": "Um gabinete impresso em 3D",
  "CI builds the firmware in an ESP-IDF container, tests the backend and apps, and lints. Deploy workflows exist for the backend and the web app.":
    "O CI compila o firmware em um contêiner ESP-IDF, testa o backend e os aplicativos e roda o lint. Existem workflows de deploy para o backend e para o aplicativo web.",
  "CI for firmware, backend and apps":
    "CI para firmware, backend e aplicativos",
  "The apps include a demo mode with mocked data, so the product can be presented without a backend or hardware.":
    "Os aplicativos têm um modo de demonstração com dados simulados, então o produto pode ser apresentado sem backend nem hardware.",
  "A demo mode": "Um modo de demonstração",
  "The power reading also checks each command: the app warns when a brew was started but no power is drawn.":
    "A leitura de potência também confere cada comando: o aplicativo avisa quando um preparo foi iniciado, mas não há consumo de energia.",
  "Power confirms each command": "A potência confirma cada comando",
  "The assembled module brewed coffee in a real coffee maker from the app, from its button and from a schedule. Alfabra's engineers validated it on 127 V and 220 V: the module is bivolt, though the coffee maker must match the outlet.":
    "O módulo montado fez café em uma cafeteira de verdade pelo aplicativo, pelo botão e por um agendamento. Os engenheiros da Alfabra o validaram em 127 V e 220 V: o módulo é bivolt, mas a cafeteira precisa ser compatível com a tomada.",
  "It brews, and it is bivolt": "Faz café, e é bivolt",
  "I presented it at EnGeTec 2026, where the paper was accepted, and to the examining board at my college.":
    "Eu o apresentei no EnGeTec 2026, onde o artigo foi aceito, e à banca examinadora da minha faculdade.",
  "Accepted at EnGeTec 2026": "Aceito no EnGeTec 2026",
  "A backend and a web app were deployed for the course delivery.":
    "Um backend e um aplicativo web foram publicados para a entrega do curso.",
  "Deployed for the course": "Publicado para o curso",
  "Its electrical safety was reviewed by Alfabra's engineers; it is still a research prototype, not a certified product.":
    "A segurança elétrica foi revisada pelos engenheiros da Alfabra; ainda é um protótipo de pesquisa, não um produto certificado.",
  "Reviewed, not certified": "Revisado, não certificado",
  "The automated tests run on a PC with mocks, not on the ESP32. The brew time is fixed, because the coffee maker's extraction time was not measured.":
    "Os testes automatizados rodam em um PC com mocks, não no ESP32. O tempo de preparo é fixo, porque o tempo de extração da cafeteira não foi medido.",
  "Tests on a PC, a fixed brew time": "Testes no PC, tempo de preparo fixo",
  "Over-the-air firmware updates are not implemented; I flash the firmware manually over USB.":
    "As atualizações de firmware pela rede (OTA) não estão implementadas; gravo o firmware manualmente por USB.",
  "No over-the-air updates": "Sem atualizações pela rede",
  "A black and steel coffee maker standing on the red 3D-printed Caféy base, on a lab bench. The base has a metal plate with the project's name and a round push button.":
    "Uma cafeteira preta e de aço sobre a base vermelha do Caféy, impressa em 3D, em uma bancada de laboratório. A base tem uma placa de metal com o nome do projeto e um botão redondo.",
  "The assembled base with the coffee maker on it.":
    "A base montada, com a cafeteira em cima.",
  "A hand holding a phone with the Caféy app counting down a brew, 4:55 left, with a cancel button. The coffee maker on the base is behind it.":
    "Uma mão segura um celular com o aplicativo Caféy em contagem regressiva de um preparo, faltando 4:55, com um botão de cancelar. A cafeteira sobre a base está atrás.",
  "The app during a brew, with the coffee maker behind.":
    "O aplicativo durante um preparo, com a cafeteira atrás.",
  "A finger pressing the lit push button on the front of the red base, under the coffee maker.":
    "Um dedo aperta o botão aceso na frente da base vermelha, embaixo da cafeteira.",
  "The button on the base starts a brew without a phone.":
    "O botão da base inicia um preparo sem o celular.",
  "The Caféy symbol: an orange outline of a coffee bean with a small blue four-pointed star at its centre.":
    "O símbolo do Caféy: o contorno laranja de um grão de café com uma pequena estrela azul de quatro pontas no centro.",
  Bivolt: "Bivolt",
  "Validated on 127 V and 220 V by Alfabra's engineers.":
    "Validado em 127 V e 220 V pelos engenheiros da Alfabra.",
  "Schedules run on the device itself, so a synced base still brews when Wi-Fi is down.":
    "Os agendamentos rodam no próprio dispositivo, então uma base sincronizada ainda faz café quando o Wi-Fi cai.",
  "One app, three platforms": "Um aplicativo, três plataformas",
  "Android, desktop and web share one Kotlin codebase, and Bluetooth works without internet.":
    "Android, desktop e web compartilham uma base de código em Kotlin, e o Bluetooth funciona sem internet.",
  "I presented the paper there and to the examining board at my college.":
    "Apresentei o artigo lá e à banca examinadora da minha faculdade.",
  "A 33-second phone video, narrated in Portuguese with English captions. A hand presses the brew button in the Caféy app, the coffee maker on the red base switches on and the app starts counting down the brew.":
    "Um vídeo de celular de 33 segundos, narrado em português, com legendas em inglês. Uma mão aperta o botão de preparo no aplicativo Caféy, a cafeteira sobre a base vermelha liga e o aplicativo começa a contagem regressiva.",
  "A brew started from the app. Narrated in Portuguese, with English captions.":
    "Um preparo iniciado pelo aplicativo. Narrado em português, com legendas em inglês.",
  "Private repository": "Repositório privado",
  "README of the course delivery": "README da entrega do curso",
  "Résumé (PDF)": "Currículo (PDF)",
  "The author's own statement of the credit, given on 2026-12-23":
    "Declaração do próprio autor sobre o crédito, dada em 2026-12-23",
  "Project status notes (STATUS.md)":
    "Notas de situação do projeto (STATUS.md)",
  "Presentation script and notes": "Roteiro e notas da apresentação",
  "Recordings of the presentations": "Gravações das apresentações",
  "Videos of the assembled module": "Vídeos do módulo montado",
  "Physical module notes": "Notas do módulo físico",
  "Hardware README: schematic, pinout and safety checklist":
    "README do hardware: esquemático, pinagem e checklist de segurança",
  "Mechanical design README": "README do projeto mecânico",
  "Firmware README and sources": "README e código-fonte do firmware",
  "Over-the-air update assessment": "Avaliação da atualização pela rede",
  "CI and deploy workflow definitions":
    "Definições dos workflows de CI e de deploy",
  "Brand assets": "Materiais da marca",
  // delphos
  "A platform that orchestrates AI agents over private documents with retrieval-augmented generation.":
    "Uma plataforma que orquestra agentes de IA sobre documentos privados, com geração aumentada por recuperação (RAG).",
  "Solo work during an internship": "Trabalho individual durante um estágio",
  "Rust, Java, Python": "Rust, Java, Python",
  "Deployed as a pilot": "Implantado como piloto",
  "Delphos is a platform for semantic search over private documents (retrieval-augmented generation, RAG), combined with orchestration of AI agents.":
    "O Delphos é uma plataforma de busca semântica em documentos privados (geração aumentada por recuperação, RAG), combinada com a orquestração de agentes de IA.",
  "RAG with AI agents": "RAG com agentes de IA",
  "I built it during my software engineering internship at Alfabra Elevadores, where it was deployed as a pilot.":
    "Construí o Delphos durante meu estágio em engenharia de software na Alfabra Elevadores, onde foi implantado como piloto.",
  "An internship pilot": "Um piloto de estágio",
  "A user uploads documents, configures an agent with behaviour instructions and chats with it. Answers are meant to be grounded in the indexed documents, with traceability and an audit trail.":
    "O usuário envia documentos, configura um agente com instruções de comportamento e conversa com ele. As respostas devem se basear nos documentos indexados, com rastreabilidade e trilha de auditoria.",
  "Upload, configure, chat": "Enviar, configurar, conversar",
  "I wanted people to query a knowledge base through agents they configure, with answers that cite the documents they came from.":
    "Quis que as pessoas consultassem uma base de conhecimento por meio de agentes que elas mesmas configuram, com respostas que citam os documentos de onde vieram.",
  "Answers that cite their sources": "Respostas que citam as fontes",
  "I developed the system on my own, under supervision.":
    "Desenvolvi o sistema sozinho, sob supervisão.",
  "Solo, under supervision": "Individual, sob supervisão",
  "A Next.js frontend talks through a reverse proxy to a Java Spring Boot core API that handles JWT authentication, role-based access and metadata.":
    "Um frontend em Next.js fala, por um proxy reverso, com uma API central em Java e Spring Boot, que cuida da autenticação JWT, do acesso por perfis e dos metadados.",
  "Next.js and a Java core API": "Next.js e uma API central em Java",
  "PostgreSQL with pgvector stores data and embeddings, an S3-compatible store holds uploads and RabbitMQ carries jobs. Rust services handle ingestion, embeddings, retrieval and answers, and a Python worker runs the agents.":
    "O PostgreSQL com pgvector guarda dados e embeddings, um armazenamento compatível com S3 guarda os envios e o RabbitMQ transporta as tarefas. Serviços em Rust cuidam da ingestão, dos embeddings, da recuperação e das respostas, e um worker em Python executa os agentes.",
  "Queues, vectors and Rust services": "Filas, vetores e serviços em Rust",
  "Embeddings and answers come from Google Vertex AI (Gemini), with a documented fallback through Google AI Studio to an optional local Ollama provider.":
    "Os embeddings e as respostas vêm do Google Vertex AI (Gemini), com um fallback documentado pelo Google AI Studio até um provedor local opcional, o Ollama.",
  "Vertex AI, with fallbacks": "Vertex AI, com fallbacks",
  "I added protection against prompt injection: a local rule-based check and explicit delimiters that keep user and retrieved text apart from instructions, rejecting suspicious input before any model call.":
    "Acrescentei proteção contra injeção de prompt: uma verificação local por regras e delimitadores explícitos que mantêm o texto do usuário e o texto recuperado separados das instruções, rejeitando entradas suspeitas antes de qualquer chamada ao modelo.",
  "Prompt-injection checks": "Verificação contra injeção de prompt",
  "Failed ingestion jobs go to a dead-letter path with an API to inspect them, so a bad document does not silently block the pipeline.":
    "As tarefas de ingestão que falham vão para uma fila de mensagens mortas (dead-letter), com uma API para inspecioná-las, então um documento ruim não bloqueia o pipeline em silêncio.",
  "A dead-letter path": "Uma fila para o que falha",
  "CI builds and tests each module and builds a Docker image for every service. The deploy pipeline authenticates through short-lived OIDC credentials instead of stored keys.":
    "O CI compila e testa cada módulo e gera uma imagem Docker para cada serviço. O pipeline de deploy se autentica com credenciais OIDC de curta duração, em vez de chaves armazenadas.",
  "CI per module, OIDC deploys": "CI por módulo, deploys com OIDC",
  "I wrote each feature as a spec with requirements, a roadmap and a progress log before building it.":
    "Escrevi cada funcionalidade como uma especificação, com requisitos, roteiro e registro de progresso, antes de construí-la.",
  "A spec before each feature":
    "Uma especificação antes de cada funcionalidade",
  "The Rust retrieval and embedding services include provider code for Vertex AI and Ollama, matching the documented fallback.":
    "Os serviços de recuperação e de embeddings em Rust incluem código de provedor para Vertex AI e Ollama, de acordo com o fallback documentado.",
  "Code for both providers": "Código para os dois provedores",
  "My rebuild plan notes that the multi-language version proved the product in about two months.":
    "Meu plano de reconstrução registra que a versão em várias linguagens provou o produto em cerca de dois meses.",
  "Proved in about two months": "Provado em cerca de dois meses",
  "A rebuild of Delphos in Python on Google ADK is planned; its repository holds documentation only and no application code.":
    "Está planejada uma reconstrução do Delphos em Python com o Google ADK; o repositório dela tem só documentação, sem código da aplicação.",
  "A rebuild in planning": "Uma reconstrução em planejamento",
  "Diagram: a web app calls the core API, which stores uploads in object storage and sends jobs through RabbitMQ to Rust workers for ingestion and retrieval and a Python worker for agents. The Rust workers use PostgreSQL with pgvector, and the workers call Vertex AI, with Google AI Studio and Ollama as fallback.":
    "Diagrama: um aplicativo web chama a API central, que guarda os envios em um armazenamento de objetos e manda tarefas pelo RabbitMQ para workers em Rust, de ingestão e recuperação, e para um worker em Python, dos agentes. Os workers em Rust usam PostgreSQL com pgvector, e os workers chamam o Vertex AI, com Google AI Studio e Ollama como fallback.",
  "A simplified view of the architecture.":
    "Uma visão simplificada da arquitetura.",
  "Answers that cite sources": "Respostas que citam fontes",
  "Agents answer from indexed private documents, meant to cite where each answer came from.":
    "Os agentes respondem a partir de documentos privados indexados e devem citar de onde veio cada resposta.",
  "A local rule-based check rejects suspicious input before any model call.":
    "Uma verificação local por regras rejeita entradas suspeitas antes de qualquer chamada ao modelo.",
  "Rust, Java and Python": "Rust, Java e Python",
  "Rust services ingest and retrieve, a Java API handles access, a Python worker runs the agents.":
    "Serviços em Rust ingerem e recuperam, uma API em Java cuida do acesso, um worker em Python executa os agentes.",
  "Piloted at Alfabra": "Piloto na Alfabra",
  "I built it during my internship at Alfabra Elevadores, where it was deployed as a pilot.":
    "Construí o Delphos durante meu estágio na Alfabra Elevadores, onde foi implantado como piloto.",
  "The Delphos symbol: a Greek column whose flutes rise as vapor and curl into its capital.":
    "O símbolo do Delphos: uma coluna grega cujas caneluras sobem como vapor e se enrolam no capitel.",
  "Feature specs, roadmaps and progress logs":
    "Especificações, roteiros e registros de progresso das funcionalidades",
  "Deployment notes": "Notas de implantação",
  "Rebuild plan: overview, domain and roadmap":
    "Plano de reconstrução: visão geral, domínio e roteiro",
  // up-barber
  "A team project for a self-service barbershop: a payment API and a revenue dashboard.":
    "Um projeto em equipe para uma barbearia de autoatendimento: uma API de pagamentos e um painel de faturamento.",
  "Team project: manager dashboard, tests and documentation":
    "Projeto em equipe: painel do gestor, testes e documentação",
  "Kotlin Multiplatform, Java, JUnit": "Kotlin Multiplatform, Java, JUnit",
  "Course project, dashboard on sample data":
    "Projeto do curso, painel com dados de exemplo",
  "UP Barber is a self-service system for barbershops, inspired by fast-food kiosks: customers book and pay through a mobile app that consumes a REST API.":
    "O UP Barber é um sistema de autoatendimento para barbearias, inspirado nos totens de fast-food: os clientes agendam e pagam por um aplicativo móvel que consome uma API REST.",
  "A self-service barbershop": "Uma barbearia de autoatendimento",
  "It was a team project, the fifth-semester integrative project of my software development degree. I built the manager dashboard and wrote the tests and the documentation; the API and the mobile app are the team's work.":
    "Foi um projeto em equipe, o projeto integrador do quinto semestre do meu curso de desenvolvimento de software. Construí o painel do gestor e escrevi os testes e a documentação; a API e o aplicativo móvel são trabalho da equipe.",
  "A team project": "Um projeto em equipe",
  "The aim was autonomous booking and Pix payment for customers, and a revenue view for the business.":
    "O objetivo era agendamento autônomo e pagamento por Pix para os clientes, e uma visão do faturamento para o negócio.",
  "Booking, Pix and revenue": "Agendamento, Pix e faturamento",
  "I wrote the web dashboard for managers; its repository holds only my commits.":
    "Escrevi o painel web para os gestores; o repositório dele tem só commits meus.",
  "The manager dashboard": "O painel do gestor",
  "In the API I added unit tests for the service layer and a JaCoCo coverage setup, and I wrote the project documentation.":
    "Na API, acrescentei testes unitários para a camada de serviço e a configuração de cobertura com JaCoCo, e escrevi a documentação do projeto.",
  "Tests and documentation": "Testes e documentação",
  "The API itself and the mobile app are the team's work.":
    "A API em si e o aplicativo móvel são trabalho da equipe.",
  "The team's API and app": "A API e o aplicativo da equipe",
  "The system has three pieces: a Spring Boot REST API with a relational database and Pix payments through a provider SDK, a customer mobile app, and the dashboard.":
    "O sistema tem três partes: uma API REST em Spring Boot com banco de dados relacional e pagamentos por Pix pelo SDK de um provedor, um aplicativo móvel para o cliente e o painel.",
  "Three pieces": "Três partes",
  "The dashboard is a Kotlin Multiplatform Compose app compiled to WebAssembly. It reads services and barbers from the API with a typed Ktor client.":
    "O painel é um aplicativo Compose em Kotlin Multiplatform compilado para WebAssembly. Ele lê serviços e barbeiros da API com um cliente Ktor tipado.",
  "Kotlin compiled to WebAssembly": "Kotlin compilado para WebAssembly",
  "Each dashboard screen has a view model that exposes its loading, error and data state as an immutable object over a coroutine flow.":
    "Cada tela do painel tem um view model que expõe o estado de carregamento, de erro e dos dados como um objeto imutável em um fluxo de corrotinas.",
  "Immutable screen state": "Estado imutável das telas",
  "I draw the charts directly on the Compose canvas instead of using a charting library. The source comment says this renders identically on web, Android and iOS without heavy external dependencies.":
    "Desenho os gráficos direto no canvas do Compose em vez de usar uma biblioteca de gráficos. O comentário no código diz que assim a imagem é idêntica na web, no Android e no iOS, sem dependências externas pesadas.",
  "Charts on the canvas": "Gráficos no canvas",
  "The dashboard shows the day's revenue, the number of services, the average ticket and a pie chart of revenue by payment method. The weekly bar chart still uses sample data.":
    "O painel mostra o faturamento do dia, o número de serviços, o ticket médio e um gráfico de pizza do faturamento por forma de pagamento. O gráfico de barras da semana ainda usa dados de exemplo.",
  "Revenue and payment views": "Faturamento e pagamentos",
  "It also lists, adds and removes barbers, and shows a service history from newest to oldest with a delete action.":
    "Também lista, adiciona e remove barbeiros, e mostra um histórico de serviços do mais novo ao mais antigo, com a opção de excluir.",
  "Barbers and history": "Barbeiros e histórico",
  "A browser-driven UI test checks that the dashboard loads its main elements and expects a locally running dashboard.":
    "Um teste de interface no navegador confere se o painel carrega os elementos principais e espera um painel rodando localmente.",
  "A browser UI test": "Um teste de interface no navegador",
  "The manager dashboard on a dark background with yellow accents: cards for the day's revenue, services and average ticket, a weekly revenue bar chart and a payment methods ring chart.":
    "O painel do gestor em fundo escuro com detalhes em amarelo: cartões com o faturamento do dia, os serviços e o ticket médio, um gráfico de barras do faturamento da semana e um gráfico de rosca das formas de pagamento.",
  "The manager dashboard, running with sample data.":
    "O painel do gestor, com dados de exemplo.",
  "The service history screen: a table with date, client, service, payment method, price and status for each service.":
    "A tela do histórico de serviços: uma tabela com data, cliente, serviço, forma de pagamento, preço e situação de cada serviço.",
  "The service history, running with sample data.":
    "O histórico de serviços, com dados de exemplo.",
  "The UP Barber logo: the letters u and p joined in one gold stroke.":
    "O logotipo do UP Barber: as letras u e p unidas em um único traço dourado.",
  "My part of a team project": "Minha parte em um projeto de equipe",
  "I built the manager dashboard and wrote the tests and the documentation.":
    "Construí o painel do gestor e escrevi os testes e a documentação.",
  "Kotlin in the browser": "Kotlin no navegador",
  "A Compose Multiplatform dashboard compiled to WebAssembly, with a typed Ktor client.":
    "Um painel em Compose Multiplatform compilado para WebAssembly, com um cliente Ktor tipado.",
  "Charts without a library": "Gráficos sem biblioteca",
  "Drawn on the Compose canvas, so they render the same on web, Android and iOS.":
    "Desenhados no canvas do Compose, então ficam iguais na web, no Android e no iOS.",
  "Tested API services": "Serviços da API testados",
  "Unit tests for the API's service layer, with JaCoCo coverage.":
    "Testes unitários para a camada de serviço da API, com cobertura JaCoCo.",
  "The author's own statement of his part, given on 2026-12-22":
    "Declaração do próprio autor sobre a parte dele, dada em 2026-12-22",
  "API repository": "Repositório da API",
  "API README": "README da API",
  "API commits": "Commits da API",
  "Service-layer test file": "Arquivo de testes da camada de serviço",
  "Dashboard repository": "Repositório do painel",
  "Dashboard contributor graph": "Gráfico de contribuidores do painel",
  "Dashboard build file": "Arquivo de build do painel",
  "Dashboard HTTP client": "Cliente HTTP do painel",
  "Dashboard view model": "View model do painel",
  "Dashboard charts": "Gráficos do painel",
  "Dashboard barbers screen": "Tela de barbeiros do painel",
  "Dashboard UI test": "Teste de interface do painel",
  // portfolio-gisele
  "A photography portfolio site whose gallery is managed in a CMS, built with Next.js and Sanity.":
    "Um site de portfólio de fotografia com a galeria gerenciada em um CMS, feito com Next.js e Sanity.",
  "Solo work": "Trabalho individual",
  "Next.js, TypeScript, Sanity": "Next.js, TypeScript, Sanity",
  "Deployed and public": "Publicado e aberto ao público",
  "A showcase website for an independent photographer, with institutional and legal pages and a portfolio of works and categories managed in a CMS.":
    "Um site de apresentação para uma fotógrafa independente, com páginas institucionais e legais e um portfólio de trabalhos e categorias gerenciado em um CMS.",
  "A photographer's showcase": "A vitrine de uma fotógrafa",
  "I rebuilt it from an existing Framer prototype, using one written design contract per page.":
    "Reconstruí o site a partir de um protótipo que já existia no Framer, com um contrato de design escrito para cada página.",
  "From a Framer prototype": "A partir de um protótipo no Framer",
  "I aimed to turn a visit into a direct contact by showing real work and social proof, without an aggressive sales pitch.":
    "Busquei transformar uma visita em contato direto, mostrando trabalho real e prova social, sem um discurso de venda agressivo.",
  "Visits into contacts": "De visitas a contatos",
  "I designed and built the site on my own: the design contracts, scaffold, CMS schema, pages, accessibility and SEO.":
    "Projetei e construí o site sozinho: os contratos de design, a estrutura inicial, o esquema do CMS, as páginas, a acessibilidade e o SEO.",
  "Designed and built alone": "Projetado e construído sozinho",
  "It is a Next.js 16 App Router site with React 19, TypeScript and Tailwind CSS 4. Content lives in Sanity and is read through `next-sanity`.":
    "É um site em Next.js 16 com App Router, React 19, TypeScript e Tailwind CSS 4. O conteúdo fica no Sanity e é lido pelo `next-sanity`.",
  "Next.js 16 and Sanity": "Next.js 16 e Sanity",
  "Sanity schemas define portfolio works, categories and legal pages, and the Sanity Studio is embedded in the site.":
    "Esquemas do Sanity definem os trabalhos do portfólio, as categorias e as páginas legais, e o Sanity Studio fica embutido no site.",
  "Studio inside the site": "Studio dentro do site",
  "The portfolio is revalidated every 60 seconds, and images are served from the CMS's CDN.":
    "O portfólio é revalidado a cada 60 segundos, e as imagens são servidas pela CDN do CMS.",
  "Fresh every 60 seconds": "Atualizado a cada 60 segundos",
  "The visual direction is editorial and near-monochrome, with a single neutral typeface, so the photographs carry the visual weight. The design notes record this as deliberate.":
    "A direção visual é editorial e quase monocromática, com uma única fonte neutra, para que as fotografias tenham o peso visual. As notas de design registram essa escolha como deliberada.",
  "The photos carry the weight": "As fotos têm o peso",
  "Works and categories live in a CMS so they can be managed without code changes. I kept a blog out of the first release.":
    "Trabalhos e categorias ficam em um CMS para serem gerenciados sem mudar o código. Deixei um blog fora da primeira versão.",
  "Content in a CMS": "Conteúdo em um CMS",
  "Idempotent seed and verification scripts create and validate the CMS documents.":
    "Scripts idempotentes de carga e de verificação criam e validam os documentos do CMS.",
  "Idempotent seed scripts": "Scripts de carga idempotentes",
  "I added accessibility fixes, complete SEO metadata, a sitemap and robots rules, and support for the reduced-motion preference.":
    "Acrescentei correções de acessibilidade, metadados completos de SEO, um sitemap e regras de robots, e suporte à preferência por menos movimento.",
  "Accessibility and SEO": "Acessibilidade e SEO",
  "Smooth scrolling, a custom cursor and loading skeletons for the portfolio section round out the interface.":
    "Rolagem suave, um cursor próprio e esqueletos de carregamento na seção do portfólio completam a interface.",
  "Interface details": "Detalhes da interface",
  "The site is deployed and public.":
    "O site está publicado e é aberto ao público.",
  "The site's home page on a desktop: the name Gisele Tavares in large white letters over a close-up portrait, with the photography categories below.":
    "A página inicial do site em um computador: o nome Gisele Tavares em grandes letras brancas sobre um retrato em close, com as categorias de fotografia embaixo.",
  "The home page on a desktop.": "A página inicial em um computador.",
  "The site's home page on a phone: the same portrait in a tall frame, with the name and categories at the bottom.":
    "A página inicial do site em um celular: o mesmo retrato em um quadro alto, com o nome e as categorias na parte de baixo.",
  "The home page on a phone.": "A página inicial em um celular.",
  "The Gisele Tavares monogram: the letters G and T in white on black.":
    "O monograma de Gisele Tavares: as letras G e T em branco sobre preto.",
  "The site is live and anyone can visit it.":
    "O site está no ar e qualquer pessoa pode visitá-lo.",
  "A gallery managed in a CMS": "Uma galeria gerenciada em um CMS",
  "Works and categories live in Sanity, so they change without code.":
    "Trabalhos e categorias ficam no Sanity, então mudam sem código.",
  "Accessibility fixes, full SEO metadata, a sitemap and reduced-motion support.":
    "Correções de acessibilidade, metadados completos de SEO, um sitemap e suporte a menos movimento.",
  "I rebuilt it from a Framer prototype, with one written design contract per page.":
    "Reconstruí o site a partir de um protótipo no Framer, com um contrato de design escrito para cada página.",
  "Design direction and page contracts":
    "Direção de design e contratos das páginas",
  "Gisele Tavares website": "Site de Gisele Tavares",
  // tools
  "Gisele Tavares Portfolio is a Next.js 16 site in TypeScript with React 19, and the Delphos frontend pairs it with Next.js and React. The Vetor repository is TypeScript too.":
    "O Gisele Tavares Portfolio é um site em Next.js 16 com TypeScript e React 19, e o frontend do Delphos o combina com Next.js e React. O repositório do Vetor também é em TypeScript.",
  "Caféy's backend is a Kotlin Spring Boot service, and its apps share one Kotlin Multiplatform codebase. UP Barber's manager dashboard is a Kotlin Multiplatform Compose app.":
    "O backend do Caféy é um serviço em Kotlin e Spring Boot, e os aplicativos dele compartilham uma base de código em Kotlin Multiplatform. O painel do gestor do UP Barber é um aplicativo Compose em Kotlin Multiplatform.",
  "In Delphos the core API is Java with Spring Boot and handles JWT authentication, role-based access and metadata. UP Barber's REST API is Java with Spring Boot as well.":
    "No Delphos, a API central é em Java com Spring Boot e cuida da autenticação JWT, do acesso por perfis e dos metadados. A API REST do UP Barber também é em Java com Spring Boot.",
  "Rust services handle ingestion, embeddings, retrieval and answers in Delphos.":
    "Serviços em Rust cuidam da ingestão, dos embeddings, da recuperação e das respostas no Delphos.",
  "A Python worker runs the agents in Delphos.":
    "Um worker em Python executa os agentes no Delphos.",
  "The firmware of the Caféy base is C++, running on an ESP32.":
    "O firmware da base do Caféy é em C++ e roda em um ESP32.",
  "Delphos has a Next.js frontend that talks through a reverse proxy to its core API. Gisele Tavares Portfolio is a Next.js 16 App Router site.":
    "O Delphos tem um frontend em Next.js que fala com a API central por um proxy reverso. O Gisele Tavares Portfolio é um site em Next.js 16 com App Router.",
  "Gisele Tavares Portfolio runs React 19 on the Next.js 16 App Router, and the Delphos frontend is a Next.js and React app that talks to the core API through a reverse proxy.":
    "O Gisele Tavares Portfolio roda React 19 no App Router do Next.js 16, e o frontend do Delphos é um aplicativo em Next.js e React que fala com a API central por um proxy reverso.",
  "Gisele Tavares Portfolio uses Tailwind CSS 4 with React 19 and TypeScript.":
    "O Gisele Tavares Portfolio usa Tailwind CSS 4 com React 19 e TypeScript.",
  "Caféy has a Kotlin Spring Boot backend that ingests the device's messages and serves the REST API. In Delphos a Java Spring Boot core API handles JWT authentication, role-based access and metadata. UP Barber has a Spring Boot REST API.":
    "O Caféy tem um backend em Kotlin e Spring Boot que ingere as mensagens do dispositivo e serve a API REST. No Delphos, uma API central em Java e Spring Boot cuida da autenticação JWT, do acesso por perfis e dos metadados. O UP Barber tem uma API REST em Spring Boot.",
  "Caféy's Kotlin Spring Boot backend ingests the device's messages into PostgreSQL. Delphos keeps its data and embeddings in PostgreSQL with pgvector, and UP Barber's API uses it as its relational database.":
    "O backend do Caféy, em Kotlin e Spring Boot, ingere as mensagens do dispositivo no PostgreSQL. O Delphos guarda os dados e os embeddings no PostgreSQL com pgvector, e a API do UP Barber o usa como banco de dados relacional.",
  "Delphos uses PostgreSQL with pgvector to store data and embeddings.":
    "O Delphos usa PostgreSQL com pgvector para guardar dados e embeddings.",
  "Versions the PostgreSQL schema of Caféy's Kotlin Spring Boot backend.":
    "Versiona o esquema PostgreSQL do backend do Caféy, em Kotlin e Spring Boot.",
  "RabbitMQ carries the jobs in Delphos.":
    "O RabbitMQ transporta as tarefas no Delphos.",
  "Embeddings and answers in Delphos come from Google Vertex AI (Gemini), with a documented fallback through Google AI Studio.":
    "Os embeddings e as respostas do Delphos vêm do Google Vertex AI (Gemini), com um fallback documentado pelo Google AI Studio.",
  "Delphos documents an optional local Ollama provider as the last fallback for embeddings and answers.":
    "O Delphos documenta um provedor local opcional, o Ollama, como último fallback para embeddings e respostas.",
  "The Caféy apps share one Kotlin Multiplatform codebase for Android, desktop and web. The UP Barber dashboard is a Kotlin Multiplatform Compose app compiled to WebAssembly.":
    "Os aplicativos do Caféy compartilham uma base de código em Kotlin Multiplatform para Android, desktop e web. O painel do UP Barber é um aplicativo Compose em Kotlin Multiplatform compilado para WebAssembly.",
  "The UP Barber dashboard reads services and barbers from the API with a typed Ktor client.":
    "O painel do UP Barber lê serviços e barbeiros da API com um cliente Ktor tipado.",
  "The Caféy device is an ESP32. It drives a solid-state relay and reads a button with an RGB light ring and a temperature and humidity sensor.":
    "O dispositivo do Caféy é um ESP32. Ele aciona um relé de estado sólido e lê um botão com anel de luz RGB e um sensor de temperatura e umidade.",
  "The Caféy firmware is C++ on ESP-IDF.":
    "O firmware do Caféy é em C++ sobre ESP-IDF.",
  "The Caféy firmware runs on FreeRTOS.":
    "O firmware do Caféy roda sobre o FreeRTOS.",
  "The Caféy device talks over MQTT with mutual TLS, publishing state, health and brew events and receiving commands and schedules.":
    "O dispositivo do Caféy fala por MQTT com TLS mútuo, publica estado, saúde e eventos de preparo e recebe comandos e agendamentos.",
  "The Caféy electronic schematic was drawn in KiCad.":
    "O esquemático eletrônico do Caféy foi desenhado no KiCad.",
  "The Caféy device connects to AWS IoT Core, which carries the MQTT messages that the backend ingests.":
    "O dispositivo do Caféy se conecta ao AWS IoT Core, que transporta as mensagens MQTT que o backend ingere.",
  "Caféy's CI builds the firmware in an ESP-IDF container. Delphos builds a Docker image for every service and runs on Docker Compose, and UP Barber's API runs with Docker and PostgreSQL.":
    "O CI do Caféy compila o firmware em um contêiner ESP-IDF. O Delphos gera uma imagem Docker para cada serviço e roda em Docker Compose, e a API do UP Barber roda com Docker e PostgreSQL.",
  "Caféy's CI builds the firmware, tests the backend and apps, lints, and deploys the backend and web app. In Delphos it builds and tests each module and deploys with short-lived OIDC credentials instead of stored keys.":
    "O CI do Caféy compila o firmware, testa o backend e os aplicativos, roda o lint e publica o backend e o aplicativo web. No Delphos, compila e testa cada módulo e faz o deploy com credenciais OIDC de curta duração, em vez de chaves armazenadas.",
  "Hosts the public Gisele Tavares Portfolio site.":
    "Hospeda o site público Gisele Tavares Portfolio.",
  "The content of Gisele Tavares Portfolio lives in Sanity and is read through next-sanity.":
    "O conteúdo do Gisele Tavares Portfolio fica no Sanity e é lido pelo next-sanity.",
  "The unit tests for the service layer of UP Barber's API are written with JUnit.":
    "Os testes unitários da camada de serviço da API do UP Barber são escritos com JUnit.",
  "Measures the coverage of the unit tests for the service layer of UP Barber's API.":
    "Mede a cobertura dos testes unitários da camada de serviço da API do UP Barber.",
  "The runtime for Vetor's skills and inspection scripts.":
    "O ambiente de execução das skills e dos scripts de inspeção do Vetor.",
  "Connects Vetor to GitHub issues and pull requests.":
    "Conecta o Vetor a issues e pull requests do GitHub.",
  "In Vetor each issue worker works in a worktree prepared by the worktree-create skill.":
    "No Vetor, cada worker trabalha em uma worktree preparada pela skill worktree-create.",
};
