# Manifest constraints `claude plugin validate` does not explain

- `version` is required. Missing it can fail at install time.
- `agents`, `skills` (and `commands`) must be arrays, never strings.
- `agents` must list files (`./agents/x.md`); a directory path is rejected. When adding or removing an agent, edit the list in `plugin.json`. `skills: ["./skills/"]` is fine.
- Errors are often just `Invalid input`; bisect the manifest to find the cause.
