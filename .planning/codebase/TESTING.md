# Testing Patterns

**Analysis Date:** 2026-01-25

## Test Framework

**Runner:**
- Vitest (configured in `vitest.config.ts`)
- Pool: `forks` (separate process per test file)
- Timeout: 120 seconds (120_000ms for tests, longer for hooks on Windows)
- Workers: Auto-scaled (4-16 locally, 2-3 in CI)

**Assertion Library:**
- Built-in Vitest assertions via `expect()`
- No third-party assertion library; all assertions use `expect()` syntax

**Run Commands:**
```bash
pnpm test                    # Run all unit tests (via test-parallel.mjs)
pnpm test:watch             # Watch mode (via vitest)
pnpm test:coverage          # Generate coverage report (V8, text + lcov)
pnpm test:e2e               # End-to-end tests (vitest.e2e.config.ts)
pnpm test:live              # Live tests with real API keys (vitest.live.config.ts)
pnpm test:ui                # UI tests (in ui/ subdirectory)
pnpm test:force             # Force fresh test run (clears cache)
```

## Test File Organization

**Location:**
- Co-located with source files: `src/channels/command-gating.ts` → `src/channels/command-gating.test.ts`
- Test setup: `test/setup.ts` runs before all tests (global setup)
- Test utilities: `test/test-env.ts` provides isolated test home directories

**Naming:**
- `.test.ts`: Unit tests for standard functionality
- `.e2e.test.ts`: End-to-end integration tests (slower, network-bound)
- `.live.test.ts`: Live tests requiring real API credentials (run with `CLAWDBOT_LIVE_TEST=1`)

**Structure:**
```
src/
├── channels/
│   ├── command-gating.ts
│   ├── command-gating.test.ts
│   ├── registry.ts
│   └── registry.test.ts
├── infra/
│   ├── exec-approvals.ts
│   ├── exec-approvals.test.ts
│   └── ...
└── pairing/
    ├── pairing-store.ts
    └── pairing-store.test.ts
```

## Test Structure

**Suite Organization:**
```typescript
// From src/channels/command-gating.test.ts
import { describe, expect, it } from "vitest";

import {
  resolveCommandAuthorizedFromAuthorizers,
  resolveControlCommandGate,
} from "./command-gating.js";

describe("resolveCommandAuthorizedFromAuthorizers", () => {
  it("denies when useAccessGroups is enabled and no authorizer is configured", () => {
    expect(
      resolveCommandAuthorizedFromAuthorizers({
        useAccessGroups: true,
        authorizers: [{ configured: false, allowed: true }],
      }),
    ).toBe(false);
  });

  it("allows when useAccessGroups is enabled and any configured authorizer allows", () => {
    expect(
      resolveCommandAuthorizedFromAuthorizers({
        useAccessGroups: true,
        authorizers: [
          { configured: true, allowed: false },
          { configured: true, allowed: true },
        ],
      }),
    ).toBe(true);
  });
});

describe("resolveControlCommandGate", () => {
  it("blocks control commands when unauthorized", () => {
    const result = resolveControlCommandGate({
      useAccessGroups: true,
      authorizers: [{ configured: true, allowed: false }],
      allowTextCommands: true,
      hasControlCommand: true,
    });
    expect(result.commandAuthorized).toBe(false);
    expect(result.shouldBlock).toBe(true);
  });
});
```

**Patterns:**

### Test Naming
- Descriptive: `"denies when useAccessGroups is enabled and no authorizer is configured"`
- Behavior-focused: Describe the expected behavior, not the implementation
- One responsibility per test

### Setup/Teardown
Use global `beforeEach` / `afterEach` from Vitest:

```typescript
// From test/setup.ts
import { afterAll, afterEach, beforeEach, vi } from "vitest";

beforeEach(() => {
  setActivePluginRegistry(createDefaultRegistry());
});

afterEach(() => {
  setActivePluginRegistry(createDefaultRegistry());
  // Guard against leaked fake timers across test files/workers.
  vi.useRealTimers();
});

afterAll(() => testEnv.cleanup());
```

### Async Tests
```typescript
// From src/pairing/pairing-store.test.ts
it("reuses pending code and reports created=false", async () => {
  await withTempStateDir(async () => {
    const first = await upsertChannelPairingRequest({
      channel: "discord",
      id: "u1",
    });
    expect(first.created).toBe(true);
  });
});
```

### Custom Test Helpers
Create reusable async wrappers for common patterns:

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

## Mocking

**Framework:** Vitest's built-in mocking (`vi` object)

**Module Mocking Pattern:**
```typescript
// From src/infra/ports-inspect.test.ts
const runCommandWithTimeoutMock = vi.fn();

vi.mock("../process/exec.js", () => ({
  runCommandWithTimeout: (...args: unknown[]) => runCommandWithTimeoutMock(...args),
}));

describeUnix("inspectPortUsage", () => {
  beforeEach(() => {
    runCommandWithTimeoutMock.mockReset();
  });

  it("reports busy when lsof is missing but loopback listener exists", async () => {
    runCommandWithTimeoutMock.mockRejectedValueOnce(
      Object.assign(new Error("spawn lsof ENOENT"), { code: "ENOENT" }),
    );
    // Test continues...
  });
});
```

