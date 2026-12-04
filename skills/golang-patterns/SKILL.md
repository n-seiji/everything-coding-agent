---
name: golang-patterns
description: Use when a Go change needs a worked example of inspectable error types, cancellation and timeouts, errgroup, goroutine-leak fixes, graceful shutdown, or package layout.
---

# Go patterns

Worked examples for situations where a principle is not enough to write the code. Conventions (naming, error wrapping, where `context.Context` goes, interface placement, receiver types) are out of scope: follow the project's rules and [Go Code Review Comments](https://go.dev/wiki/CodeReviewComments). Where the surrounding code already does something differently, match it.

## Errors a caller can inspect

Use a sentinel when the caller only needs to know which case happened, and a type when it needs data from the failure. Callers match with `errors.Is` / `errors.As`, so wrapping with `%w` along the way keeps both working.

```go
var ErrNotFound = errors.New("resource not found")

type ValidationError struct {
    Field   string
    Message string
}

func (e *ValidationError) Error() string {
    return fmt.Sprintf("validation failed on %s: %s", e.Field, e.Message)
}

func statusFor(err error) int {
    var verr *ValidationError
    switch {
    case errors.Is(err, ErrNotFound):
        return http.StatusNotFound
    case errors.As(err, &verr):
        return http.StatusUnprocessableEntity
    default:
        return http.StatusInternalServerError
    }
}
```

## Zero values that work

Design a type so `var x T` is usable. A struct holding a map or channel breaks this; either initialize lazily inside the methods or provide a constructor and say so in the doc comment.

```go
type Counter struct {
    mu     sync.Mutex
    counts map[string]int
}

func (c *Counter) Inc(key string) {
    c.mu.Lock()
    defer c.mu.Unlock()
    if c.counts == nil {
        c.counts = make(map[string]int)
    }
    c.counts[key]++
}
```

## Optional behavior

Probe for an extra capability with a type assertion instead of widening the interface every caller must satisfy.

```go
type flusher interface{ Flush() error }

func writeAndFlush(w io.Writer, data []byte) error {
    if _, err := w.Write(data); err != nil {
        return fmt.Errorf("write: %w", err)
    }
    if f, ok := w.(flusher); ok {
        if err := f.Flush(); err != nil {
            return fmt.Errorf("flush: %w", err)
        }
    }
    return nil
}
```

## Concurrency

### A deadline per outbound call

```go
func fetch(ctx context.Context, url string) ([]byte, error) {
    ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
    defer cancel()

    req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
    if err != nil {
        return nil, fmt.Errorf("create request: %w", err)
    }
    resp, err := http.DefaultClient.Do(req)
    if err != nil {
        return nil, fmt.Errorf("fetch %s: %w", url, err)
    }
    defer resp.Body.Close()

    body, err := io.ReadAll(resp.Body)
    if err != nil {
        return nil, fmt.Errorf("read %s: %w", url, err)
    }
    return body, nil
}
```

### errgroup: fan out, fail together

The first error cancels `ctx` for the rest, and `Wait` returns it. Each goroutine writes only its own index, so the slice needs no lock. `SetLimit` bounds concurrency.

```go
func fetchAll(ctx context.Context, urls []string) ([][]byte, error) {
    g, ctx := errgroup.WithContext(ctx)
    g.SetLimit(8)
    results := make([][]byte, len(urls))

    for i, url := range urls {
        g.Go(func() error {
            body, err := fetch(ctx, url)
            if err != nil {
                return err
            }
            results[i] = body
            return nil
        })
    }
    if err := g.Wait(); err != nil {
        return nil, err
    }
    return results, nil
}
```

Before Go 1.22 the loop variables are shared across iterations; add `i, url := i, url` inside the loop when the module's `go` directive is older.

### A goroutine that cannot leak

A send on an unbuffered channel blocks forever once the receiver has given up. Give the goroutine a way out on every path.

```go
type result struct {
    body []byte
    err  error
}

// Leaks: if the caller stops receiving, the send never completes.
func leaky(ctx context.Context, url string) <-chan result {
    ch := make(chan result)
    go func() {
        body, err := fetch(ctx, url)
        ch <- result{body, err}
    }()
    return ch
}

// Exits when the value is taken or ctx is done, whichever comes first.
func safe(ctx context.Context, url string) <-chan result {
    ch := make(chan result, 1)
    go func() {
        body, err := fetch(ctx, url)
        select {
        case ch <- result{body, err}:
        case <-ctx.Done():
        }
    }()
    return ch
}
```

### Graceful shutdown

Stop accepting on a signal, give in-flight requests a bounded time to finish, and return the error instead of exiting from inside the helper so `main` decides the exit code.

```go
func run(ctx context.Context, srv *http.Server) error {
    ctx, stop := signal.NotifyContext(ctx, syscall.SIGINT, syscall.SIGTERM)
    defer stop()

    serveErr := make(chan error, 1)
    go func() { serveErr <- srv.ListenAndServe() }()

    select {
    case err := <-serveErr:
        return fmt.Errorf("serve: %w", err)
    case <-ctx.Done():
    }

    shutdownCtx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
    defer cancel()
    if err := srv.Shutdown(shutdownCtx); err != nil {
        return fmt.Errorf("shutdown: %w", err)
    }
    return nil
}
```

The shutdown context starts from `context.Background()` on purpose: the parent is already cancelled at that point.

## Package layout

A common starting shape for a service. `internal/` is enforced by the compiler; add `pkg/` only when another module really imports from it.

```text
myproject/
├── cmd/myapp/main.go     # wiring only: read config, build dependencies, call run
├── internal/
│   ├── handler/          # transport (HTTP, gRPC)
│   ├── service/          # business logic
│   ├── repository/       # data access
│   └── config/
├── api/v1/               # proto / OpenAPI definitions
├── testdata/
└── go.mod
```

Keep `main` thin so the rest is testable without a process. Package-level mutable state set up in `init` hides the dependency and drops the error; build it in `main` and pass it in.

```go
// Hides the dependency, and the error has nowhere to go.
var db *sql.DB

func init() { db, _ = sql.Open("postgres", os.Getenv("DATABASE_URL")) }

// The dependency is visible and the error is handled where it happens.
func main() {
    db, err := sql.Open("postgres", os.Getenv("DATABASE_URL"))
    if err != nil {
        log.Fatalf("open database: %v", err)
    }
    srv := NewServer(db)
    // ...
}
```

## Preallocating

When the final length is known, allocate once.

```go
results := make([]Result, 0, len(items))
for _, item := range items {
    results = append(results, process(item))
}
```
