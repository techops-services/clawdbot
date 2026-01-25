# Technology Stack

**Analysis Date:** 2026-01-25

## Languages

**Primary:**
- TypeScript 5.9.3 - All application code, CLI wiring, and agent framework
- JavaScript - Build scripts and tooling

**Secondary:**
- Swift - macOS app and native integration (`apps/macos/`)
- Kotlin - Android app (`apps/android/`)
- Bash - Installation scripts and deployment utilities

## Runtime

**Environment:**
- Node.js 22.12.0 (minimum required)
- ESM (ES Modules) - All source code uses `"type": "module"`

**Package Manager:**
- pnpm 10.23.0 (primary)
- Bun (supported, used for TypeScript execution and dev tasks)
- npm (supported for global/production installs)
- Lockfile: `pnpm-lock.yaml`

## Frameworks

**Core Application:**
- @mariozechner/pi-agent-core 0.49.3 - Agent framework for autonomous AI workflows
- @mariozechner/pi-ai 0.49.3 - AI model integration and provider abstraction
- @mariozechner/pi-coding-agent 0.49.3 - Code execution and analysis agent
- @mariozechner/pi-tui 0.49.3 - Terminal UI for agent interactions

**Web Framework:**
- Express 5.2.1 - HTTP server and routing
- Hono 4.11.4 - Web provider for HTTP middleware and lightweight APIs
- Body-parser 2.2.2 - HTTP body parsing middleware

**Messaging Platforms:**
- grammy 1.39.3 + @grammyjs/runner 2.0.3 - Telegram bot framework
- @slack/bolt 4.6.0 + @slack/web-api 7.13.0 - Slack bot and API client
- discord-api-types 0.38.37 - Discord API type definitions
- @whiskeysockets/baileys 7.0.0-rc.9 - WhatsApp web client/gateway

**CLI & Terminal:**
- Commander 14.0.2 - Command-line argument parsing
- @clack/prompts 0.11.0 - Interactive CLI prompts and UI components
- chalk 5.6.2 - Terminal color/styling
- osc-progress 0.3.0 - Progress indicators and spinners
- cli-highlight 2.1.11 - Syntax highlighting for terminal output

**Agent Communication:**
- @agentclientprotocol/sdk 0.13.1 - Agent protocol for tool interactions and RPC
- ws 8.19.0 - WebSocket support for agent communication
- undici 7.19.0 - HTTP client (Node.js fetch implementation)

**Data Processing & AI:**
- @sinclair/typebox 0.34.47 - JSON schema and type validation
- ajv 8.17.1 - JSON schema validator
- zod 4.3.6 - TypeScript-first schema validation
- jiti 2.6.1 - Runtime TypeScript/JSX loader for plugin execution
- markdown-it 14.1.0 - Markdown parser
- json5 2.2.3 - JSON5 parser (JSON with comments)

**Media & Browser:**
- playwright-core 1.58.0 - Headless browser automation
- chromium-bidi 13.0.1 - Browser automation protocol
- sharp 0.34.5 - Image processing and optimization
- @mozilla/readability 0.6.0 - Article content extraction
- pdfjs-dist 5.4.530 - PDF parsing and processing
- jszip 3.10.1 - ZIP file manipulation
- file-type 21.3.0 - File type detection via magic bytes

**Speech & Audio:**
- node-edge-tts 1.2.9 - Edge TTS (Microsoft) text-to-speech integration
- linkedom 0.18.12 - Lightweight DOM implementation

**Database & Storage:**
- sqlite-vec 0.1.7-alpha.2 - Vector embeddings for SQLite (memory/RAG)
- node:sqlite - Native Node.js SQLite synchronous API
- proper-lockfile 4.1.2 - File-based locking mechanism

**AWS & Cloud:**
- @aws-sdk/client-bedrock 3.975.0 - AWS Bedrock model access and streaming

**Utility Libraries:**
- croner 9.1.0 - Cron job scheduling
- tar 7.5.4 - TAR archive creation/extraction
- detect-libc 2.1.2 - libc detection for native dependencies
- tslog 4.10.2 - Structured logging
- dotenv 17.2.3 - .env file parsing
- chokidar 5.0.0 - File system watcher
- long 5.3.2 - 64-bit integer support
- yaml 2.8.2 - YAML parsing and serialization

