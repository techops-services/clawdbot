# Codebase Concerns

**Analysis Date:** 2026-01-25

## Tech Debt

**Legacy Model Configuration:**
- Issue: Provider-less `agents.defaults.model` string format is deprecated in favor of explicit `provider/model` references
- Files: `src/agents/model-selection.ts:140`
- Impact: Fallback logic still expects deprecated string format; will break when removed
- Fix approach: Complete migration to new format, then remove fallback branch. Coordinate deprecation timeline with config migration tooling.

**Workspace Package Dependencies (extensions):**
- Issue: Extensions use `workspace:*` in dependencies for `clawdbot`, but guidelines prohibit this in production dependencies
- Files: `extensions/zalouser/package.json`, `extensions/zalo/package.json`, `extensions/msteams/package.json`, `extensions/googlechat/package.json`, `extensions/matrix/package.json`, `extensions/nostr/package.json`
- Impact: Plugin installs via `npm install --omit=dev` will break; workspace references don't resolve in npm registry
- Fix approach: Move `clawdbot` to `peerDependencies` or `devDependencies` only; use jiti alias for runtime resolution. Test full plugin install flow.

**Silenced Errors in Memory Manager:**
- Issue: Multiple empty catch blocks in `src/memory/manager.ts` (lines 719, 1035, 1042, 1132, 1141, 1394, 1407, 2101, 2108, 2145) silently ignore embedding/indexing failures
- Files: `src/memory/manager.ts`
- Impact: Silent failures in embedding batches, vector cache updates, or session file syncs can cause stale/incomplete memory indexes without alerting operator
- Fix approach: Replace empty catches with explicit logging at warn level; propagate critical failures (schema issues) up to caller

**Silent Filesystem Error Handling:**
- Issue: Multiple `.catch(() => {})` blocks suppress filesystem errors (cleanup, chmod, file removal)
- Files: `src/infra/restart-sentinel.ts`, `src/infra/update-runner.ts`, `src/infra/tls/gateway.ts`
- Impact: Silent cleanup failures can leave stale files, temp directories, or incorrect permissions
- Fix approach: Log failures at warn/debug level; for critical operations (TLS cert permissions), escalate to error

**Hook System Type Safety:**
- Issue: Plugin hook handlers use `as any` type casts instead of proper typing
- Files: `src/plugins/hooks.ts:332`, `src/plugins/hooks.ts:338`
- Impact: Plugins can pass incorrect hook shapes; errors only caught at runtime
- Fix approach: Define strict hook payload types; use TypeScript generics to validate plugin implementations at registration time

## Known Issues

**Model Normalization Inconsistencies:**
- Symptoms: Different normalization rules for Anthropic, Google, and other models (e.g., "opus-4.5" → "claude-opus-4-5")
- Files: `src/agents/model-selection.ts:43-56`
- Trigger: Users specify model names in different formats across config/CLI
- Workaround: Documentation clarifies exact format required per provider; test all alias patterns
- Impact: Subtle matching failures when user-provided model names don't match catalog

**Test Coverage Gaps:**
- Untested areas:
  - Memory embedding batch error paths (retry logic with partial failures)
  - Session file watcher edge cases (rapid file updates, symlinks)
  - Plugin hook invocation with async/await timing
- Files: `src/memory/manager.ts`, `src/plugins/hooks.ts`
- Risk: Memory index corruption under heavy concurrent embedding; plugin hook chains may not wait for async handlers
- Priority: High (memory indexing affects agent context quality; hooks affect routing/processing)

**Large File Complexity:**
- High-complexity files exceeding 1000 LOC:
  - `src/memory/manager.ts` (2178 lines): memory indexing, embedding batches, session sync, search, schema management
  - `src/agents/bash-tools.exec.ts` (1495 lines): shell execution, approval logic, process registry, sandbox isolation
  - `src/infra/exec-approvals.ts` (1267 lines): allowlist matching, request evaluation, file locking, socket communication
  - `src/tts/tts.ts` (1348 lines): TTS provider selection, streaming, format conversion
- Impact: Difficult to test; high change risk; unclear responsibilities
- Improvement path: Extract embedding batching (memory), approval decision logic (exec-approvals), and provider routing (tts) into separate modules

## Security Considerations