**Spy Pattern:**
```typescript
// From src/pairing/pairing-store.test.ts
const spy = vi.spyOn(crypto, "randomInt");
try {
  spy.mockReturnValue(0);
  const first = await upsertChannelPairingRequest({
    channel: "telegram",
    id: "123",
  });
  expect(first.code).toBe("AAAAAAAA");
} finally {
  spy.mockRestore();
}
```

**File System Spying:**
```typescript
// From src/utils.test.ts
const mappingPath = path.join(CONFIG_DIR, "credentials", "lid-mapping-123_reverse.json");
const original = fs.readFileSync;
const spy = vi
  .spyOn(fs, "readFileSync")
  .mockImplementation((path: any, encoding?: any) => {
    if (path === mappingPath) return `"5551234"`;
    return original(path, encoding);
  });
expect(jidToE164("123@lid")).toBe("+5551234");
spy.mockRestore();
```

**What to Mock:**
- External commands: `runCommandWithTimeout` (system calls, network)
- File system operations that would pollute test environment: use temp directories instead
- Date/time when testing time-sensitive logic: `vi.useFakeTimers()` / `vi.useRealTimers()`
- Cryptographic functions for deterministic test output: `vi.spyOn(crypto, "randomInt")`

**What NOT to Mock:**
- Internal business logic (test the real implementation)
- File system reads/writes when testing file handling (use temp directories via `fs.mkdtemp()`)
- HTTP clients (mock the response, not the client itself; or use live tests)

### Fake Timers
```typescript
// From src/utils.test.ts
it("resolves after delay using fake timers", async () => {
  vi.useFakeTimers();
  const promise = sleep(1000);
  vi.advanceTimersByTime(1000);
  await expect(promise).resolves.toBeUndefined();
  vi.useRealTimers();
});
```

## Fixtures and Factories

**Test Data:**

Test registry factory from `test/setup.ts`:
```typescript
const createStubPlugin = (params: {
  id: ChannelId;
  label?: string;
  aliases?: string[];
  deliveryMode?: ChannelOutboundAdapter["deliveryMode"];
  preferSessionLookupForAnnounceTarget?: boolean;
}): ChannelPlugin => ({
  id: params.id,
  meta: {
    id: params.id,
    label: params.label ?? String(params.id),
    selectionLabel: params.label ?? String(params.id),
    docsPath: `/channels/${params.id}`,
    blurb: "test stub.",
    aliases: params.aliases,
    preferSessionLookupForAnnounceTarget: params.preferSessionLookupForAnnounceTarget,
  },
  capabilities: { chatTypes: ["direct", "group"] },
  config: {
    listAccountIds: (cfg: ClawdbotConfig) => { /* ... */ },
    resolveAccount: (cfg: ClawdbotConfig, accountId: string) => { /* ... */ },
    isConfigured: async (_account, cfg: ClawdbotConfig) => { /* ... */ },
  },
  outbound: createStubOutbound(params.id, params.deliveryMode),
});

const createDefaultRegistry = () =>
  createTestRegistry([
    { pluginId: "discord", plugin: createStubPlugin({ id: "discord", label: "Discord" }), source: "test" },
    { pluginId: "slack", plugin: createStubPlugin({ id: "slack", label: "Slack" }), source: "test" },
    // ... more channels
  ]);
```

**Location:**
- Reusable test utilities in `src/test-utils/` directory (e.g., `src/test-utils/channel-plugins.ts`)
- One-off test fixtures defined inline in test files
- Temp directories created via `fs.mkdtemp()` for file system tests

**Usage:**
```typescript
// From src/pairing/pairing-store.test.ts
const ids = ["+15550000001", "+15550000002", "+15550000003"];
for (const id of ids) {
  const created = await upsertChannelPairingRequest({
    channel: "whatsapp",
    id,
  });
  expect(created.created).toBe(true);
}
```

## Coverage

**Requirements:** V8 coverage with minimum thresholds (enforced in `vitest.config.ts`):
- Lines: 70%
- Functions: 70%
- Branches: 55%
- Statements: 70%

**View Coverage:**
```bash
pnpm test:coverage
```

**Coverage Report Location:** Generated in `coverage/` directory (lcov format)

**Exclusions from Coverage** (intentional gaps in `vitest.config.ts`):
- Entry points and CLI wiring (`src/entry.ts`, `src/index.ts`, `src/cli/**`, `src/commands/**`)
- Daemon and hook code (`src/daemon/**`, `src/hooks/**`)
- macOS-specific code (`src/macos/**`)
- Agent integrations validated via manual/e2e (`src/agents/model-scan.ts`, `src/agents/sandbox.ts`, etc.)
- Gateway server integration surfaces (`src/gateway/server-*.ts`)
- Process bridges (`src/gateway/call.ts`, `src/process/tau-rpc.ts`)
- Interactive UI/TUI flows (`src/tui/**`, `src/wizard/**`)
- Channel implementations (largely integration-tested: `src/discord/**`, `src/imessage/**`, `src/signal/**`, `src/slack/**`, `src/telegram/**`)

