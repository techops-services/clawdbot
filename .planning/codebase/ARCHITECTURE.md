# Architecture

**Analysis Date:** 2026-01-25

## Pattern Overview

**Overall:** Event-driven, multi-layered gateway architecture with pluggable channels and agent execution.

**Key Characteristics:**
- **Gateway-first design**: Central WebSocket server (`src/gateway/`) manages session routing, agent execution, and channel orchestration
- **Plugin architecture**: Runtime plugin registry enables extensible channels, tools, hooks, and HTTP handlers
- **Channel abstraction**: Unified message flow through normalized channel adapters (WhatsApp, Telegram, Discord, Slack, Signal, iMessage, etc.)
- **Session-based concurrency**: Lane-based concurrency control for per-session agent execution (prevents message interleaving)
- **Multi-model support**: Runtime provider selection with fallback chains (Anthropic, OpenAI, Google, Groq, etc.)

## Layers

**CLI Layer:**
- Purpose: Parse commands, dispatch to sub-commands, provide entry point for all user interactions
- Location: `src/cli/`, `src/entry.ts`, `src/commands/`
- Contains: Command builders (Commander.js), argument parsing, profile management, CLI-specific dependency injection
- Depends on: Config, routing, channels, outbound delivery
- Used by: End users via `clawdbot` binary; provides `agent`, `gateway`, `send`, `message`, etc. commands

**Gateway Server Layer:**
- Purpose: Central message broker; accepts WebSocket connections from agents/clients, routes inbound messages to agent sessions, manages channel connections
- Location: `src/gateway/`
- Contains: WebSocket server, session routing, channel management, health/discovery, TLS, browser Control UI
- Depends on: Config, routing, plugins, agents, channels, providers
- Used by: Mobile clients (iOS/Android), web UI, CLI (via localhost), macOS app, Pi nodes

**Agent Execution Layer:**
- Purpose: Run Claude models with tools, manage session state, invoke PI agent cores or CLI backends
- Location: `src/agents/`, `src/providers/`
- Contains: PI agent core integration, model selection, system prompt building, tool sandboxing, session caching, lane-based concurrency
- Depends on: Config, models API, memory, tools, extensions
- Used by: Gateway server when routing inbound messages; CLI for agent commands

**Channel Integration Layer:**
- Purpose: Normalize inbound/outbound message flow across multiple messaging platforms
- Location: `src/channels/plugins/`, platform-specific: `src/telegram/`, `src/discord/`, `src/slack/`, `src/web/`, `src/signal/`, `src/imessage/`, `src/whatsapp/`
- Contains: Monitor processes (WebSocket, polling, webhooks), message context builders, native command handlers, outbound adapters
- Depends on: Config, routing, outbound delivery
- Used by: Gateway for inbound message processing; CLI for outbound sends; plugins for custom channels

**Outbound Delivery Layer:**
- Purpose: Deliver agent responses to channels; handles chunking, media attachments, markdown formatting
- Location: `src/infra/outbound/`
- Contains: Message payload normalization, chunking logic, per-channel adapters, delivery result tracking
- Depends on: Config, channels, formatting utilities
- Used by: Auto-reply engine, gateway chat handlers, CLI send commands

**Configuration & Persistence Layer:**
- Purpose: Load/validate user config (JSON5), session storage, secrets management
- Location: `src/config/`, `src/sessions/`
- Contains: Zod schema validation, JSON5 parsing, legacy migration, session store
- Depends on: None (core)
- Used by: All other layers for config access

**Plugin Runtime:**
- Purpose: Load and register plugins (channels, tools, hooks, HTTP handlers, commands)
- Location: `src/plugins/runtime.ts`
- Contains: Global plugin registry state, plugin loader interface
- Depends on: Config, plugin-sdk types
- Used by: Gateway on startup, channel docking, hook execution, tool invocation

**Shared Infrastructure:**
- Purpose: Cross-cutting concerns (logging, errors, environment, ports, binaries, exec, TLS)
- Location: `src/infra/`
- Contains: Env normalization, port management, binary resolution, subprocess execution, error handling, diagnostic events
- Depends on: None (foundational)
- Used by: All other layers

## Data Flow

**Inbound Message (from messaging platform to agent):**

1. **Inbound Monitor** (channel-specific: `src/telegram/monitor.ts`, `src/discord/monitor.ts`, etc.)
   - Receives message via webhook, polling, or WebSocket
   - Normalizes to platform-agnostic format

