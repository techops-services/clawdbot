# Coding Conventions

**Analysis Date:** 2026-01-25

## Naming Patterns

**Files:**
- Source files: lowercase with hyphens (`command-gating.ts`, `pairing-store.ts`, `heartbeat-runner.ts`)
- Test files: match source name with `.test.ts` suffix (`command-gating.test.ts`, `pairing-store.test.ts`)
- E2E test files: `.e2e.test.ts` suffix for end-to-end tests
- Live test files: `.live.test.ts` suffix for tests requiring live external credentials
- Barrel files: `.barrel.ts` pattern for re-export modules (example: `src/channel-web.barrel.test.ts`)

**Functions:**
- camelCase for regular functions: `ensureDir`, `normalizeE164`, `resolveCommandAuthorizedFromAuthorizers`
- Prefix with verb for clarity: `resolve*` (compute/derive value), `ensure*` (validate/create), `format*` (transform to string), `analyze*` (examine structure), `match*` (pattern matching)
- Private/internal: no underscore prefix; let TypeScript visibility handle it

**Variables:**
- camelCase for all variables: `stateDir`, `authDir`, `isCI`, `heartbeatConfig`
- Constants in ALL_CAPS when module-scoped: `DEFAULT_HEARTBEAT_TARGET`, `CHANNEL_IDS`, `ACTIVE_HOURS_TIME_PATTERN`
- Boolean variables: prefix with `is`, `has`, `should`, `can`: `isCI`, `heartbeatsEnabled`, `shouldLogToConsole`

**Types:**
- PascalCase for types, interfaces, classes: `CommandAuthorizer`, `ExecApprovalsFile`, `HeartbeatSummary`, `SubsystemLogger`
- Type aliases use PascalCase: `ExecSecurity`, `ExecAsk`, `ChatChannelId`
- Discriminated unions use string literals: `"deny" | "allowlist" | "full"`

## Code Style

**Formatting:**
- Tool: Oxfmt (Rust-based formatter)
- Commands:
  - Check formatting: `pnpm format` (runs `oxfmt --check src test`)
  - Auto-fix: `pnpm format:fix` (runs `oxfmt --write src test`)
- Line length: No hard limit; Oxfmt applies automatic line wrapping
- Indentation: 2 spaces (enforced by Oxfmt)

**Linting:**
- Tool: Oxlint (Rust-based linter with type-aware checking)
- Command: `pnpm lint` (runs `oxlint --type-aware src test`)
- Auto-fix: `pnpm lint:fix` (runs `pnpm format:fix && oxlint --type-aware --fix src test`)
- Plugins: `unicorn`, `typescript`, `oxc`
- Strictness: `correctness` category set to `error` (all correctness issues fail linting)
- Exclusions: `src/canvas-host/a2ui/a2ui.bundle.js` (generated file)

## Import Organization

**Order:**
1. Node.js built-in modules (`import fs from "node:fs"`, `import path from "node:path"`)
2. Third-party packages (`import { describe, expect, it } from "vitest"`)
3. Local modules using relative paths (`import { normalizeE164 } from "./utils.js"`, `import type { ChannelId } from "../channels/plugins/types.js"`)

**Path Aliases:**
- `clawdbot/plugin-sdk`: Maps to `src/plugin-sdk/index.ts` (defined in `vitest.config.ts`)
- No other aliases in use; prefer relative imports throughout codebase

**Import Style:**
- Named imports preferred: `import { createSubsystemLogger } from "../logging/subsystem.js"`
- Type imports: Use `import type { ... }` syntax to separate types from values (example: `import type { SubsystemLogger }` vs `import { createSubsystemLogger }`)
- Default imports used sparingly (e.g., `import fs from "node:fs/promises"`)
- Always include `.js` extension in import paths (ESM requirement for Node.js)

## Error Handling

**Patterns:**

### Unknown Error Extraction
Use the `formatErrorMessage()` utility from `src/infra/errors.ts` to safely extract and format errors:

```typescript
// From src/infra/errors.ts
export function formatErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    return err.message || err.name || "Error";
  }
  if (typeof err === "string") return err;
  if (typeof err === "number" || typeof err === "boolean" || typeof err === "bigint") {
    return String(err);
  }
  try {
    return JSON.stringify(err);
  } catch {
    return Object.prototype.toString.call(err);
  }
}
```

### Error Codes
Extract and check error codes using `extractErrorCode()`:

```typescript
// Check for INVALID_CONFIG errors
if (extractErrorCode(err) === "INVALID_CONFIG") {
  return formatErrorMessage(err);
}
```

### Try-Finally for Cleanup
Use try-finally or try-finally with environment variable restoration for tests:

```typescript
// From src/pairing/pairing-store.test.ts
async function withTempStateDir<T>(fn: (stateDir: string) => Promise<T>) {
  const previous = process.env.CLAWDBOT_STATE_DIR;
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "clawdbot-pairing-"));
  process.env.CLAWDBOT_STATE_DIR = dir;
  try {
    return await fn(dir);
  } finally {
    if (previous === undefined) delete process.env.CLAWDBOT_STATE_DIR;
    else process.env.CLAWDBOT_STATE_DIR = previous;
    await fs.rm(dir, { recursive: true, force: true });
  }
}
```

## Logging

**Framework:** Custom logger built on `tslog` library

**Location:** `src/logging/subsystem.ts`

