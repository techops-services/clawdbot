# External Integrations

**Analysis Date:** 2026-01-25

## APIs & External Services

**AI Model Providers:**
- Anthropic Claude API
  - SDK: `@agentclientprotocol/sdk` (Agent Protocol)
  - Auth: `ANTHROPIC_API_KEY` env var
  - Models: claude-opus-4-5, claude-sonnet, claude-haiku
  - Location: `src/agents/`, `src/agents/models-config.providers.ts`

- OpenAI (GPT models)
  - SDK: Built via pi-ai provider abstraction
  - Auth: `OPENAI_API_KEY` env var
  - Models: gpt-4, gpt-3.5-turbo, whisper (audio)
  - Location: `src/media-understanding/providers/openai/`

- Google Gemini/Cloud Vision
  - SDK: Direct HTTP (via pi-ai)
  - Auth: `GOOGLE_API_KEY` env var
  - Models: gemini-3-pro, gemini-3-flash, gemini-2-flash
  - Media capabilities: Video analysis (Gemini), Image classification
  - Location: `src/media-understanding/providers/google/`

- AWS Bedrock (Amazon)
  - SDK: `@aws-sdk/client-bedrock`
  - Auth: `aws-sdk` (AWS CLI credentials/profiles)
  - Env vars: `AWS_PROFILE`, `AWS_REGION`, `AWS_DEFAULT_REGION`
  - Models: Accessed via `discoverBedrockModels()` with optional `bedrockDiscovery` config
  - Location: `src/agents/bedrock-discovery.ts`, `src/agents/models-config.providers.ts`

- Groq (LPU-accelerated LLaMA)
  - SDK: Direct HTTP via pi-ai
  - Auth: `GROQ_API_KEY` env var
  - Models: LLaMA 3, Mixtral 8x7B
  - Media capabilities: Image understanding
  - Location: `src/media-understanding/providers/groq/`

- MiniMax (Chinese AI)
  - SDK: Anthropic-compatible API wrapper
  - Auth: `MINIMAX_API_KEY` env var
  - Models: MiniMax-M2.1, MiniMax-VL-01 (vision)
  - Location: `src/agents/models-config.providers.ts` (lines 244-269)
  - Media: `src/media-understanding/providers/minimax/`

- Moonshot/Kimi (Chinese LLM)
  - SDK: OpenAI-compatible API
  - Auth: `MOONSHOT_API_KEY` env var
  - Models: kimi-k2-0905-preview (256K context)
  - Location: `src/agents/models-config.providers.ts` (lines 271-287)

- Kimi for Coding (Chinese code-focused)
  - SDK: OpenAI-compatible API with custom headers
  - Auth: `KIMI_CODE_API_KEY` env var
  - Models: kimi-for-coding (262K context, reasoning)
  - Location: `src/agents/models-config.providers.ts` (lines 289-307)

- Qwen Portal (Alibaba Cloud)
  - SDK: OpenAI-compatible API
  - Auth: `qwen-oauth` (OAuth profiles in `~/.clawdbot/agents/*/auth.json`)
  - Models: coder-model, vision-model (128K context)
  - Location: `src/agents/models-config.providers.ts` (lines 309-334)

- Venice.AI (Multi-provider aggregator)
  - SDK: OpenAI-compatible API
  - Auth: `VENICE_API_KEY` env var
  - Models: Discovered dynamically from https://api.venice.ai/v1/models
  - Location: `src/agents/venice-models.ts`

- GitHub Copilot (LLM via GitHub)
  - SDK: Direct HTTP token exchange
  - Auth: `COPILOT_GITHUB_TOKEN`, `GH_TOKEN`, or `GITHUB_TOKEN` env var
  - Token exchange: Resolves GitHub token to Copilot API endpoint
  - Location: `src/providers/github-copilot-*.ts`, `src/agents/models-config.providers.ts` (lines 424-479)

- Ollama (Local LLM)
  - SDK: OpenAI-compatible API
  - Connection: HTTP to `http://127.0.0.1:11434/v1` (local only, no auth)
  - Models: Discovered from local instance
  - Location: `src/agents/models-config.providers.ts` (lines 67-129)

**Messaging Platforms:**
- Telegram
  - SDK: `grammy` 1.39.3 + `@grammyjs/runner`
  - Auth: `TELEGRAM_BOT_TOKEN` env var (bot HTTP API token)
  - API endpoint: `https://api.telegram.org`
  - Capabilities: Messages, media, inline buttons, forums, threads, polling/webhooks
  - Location: `src/telegram/`, `extensions/telegram/`

