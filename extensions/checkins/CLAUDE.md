# Checkins Extension

## Architecture

- **Storage**: SQLite database at `~/.clawdbot/checkins.db`, initialized when service starts
- **Tools**: Registered via factory functions. Management tools require storage; trigger/help tools use a getter function so they're always available
- **Cron jobs**: Schedule check-ins and cleanup tasks

## Tool Registration Timing

Tools are resolved when the agent initializes, which may be BEFORE services start. If a tool factory returns `null` when storage isn't initialized, that tool won't be available even after storage is ready.

**Solution**: Tools needed by cron jobs (trigger, help) use a getter function `() => storage` instead of direct storage reference. The tool is always registered, but checks storage availability at execution time.

## Cron Job Payloads

Use `systemEvent` (not `agentTurn`) for cron jobs that need plugin storage:

```typescript
payload: {
  kind: "systemEvent",
  text: "SCHEDULED CHECK-IN TRIGGER\n\nCall the checkins_trigger tool...",
}
```

**Why**: `agentTurn` creates isolated agent sessions that load plugins fresh with `storage = null`. The tool factory returns `null`, so no tools are available. `systemEvent` runs in the main gateway process where storage IS initialized.

**Important**: System events deliver text to the agent as a user message. The text must include instructions for the agent to call the appropriate tool. Raw `[system] checkins:trigger:` prefixes are NOT automatically handled - the agent needs explicit instructions.

## Agent Tool Policy

In `deploy/prod/clawdbot.json`, the `checkin-bot` agent has restricted tools:

```json
{
  "id": "checkin-bot",
  "tools": {
    "deny": ["*"],
    "allow": ["checkins_trigger", "checkins_help"]
  }
}
```

Tool policy only filters *available* tools - tools must first be loaded by the plugin system.

## Testing Scheduled Check-ins

1. Update member's check-in time in the DB
2. Delete `jobs.json` to force cron reschedule
3. Restart the pod
4. Monitor logs for `[system] checkins:trigger:` events

## PR Workflow

PRs go to the **fork** (`techops-services/clawdbot`), not upstream (`clawdbot/clawdbot`).
