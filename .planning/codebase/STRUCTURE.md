# Codebase Structure

**Analysis Date:** 2026-01-25

## Directory Layout

```
clawdbot/
├── src/                          # TypeScript source code (~2,418 files)
│   ├── entry.ts                  # CLI binary entry point (respawning wrapper)
│   ├── index.ts                  # Main exports and programmatic entry
│   ├── cli/                      # CLI wiring, commands, dependency injection
│   │   ├── program/              # Commander.js program builder
│   │   ├── commands/             # Individual command implementations
│   │   ├── run-main.ts           # Main CLI runner after entry respawn
│   │   ├── deps.ts               # Dependency injection for send functions
│   │   └── ...                   # CLI utilities (prompt, wait, profile, etc.)
│   ├── commands/                 # Command implementations (agent, gateway, send, etc.)
│   │   ├── agent/                # Agent-related commands
│   │   ├── gateway-status/       # Gateway status command
│   │   ├── channels/             # Channel commands
│   │   ├── models/               # Model selection commands
│   │   ├── onboarding/           # Setup wizard
│   │   └── ...
│   ├── gateway/                  # WebSocket gateway server
│   │   ├── server.impl.ts        # Main gateway server logic
│   │   ├── server-*.ts           # Feature modules (channels, cron, lanes, etc.)
│   │   ├── server/               # Gateway HTTP/WS handlers and health
│   │   ├── protocol/             # Message protocol definitions
│   │   └── server-methods/       # RPC method handlers
│   ├── agents/                   # Agent execution and configuration
│   │   ├── pi-embedded-runner/   # PI agent core runner
│   │   ├── cli-runner/           # CLI backend runner
│   │   ├── skills/               # Agent skill loading and registration
│   │   ├── tools/                # Tool schema definitions
│   │   ├── auth-profiles/        # Auth mechanism configuration
│   │   ├── schema/               # Common types and schemas
│   │   └── ...                   # System prompt, model selection, etc.
│   ├── channels/                 # Channel abstraction and plugins
│   │   ├── plugins/              # Plugin registry and helpers
│   │   │   ├── outbound/         # Outbound adapters per channel
│   │   │   ├── actions/          # Channel-specific actions (Discord reactions, etc.)
│   │   │   ├── normalize/        # Message normalization
│   │   │   └── ...
│   │   ├── allowlists/           # Allowlist/blocklist matching logic
│   │   ├── dock.ts               # Channel plugin accessor (shared code barrier)
│   │   └── registry.ts           # Channel registry normalization
│   ├── telegram/                 # Telegram channel implementation
│   │   ├── bot.ts                # Bot creation, handlers, message dispatch
│   │   ├── monitor.ts            # Inbound message polling
│   │   ├── send.ts               # Outbound message sending
│   │   └── ...
│   ├── discord/                  # Discord channel implementation
│   │   ├── monitor/              # WebSocket event listener
│   │   ├── send.ts               # Outbound message sending
│   │   └── ...
│   ├── slack/                    # Slack channel implementation
│   │   ├── monitor/              # Event API listener
│   │   └── ...
│   ├── signal/                   # Signal channel implementation
│   │   ├── monitor/              # Message polling
│   │   ├── send.ts               # Outbound sending
│   │   └── ...
│   ├── imessage/                 # iMessage channel implementation (macOS only)
│   │   ├── monitor/              # Native bridge listener
│   │   └── ...
│   ├── web/                      # WhatsApp Web (Baileys) implementation
│   │   ├── inbound/              # WebSocket listener, message normalization
│   │   ├── auto-reply/           # Web-specific auto-reply handling
│   │   └── ...
│   ├── whatsapp/                 # Placeholder/legacy WhatsApp (use web/ instead)
│   ├── infra/                    # Infrastructure & cross-cutting concerns
│   │   ├── outbound/             # Outbound delivery pipeline
│   │   │   ├── deliver.ts        # Message chunking and channel dispatching
│   │   │   ├── payloads.ts       # Payload normalization
│   │   │   └── ...
│   │   ├── env.ts                # Environment variable normalization
│   │   ├── ports.ts              # Port availability and management
│   │   ├── binaries.ts           # Binary resolution (ffmpeg, etc.)
│   │   ├── exec.ts               # Child process execution
│   │   ├── diagnostic-events.ts  # Diagnostic event tracing
│   │   └── ...
│   ├── config/                   # Configuration loading and validation
│   │   ├── config.ts             # Main config loader and types
│   │   ├── zod-schema.*.ts       # Zod validation schemas (agent, runtime, etc.)
│   │   ├── sessions.ts           # Session storage and transcript management
│   │   ├── types.*.ts            # Channel-specific config types (Telegram, Slack, etc.)
│   │   └── ...
│   ├── auto-reply/               # Auto-reply engine and directive extraction
│   │   ├── reply/                # Reply configuration and directives
│   │   │   ├── exec.ts           # Exec directive parsing
│   │   │   ├── queue.ts          # Queue directive parsing
│   │   │   └── ...
│   │   ├── chunk.ts              # Message chunking strategies
│   │   └── ...
│   ├── routing/                  # Message routing and session key resolution
│   │   ├── resolve-route.ts      # Main routing logic (peer matching)
│   │   ├── session-key.ts        # Session key generation
│   │   └── bindings.ts           # Binding configuration parsing
│   ├── plugins/                  # Plugin runtime and lifecycle
│   │   ├── runtime.ts            # Global plugin registry state
│   │   ├── registry.ts           # Plugin registry types and interfaces
│   │   └── ...
│   ├── memory/                   # Memory/vector DB integration
│   │   └── ...
│   ├── media/                    # Media processing pipelines
│   │   └── ...
│   ├── media-understanding/      # Vision/audio providers
│   │   ├── providers/            # Anthropic, Google, OpenAI, etc.
│   │   └── ...
│   ├── providers/                # LLM provider integrations
│   │   ├── github-copilot-*.ts   # GitHub Copilot OAuth/models
│   │   └── ...
│   ├── browser/                  # Browser automation (Puppeteer/Playwright)
│   │   ├── routes/               # Browser action routes
│   │   └── ...
│   ├── canvas-host/              # Canvas rendering (a2ui bundle)
│   │   └── a2ui/                 # A2UI assets (bundled at build time)
│   ├── tui/                      # Terminal UI (TUI) components
│   │   ├── components/           # TUI widgets
│   │   └── theme/                # ANSI theme palette
│   ├── logging/                  # Structured logging framework
│   │   ├── subsystem.ts          # Pino subsystem loggers
│   │   └── ...
│   ├── terminal/                 # Terminal utilities
│   │   ├── palette.ts            # Shared ANSI color palette
│   │   ├── table.ts              # ANSI-safe table formatting
│   │   └── ...
│   ├── sessions/                 # Session file I/O helpers
│   │   └── ...
│   ├── hooks/                    # Hook system (bundled + user-defined)
│   │   ├── bundled/              # Built-in hooks (session-memory, etc.)
│   │   └── ...
│   ├── security/                 # Security utilities
│   │   └── ...
│   ├── shared/                   # Shared utilities
│   │   ├── text/                 # Text processing helpers
│   │   └── ...
│   ├── cron/                     # Cron job execution
│   │   ├── service/              # Cron scheduler
│   │   └── isolated-agent/       # Isolated agent runner for cron
│   ├── daemon/                   # Daemon/background service mode
│   │   └── ...
│   ├── acp/                      # Apple-specific (macOS/iOS) integration
│   │   └── ...
│   ├── macos/                    # macOS app integration
│   │   └── ...
│   ├── process/                  # Process management utilities
│   │   ├── exec.ts               # Child process execution
│   │   ├── child-process-bridge.ts # Process bridge for relay
│   │   └── ...
│   ├── utils.ts                  # Common utility functions
│   ├── globals.ts                # Global state and setup
│   ├── runtime.ts                # Runtime environment interface
│   └── ...
├── extensions/                   # Workspace plugin packages
│   ├── memory-lancedb/           # LanceDB memory extension
│   ├── zalo/                     # Zalo channel plugin
│   ├── zalouser/                 # Zalo user channel plugin
│   ├── msteams/                  # MS Teams channel plugin
│   ├── matrix/                   # Matrix/Element channel plugin
│   ├── tlon/                     # Tlon/Urbit channel plugin
│   └── ...
├── apps/                         # Native app implementations
│   ├── macos/                    # macOS Swift/SwiftUI app
│   ├── ios/                      # iOS Swift/SwiftUI app
│   └── android/                  # Android Kotlin/Compose app
├── ui/                           # Web UI (React/TypeScript)
│   ├── src/                      # React components, views, controllers
│   │   ├── ui/                   # UI component library
│   │   ├── components/           # Page components
│   │   ├── controllers/          # State controllers
│   │   ├── data/                 # Data fetching hooks
│   │   └── views/                # Page views
│   └── ...
├── docs/                         # Documentation
│   ├── channels/                 # Channel documentation
│   ├── providers/                # LLM provider docs
│   ├── gateway/                  # Gateway docs
│   ├── platforms/                # Platform-specific (Mac, iOS, etc.)
│   ├── cli/                      # CLI reference
│   └── ...
├── test/                         # Test utilities and fixtures
│   ├── mocks/                    # Mock implementations
│   ├── fixtures/                 # Test data
│   ├── helpers/                  # Test helper functions
│   └── ...
├── scripts/                      # Build and utility scripts
│   ├── run-node.mjs              # Dev runner
│   ├── test-parallel.mjs         # Test runner
│   ├── package-mac-app.sh        # macOS app packaging
│   └── ...
├── Swabble/                      # macOS voice app (separate Swift project)
│   ├── Sources/                  # Swift sources
│   └── ...
├── package.json                  # Root package manifest
├── tsconfig.json                 # TypeScript config
├── vitest.config.ts              # Vitest test config
└── CLAUDE.md                     # Project guidelines
```

