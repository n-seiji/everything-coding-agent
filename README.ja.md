# everything-coding-agent

[English](README.md) | 日本語

この文書は README.md の日本語版。内容が食い違う場合は英語版を正とする。

Claude Code 向けの plugin。日々のコーディング作業のための skill、agent、hook をまとめて提供する: メンテナーの開発の進め方、UI の方向性の検討と検証、Go の実例集。

## インストール

```
/plugin marketplace add n-seiji/everything-coding-agent
/plugin install everything-coding-agent@n-seiji
```

最新版に更新するには `/plugin marketplace update n-seiji` を実行し、続けて `/plugin update everything-coding-agent@n-seiji` を実行する（または再インストールする）。

## 構成

| Path | Contents |
|------|----------|
| `agents/` | Claude Code の subagent |
| `skills/` | Claude Code の skill |
| `hooks/hooks.json` + `scripts/hooks/` | hook とその実装 |
| `.claude-plugin/` | Claude Code の plugin manifest と marketplace listing |

メンテナンス上のルール: plugin の中身を変えたら `.claude-plugin/plugin.json` の `version` を上げること。インストール済みの環境は version が動いたときだけ更新される。

## Agents

| Agent | Description |
|-------|-------------|
| `design-mockup-author` | ui-directions skill からのみ使う。与えられたデザイントークンとコンポーネント仕様から、Claude Design canvas 用の `.dc.html` artboard 一式を生成する必要があるときに使う。 |
| `persona-tester` | 定義されたユーザーペルソナ（プロジェクトの `docs/personas/`）になりきってアプリを使い、その人が迷う・詰まる・排除される点を報告する。UI やフローの変更後に使う。 |
| `spec-reviewer` | 読み取り専用の仕様レビュー担当。実装前（要件とプロジェクトのリスク規約）と実装後（差分が要件に沿っているか）に使う。規約は想定せず、プロジェクト自身のものを読む。 |
| `ui-verifier` | UI の変更をユーザーの実際の Chrome（Claude in Chrome）で確かめる必要があるとき、または PR にスクリーンショットや計測値などの検証エビデンスが要るときに使う。 |

## Skills

**ワークフローとメタ**
- サンプルテンプレート: `docs/examples/project-guidelines-skill.md`（skill としてはインストールされない）。
- `skill-review` — 書いたばかりの skill を、commit する前に OpenAI の skill 執筆ガイダンスに照らしてレビューする。

**言語**

ここにあるのは実例だけ。コーディング規約（命名、型、不変、エラーハンドリング、テストの方針）は自分の rules に置く。[Not distributed](#not-distributed) を参照。

- `golang-patterns` — Go の実例集: 呼び出し側が判別できるエラー型、functional options、キャンセルとタイムアウト、errgroup、goroutine リークの直し方、graceful shutdown、パッケージ構成。
- `golang-testing` — Go のテストの実例集: エラーケースを含むテーブル駆動テスト、並列サブテスト、ヘルパー、golden file、fake、HTTP ハンドラのテスト、ベンチマーク、fuzzing、synctest による fake clock のテスト。

**UI**
- `ui-directions` — ユーザーが選択できるよう、複数の UI 方向性の候補を並べて配置する。
- `ui-verify` — Claude in Chrome を介して実ブラウザで UI の変更を検証する。

**個人の好み**
- `seiji-workflow-prefs` — メンテナーの開発の進め方（計画を先に示す、実装を任せる、worktree、draft PR、レビューコメント）。自分用の skill を作るテンプレートとして有用。

## Hooks

Hook は `hooks/hooks.json` で定義されており、実装は `scripts/hooks/` にある。

| Event | What it does |
|-------|--------------|
| `PreToolUse` (Bash) | tmux の中にいない場合、長時間実行するコマンド（install、test、build、docker など）で tmux を使うようリマインドする。 |
| `PreToolUse` (Bash) | `git push` の前に変更内容をレビューするようリマインドする。 |
| `PreToolUse` (Write) | ドキュメントを一箇所にまとめるため、少数の例外的な場所を除いて新しい `.md`/`.txt` ファイルの作成をブロックする。 |
| `PreCompact` | コンテキスト圧縮の前に状態を保存する。 |
| `SessionStart` | 新しいセッションで、以前のコンテキストを読み込み、プロジェクトのパッケージマネージャーを検出する。 |
| `PostToolUse` (Bash) | `gh pr create` の後に PR の URL とレビューコマンドをログに記録する。 |
| `PostToolUse` (Bash) | ビルドコマンドの後、ブロックせずに非同期のビルド分析 hook を実行する。 |
| `PostToolUse` (Edit/Write) | 編集後に Prettier で JS/TS ファイルを自動フォーマットする。 |
| `PostToolUse` (Edit/Write) | `.ts`/`.tsx` ファイルの編集後に TypeScript のチェックを実行する。 |
| `PostToolUse` (Edit/Write) | 編集された JS/TS ファイルに残っている `console.log` 文について警告する。 |
| `Stop` | 各レスポンスの後、変更されたファイルに `console.log` がないか確認する。 |
| `SessionEnd` | セッションの状態を永続化する。 |

1 つの hook はツール呼び出し自体をブロックする: 新規 markdown ファイルチェック（README/CLAUDE/AGENTS/CONTRIBUTING ファイル、`skills/`、`agents/`、`commands/`、`docs/`、`.claude/`、`.claude-plugin/` 配下の `.md`、`/tmp` または `/private/tmp` 配下のファイルを例外とする）。邪魔になる場合は、`hooks/hooks.json` からそのエントリを削除するか、自分の設定で上書きすること。

## Prerequisites

- Node.js
- [`gh`](https://cli.github.com/)（GitHub CLI）
- Optional: Claude in Chrome extension（`ui-verifier` が使う）

## Not distributed

`rules/`、`settings.json`、`plugins/config.json` は [Claude Code plugin reference](https://code.claude.com/docs/en/plugins-reference) における plugin コンポーネントではないため、自分の dotfiles で管理すること。

この plugin が前提にしている棲み分け: 常に守らせたい短い規約は `rules/` に置く（言語別のものは `paths` で絞ると、該当ファイルを触ったときに読み込まれる）。この plugin には rule で配れないもの、つまり実例、進め方、agent、hook を置く。ここの skill は規約を書き直さない。skill の `paths` は該当ファイルを触るまで一覧から隠すだけで、本文を自動では読み込まない。

## Manifest gotchas

Claude Code の plugin manifest validator が課しているが十分に文書化されていない制約については `.claude-plugin/PLUGIN_SCHEMA_NOTES.md` を参照。

## License

MIT.

affaan-m/everything-claude-code (MIT) から派生。
