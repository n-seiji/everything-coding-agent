---
name: golang-notes
description: Use when writing or reviewing Go code or tests where the module's Go version decides the idiom (loop variables, t.Context, b.Loop, synctest), or for pitfalls in parallel tests, in-memory SQLite, graceful shutdown and goroutine leaks.
---

# Go notes

Only what depends on the Go version or is easy to get subtly wrong. Check the module's `go` directive before applying.

## Before Go 1.22

- Loop variables are shared across iterations. Add `i, url := i, url` inside the loop before starting a goroutine (e.g. `errgroup`'s `g.Go`), and `tt := tt` before `t.Parallel()` in a table test.

## Go 1.24+

- `t.Context()` replaces `context.Background()` in tests.
- `b.Loop()` replaces `for i := 0; i < b.N; i++`: setup before the loop is excluded from the timing and the compiler cannot optimize the call away. On older toolchains, call `b.ResetTimer()` after setup.

## Go 1.25+

- `testing/synctest` runs the test in a bubble with a fake clock. Timers fire as soon as every goroutine in the bubble is blocked, so a timeout test is instant and deterministic. Wrap the body in `synctest.Test(t, func(t *testing.T) {...})`, use `synctest.Wait()` to let goroutines settle, and `time.Sleep` to advance the clock.

## Gotchas

- `t.Parallel()` pauses a subtest until the parent function returns. Anything the parent tears down must be registered with `t.Cleanup`, not `defer`.
- In-memory SQLite: call `db.SetMaxOpenConns(1)`; each pooled connection would otherwise get its own empty database.
- Graceful shutdown: after `signal.NotifyContext` fires, call `stop()` so a second signal kills the process. The `sigCtx` is already cancelled, so hang the shutdown deadline off `context.WithoutCancel(sigCtx)`.
- A goroutine that sends a single result on an unbuffered channel leaks once the receiver gives up. Use a buffer of one.
- Compare benchmarks with `benchstat` over several `-count` repetitions; one run is noise.