2. **Channel Docking** (`src/channels/dock.ts`, `src/channels/plugins/`)
   - Resolves plugin handler for channel ID
   - Extracts chat type (group vs DM), mentions, reactions, etc.

3. **Routing** (`src/routing/resolve-route.ts`)
   - Matches message to agent based on channel + peer (DM/group/thread) + bindings config
   - Resolves session key for concurrency isolation
   - Returns `ResolvedAgentRoute` with agentId, channel, sessionKey, matchedBy metadata

4. **Agent Execution** (`src/agents/pi-embedded-runner/run.ts`, `src/gateway/server-chat.ts`)
   - Gateway requests agent execution via lane-based queue (`src/gateway/server-lanes.ts`)
   - Appends message to session transcript, invokes PI agent core or CLI backend
   - Agent produces text/media response + tool invocations

5. **Outbound Delivery** (`src/infra/outbound/deliver.ts`)
   - Normalizes response via outbound adapter for target channel
   - Chunks text (per-channel limits), handles media attachments
   - Calls channel-specific send function (e.g., `sendMessageTelegram`)
   - Returns delivery result (messageId, timestamp, etc.)

6. **Reply Flow** (`src/auto-reply/reply.ts`)
   - Extracts directives from response (exec, queue, elevated, thinking, verbose)
   - Routes to auto-reply engine or returns to user

**Outbound Send (CLI send command):**

1. CLI command parsed: `clawdbot message send --channel telegram --to 123 "text"`

2. Dependency injection (`src/cli/deps.ts`)
   - Creates per-channel send function dependencies

3. **Outbound Delivery** (same as above)
   - Routes to channel-specific send
   - Returns success/error

**Gateway Server Startup:**

1. Load config (`src/config/config.ts`)
   - Parse JSON5 at ~/.clawdbot/config.json5
   - Validate against Zod schema
   - Apply runtime overrides (env vars)

2. Load plugins (`src/gateway/server-plugins.ts`)
   - Scan `~/.clawdbot/plugins/` and `extensions/`
   - Register channels, tools, hooks, HTTP handlers
   - Set active plugin registry (global state)

3. Initialize channel managers (`src/gateway/server-channels.ts`)
   - For each enabled channel plugin, start monitor process
   - Each monitor loops on inbound messages, routes to gateway

4. Start WebSocket server (`src/gateway/`)
   - Bind to configured address + port (18789 default)
   - Wait for agent/client connections

5. Trigger onboarding wizard if first-run

## State Management

**Session State:**
- **Location**: `~/.clawdbot/sessions/` (JSONL files, one per agent + channel + peer)
- **Managed by**: `src/config/sessions.ts`, `src/agents/pi-embedded-runner/session-manager-*.ts`
- **Contents**: Message transcript, session ID, model metadata, cache refs, token usage
- **Isolation**: Per session key (agentId + channel + peer) via lane-based queuing

**Configuration State:**
- **Location**: `~/.clawdbot/config.json5`
- **Loaded on**: Gateway startup, `clawdbot config` commands
- **Validation**: Zod schema ensures type safety; legacy migration for old formats

**Plugin Registry:**
- **Scope**: Global (singleton via `Symbol.for("clawdbot.pluginRegistryState")`)
- **Lifetime**: Set on gateway startup, persists for entire process
- **Contents**: Channel plugins, tool schemas, hook handlers, HTTP routes, CLI registrars

**Runtime Config:**
- **Source**: Config file + env var overrides (e.g., `CLAWDBOT_GATEWAY_PORT`)
- **Caching**: Gateway runtime snapshot at startup (reloadable)

## Key Abstractions

**ChannelPlugin:**
- Purpose: Represent a messaging platform (WhatsApp, Telegram, etc.)
- Examples: `src/telegram/bot.ts`, `src/discord/`, built-in or extension
- Pattern: Each plugin exports `id`, `meta` (name, description, order), `inbound` (monitor function), `outbound` (adapter with sendText/sendMedia)

**ResolvedAgentRoute:**
- Purpose: Result of routing logic; maps inbound message to agent + session
- Examples: `{ agentId: "main", channel: "telegram", sessionKey: "main_telegram_123456", mainSessionKey: "main_telegram", matchedBy: "binding.peer" }`
- Pattern: Used by gateway to look up session file and lane queue

**OutboundDeliveryResult:**
- Purpose: Metadata after sending a message to a channel
- Examples: `{ channel: "telegram", messageId: "12345", chatId: "567", timestamp: 1234567890 }`
- Pattern: Stored in session transcript for reply tracking and reactions

