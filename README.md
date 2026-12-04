# everything-coding-agent

English | [日本語](README.ja.md)

A plugin for Claude Code and Codex that ships agents, skills, slash commands, and hooks for day-to-day coding work: planning, TDD, code and PR review, build-error fixes, security review, and UI verification.

## Install for Claude Code

```
/plugin marketplace add n-seiji/everything-coding-agent
/plugin install everything-coding-agent@n-seiji
```

To update to the latest version, run `/plugin marketplace update n-seiji` followed by `/plugin update everything-coding-agent@n-seiji` (or reinstall).

## Install for Codex

Codex reads `.agents/plugins/marketplace.json`, which points at the local plugin path `plugins/everything-coding-agent`. That plugin's `.codex-plugin/plugin.json` declares `skills` pointing at its own `skills/` directory, so Codex loads its workflows from there.

```
codex plugin marketplace add n-seiji/everything-coding-agent
codex plugin add everything-coding-agent@n-seiji
```

To use a local checkout, add its absolute path as the marketplace and install from it the same way.

To update: `codex plugin marketplace upgrade n-seiji`, then remove and re-add the plugin (`codex plugin remove everything-coding-agent@n-seiji` followed by `codex plugin add everything-coding-agent@n-seiji`).

Codex does not read the top-level `commands/` directory. The same workflows are available to Codex as `plugins/everything-coding-agent/skills/<name>/SKILL.md`. The 12 command workflows require explicit invocation; PR review skills remain available for implicit invocation.

## Layout

| Path | Contents |
|------|----------|
| `commands/` | Claude Code slash commands |
| `agents/` | Claude Code subagents |
| `skills/` | Claude Code skills |
| `plugins/everything-coding-agent/skills/` | Codex skills mirroring the commands |
| `hooks/hooks.json` + `scripts/hooks/` | Hooks and their implementations |
| `.claude-plugin/` | Claude Code plugin manifest and marketplace listing |
| `.codex-plugin/` and `.agents/plugins/` | Codex plugin and marketplace manifests; the root `.codex-plugin/plugin.json` lets Codex install the repository itself as a plugin without the marketplace file, and the copy under `plugins/everything-coding-agent/` is the one the marketplace uses. |

Maintenance rules: keep `skills/everything-coding-agent/` and `plugins/everything-coding-agent/skills/everything-coding-agent/` byte-identical. Bump `version` in all three manifests together (`.claude-plugin/plugin.json`, `.codex-plugin/plugin.json`, `plugins/everything-coding-agent/.codex-plugin/plugin.json`).

## Commands

| Command | Description |
|---------|-------------|
| `/build-fix` | Incrementally fix build and type errors, verifying the build after each fix. |
| `/code-review` | Comprehensive security and quality review of uncommitted changes. |
| `/e2e` | Generate and run end-to-end tests with Playwright. Creates test journeys, runs tests, captures screenshots/videos/traces, and uploads artifacts. |
| `/go-build` | Fix Go build errors, go vet warnings, and linter issues incrementally. Invokes the go-build-resolver agent for minimal, surgical fixes. |
| `/go-review` | Comprehensive Go code review for idiomatic patterns, concurrency safety, error handling, and security. Invokes the go-reviewer agent. |
| `/go-test` | Drive Go changes with TDD — write one failing table-driven subtest at a time, then the minimal code to pass, using go test -race and -cover for feedback. |
| `/plan` | Restate requirements, assess risks, and create step-by-step implementation plan. WAIT for user CONFIRM before touching any code. |
| `/refactor-clean` | Identify and safely remove dead code, verifying tests before and after each deletion. |
| `/review-pr` | Run a multi-perspective, cross-repository PR review from a GitHub PR/Issue URL and post the findings as review comments. |
| `/tdd` | Drive a change with test-driven development: TODO list, one failing test at a time, fake it / triangulate / obvious implementation, refactor while green. |
| `/test-coverage` | Use the coverage report to find risky untested behavior and add behavior-named tests for it — not to chase a percentage. |
| `/update-docs` | Sync CONTRIB.md and RUNBOOK.md from package.json and .env.example as source of truth. |
| `/verify` | Run project verification checks (build, types, lint, tests, security, git status) and report readiness. |

