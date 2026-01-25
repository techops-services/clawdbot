# Project State: Daily Check-ins Extension

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-25)

**Core value:** Team check-ins without leaving Discord, zero tokens by default
**Current focus:** v1 shipped 🚀

## Milestone: v1 Complete ✓

**Shipped:** 2026-01-25

Core check-in functionality complete. Dashboard and AI features deferred to v2.

## Progress

| Phase | Status | Plans |
|-------|--------|-------|
| 1 - Extension Scaffold | ✓ Complete | 2/2 |
| 2 - Team Management | ✓ Complete | 4/4 |
| 3 - Check-in Flow | ✓ Complete | 3/3 |
| 4 - Admin Dashboard | ⏸️ Deferred | - |
| 5 - Optional AI | ⏸️ Deferred | - |

Progress: ██████████ 100% (v1)

## Key Context

**Architecture decisions:**
- Extension in `extensions/checkins/` (not core)
- Zero tokens by default (direct Discord API)
- Reuse clawdbot's cron system for scheduling
- SQLite for persistence
- Skills-based admin (natural language via tools)
- Conversational DM flow (one question at a time)
- Server admins only for management permissions

**Technical notes:**
- Discord DM send: `sendMessageDiscord()` from `src/discord/send.ts`
- Cron scheduling: `{ kind: "cron", expr: "...", tz: "America/New_York" }`
- Plugin pattern: See `extensions/voice-call/` as reference
- Storage pattern: `createStorage(dbPath, config)` factory function
- Discord permission check: `isDiscordAdmin()` from `extensions/checkins/src/permissions.ts`
- Timezone normalization: `normalizeTimezone()` from `extensions/checkins/src/timezone.ts`
- Date parsing: `parseVacationEnd()` from `extensions/checkins/src/timezone.ts`

**Phase 1 decisions:**
- Used type-only exports for all domain entities
- Followed voice-call extension pattern for package.json structure
- Added uiHints for all config properties for settings UI integration
- Used node:sqlite (Node 22+ built-in) instead of external library for zero native deps
- Storage created in register() but database opened only in service start()
- Foreign keys enabled with CASCADE delete for referential integrity
- Used INSERT OR REPLACE for conversation state upsert

**Phase 2 decisions:**
- Export fetchMemberInfoDiscord, fetchRoleInfoDiscord from plugin-sdk for extension access
- Use Intl.DateTimeFormat for fast IANA validation before fuzzy search
- Return null from utility functions on failure (let callers provide context-specific errors)
- Tool factory pattern: `export function create<Name>Tool(storage: CheckinsStorage)`
- Permission check before any storage mutation in all admin tools
- Confirmation shows member count for destructive team actions
- One team per member per server - auto-remove from old team when adding to new
- member-timezone searches all teams to find member (user may not know team name)
- Self-permission for vacation: members can set their own vacation status without admin
- Tool factory returns null when storage not initialized (service lifecycle safety)
- Array tool registration: api.registerTool with factory returning array of tools

**Phase 3 decisions:**
- Skip keywords for Q3: skip, none, no, nope, nothing, n/a, na, no blockers, no blocker, -
- Skip matching: exact keyword or keyword followed by space/punctuation
- Blocker emoji: 🚧 (roadblock/construction semantic)
- Post format: Plain text with bold labels (no embed)
- Name display priority: displayName → Discord mention
- FSM return type: discriminated union for done/nextQuestion states
- Timezone-aware weekend skip: Intl.DateTimeFormat for day-of-week in member's timezone
- DM format: `dm:{userId}` for sendMessageDiscord routing
- Silent skip on vacation/weekend (no notification to user)
- Hook filters: Discord channel only, early return for non-members or no active conversation
- Error handling in DM flow: log errors but don't crash on send failures
- Cron expressions: convertTimeToCronExpr converts HH:MM to minute hour * * * format
- Cleanup timing: 5 0 * * * (00:05) to avoid midnight edge cases
- System message routing: [system] checkins:trigger and [system] checkins:cleanup prefixes
- Gateway methods: getCronJobs, scheduleMember, unscheduleMember for cron job management

## Session Log

| Date | Action | Outcome |
|------|--------|---------|
| 2026-01-25 | Project initialized | PROJECT.md, REQUIREMENTS.md, ROADMAP.md created |
| 2026-01-25 | Phase 1 complete | Extension scaffold with SQLite storage (verified) |
| 2026-01-25 | Phase 2 Plan 01 complete | Foundation utilities (permissions, timezone) |
| 2026-01-25 | Phase 2 Plan 02 complete | Team create/delete tools with admin guard |
| 2026-01-25 | Phase 2 Plan 03 complete | Member add/remove/timezone tools |
| 2026-01-25 | Phase 2 Plan 04 complete | Vacation tool and all tools registered |
| 2026-01-25 | Phase 2 complete | All 6 team management tools implemented |
| 2026-01-25 | Phase 3 Plan 01 complete | Conversation core (FSM, formatter, questions, getAllTeams) |
| 2026-01-25 | Phase 3 Plan 02 complete | DM handler with message_received hook integration |
| 2026-01-25 | Phase 3 Plan 03 complete | Scheduler and cleanup with gateway methods and system events |
| 2026-01-25 | Phase 3 complete | Check-in flow fully automated with cron triggers and cleanup |
| 2026-01-25 | Phase 4 deferred | Admin dashboard moved to backlog for simplicity |
| 2026-01-25 | Phase 5 deferred | Optional AI moved to backlog |
| 2026-01-25 | **v1 shipped** | Core check-in extension complete |

---
*Last updated: 2026-01-25*
