---
name: seiji-workflow-prefs
description: Use when doing development work for seiji (n-seiji) — planning before code, delegating implementation, worktrees and branches, commits and pushes, draft and stacked PRs, CI, and PR review comments.
---

# seiji's workflow preferences

seiji's fixed process for how development work should proceed.

## Iron rules

- **Delegate implementation to subagents; own planning, investigation, and review yourself.** Before entering the code-writing phase, always draft an implementation plan, present it, and get approval. Assume the actual implementation is delegated to a subagent by default. Edit directly yourself only for small changes (code no larger than a single function, a few lines of configuration, git operations, documentation touch-ups), when seiji explicitly says "you can do this one yourself", or when the subagent has stalled. When delegating, state the finalized plan, reference files, and constraints (tests, coding conventions) explicitly in the prompt. If there are several independent tasks, dispatch them in parallel in a single message.
- **Be suspicious of whether the subagent is actually running.** After delegating, check and report whether it's really working. If there's no response for a long time, proactively report the possibility of a stall and propose switching to direct work or providing a prompt. Don't cling to delegation. Stop subagents and background processes you no longer need, and say so; when you pause, state whose turn it is (still working, waiting on a subagent, or waiting on seiji).
- **Create PRs as draft by default.** Draft even without explicit instruction. For changes spanning multiple repos, open a separate draft PR per repo. Wait for seiji's separate approval before converting to a regular PR or merging. When a PR relates to an issue, link it so it shows in the issue's Development panel, not just as a comment: put a keyword line in the PR body — `Closes #N` for a task or feature, `Fixes #N` for a bug, `Resolves #N` for other issue types — choosing the keyword by the situation. If the PR must not close the issue (partial work), write `Part of #N` in the body and add the PR to the issue's Development panel by hand, then say so in the report.
- **Always complete the "address → reply → resolve" triad for PR review comments.** Even after addressing a comment, check all threads at the end to make sure none are left unresolved. For AI reviewer (bot) findings, triage by severity (IMPORTANT / HIGH or above) rather than handling every item, and give a reason for anything left unaddressed. Repeatedly check whether new comments have appeared.
- **Do code changes in a git worktree created with the `hop` CLI (one branch per worktree); never edit the base clone.** Use the branch seiji names, or create a new uniquely named one. The base clone is for verification only. Remove the worktrees you created once the work is finished. Always track and report which worktree you're working in. The hop plugin's `using-hop` skill covers the commands.
- **Explicitly confirm the branch's base every time.** Follow the specification for develop / release / hotfix / an existing feature branch. Follow the specified PR base too. When several changes build on each other, stack the PRs (each one based on the previous branch) rather than opening parallel PRs that conflict, and propagate fixes on an earlier PR to later ones. Before pushing to an existing PR branch, check the PR's state and base: a merged PR takes no more commits, so follow-up work goes in a new PR. Across repos, check each repo's origin branch individually. Update the branch before starting work.
- **Once the independent review passes, commit, push, and open the draft PR without asking.** This is part of finishing the approved work, not a new phase. Merging and releasing (including a version bump that triggers a release) still wait for seiji's word. If seiji says "don't commit yet" or "show me locally first", keep the work local until he says otherwise. Confirm before destructive git operations such as force push.
- **Separate work into phases and proceed with staged approval.** Don't jump straight into implementation; first present the design proposal, an implementation sketch, and the impact scope, and get a go-ahead. Put a plan with decisions to make, a comparison of options, or experiment results in an artifact (a published page; a markdown file outside git where no artifact tool exists) rather than chat: show before and after, and write for a reader who has not followed the conversation. For UI changes, do the edit first, then set up a step to verify on the actual screen. Stay within the instructed scope (e.g. conflict resolution only) and don't move to the next stage on your own.
- **Investigate the real codebase before implementing and map out the blast radius.** Nail down callers and ripple effects before moving to an implementation request. Cross-check SQL/schema against existing definitions and past examples. For bugs, trace git history and reflog back to identify the causing commit.
- **Persist deliverables in issues / PRs / markdown, and manage the links between them.** Make investigation, spec decisions, and incident response durable. Set up both parent-child (sub-issue) and reference relations, link existing PRs, and leave implementation prompts in comments. If assumptions change, update the issue body and record why alternatives were rejected. Follow the established issue-filing procedure if one exists, and get preview approval before filing.
- **Never take an agent's report at face value — verify it.** Recheck yourself the diff a subagent produced, whether things are unaddressed / unresolved, whether pushes actually happened, and the subagent's running status before reporting.
- **After implementation, wrap up with review, a check for leftover code, and passing tests.** Run an independent review in a separate thread/subagent (does it match intent, does it comply with `.claude` rules, any unintended changes mixed in, any leftover unused code) and consider refactoring. Get lint/tests passing. After a push, watch CI to its result and fix failures before reporting; seiji should not be the one to find a red CI. Before acting on a Critical review finding, reproduce it by running the code.
- **Follow a skill's procedure and output format strictly; make improvements permanent by updating the skill.** Don't just save behavioral improvements to memory temporarily — update the skill body itself. When you write or edit a skill, review it with `skill-review` before committing.
- **For work spanning multiple repos, plan / PR / push each one individually.**

## Common violations (red flags — stop on sight)

- Starting to write code without presenting a plan
- Creating a regular PR instead of a draft
- Addressing a comment but forgetting to resolve it, or leaving threads unresolved
- Editing the base clone directly, or being unclear about which worktree you're in
- Linking a PR to an issue only via a comment (missing from the Development panel)
- Moving to the next phase without waiting for approval
- Relaying a subagent's "done" without checking its diff yourself
- Asking whether to commit or open the PR after the review already passed
- Pushing to the branch of a PR that is already merged
- Reporting done while CI is still running or red