## Agents

| Agent | Description |
|-------|-------------|
| `architect` | Use when a design decision needs trade-off analysis, such as the structure of a new feature, a large refactor, or a scalability question. Read-only. |
| `build-error-resolver` | Use when a TypeScript/JavaScript build or type check fails. Fixes the errors with minimal diffs and makes no architectural changes. |
| `code-reviewer` | Use when asked to review a diff or recently changed code for quality, security, and maintainability. For Go changes, use go-reviewer. |
| `database-reviewer` | Use when PostgreSQL SQL, a migration, a schema design, or a slow query needs review. Includes Supabase practices. |
| `design-mockup-author` | Use only from the ui-directions skill, when a set of `.dc.html` artboards for a Claude Design canvas must be produced from given design tokens and component specs. |
| `doc-updater` | Use when README, guides, or architecture docs drift from the code; regenerates and updates documentation from package scripts, env examples, and source. |
| `e2e-runner` | Use when generating, running, or debugging Playwright end-to-end tests for a user journey; manages journeys, quarantines flaky tests, and collects screenshots, videos, and traces. |
| `go-build-resolver` | Use when a Go build, go vet, or linter run fails. Fixes the errors with minimal changes. |
| `go-reviewer` | Use when asked to review Go changes for idioms, concurrency safety, error handling, and performance. |
| `planner` | Use when asked for an implementation plan for a multi-step feature or refactor. Produces the plan and does not edit code. |
| `refactor-cleaner` | Use when asked to find and remove dead code or duplicates in a JS/TS project. Runs knip, depcheck, and ts-prune and removes what they confirm is unused. |
| `security-reviewer` | Use when asked for a security review of code that handles user input, authentication, API endpoints, or secrets. |
| `tdd-guide` | Use when asked to drive a change test-first through a TODO list and red-green-refactor cycles, or to add characterization tests before changing unfamiliar code. |
| `ui-verifier` | Use when a UI change needs checking in the user's real Chrome (Claude in Chrome), or a PR needs verification evidence such as screenshots and measured values. |

## Skills

**Workflow and meta**
- `everything-coding-agent` — the PR review workflow shared by Codex and Claude Code (see also the `review-pr` Codex skill and `/review-pr` command).
- `continuous-learning` — flags long sessions at SessionEnd as worth mining for reusable patterns; saving a learned skill is a manual step.
- `strategic-compact` — suggests manual context compaction at logical intervals to preserve context through task phases.
- `iterative-retrieval` — a pattern for progressively refining context retrieval to solve the subagent context problem.
- Example template: `docs/examples/project-guidelines-skill.md` (not installed as a skill).
- `security-review` — a security checklist and patterns for authentication, authorization, secret handling, file uploads, and payment flows.
- `github-issue-ops` — issue bookkeeping: ask before setting fields, self-assign on start, keep status in sync, and link a PR into the issue's Development panel.
- `skill-review` — review a skill you just wrote against OpenAI's skill-authoring guidance before committing it.

**Language and framework**