## Directory Purposes

**src/cli/**
- Purpose: All CLI wiring, command definitions, and command-line utilities
- Contains: Commander.js program builder, subcommand implementations, argument parsing, CLI-specific prompts, dependency injection
- Key files: `program/build-program.ts`, `run-main.ts`, `deps.ts`

**src/gateway/**
- Purpose: Central WebSocket gateway server and supporting infrastructure
- Contains: Server startup, channel management, agent execution routing, health/discovery endpoints, TLS setup, browser Control UI
- Key files: `server.impl.ts` (main), `server-channels.ts`, `server-lanes.ts`, `server-chat.ts`

**src/agents/**
- Purpose: Agent execution (PI agent core or CLI backend), model selection, system prompts, tool management
- Contains: Agent runners, skill loading, tool schemas, auth profiles, session management
- Key files: `pi-embedded-runner/run.ts`, `model-selection.ts`, `system-prompt.ts`

**src/channels/**
- Purpose: Channel abstraction layer and plugin registry
- Contains: Channel docking, plugin discovery, outbound adapters, allowlist logic, message normalization
- Key files: `dock.ts`, `plugins/index.ts`, `registry.ts`

**src/telegram/, src/discord/, src/slack/, etc.**
- Purpose: Platform-specific channel implementations
- Contains: Platform API integration (polling, WebSocket, webhooks), message monitors, outbound send functions, native command handlers
- Key files: `monitor.ts`, `send.ts`, `bot.ts` or handlers

**src/infra/outbound/**
- Purpose: Message delivery pipeline from agent response to channel
- Contains: Payload normalization, text chunking, media handling, per-channel routing
- Key files: `deliver.ts` (main), `payloads.ts`, `channel-adapters.ts`

**src/config/**
- Purpose: Configuration file loading, validation, runtime overrides
- Contains: Zod schemas, JSON5 parser, session storage, legacy migration logic
- Key files: `config.ts` (main), `zod-schema.ts`, `sessions.ts`

**src/routing/**
- Purpose: Route inbound messages to agents based on bindings config
- Contains: Peer matching (DM vs group), session key generation, account/binding resolution
- Key files: `resolve-route.ts`, `session-key.ts`, `bindings.ts`

**src/auto-reply/**
- Purpose: Extract and execute auto-reply directives from agent responses
- Contains: Directive extraction (exec, queue, thinking), message chunking strategies, templating
- Key files: `reply/get-reply.ts`, `chunk.ts`, `reply/directives.ts`

**src/plugins/**
- Purpose: Plugin runtime and lifecycle management
- Contains: Global plugin registry, plugin loader interface, hook/tool registration
- Key files: `runtime.ts`, `registry.ts`

**src/logging/**
- Purpose: Structured logging framework
- Contains: Pino logger setup, subsystem loggers, diagnostic events
- Key files: `subsystem.ts`, `diagnostic.ts`

**src/terminal/**
- Purpose: Terminal utilities and UI components
- Contains: ANSI color palette, table formatting, progress bars
- Key files: `palette.ts`, `table.ts`

**test/**
- Purpose: Test utilities and fixtures shared across test suite
- Contains: Mock implementations, test data, helper functions
- Key files: `fixtures/`, `mocks/`, `helpers/`

**extensions/**
- Purpose: Plugin workspace packages (independent npm packages)
- Contains: Channel plugins (Zalo, Matrix, MS Teams), memory extensions
- Key files: Per extension, `src/index.ts` or `plugin.ts`

**apps/macos/, apps/ios/, apps/android/**
- Purpose: Native app implementations
- Contains: Platform-specific code (Swift for macOS/iOS, Kotlin for Android)
- Key files: Per platform, see internal structure

**ui/**
- Purpose: Web-based UI for browser Control UI and web client
- Contains: React components, state management, chat views, config forms
- Key files: `src/ui/`, `src/components/`

**docs/**
- Purpose: User-facing documentation
- Contains: Channel setup guides, feature documentation, platform guides
- Key files: Root-relative paths, no `.md` suffix in internal links

## Key File Locations

**Entry Points:**
- `src/entry.ts`: CLI binary entry point (respawning wrapper)
- `src/index.ts`: Main module exports (programmatic entry)
- `src/cli/run-main.ts`: Actual CLI runner after entry respawn
- `src/gateway/server.impl.ts`: Gateway server startup function
- `src/commands/agent/run.ts`: Agent command runner

**Configuration:**
- `src/config/config.ts`: Main config loader, types
- `src/config/zod-schema.ts`: Primary Zod validation schema
- `src/config/paths.ts`: Config file paths, home directory resolution
- `src/config/sessions.ts`: Session file I/O

**Core Logic:**
- `src/agents/pi-embedded-runner/run.ts`: Agent execution
- `src/routing/resolve-route.ts`: Message routing
- `src/infra/outbound/deliver.ts`: Outbound delivery pipeline
- `src/auto-reply/reply/get-reply.ts`: Auto-reply extraction
- `src/channels/plugins/index.ts`: Channel plugin registry

**Testing:**
- `test/helpers/`: Test utilities
- `test/fixtures/`: Test data and mock factories
- `test/mocks/`: Mock implementations (e.g., mock config)

## Naming Conventions

**Files:**
- Kebab-case for file names (e.g., `user-profile.ts`, `channel-config.ts`)
- Test files: `*.test.ts` (unit tests, colocated with source)
- E2E tests: `*.e2e.test.ts`
- Type definitions: `*.types.ts`
- Schemas: `zod-schema*.ts`, `schema.ts`

**Directories:**
- Kebab-case for directory names (e.g., `src/auto-reply/`, `src/pi-embedded-runner/`)
- Feature directories group related files (e.g., `src/telegram/` for all Telegram code)
- Utilities grouped by domain (e.g., `src/infra/outbound/` for outbound-related infra)

**Types & Interfaces:**
- PascalCase for type/interface names (e.g., `ChannelPlugin`, `ResolvedAgentRoute`, `OutboundDeliveryResult`)
- Prefixes for specific patterns: `*Params` (function params), `*Options` (optional config), `*Result` (function return)

**Functions & Variables:**
- camelCase for functions and variables (e.g., `resolveRoute`, `createChannelHandler`, `listChannelPlugins`)
- Prefixes for specific patterns: `is*` (predicates), `create*` (factories), `load*` (I/O), `resolve*` (computation), `build*` (construction)

**Constants:**
- UPPER_SNAKE_CASE for constants (e.g., `DEFAULT_MAIN_KEY`, `CHAT_CHANNEL_ORDER`, `EXPERIMENTAL_WARNING_FLAG`)

**Exports:**
- Barrel files: `index.ts` re-exports public API from module
- Shared utilities: `dock.ts` as execution boundary (lightweight, shared code barrier)

## Where to Add New Code

**New Channel/Platform:**
- Implementation: `src/{platform-name}/` (e.g., `src/matrix/` for Matrix channel)
- Monitor: `src/{platform-name}/monitor.ts` (inbound message loop)
- Send: `src/{platform-name}/send.ts` (outbound sending)
- Plugin registration: Either built-in (register in `src/channels/plugins/index.ts`) or extension (`extensions/{platform-name}/`)
- Config types: `src/config/types.{platform}.ts` for platform-specific config schema

**New CLI Command:**
- Implementation: `src/commands/{feature}/` (e.g., `src/commands/my-feature/`)
- Main command file: `src/commands/{feature}/{command-name}.ts` or `index.ts`
- Register in: `src/cli/program/build-program.ts` (add subcommand to Commander)
- Tests: `src/commands/{feature}/*.test.ts` (colocated)

**New Agent Tool:**
- Schema: `src/agents/tools/{tool-name}.ts` (export tool schema)
- Handler: Tool implementation in PI agent extensions or custom handlers
- Registration: Plugin registry or manual registration in gateway
- Tests: `src/agents/tools/{tool-name}.test.ts`

**Shared Utilities:**
- Low-level (no deps on core): `src/utils.ts` or `src/shared/`
- Domain-specific: `src/{domain}/` helper files (e.g., `src/channels/allowlists/`)
- Cross-layer concerns: `src/infra/{concern}/` (e.g., `src/infra/outbound/`)

**New Config Schema:**
- Schema definition: `src/config/zod-schema.{feature}.ts`
- Import and extend in: `src/config/zod-schema.ts` (main schema)
- Types: Export types from schema file or `src/config/types.{feature}.ts`
- Migration: `src/config/legacy-migrate.ts` if supporting old format

**New Hook:**
- Built-in hook: `src/hooks/bundled/{hook-name}.ts`
- Hook metadata: Include `name`, `version`, `execute` function in export
- Plugin hook: In extension `src/plugin.ts`, export hook in registry
- Tests: Colocated `{hook-name}.test.ts`

## Special Directories

**dist/**
- Purpose: Compiled TypeScript output
- Generated: Yes (from `pnpm build`)
- Committed: No (gitignored, built before publish)
- Contents: ES modules compiled from `src/`

**node_modules/**
- Purpose: Installed dependencies
- Generated: Yes (from `pnpm install`)
- Committed: No (gitignored)
- Managed by: pnpm with `pnpm-lock.yaml`

**~/.clawdbot/config.json5**
- Purpose: User configuration (channels, agents, bindings)
- Generated: Yes (on first run via wizard or manual edit)
- Committed: No (user home directory)
- Format: JSON5 (comments, trailing commas allowed)

**~/.clawdbot/sessions/**
- Purpose: Session storage (chat transcripts, model metadata, token usage)
- Generated: Yes (one JSONL file per agent+channel+peer)
- Committed: No (user home directory)
- Format: JSONL (one JSON object per line)

**~/.clawdbot/plugins/**
- Purpose: User-installed plugin packages
- Generated: No (user-managed via npm or git clone)
- Committed: No (user home directory)
- Format: npm packages or source directories

**scripts/**
- Purpose: Build, test, packaging, and utility scripts
- Important: `run-node.mjs`, `test-parallel.mjs`, `package-mac-app.sh`
- Do not edit: Avoid modifying these unless requested

---

*Structure analysis: 2026-01-25*
