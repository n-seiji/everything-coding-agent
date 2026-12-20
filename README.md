# everything-coding-agent

Skills and agents for the maintainer's development workflow (`eca`), plus Cursor's [pstack](https://github.com/cursor/plugins/tree/main/pstack) (`pstack`), distributed to Claude Code, Codex, Cursor, and OpenCode from one source tree.

`plugins/` and `skills/` are generated from `src/` by `scripts/generate.mjs`; edit `src/`, run `node scripts/generate.mjs`, and commit the result. CI fails when they are stale (`--check`). `src/pstack/` is a verbatim copy of upstream; do not edit it.

## Install

Claude Code:

```
/plugin marketplace add n-seiji/everything-coding-agent
/plugin install eca@n-seiji
/plugin install pstack@n-seiji
```

Codex:

```
codex plugin marketplace add n-seiji/everything-coding-agent
```

Cursor: add this repository as a team marketplace (it reads `.cursor-plugin/marketplace.json`), then install `eca` and `pstack`.

OpenCode (and any other agent supported by the skills CLI), from the generated `skills/`:

```
npx skills add n-seiji/everything-coding-agent -a opencode
```

`ui-verifier` needs the Claude in Chrome extension. Installed copies only update when `version` in `src/manifests/*/<plugin>.json` changes.

## Migrating

The Claude Code plugin `everything-coding-agent` is now `eca`: reinstall `eca@n-seiji`, and its skills are `eca:*`. If you installed `pstack@cursor-plugins` in Claude Code or Codex, uninstall it before installing `pstack@n-seiji`, or each skill appears twice.

## License

MIT. `eca` is derived from affaan-m/everything-claude-code (MIT). `pstack` is by Lauren Tan, MIT (`src/pstack/LICENSE`).