**Shell Command Allowlist Evaluation:**
- Risk: Pattern matching against shell commands (`evaluateSegments`, `evaluateExecAllowlist`) is complex; edge cases could bypass allowlists
- Files: `src/infra/exec-approvals.ts:880-950`, `src/infra/exec-approvals.ts:1053-1087`
- Current mitigation: Allowlist patterns tested via unit tests; chain logic tested; default policy is "deny"
- Recommendations:
  - Add fuzzing/property-based tests for allowlist patterns (piping, command substitution, escaping)
  - Document exact matching semantics (case-insensitivity, globbing rules)
  - Add runtime audit logging of all command approvals (success + rejection reasons)

**Browser Storage Access:**
- Risk: localStorage/sessionStorage used in browser tools; sensitive data (auth tokens, session IDs) could be exposed if browser tool contexts are leaked
- Files: `src/browser/pw-tools-core.storage.ts:69,101,117`
- Current mitigation: Restricted to browser tool context; not accessible from agent code
- Recommendations:
  - Document what data is safe to store; flag auth tokens as unsafe for localStorage
  - Add encryption layer for sensitive data stored in browser
  - Test that storage is properly isolated per browser session

**Execution Approvals File Format:**
- Risk: `exec-approvals.json` contains socket token and allowlist configuration; if world-readable, socket token exposure
- Files: `src/infra/exec-approvals.ts`, `src/infra/exec-approvals.ts:119-122`
- Current mitigation: File written with default umask (may be world-readable on some systems)
- Recommendations:
  - Enforce file permissions to 0600 after writing
  - Document that operators must `chmod 600 ~/.clawdbot/exec-approvals.json` manually
  - Consider moving socket token to separate secret file with tighter permissions

**Arbitrary Test Mocking with `as any`:**
- Risk: 86+ instances of `as any` and `as any` type assertions in tests may mask real contract violations
- Files: Scattered across test files (`discord/monitor/`, `web/auto-reply/`, `tui/`, etc.)
- Impact: Mock contracts don't match real APIs; tests pass but integration fails
- Recommendations:
  - Use strict mock factories or factory types instead of `any`
  - Add integration tests that use real (not mocked) infrastructure
  - Gradually eliminate `any` by asserting strict TypeScript versions per module

## Performance Bottlenecks

