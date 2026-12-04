# everything-coding-agent

English | [日本語](README.ja.md)

A Claude Code plugin that ships skills, agents, and hooks for day-to-day coding work: the maintainer's development workflow, UI direction and verification, and worked Go examples.

## Install

```
/plugin marketplace add n-seiji/everything-coding-agent
/plugin install everything-coding-agent@n-seiji
```

To update to the latest version, run `/plugin marketplace update n-seiji` followed by `/plugin update everything-coding-agent@n-seiji` (or reinstall).

## Layout

| Path | Contents |
|------|----------|
| `agents/` | Claude Code subagents |
| `skills/` | Claude Code skills |
| `hooks/hooks.json` + `scripts/hooks/` | Hooks and their implementations |
| `.claude-plugin/` | Claude Code plugin manifest and marketplace listing |

Maintenance rule: bump `version` in `.claude-plugin/plugin.json` whenever the plugin's contents change; installed copies only update when the version moves.

## Agents

| Agent | Description |
|-------|-------------|
| `design-mockup-author` | Use only from the ui-directions skill, when a set of `.dc.html` artboards for a Claude Design canvas must be produced from given design tokens and component specs. |
| `persona-tester` | Walks through an app as a defined user persona (from the project's `docs/personas/`) and reports where that person would get lost, blocked, or excluded. Use after UI or flow changes. |
| `spec-reviewer` | Read-only specification reviewer. Use before implementing (requirements and the project's risk rules) and after (diff still matches the requirements). Reads the project's own rules rather than assuming any. |
| `ui-verifier` | Use when a UI change needs checking in the user's real Chrome (Claude in Chrome), or a PR needs verification evidence such as screenshots and measured values. |

## Skills

**Workflow and meta**
- Example template: `docs/examples/project-guidelines-skill.md` (not installed as a skill).
- `skill-review` — review a skill you just wrote against OpenAI's skill-authoring guidance before committing it.

**Language**

These hold worked examples only. Coding conventions (naming, typing, immutability, error handling, test policy) belong in your own rules; see [Not distributed](#not-distributed).

- `golang-patterns` — worked Go examples: inspectable error types, functional options, cancellation and timeouts, errgroup, goroutine-leak fixes, graceful shutdown, package layout.
- `golang-testing` — worked Go test examples: table-driven error cases, parallel subtests, helpers, golden files, fakes, HTTP handler tests, benchmarks, fuzzing, fake-clock tests with synctest.

**UI**
- `ui-directions` — lay out several UI direction options side by side for the user to choose from.
- `ui-verify` — verify UI changes work correctly in a real browser via Claude in Chrome.

**Personal preferences**
- `seiji-workflow-prefs` — the maintainer's development process (plan first, delegate implementation, worktrees, draft PRs, review comments). Useful as a template for your own preference skill.

## Hooks

Hooks are defined in `hooks/hooks.json`, with implementations in `scripts/hooks/`.

| Event | What it does |
|-------|--------------|
| `PreToolUse` (Bash) | Reminds you to use tmux for long-running commands (install, test, build, docker, etc.) when not already inside tmux. |
| `PreToolUse` (Bash) | Reminds you to review changes before `git push`. |
| `PreToolUse` (Write) | Blocks creation of new `.md`/`.txt` files outside a small set of exempt locations, to keep documentation consolidated. |
| `PreCompact` | Saves state before context compaction. |
| `SessionStart` | Loads previous context and detects the project's package manager on a new session. |
| `PostToolUse` (Bash) | Logs the PR URL and a review command after `gh pr create`. |
| `PostToolUse` (Bash) | Runs an async build-analysis hook after a build command, without blocking. |
| `PostToolUse` (Edit/Write) | Auto-formats JS/TS files with Prettier after edits. |
| `PostToolUse` (Edit/Write) | Runs a TypeScript check after editing `.ts`/`.tsx` files. |
| `PostToolUse` (Edit/Write) | Warns about `console.log` statements left in edited JS/TS files. |
| `Stop` | Checks for `console.log` in modified files after each response. |
| `SessionEnd` | Persists session state. |

One hook blocks tool calls outright: the new-markdown-file check (which exempts README/CLAUDE/AGENTS/CONTRIBUTING files, any `.md` under `skills/`, `agents/`, `commands/`, `docs/`, `.claude/`, `.claude-plugin/`, and files under `/tmp` or `/private/tmp`). Remove it from `hooks/hooks.json` or override it in your own settings if it gets in the way.

## Prerequisites

- Node.js
- [`gh`](https://cli.github.com/) (GitHub CLI)
- Optional: the Claude in Chrome extension (used by `ui-verifier`)

## Not distributed

`rules/`, `settings.json`, and `plugins/config.json` are not plugin components per the [Claude Code plugin reference](https://code.claude.com/docs/en/plugins-reference), so manage them in your own dotfiles.

The split this plugin assumes: short conventions that must always apply go in `rules/` (language-specific ones scoped with `paths`, so they load whenever a matching file is touched). This plugin carries what rules cannot: worked examples, workflows, agents, and hooks. A skill here does not restate a convention; a skill's `paths` only hides it from the listing until a matching file is touched and does not load its body.

## Manifest gotchas

See `.claude-plugin/PLUGIN_SCHEMA_NOTES.md` for constraints the Claude Code plugin manifest validator enforces but doesn't fully document.

## License

MIT.

Derived from affaan-m/everything-claude-code (MIT).