**Deprecated/At Risk:**
- @buape/carbon 0.14.0 - UI library (explicitly locked, do not update per guidelines)

## Optional Dependencies

**Native Extensions (conditional installation):**
- @napi-rs/canvas 0.1.88 - Canvas rendering for image generation
- node-llama-cpp 3.15.0 - Local LLaMA model execution

## Testing & Development

**Test Framework:**
- vitest 4.0.18 - Test runner (Node.js unit/integration tests)
- @vitest/coverage-v8 4.0.18 - V8 code coverage reporting
- Coverage thresholds: 70% lines, branches, functions, statements

**Linting & Formatting:**
- oxlint 1.41.0 - Fast JavaScript/TypeScript linter
- oxfmt 0.26.0 - Fast code formatter
- oxlint-tsgolint 0.11.1 - TypeScript-specific linting rules
- swiftlint - Swift linting (via shell)
- swiftformat - Swift formatting (via shell)

**Documentation & Code Generation:**
- quicktype-core 23.2.6 - JSON schema to TypeScript generation
- rolldown 1.0.0-rc.1 - Bundler for A2UI canvas host
- wireit 0.14.12 - Task orchestration for npm scripts
- tsx 4.21.0 - TypeScript executor for Node.js scripts

**Development Tools:**
- @typescript/native-preview 7.0.0-dev.20260124.1 - Native TypeScript parser
- typescript 5.9.3 - TypeScript compiler
- @types/* - Type definitions for Node.js, Express, etc.
- lit 3.3.2 - Web components framework (dev/UI)
- @mariozechner/mini-lit 0.2.1 - Lightweight web component library
- @lit-labs/signals 0.2.0 - Reactive signals for web components
- @lit/context 1.1.6 - Context API for web components
- lucide 0.563.0 - Icon library
- docx-preview 0.3.7 - DOCX document preview
- ollama 0.6.3 - Local LLM client (dev testing)
- signal-utils 0.21.1 - Reactive utilities

## Configuration

**Environment:**
- Loaded via `dotenv` from `.env` file
- Example in `.env.example`
- Critical variables:
  - `ANTHROPIC_API_KEY` - Anthropic Claude API key
  - `OPENAI_API_KEY` - OpenAI GPT API key
  - `GOOGLE_API_KEY` - Google Gemini/Cloud Vision API key
  - `TELEGRAM_BOT_TOKEN` - Telegram bot API token
  - `DISCORD_BOT_TOKEN` - Discord bot token (raw token, no prefix)
  - `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET` - Slack credentials
  - `AWS_REGION`, `AWS_PROFILE` - AWS Bedrock configuration
  - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` - Twilio WhatsApp gateway
  - Model provider API keys: `DEEPGRAM_API_KEY`, `GROQ_API_KEY`, `MINIMAX_API_KEY`, etc.

**Build Configuration:**
- `tsconfig.json` - TypeScript compiler options (ES2022 target, NodeNext modules)
- `vitest.config.ts` - Unit test configuration
- `vitest.e2e.config.ts` - End-to-end test configuration
- `vitest.live.config.ts` - Live provider integration tests
- `vitest.extensions.config.ts` - Plugin/extension tests
- `.prettierrc` / Oxfmt config - Code formatting rules
- `.eslintrc` / Oxlint config - Linting rules
- `.swiftlint.yml` - Swift linting rules
- `.swiftformat` - Swift formatting config

## Platform Requirements

**Development:**
- macOS 10.15+ or Linux (Ubuntu 20.04+) or Windows with WSL2
- Node.js 22.12.0+
- pnpm 10.23.0+
- Xcode 14+ (for macOS/iOS app building)
- Android SDK (for Android app building)
- Bun optional but recommended for dev

**Production:**
- macOS 11+ (menubar app with gateway)
- Linux (server deployments)
- Docker (containerized deployments)
- Node.js 22+ runtime
- SQLite 3.35+ (built-in vector extension support)

**Package Distribution:**
- npm registry (published as `clawdbot@latest` and `clawdbot@beta`)
- macOS app distributed via installer from https://clawd.bot/
- Shell installers: `install.sh` (macOS/Linux), `install-cli.sh` (CLI-only), `install.ps1` (Windows)

---

*Stack analysis: 2026-01-25*