**Memory Index Synchronization:**
- Problem: File watcher + embedding batcher + SQLite transaction all run on main thread; slow embedding API calls block file changes
- Files: `src/memory/manager.ts:770-800`, `src/memory/manager.ts:100-103`
- Cause: Embedding batches are queued in-process; API timeout directly blocks sync updates
- Improvement path:
  - Move embedding batches to worker thread (already in batch queue)
  - Cache embedding results aggressively (per-chunk hash)
  - Implement async index writes (don't block on SQLite COMMIT)

**Session File Scanning on Startup:**
- Problem: All session files listed and hashed on memory manager init; linear scan with file I/O
- Files: `src/memory/manager.ts` (session file discovery in constructor)
- Cause: No incremental tracking; every startup rescans all sessions
- Improvement path:
  - Persist metadata (last sync time, file hash) in memory index metadata
  - Only re-scan sessions modified since last sync
  - Use file system events (watcher) instead of periodic scans

**Large Config Schema Validation:**
- Problem: `src/config/schema.ts` (966 lines) and `src/config/zod-schema.providers-core.ts` (748 lines) validate config on every startup
- Files: `src/config/schema.ts`, `src/config/zod-schema.providers-core.ts`
- Cause: Full validation of all provider schemas even if provider not in use
- Improvement path:
  - Lazy-load schema validation per provider
  - Cache parsed config structure with metadata (schema version)
  - Pre-compile validation rules at build time (avoid runtime parsing)

## Fragile Areas

**Plugin Hook Invocation:**
- Files: `src/plugins/hooks.ts:330-340`
- Why fragile: Plugin handlers use `as any` typing; async detection via `typeof (out as any).then`; error handling not documented
- Safe modification:
  - Add TypeScript generic to `registerHook` and `invokeHook` to enforce handler signature
  - Test async/await, Promise.all, and Promise.race patterns in hooks
  - Add timeout to async hook invocations (prevent hanging)
  - Document hook contract in JSDoc
- Test coverage: Add integration test with real plugin that throws, returns Promise, and returns sync value

**Memory Embedding Batching:**
- Files: `src/memory/manager.ts:600-720`
- Why fragile: Multiple concurrent requests to embedding API; batch assembly with partial failures; transaction rollback on error
- Safe modification:
  - Add retry logic with exponential backoff
  - Test scenarios: partial batch failure, timeout mid-batch, provider returns different embedding dimension
  - Add observability: log batch size, processing time, error count
- Test coverage: Add end-to-end test with mock embedding service that returns partial failures

**Exec Approvals Allowlist Matching:**
- Files: `src/infra/exec-approvals.ts:880-1090`
- Why fragile: Complex pattern matching with command piping, globbing, and chain logic; many edge cases (escaped pipes, comment syntax)
- Safe modification:
  - Add unit tests for specific pattern edge cases (pipes in glob, escaped characters)
  - Add audit logging for all approval decisions (allow/deny + matched pattern)
  - Document exact matching semantics in code comments
- Test coverage: Property-based tests over random command + allowlist combinations

## Scaling Limits

**SQLite Memory Index:**
- Current capacity: Single file-based SQLite DB per agent (no sharding)
- Limit: Query performance degrades with >100k chunks (FTS5 search) or >10M vectors (vec extension load time)
- Scaling path:
  - Implement chunk pruning (remove old sessions, expire old memory)
  - Consider switching to PostgreSQL with pgvector for shared multi-agent indexing
  - Add pagination/streaming for large result sets

**Bash Process Registry:**
- Current capacity: In-memory process map; no persistence across restarts
- Limit: Long-running agent with many backgrounded processes (100+) can exhaust memory
- Scaling path:
  - Implement process state persistence (serialize to disk)
  - Add automatic cleanup of stale processes (GC)
  - Consider process pooling for sandbox-isolated executions

**Embedding Batch Throughput:**
- Current capacity: `EMBEDDING_BATCH_MAX_TOKENS=8000`; sequential batches block file watcher
- Limit: Agents with 1000+ memory files reindex slowly; concurrent file edits queue up
- Scaling path:
  - Move embedding to worker thread (already in batch logic)
  - Implement request prioritization (memory files > session files)
  - Consider switching to local embedding model (ollama) for high-throughput scenarios

## Dependencies at Risk

**Baileys Web Integration (WhatsApp):**
- Risk: Baileys is community-maintained; WhatsApp web API changes frequently break bot access
- Impact: WhatsApp channel becomes unavailable without notice; users get rate-limited or banned
- Migration plan: Monitor Baileys upstream; maintain fork if needed; consider official WhatsApp Business API as fallback

**SQLite Vector Extension (sqlite-vec):**
- Risk: Newer extension; upstream may introduce breaking changes; limited adoption
- Impact: Memory search performance or feature gaps
- Migration plan: Vendor sqlite-vec in repo; test all queries before upgrading; have fallback to FTS5-only search

**Node.js Child Process Stability:**
- Risk: `spawnWithFallback` uses deprecated signal handlers and process.once patterns that are fragile across Node versions
- Impact: Process spawning failures under high load or with certain system configurations
- Migration plan: Test with Node 22+; consider using `node:worker_threads` for sandboxed execution instead of subprocess spawning

## Test Coverage Gaps

**Memory Embedding Error Paths:**
- What's not tested: Partial batch failures (some embeddings succeed, others timeout); cache collision handling
- Files: `src/memory/manager.ts`
- Risk: Silent index corruption if batch fails mid-transaction
- Priority: High (affects agent context quality)

**Plugin Hook Async Chaining:**
- What's not tested: Multiple async hooks in sequence; timeout behavior; error propagation
- Files: `src/plugins/hooks.ts`
- Risk: Hooks may not execute in expected order or may hang indefinitely
- Priority: High (affects routing, command gating, all hook-based features)

**Config Schema Migration:**
- What's not tested: Upgrading config from old format to new format; deprecated field handling
- Files: `src/config/schema.ts`, `src/commands/setup.ts`
- Risk: Users with old configs may get silent errors or data loss
- Priority: Medium (one-time migration, but affects all users on major version bump)

**Security Audit Edge Cases:**
- What's not tested: Nested approvals (user requests approval, assistant provides approval within approval), command substitution in allowlist patterns
- Files: `src/security/audit.ts`, `src/infra/exec-approvals.ts`
- Risk: Approvals can be bypassed or chains can cause infinite loops
- Priority: High (security boundary)

---

*Concerns audit: 2026-01-25*