- Discord
  - SDK: `discord-api-types` + direct REST API calls
  - Auth: `DISCORD_BOT_TOKEN` env var (raw token, no `Bot:` prefix)
  - API endpoint: `https://discord.com/api/v10`
  - Capabilities: Guilds, DMs, threads, reactions, embeds, interactions
  - Location: `src/discord/`

- Slack
  - SDK: `@slack/bolt` 4.6.0 + `@slack/web-api` 7.13.0
  - Auth: `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET` env vars (OAuth app)
  - API endpoint: `https://slack.com/api`
  - Capabilities: Channels, DMs, threads, file uploads, reactions, slash commands, event subscriptions
  - Location: `src/slack/`

- Signal
  - SDK: Custom integration via `libsignal` bindings
  - Auth: Signal account phone number + signal-cli protocol
  - Capabilities: Messages, group chats, reactions, typing indicators
  - Location: `src/signal/`

- iMessage
  - SDK: macOS native framework integration
  - Auth: iCloud account (via system keychain)
  - Capabilities: Messages, group chats, read receipts
  - Location: `src/imessage/`, `apps/macos/`

- WhatsApp (via Baileys web client)
  - SDK: `@whiskeysockets/baileys` 7.0.0-rc.9
  - Auth: QR code scan (session stored locally)
  - Gateway: Gateway mode for multi-device support
  - Capabilities: Messages, media, groups, status updates, call notifications
  - Location: `src/web/` (browser-based provider), gateway mode in `src/gateway/`

**Media Understanding:**
- Deepgram (Speech-to-Text)
  - SDK: Direct HTTP REST API
  - Auth: `DEEPGRAM_API_KEY` env var
  - Endpoint: `https://api.deepgram.com/v1`
  - Capabilities: Audio transcription (multi-language)
  - Location: `src/media-understanding/providers/deepgram/`

- OpenAI Whisper (Speech-to-Text)
  - SDK: OpenAI API
  - Auth: `OPENAI_API_KEY` env var
  - Capabilities: Audio transcription, translation
  - Location: `src/media-understanding/providers/openai/audio.ts`

- Microsoft Edge TTS (Text-to-Speech)
  - SDK: `node-edge-tts` 1.2.9
  - Auth: None (no API key required)
  - Capabilities: Multi-language speech synthesis
  - Location: `src/tts/`

**Twilio Integration:**
- WhatsApp via Twilio
  - Auth: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` env vars
  - Endpoint: `https://api.twilio.com`
  - Capabilities: WhatsApp message gateway
  - Note: Example config in `.env.example`, integration point TBD

**Extensions (Plugin Channels):**
- Blue Bubbles (iMessage forwarding)
  - Location: `extensions/bluebubbles/`

- Microsoft Teams
  - Location: `extensions/msteams/`

- Google Chat
  - Location: `extensions/googlechat/`

- Matrix/Element
  - Location: `extensions/matrix/`

- Mattermost
  - Location: `extensions/mattermost/`

- Nextcloud Talk
  - Location: `extensions/nextcloud-talk/`

- Zalo (Vietnamese messaging)
  - Location: `extensions/zalo/`, `extensions/zalouser/`

- Nostr (Decentralized social)
  - Location: `extensions/nostr/`

- Voice Call Integration
  - Location: `extensions/voice-call/`

- Tlon (Urbit messaging)
  - Location: `extensions/tlon/`

## Data Storage

**Databases:**
- SQLite (Local, embedded)
  - Connection: `node:sqlite` native API (synchronous)
  - Location: `~/.clawdbot/agents/<agentId>/` (default session dir)
  - Schemas:
    - Memory database: Conversation history, embeddings, vector search
    - Session metadata: State, configuration, auth tokens
  - Implementation: `src/memory/`, `src/sessions/`
  - Vector extension: `sqlite-vec` 0.1.7-alpha for RAG/embeddings

**File Storage:**
- Local filesystem only
  - Config: `~/.clawdbot/config.json`
  - Credentials: `~/.clawdbot/credentials/` (provider-specific API keys)
  - Sessions: `~/.clawdbot/sessions/` and `~/.clawdbot/agents/<agentId>/sessions/`
  - Agent state: `~/.clawdbot/agents/<agentId>/`
  - No cloud storage integration

**Caching:**
- In-memory caching (via Map/Set structures)
- Session-scoped SQLite tables for message caching
- No external cache service (Redis/Memcached)

## Authentication & Identity

**Auth Strategies:**
- API Key authentication (environment variables for service APIs)
- OAuth 2.0 profiles (for Google, GitHub Copilot, Qwen Portal)
  - Storage: `~/.clawdbot/agents/<agentId>/auth.json` (per-provider, per-profile)
  - Implementation: `src/agents/auth-profiles.ts`, profile rotation support
