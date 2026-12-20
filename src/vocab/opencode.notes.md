
## OpenCode (generated note)

- `skill` loads a skill by its ID. Most pstack skills set `disable-model-invocation: true`, so the model-invocable list hides them; if `skill` refuses, `Read` `skills/<name>/SKILL.md` and follow it. A slash name in this text means the skill of that name.
- Bugbot, Cursor Automations, Cursor cloud agents, and a built-in PR tool do not exist here. For a step that needs one, write `Skipped in OpenCode: <step>. <reason>.` in one line and continue. A Bugbot comment on a GitHub PR is an ordinary review thread, and `gh pr create` is not a skip.
- `question` is absent in non-interactive runs. Then ask in plain text or proceed on a stated assumption.
- `poteto-agent` and `comment-sicko` are not distributed as OpenCode agents. Spawn `general` and put the read instruction in its brief.
- `~/.config/opencode/pstack-models.md` is optional and not auto-loaded: read it at the start of a pstack task when it exists. `setup-pstack` is not shipped.
- `scripts/worktree-audit.sh` reads Cursor's transcript folder, so its newest-chat column is empty.
