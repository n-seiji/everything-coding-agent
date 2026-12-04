---
name: golang-testing
description: Use when a Go test needs a worked example of table-driven error cases, parallel subtests, test helpers, golden files, fakes, HTTP handler tests, benchmarks, fuzzing, or fake-clock tests with synctest.
---

# Go testing patterns

Worked examples for test shapes that are easy to get subtly wrong. Policy (test first, table-driven by default, what a failure message must contain, how to run the suite) is out of scope: follow the project's rules.

## Table-driven test with error cases

```go
func TestParseConfig(t *testing.T) {
    tests := []struct {
        name    string
        input   string
        want    *Config
        wantErr bool
    }{
        {name: "valid config", input: `{"host": "localhost", "port": 8080}`, want: &Config{Host: "localhost", Port: 8080}},
        {name: "empty object", input: `{}`, want: &Config{}},
        {name: "invalid JSON", input: `{invalid}`, wantErr: true},
        {name: "empty input", input: "", wantErr: true},
    }

    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            got, err := ParseConfig(tt.input)
            if (err != nil) != tt.wantErr {
                t.Fatalf("ParseConfig(%q) error = %v; wantErr %t", tt.input, err, tt.wantErr)
            }
            if tt.wantErr {
                return
            }
            if !reflect.DeepEqual(got, tt.want) {
                t.Errorf("ParseConfig(%q) = %+v; want %+v", tt.input, got, tt.want)
            }
        })
    }
}
```

When a case must match a specific error, replace `wantErr bool` with `wantErr error` and compare with `errors.Is`.

## Parallel subtests

`t.Parallel()` pauses the subtest until the parent function returns, so anything the parent tears down must be registered with `t.Cleanup`, not `defer`.

```go
func TestProcess(t *testing.T) {
    srv := startTestServer(t) // registers its own t.Cleanup

    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            t.Parallel()
            got := Process(srv.URL, tt.input)
            if got != tt.want {
                t.Errorf("Process(%q) = %q; want %q", tt.input, got, tt.want)
            }
        })
    }
}
```

Before Go 1.22, add `tt := tt` inside the loop.

## Helpers

`t.Helper()` makes a failure point at the caller's line. `t.Cleanup` ties teardown to the test that asked for the resource. `t.TempDir()` removes itself.

```go
func setupTestDB(t *testing.T) *sql.DB {
    t.Helper()

    db, err := sql.Open("sqlite3", ":memory:")
    if err != nil {
        t.Fatalf("open database: %v", err)
    }
    db.SetMaxOpenConns(1) // each pooled connection would get its own empty in-memory database
    t.Cleanup(func() {
        if err := db.Close(); err != nil {
            t.Errorf("close database: %v", err)
        }
    })
    if _, err := db.Exec(schema); err != nil {
        t.Fatalf("create schema: %v", err)
    }
    return db
}

func writeFixture(t *testing.T, name, content string) string {
    t.Helper()
    path := filepath.Join(t.TempDir(), name)
    if err := os.WriteFile(path, []byte(content), 0o644); err != nil {
        t.Fatalf("write fixture %s: %v", name, err)
    }
    return path
}
```

## Golden files

For large or structured output, compare against a file under `testdata/` and regenerate it with a flag. Review the regenerated files in the diff like any other change.

```go
var update = flag.Bool("update", false, "rewrite golden files")

func TestRender(t *testing.T) {
    tests := []struct {
        name  string
        input Template
    }{
        {"simple", Template{Name: "test"}},
        {"with_items", Template{Name: "test", Items: []string{"a", "b"}}},
    }

    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            got := Render(tt.input)
            golden := filepath.Join("testdata", tt.name+".golden")

            if *update {
                if err := os.WriteFile(golden, got, 0o644); err != nil {
                    t.Fatalf("update %s: %v", golden, err)
                }
            }
            want, err := os.ReadFile(golden)
            if err != nil {
                t.Fatalf("read %s: %v", golden, err)
            }
            if !bytes.Equal(got, want) {
                t.Errorf("Render(%+v) mismatch with %s\ngot:\n%s\nwant:\n%s", tt.input, golden, got, want)
            }
        })
    }
}
```

## Fakes

Fake the interface the code under test already declares for its own needs. Where there is none, use the real type or a lightweight real backend (in-memory database, `httptest.Server`).