**Rationale:** These areas are either:
- Covered by e2e/live/docker tests
- Require manual testing or UI interaction
- Hard to unit-test in isolation (process bridges, RPC)

## Test Types

**Unit Tests** (`.test.ts`):
- Scope: Individual functions and exported APIs
- Approach: Pure logic, no external dependencies (mocked if needed)
- Speed: Fast (<100ms typical)
- Coverage: Aim for 70%+ line coverage on business logic
- Examples: `src/channels/command-gating.test.ts`, `src/infra/exec-approvals.test.ts`

**Integration Tests** (`.e2e.test.ts`):
- Scope: Multiple modules working together
- Approach: Real channel plugins, mock gateway/providers
- Speed: Slower (seconds to minutes)
- Coverage: Feature workflows, end-to-end flows
- Run command: `pnpm test:e2e`
- Config: `vitest.e2e.config.ts` (maxWorkers: 2-4, separate from unit tests)

**Live Tests** (`.live.test.ts`):
- Scope: Real API integrations with actual services
- Approach: Requires real credentials (API keys, tokens)
- Speed: Slow (network-bound, API rate limits)
- Coverage: API compatibility, real service behavior
- Run command: `CLAWDBOT_LIVE_TEST=1 pnpm test:live`
- Config: `vitest.live.config.ts` (maxWorkers: 1, sequential)
- Environment: Set credentials before running (TELEGRAM_BOT_TOKEN, ANTHROPIC_API_KEY, etc.)

**Docker Tests** (bash scripts in `scripts/e2e/`):
- Scope: Full system integration including installation and setup
- Approach: Docker container with fresh install
- Examples: `pnpm test:docker:onboard`, `pnpm test:docker:live-models`, `pnpm test:docker:plugins`

## Common Patterns

**Async Error Testing:**
```typescript
// From src/infra/ports-inspect.test.ts
runCommandWithTimeoutMock.mockRejectedValueOnce(
  Object.assign(new Error("spawn lsof ENOENT"), { code: "ENOENT" }),
);

const result = await inspectPortUsage(port);
expect(result.status).toBe("busy");
expect(result.errors?.some((err) => err.includes("ENOENT"))).toBe(true);
```

**Error Testing with expect():**
```typescript
// From src/channels/registry.test.ts
it("normalizes aliases", () => {
  expect(normalizeChatChannelId("imsg")).toBe("imessage");
  expect(normalizeChatChannelId("web")).toBeNull();
});
```

**Throwing Tests:**
```typescript
// From src/utils.test.ts
describe("assertWebChannel", () => {
  it("throws for invalid channel", () => {
    expect(() => assertWebChannel("bad" as string)).toThrow();
  });
});
```

**Temporary File System Operations:**
```typescript
// From src/infra/exec-approvals.test.ts
function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "clawdbot-exec-approvals-"));
}

it("resolves PATH executables", () => {
  const dir = makeTempDir();
  const binDir = path.join(dir, "bin");
  fs.mkdirSync(binDir, { recursive: true });
  const exe = path.join(binDir, "rg");
  fs.writeFileSync(exe, "");
  fs.chmodSync(exe, 0o755);

  const res = resolveCommandResolution("rg -n foo", undefined, { PATH: binDir });
  expect(res?.resolvedPath).toBe(exe);
  // Cleanup handled separately or in test teardown
});
```

**Conditional Test Skipping (Platform):**
```typescript
// From src/infra/ports-inspect.test.ts
const describeUnix = process.platform === "win32" ? describe.skip : describe;

describeUnix("inspectPortUsage", () => {
  // Tests only run on Unix platforms
});
```

**Environment Variable Isolation:**
```typescript
// From test/setup.ts
beforeEach(() => {
  setActivePluginRegistry(createDefaultRegistry());
});

afterEach(() => {
  // Cleanup
  vi.useRealTimers();
});
```

## Test Execution Configuration

**Unit Tests** (`vitest.config.ts`):
- Includes: `src/**/*.test.ts`, `extensions/**/*.test.ts`, `test/format-error.test.ts`
- Excludes: `**/*.live.test.ts`, `**/*.e2e.test.ts`
- Pool: `forks` (isolated processes)
- Timeout: 120 seconds

**Gateway Tests** (`vitest.gateway.config.ts`):
- Includes: `src/gateway/**/*.test.ts` only
- Separate config for focused gateway testing

**E2E Tests** (`vitest.e2e.config.ts`):
- Includes: `test/**/*.e2e.test.ts`, `src/**/*.e2e.test.ts`
- Pool: `forks`
- MaxWorkers: 2 (CI) or 4 (local)

**Live Tests** (`vitest.live.config.ts`):
- Includes: `src/**/*.live.test.ts`
- Pool: `forks`
- MaxWorkers: 1 (sequential only)
- Requires: `CLAWDBOT_LIVE_TEST=1` environment variable

**Extension Tests** (`vitest.extensions.config.ts`):
- Includes: `extensions/**/*.test.ts`
- Separate run for plugin/extension tests

---

*Testing analysis: 2026-01-25*