These hold worked examples only. Coding conventions (naming, typing, immutability, error handling, test policy) belong in your own rules; see [Not distributed](#not-distributed).

- `frontend-patterns` — worked React examples: composition, compound components, small hooks, reducers, memoization and code splitting, form validation, an error boundary with retry, keyboard and focus handling.
- `backend-patterns` — Node.js/Express/Next.js API patterns: routes, repositories, caching, auth middleware, and background jobs.
- `golang-patterns` — worked Go examples: inspectable error types, functional options, cancellation and timeouts, errgroup, goroutine-leak fixes, graceful shutdown, package layout.
- `golang-testing` — worked Go test examples: table-driven error cases, parallel subtests, helpers, golden files, fakes, HTTP handler tests, benchmarks, fuzzing, fake-clock tests with synctest.

**Data**
- `postgres-patterns` — PostgreSQL patterns for query optimization, schema design, indexing, and security.

**UI**
- `ui-directions` — lay out several UI direction options side by side for the user to choose from.
- `ui-verify` — verify UI changes work correctly in a real browser via Claude in Chrome.

**Personal preferences**
- `seiji-communication-prefs`, `seiji-judgment-prefs`, `seiji-tech-prefs`, `seiji-workflow-prefs` — the maintainer's working preferences (communication style, decision-making, coding/technical preferences, and workflow habits). Useful as a template for your own preference skills.

## Hooks

Hooks are defined in `hooks/hooks.json`, with implementations in `scripts/hooks/`.

| Event | What it does |
|-------|--------------|
| `PreToolUse` (Bash) | Reminds you to use tmux for long-running commands (install, test, build, docker, etc.) when not already inside tmux. |
| `PreToolUse` (Bash) | Reminds you to review changes before `git push`. |
| `PreToolUse` (Write) | Blocks creation of new `.md`/`.txt` files outside a small set of exempt locations, to keep documentation consolidated. |
| `PreToolUse` (Edit/Write) | Suggests manual context compaction at logical intervals. |
| `PreCompact` | Saves state before context compaction. |
| `SessionStart` | Loads previous context and detects the project's package manager on a new session. |
| `PostToolUse` (Bash) | Logs the PR URL and a review command after `gh pr create`. |
| `PostToolUse` (Bash) | Runs an async build-analysis hook after a build command, without blocking. |
| `PostToolUse` (Edit/Write) | Auto-formats JS/TS files with Prettier after edits. |
| `PostToolUse` (Edit/Write) | Runs a TypeScript check after editing `.ts`/`.tsx` files. |
| `PostToolUse` (Edit/Write) | Warns about `console.log` statements left in edited JS/TS files. |
| `Stop` | Checks for `console.log` in modified files after each response. |
| `SessionEnd` | Persists session state and evaluates the session for extractable patterns. |

One hook blocks tool calls outright: the new-markdown-file check (which exempts README/CLAUDE/AGENTS/CONTRIBUTING files, any `.md` under `skills/`, `agents/`, `commands/`, `docs/`, `.claude/`, `.claude-plugin/`, and files under `/tmp` or `/private/tmp`). Remove it from `hooks/hooks.json` or override it in your own settings if it gets in the way.

## Prerequisites

- Node.js
- [`gh`](https://cli.github.com/) (GitHub CLI)
- [`rg`](https://github.com/BurntSushi/ripgrep) (ripgrep)
- Optional: [`ghq`](https://github.com/x-motemen/ghq) (used by `/review-pr` to locate local clones), the Claude in Chrome extension (used by `ui-verifier`), and Playwright (used by the e2e workflows)

## Not distributed

`rules/`, `settings.json`, and `plugins/config.json` are not plugin components per the [Claude Code plugin reference](https://code.claude.com/docs/en/plugins-reference), so manage them in your own dotfiles.

The split this plugin assumes: short conventions that must always apply go in `rules/` (language-specific ones scoped with `paths`, so they load whenever a matching file is touched). This plugin carries what rules cannot: worked examples, pattern collections, agents, commands, and hooks. A skill here does not restate a convention; a skill's `paths` only hides it from the listing until a matching file is touched and does not load its body.

## Manifest gotchas

See `.claude-plugin/PLUGIN_SCHEMA_NOTES.md` for constraints the Claude Code plugin manifest validator enforces but doesn't fully document.

## License

MIT.

Derived from affaan-m/everything-claude-code (MIT).