```go
// service package: the interface the service already depends on.
type userStore interface {
    GetUser(ctx context.Context, id string) (*User, error)
}

// Test file: function fields let each test state only the behavior it needs.
type fakeUserStore struct {
    getUser func(ctx context.Context, id string) (*User, error)
}

func (f fakeUserStore) GetUser(ctx context.Context, id string) (*User, error) {
    return f.getUser(ctx, id)
}

func TestProfile_UnknownUser(t *testing.T) {
    svc := NewService(fakeUserStore{
        getUser: func(context.Context, string) (*User, error) { return nil, ErrNotFound },
    })

    _, err := svc.Profile(t.Context(), "missing")
    if !errors.Is(err, ErrNotFound) {
        t.Errorf("Profile(%q) error = %v; want %v", "missing", err, ErrNotFound)
    }
}
```

`t.Context()` needs Go 1.24; use `context.Background()` before that.

## HTTP handlers

`httptest.NewRecorder` exercises a handler without a listener. Use `httptest.NewServer` instead when the test needs a real client, middleware on the transport, or timeouts.

```go
func TestUserHandler(t *testing.T) {
    tests := []struct {
        name       string
        method     string
        path       string
        body       string
        wantStatus int
        wantBody   string
    }{
        {name: "get user", method: http.MethodGet, path: "/users/123", wantStatus: http.StatusOK, wantBody: `{"id":"123","name":"Alice"}`},
        {name: "not found", method: http.MethodGet, path: "/users/999", wantStatus: http.StatusNotFound},
        {name: "create user", method: http.MethodPost, path: "/users", body: `{"name":"Bob"}`, wantStatus: http.StatusCreated},
    }

    handler := NewAPIHandler()

    for _, tt := range tests {
        t.Run(tt.name, func(t *testing.T) {
            req := httptest.NewRequest(tt.method, tt.path, strings.NewReader(tt.body))
            req.Header.Set("Content-Type", "application/json")
            rec := httptest.NewRecorder()

            handler.ServeHTTP(rec, req)

            if rec.Code != tt.wantStatus {
                t.Errorf("%s %s status = %d; want %d", tt.method, tt.path, rec.Code, tt.wantStatus)
            }
            if tt.wantBody != "" && rec.Body.String() != tt.wantBody {
                t.Errorf("%s %s body = %q; want %q", tt.method, tt.path, rec.Body.String(), tt.wantBody)
            }
        })
    }
}
```

## Benchmarks

`b.Loop()` (Go 1.24+) excludes setup before the loop from the timing and keeps the compiler from optimizing the call away. On older toolchains, use `for i := 0; i < b.N; i++` with `b.ResetTimer()` after setup.

```go
func BenchmarkSort(b *testing.B) {
    for _, size := range []int{100, 10_000, 1_000_000} {
        b.Run(fmt.Sprintf("size=%d", size), func(b *testing.B) {
            data := generateRandomSlice(size)
            b.ReportAllocs()
            for b.Loop() {
                tmp := slices.Clone(data) // sort a fresh copy each iteration
                slices.Sort(tmp)
            }
        })
    }
}
```

Compare runs with `benchstat` over several `-count` repetitions; a single run is noise.

## Fuzzing

A fuzz target checks a property that holds for every input, not a specific output. Seed it with representative and boundary inputs; failing inputs are saved under `testdata/fuzz/` and then run as ordinary test cases.

```go
func FuzzParseJSON(f *testing.F) {
    f.Add(`{"name": "test"}`)
    f.Add(`{"nested": {"count": 1}, "list": [1, 2]}`)
    f.Add(`{}`)

    f.Fuzz(func(t *testing.T, input string) {
        var v map[string]any
        if err := json.Unmarshal([]byte(input), &v); err != nil {
            return // invalid input is expected; the property is about valid input
        }
        if _, err := json.Marshal(v); err != nil {
            t.Errorf("Marshal after Unmarshal(%q): %v", input, err)
        }
    })
}
```

## Time without sleeping

`testing/synctest` (Go 1.25+) runs the test in a bubble with a fake clock: timers fire as soon as every goroutine in the bubble is blocked, so a test of a timeout is instant and deterministic instead of sleeping and hoping.

```go
func TestFetch_TimesOut(t *testing.T) {
    synctest.Test(t, func(t *testing.T) {
        ctx, cancel := context.WithTimeout(t.Context(), 5*time.Second)
        defer cancel()

        done := make(chan error, 1)
        go func() { done <- waitForReady(ctx) }() // blocks until ready or ctx is done

        synctest.Wait() // every goroutine in the bubble is now blocked
        select {
        case err := <-done:
            t.Fatalf("waitForReady returned early: %v", err)
        default:
        }

        time.Sleep(5 * time.Second) // advances the fake clock; no real waiting
        synctest.Wait()
        if err := <-done; !errors.Is(err, context.DeadlineExceeded) {
            t.Errorf("waitForReady error = %v; want %v", err, context.DeadlineExceeded)
        }
    })
}
```
