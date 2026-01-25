# Daily Check-ins Extension

## What This Is

A clawdbot extension that automates daily team standups via Discord. It DMs each team member at the end of their workday asking standup questions, then posts their responses to a shared channel. Admins manage teams and members through natural language conversations with clawdbot. Designed for zero token usage by default — questions and relay happen without invoking Claude.

## Core Value

Team members complete their daily check-ins without leaving Discord, and the whole team stays in sync through a shared standup channel — without burning API tokens.

## Requirements

### Validated

(None yet — ship to validate)

### Active

**Check-in Flow:**
- [ ] Extension sends classic standup questions via Discord DM (What did you do? What's next? Blockers?)
- [ ] Check-ins trigger at each user's configured end-of-day time based on their timezone
- [ ] Questions sent directly via Discord API (zero tokens — no agent turn)
- [ ] User replies captured by hook and posted to team's standup channel (zero tokens)
- [ ] Send one reminder DM if no response within configurable time window
- [ ] Skip check-ins on weekends (Saturday/Sunday in user's timezone)

**Team Management:**
- [ ] Support multiple teams within a single Discord server, each with own member list and channel
- [ ] Admin can add/remove team members via clawdbot tools ("add @peter to engineering check-ins")
- [ ] Admin can create/delete teams via clawdbot tools ("create team Design with standup channel #design-standups")
- [ ] Admin can set member timezone via tools ("set @peter's timezone to America/New_York")
- [ ] Users can enable vacation mode to pause their check-ins

**Admin Dashboard:**
- [ ] Admin can view completion dashboard via clawdbot tools ("show me who missed check-ins this week")
- [ ] Track completion rates per team member
- [ ] Store check-in responses with timestamps for historical reference

**Optional AI Features (Haiku, configurable):**
- [ ] Admin can enable Haiku processing for weekly digest summaries
- [ ] Admin can enable smart reminders ("you haven't checked in for 3 days")
- [ ] All AI features disabled by default (zero cost)

**Infrastructure:**
- [ ] Persist all configuration in SQLite (teams, members, timezones, vacation status)
- [ ] Store check-in responses in SQLite for historical reference
- [ ] Reuse clawdbot's existing cron system for scheduling (per-user timezone support built in)

### Out of Scope

- Web dashboard UI — v1 uses Discord + clawdbot skills only
- Email digest notifications — Discord-only delivery
- Slack/Telegram support — Discord-first, other channels in future versions
- Custom questions per team — using standard standup format for v1
- Anonymous check-ins — all responses attributed to sender
- Multi-server support — single Discord server per clawdbot instance

## Context

**Existing infrastructure to reuse:**
- Clawdbot's cron system (`src/cron/`) — full timezone support via IANA identifiers, per-job scheduling
- Discord send functions (`src/discord/send.ts`) — direct DM without agent turn
- Plugin SDK (`clawdbot/plugin-sdk`) — registerTool, registerService, hooks
- Extensions pattern (`extensions/`) — workspace packages with `clawdbot.plugin.json` manifest

**Similar implementations:**
- DailyBot (external reference: https://help.dailybot.com/article/check-ins)
- Extensions like `voice-call` demonstrate full tool + service patterns

**Plugin conventions (from docs.clawd.bot/plugin):**
- Entry via `package.json` → `clawdbot.extensions: ["./src/plugin.ts"]`
- Manifest: `clawdbot.plugin.json` with `configSchema` + `uiHints`
- Config lives at `plugins.entries.checkins.config`
- Tools use `snake_case` naming (e.g., `checkin_add_member`)

## Constraints

- **Architecture**: Must be an extension in `extensions/checkins/`, not core code
- **Admin interface**: Skills/tools only (no slash commands, no web UI in v1)
- **Storage**: SQLite (consistent with clawdbot patterns, no external DB)
- **Token usage**: Zero by default — direct Discord API for send/relay, optional Haiku for AI features
- **Scheduling**: Reuse existing cron system (no custom scheduler)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Extension over core | Keep core lean, allow independent iteration, easier to disable | — Pending |
| Zero tokens by default | Minimize API costs for routine check-ins | — Pending |
| Optional Haiku for AI features | Cheap model for summaries/reminders when enabled | — Pending |
| Skills-based admin over slash commands | Fits clawdbot's conversational model, more flexible | — Pending |
| Per-user timezone via cron system | Reuse existing infrastructure, already supports IANA timezones | — Pending |
| Reuse cron system for scheduling | Battle-tested, supports timezones, no new scheduler needed | — Pending |
| Discord-only for v1 | Focus on one platform, expand later if validated | — Pending |
| SQLite for persistence | Consistent with clawdbot patterns, no external DB dependency | — Pending |

---
*Last updated: 2026-01-25 after initialization*