- AWS SDK authentication (AWS_PROFILE, credentials file)
- System keychain integration (macOS for iMessage accounts)
- Bot token authentication (Telegram, Discord, Slack)
- QR code pairing (Signal, WhatsApp via Baileys)

**Session Management:**
- Pi agent session cache: `src/agents/pi-embedded-runner/session-manager-cache.ts`
- Message session files: `~/.clawdbot/sessions/` (JSONL format)
- Agent credentials stored in secure file paths
- No external session store

## Monitoring & Observability

**Error Tracking:**
- None detected - errors logged to stdout/stderr
- Custom error detection for specific providers:
  - Anthropic: Rate limit detection (`isAnthropicRateLimitError`), billing errors (`isAnthropicBillingError`)
  - Location: `src/agents/live-auth-keys.ts`

**Logs:**
- tslog 4.10.2 - Structured logging framework
- Console output (stdout/stderr)
- No external log aggregation
- Log level controlled via environment (VITEST, NODE_ENV)

**Metrics:**
- Memory usage reported in agent status
- No external metrics collection

## CI/CD & Deployment

**Hosting:**
- npm package registry (published as `clawdbot` package)
- macOS app: `.app` bundle built with `scripts/package-mac-app.sh`
- Docker: Support for containerized testing and deployment
- GitHub releases for versioning

**CI Pipeline:**
- GitHub Actions (implied by PR/release workflow in CLAUDE.md)
- Docker containers for live tests: `pnpm test:docker:*`
- Local testing: `pnpm test`, `pnpm test:e2e`, `pnpm test:live`

**Installers:**
- Served from https://clawd.bot/ (via sibling repo `../clawd.bot`)
- Scripts:
  - `public/install.sh` - macOS/Linux installer
  - `public/install-cli.sh` - CLI-only installer
  - `public/install.ps1` - Windows PowerShell installer

## Environment Configuration

**Required Environment Variables (by service):**

| Service | Variables |
|---------|-----------|
| Anthropic | `ANTHROPIC_API_KEY` |
| OpenAI | `OPENAI_API_KEY` |
| Google | `GOOGLE_API_KEY` |
| AWS Bedrock | `AWS_PROFILE`, `AWS_REGION`, `AWS_DEFAULT_REGION` |
| Groq | `GROQ_API_KEY` |
| MiniMax | `MINIMAX_API_KEY` |
| Moonshot | `MOONSHOT_API_KEY` |
| Kimi Code | `KIMI_CODE_API_KEY` |
| Qwen Portal | OAuth profile in `auth.json` |
| Venice | `VENICE_API_KEY` |
| GitHub Copilot | `COPILOT_GITHUB_TOKEN`, `GH_TOKEN`, or `GITHUB_TOKEN` |
| Deepgram | `DEEPGRAM_API_KEY` |
| Telegram | `TELEGRAM_BOT_TOKEN` |
| Discord | `DISCORD_BOT_TOKEN` |
| Slack | `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET` |
| Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` |

**Development Env Variables:**
- `NODE_ENV` - Test vs production mode
- `VITEST` - Set by test runner
- `CLAWDBOT_LIVE_TEST` - Enable live provider integration tests
- `CLAWDBOT_LIVE_ANTHROPIC_KEY(S)` - Anthropic keys for live tests
- `CLAWDBOT_SKIP_CHANNELS` - Skip channel initialization in gateway dev mode
- `CLAWDBOT_PROFILE` - Dev/prod profile selection

**Secrets Location:**
- Environment variables: `.env` file (git-ignored)
- API keys: Loaded from env at startup
- OAuth profiles: `~/.clawdbot/agents/<agentId>/auth.json` (local, encrypted via system keychain on macOS)
- Discord token: Raw token, no prefix (stored in env)
- Slack signing secret: Used to verify webhook signatures

## Webhooks & Callbacks

**Incoming Webhooks:**
- Slack event subscriptions: Slash commands, message events, reaction adds/removes
  - Endpoint: HTTP POST to gateway webhook receiver
  - Signing: `SLACK_SIGNING_SECRET` verification

- Telegram bot webhooks: Optional long polling or webhook mode
  - Endpoint: HTTP POST to bot handler

- Discord interactions: Slash commands, button/select interactions
  - Endpoint: HTTP POST with signature verification

**Outgoing Webhooks:**
- None detected - integrations use request/response model
- Message delivery via API calls (not push callbacks to external services)

---

*Integration audit: 2026-01-25*