**Logger Type:**
```typescript
export type SubsystemLogger = {
  subsystem: string;
  trace: (message: string, meta?: Record<string, unknown>) => void;
  debug: (message: string, meta?: Record<string, unknown>) => void;
  info: (message: string, meta?: Record<string, unknown>) => void;
  warn: (message: string, meta?: Record<string, unknown>) => void;
  error: (message: string, meta?: Record<string, unknown>) => void;
  fatal: (message: string, meta?: Record<string, unknown>) => void;
  raw: (message: string) => void;
  child: (name: string) => SubsystemLogger;
};
```

**Usage Pattern:**
```typescript
// From src/infra/heartbeat-runner.ts
const log = createSubsystemLogger("gateway/heartbeat");

// Log with level and optional metadata
log.info("Heartbeat sent", { agentId, target, duration });
log.error("Failed to send heartbeat", { error: formatErrorMessage(err) });
```

**Subsystem Naming:**
- Use forward slashes for hierarchical naming: `gateway/heartbeat`, `channels/discord`, `agents/sandbox`
- System auto-detects and colors subsystem names
- Optional metadata object passed as second parameter

## Comments

**When to Comment:**
- Non-obvious business logic or heuristics (example: "Self-chat mode" logic in `src/utils.ts`)
- Workarounds or temporary solutions that may not be obvious
- Complex algorithms or parsing rules
- Integration-specific details that aren't immediately clear from code

**JSDoc/TSDoc:**
- Used sparingly; only for exported functions with complex signatures
- Example from `src/infra/tailscale.ts`:
  ```typescript
  /**
   * @returns Path to Tailscale binary or null if not found
   */
  ```
- Type annotations preferred over JSDoc parameter docs (TypeScript handles that)

**Comment Style:**
- Inline comments: `// Comment here` (single-line)
- Multi-line comments: `/** Description */` or `/* Comment */` for block comments
- No special markers; keep comments plain English
- Remove redundant comments: `const x = 5; // Set x to 5` adds no value

**Comment Example from Code:**
```typescript
// From src/utils.ts - explains non-obvious heuristic
/**
 * "Self-chat mode" heuristic (single phone): the gateway is logged in as the owner's own WhatsApp account,
 * and `channels.whatsapp.allowFrom` includes that same number. Used to avoid side-effects that make no sense when the
 * "bot" and the human are the same WhatsApp identity (e.g. auto read receipts, @mention JID triggers).
 */
export function isSelfChatMode(
  selfE164: string | null | undefined,
  allowFrom?: Array<string | number> | null,
): boolean {
  // Implementation...
}
```

## Function Design

**Size:** Aim to keep functions under ~500 LOC per file (soft guideline)
- Extract helpers and break into smaller functions when complexity grows
- Utility files like `src/infra/heartbeat-runner.ts` (904 LOC) are exceptions for integration logic

**Parameters:**
- Prefer object parameters for functions with 3+ parameters (improves readability and extensibility)
- Example from `src/channels/command-gating.ts`:
  ```typescript
  export function resolveControlCommandGate(params: {
    useAccessGroups: boolean;
    authorizers: CommandAuthorizer[];
    allowTextCommands: boolean;
    hasControlCommand: boolean;
    modeWhenAccessGroupsOff?: CommandGatingModeWhenAccessGroupsOff;
  }): { commandAuthorized: boolean; shouldBlock: boolean } {
    // Implementation
  }
  ```

**Return Values:**
- Typed explicitly (no implicit `any`)
- Use discriminated unions for complex returns: `{ success: true; data: T } | { success: false; error: string }`
- Option types when appropriate: return `T | null` rather than throwing when value might not exist

**Async/Await:**
- Prefer `async/await` over `.then()` chains
- Always type async functions with explicit return: `async function foo(): Promise<Type>`
- Wrap in try-catch for error handling

## Module Design

**Exports:**
- Use `export function`, `export type`, `export const` explicitly (no default exports unless single main function)
- Example from `src/pairing/pairing-store.ts`:
  ```typescript
  export async function upsertChannelPairingRequest(params: {
    channel: ChannelId;
    id: string;
  }): Promise<{ code: string; created: boolean }> {
    // Implementation
  }

  export async function listChannelPairingRequests(
    channel: ChannelId,
  ): Promise<Array<{ code: string; id: string; ... }>> {
    // Implementation
  }
  ```

**Barrel Files:**
- Rarely used; test files marked with `.barrel.test.ts` if they test re-exports
- Prefer importing from specific modules rather than barrels

**Dependency Injection:**
- Constructor-like pattern for deps: pass config/runtime objects as parameters
- Example from `src/infra/heartbeat-runner.ts`:
  ```typescript
  type HeartbeatDeps = OutboundSendDeps &
    ChannelHeartbeatDeps & {
      runtime?: RuntimeEnv;
      getQueueSize?: (lane?: string) => number;
      nowMs?: () => number;
    };
  ```

**Immutability:**
- Prefer immutable data structures; avoid mutating parameters
- Use spread operator for object updates: `{ ...original, field: newValue }`
- Use `.map()`, `.filter()` instead of mutating arrays

## Strict TypeScript

**Configuration** (`tsconfig.json`):
- `"strict": true` - Enforces strict null checks, no implicit any, etc.
- Target: ES2022
- Module: NodeNext (ESM)
- `noEmitOnError`: true (compilation fails if type errors exist)
- `skipLibCheck`: true (skip type checking node_modules)

**Typing Rules:**
- No implicit `any` allowed
- No `any` type casts without explicit reasoning in comments
- Use `unknown` when type is truly unknowable, then narrow with type guards
- Generic types preferred when working with collections

**Type Guards:**
```typescript
// From src/pairing/pairing-store.test.ts
const match = accounts?.[accountId];
return (match && typeof match === "object") || typeof match === "string" ? match : entry;
```

---

*Convention analysis: 2026-01-25*
