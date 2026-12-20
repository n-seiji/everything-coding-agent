
## Claude Code (generated note)

- `Skill` refuses most pstack skills (`disable-model-invocation: true`). `Read` `skills/<name>/SKILL.md` from this plugin and follow it.
- Bugbot, Cursor Automations, Cursor cloud agents, and a built-in PR tool do not exist here. For a step that needs one, write `Skipped in Claude Code: <step>. <reason>.` in one line and continue. A Bugbot comment on a GitHub PR is an ordinary review thread, and `gh pr create` is not a skip.
- A cloud-agent URL has no counterpart here. Use the session's `.jsonl` or the pushed branch.
- `setup-pstack` is not shipped. `~/.claude/rules/pstack-models.md` is optional and is read by Claude Code at session start; a role with no line keeps the skill's default.
- `scripts/worktree-audit.sh` reads Cursor's transcript folder, so its newest-chat column is empty.
