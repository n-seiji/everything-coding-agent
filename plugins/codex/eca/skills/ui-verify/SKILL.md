---
name: ui-verify
description: Use after changing UI, before reporting it done; when the user asks to check it in the real browser (「動作確認して」「スクショ撮って」「実機で見て」); or when a PR's 動作確認 (verification) section needs evidence.
---

# UI Verify

A workflow that verifies a running web app in real Chrome via the `ui-verifier` subagent, and records measured results in a PR / report.

Prerequisites: the Claude in Chrome extension connected to a logged-in browser, and the `ui-verifier` agent from this plugin. If the extension is not connected, stop and tell the user (Playwright MCP is a possible fallback).

## When to use it / when not to

- Use it for things you can only learn by actually rendering and interacting: layout breakage, focus movement, dialog open/close, routing transitions
- A UI change reported without having been rendered is unverified. If you could not look at it, say so in the report rather than describing how it should look
- Not a substitute for unit/component tests. Logic correctness is covered by existing tests; this skill is for confirming "facts visible on screen"

## Environment setup

1. Confirm which worktree the dev server should be serving (if CORS restricts the origin, only one worktree can hold the port)
2. Stop the existing dev server and start it from the target worktree in the background. Send logs to the scratchpad
3. After verification, switch the dev server back to the original worktree and note that explicitly in the report
4. If a branch switch or DB row change was needed for verification, record both the switch and the fact that it was reverted in the report

## What to request from the `ui-verifier` subagent

Spell out the following as a numbered list in the request.

1. URL and port
2. Login state (must already be logged in)
3. Target worktree / branch
4. Check items (numbered), each with the expected result and the JS fact to measure (e.g. `getBoundingClientRect`)

## Attaching screenshots to a PR

1. Open the target PR page in connected Chrome
2. Use `find` to locate the `input[type=file]` that belongs to the **new comment form** (don't confuse it with the one in the PR body edit form)
3. Upload it with `file_upload` and wait until the "Uploading" text disappears
4. Use `javascript_tool` to read the `<img ... src="https://github.com/user-attachments/assets/...">` line from that textarea
5. Delete those lines from the textarea (don't submit the comment)
6. Use the obtained image URL to post the comment/body via `gh pr comment --body-file` / `gh pr edit --body-file`
7. The tabs group can get lost; if something fails partway, re-run `tabs_context_mcp {createIfEmpty: true}`

## PR report format

- A verification table (`Item / Result / Measured value`)
- Screenshots
- A breakdown of which checks were automated vs. done manually