**NormalizedOutboundPayload:**
- Purpose: Platform-agnostic outbound message (text, media, formatting options)
- Examples: `{ text: "Hello", mediaUrl: "https://...", replyToId: "99" }`
- Pattern: Gateway builds this from agent response; each channel adapter transforms to platform-native format

**CliBackendConfig:**
- Purpose: Configure CLI-based agent execution (for Pi integration)
- Examples: `{ command: "my-cli", sessionArg: "--session", resumeArgs: [...] }`
- Pattern: Allows embedded/custom agents to run as CLI subprocesses

**OutboundChannel:**
- Purpose: Union type of supported outbound channels
- Examples: `"telegram" | "discord" | "web" | "signal" | "slack" | "imessage" | "matrix" | "msteams" | "none"`
- Pattern: Used in outbound delivery routing

## Entry Points

**CLI Entry Point:**
- Location: `src/entry.ts` (respawning wrapper), `src/cli/run-main.ts` (actual CLI)
- Triggers: User runs `clawdbot` binary
- Responsibilities: Parse argv (Windows normalization), respawn with NODE_OPTIONS, load config, setup error handlers, build and parse Commander program

**Gateway Server Entry Point:**
- Location: `src/gateway/server.impl.ts`, `startGatewayServer()`
- Triggers: `clawdbot gateway run` CLI command or test/Mac app
- Responsibilities: Load config, plugins, start channel monitors, initialize agent lanes, start WebSocket server, setup maintenance timers

**Channel Monitor Entry Point:**
- Location: Per channel (e.g., `src/telegram/monitor.ts`)
- Triggers: Gateway startup for each enabled channel
- Responsibilities: Connect to platform API, poll/stream inbound messages, call gateway route handler

**Agent Execution Entry Point:**
- Location: `src/agents/pi-embedded-runner/run.ts`
- Triggers: Inbound message routed by gateway
- Responsibilities: Load session from disk, append message to transcript, invoke PI agent core, capture response + tool calls

## Error Handling

**Strategy:** Layered error handling with graceful degradation; critical errors logged and surfaced to user/logs.

**Patterns:**

1. **Unhandled Rejection Handler** (`src/infra/unhandled-rejections.ts`)
   - Catches all unhandled promise rejections
   - Logs stack trace and exits with code 1

2. **Uncaught Exception Handler** (`src/entry.ts`)
   - Catches synchronous uncaught exceptions
   - Logs and exits

3. **CLI Command Error** (`src/cli/run-main.ts`)
   - Commander catches command parsing/execution errors
   - Displays help and exits with code 2

4. **Gateway Channel Error** (`src/gateway/server-channels.ts`)
   - If channel monitor fails, logs and retries
   - Continues serving other channels

5. **Outbound Delivery Error** (`src/infra/outbound/deliver.ts`)
   - Chunking failure → send single message
   - Network error → throw and let caller retry
   - Validation error → reject message

6. **Port In Use Error** (`src/infra/ports.ts`)
   - Detect EADDRINUSE, suggest alternative port or process owner
   - Throw `PortInUseError` for CLI to handle

## Cross-Cutting Concerns

**Logging:**
- Framework: `pino` with subsystem hierarchy (`src/logging/subsystem.ts`)
- Pattern: `createSubsystemLogger("gateway").child("channels")` for nested context
- Output: Both structured JSON and human-readable ANSI (see `src/logging.ts` console capture)

**Validation:**
- Config validation: Zod schemas in `src/config/zod-schema.*.ts`
- Runtime validation: Type guards (e.g., `isSessionKeyValid()`, peer kind checks)
- Message validation: Allowlist checks, command gating (`src/channels/command-gating.ts`)

**Authentication:**
- Channel auth: Platform-specific secrets from config (Telegram token, Discord token, etc.)
- Gateway auth: Optional Bearer token in `authorization` header (config-gated)
- TLS: Optional client/server certificates for WebSocket (macOS app uses this)

**Concurrency:**
- Lane-based isolation: `src/gateway/server-lanes.ts` ensures one message at a time per session key
- Queue semantics: FIFO within lane, prevents interleaved agent responses
- Cleanup: Lanes cleared on gateway close

**Thinking & Reasoning:**
- Extracted from response directives (`src/auto-reply/thinking.ts`)
- Configurable per message via inline directives (e.g., `@think:extended`)
- Used by agents to enable extended thinking models

---

*Architecture analysis: 2026-01-25*
