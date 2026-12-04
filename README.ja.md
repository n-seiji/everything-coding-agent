# everything-coding-agent

[English](README.md) | 日本語

この文書は README.md の日本語版。内容が食い違う場合は英語版を正とする。

Claude Code と Codex 向けの plugin。日々のコーディング作業のための agent、skill、slash command、hook をまとめて提供する: 計画立案、TDD、コード・PR レビュー、ビルドエラー修正、セキュリティレビュー、UI 検証など。

## Claude Code へのインストール

```
/plugin marketplace add n-seiji/everything-coding-agent
/plugin install everything-coding-agent@n-seiji
```

最新版に更新するには `/plugin marketplace update n-seiji` を実行し、続けて `/plugin update everything-coding-agent@n-seiji` を実行する（または再インストールする）。

## Codex へのインストール

Codex は `.agents/plugins/marketplace.json` を読み込み、これはローカルの plugin パス `plugins/everything-coding-agent` を指す。その plugin の `.codex-plugin/plugin.json` は `skills` に自身の `skills/` ディレクトリを指定しているため、Codex はそこからワークフローを読み込む。

```
codex plugin marketplace add n-seiji/everything-coding-agent
codex plugin add everything-coding-agent@n-seiji
```

ローカルチェックアウトを使う場合は、その絶対パスを marketplace として追加し、同じ方法でインストールする。

更新するには: `codex plugin marketplace upgrade n-seiji` を実行し、その後 plugin を削除して再追加する（`codex plugin remove everything-coding-agent@n-seiji` の後に `codex plugin add everything-coding-agent@n-seiji`）。

Codex はトップレベルの `commands/` ディレクトリを読み込まない。同じワークフローは Codex 向けに `plugins/everything-coding-agent/skills/<name>/SKILL.md` として提供されている。 command 型の workflow 12 件は明示実行専用で、PR review の skill は暗黙の呼び出しにも対応する。

## 構成

| Path | Contents |
|------|----------|
| `commands/` | Claude Code の slash command |
| `agents/` | Claude Code の subagent |
| `skills/` | Claude Code の skill |
| `plugins/everything-coding-agent/skills/` | command をミラーした Codex 向け skill |
| `hooks/hooks.json` + `scripts/hooks/` | hook とその実装 |
| `.claude-plugin/` | Claude Code の plugin manifest と marketplace listing |
| `.codex-plugin/` and `.agents/plugins/` | Codex の plugin と marketplace manifest。ルートの `.codex-plugin/plugin.json` は、marketplace ファイルなしに Codex がこのリポジトリ自体を plugin としてインストールできるようにするもので、`plugins/everything-coding-agent/` 配下のコピーが marketplace から使われる方である。 |

メンテナンス上のルール: `skills/everything-coding-agent/` と `plugins/everything-coding-agent/skills/everything-coding-agent/` は byte-identical を保つこと。`version` フィールドは 3 つの manifest（`.claude-plugin/plugin.json`、`.codex-plugin/plugin.json`、`plugins/everything-coding-agent/.codex-plugin/plugin.json`）すべてで同時に上げること。

## Commands

| Command | Description |
|---------|-------------|
| `/build-fix` | ビルドエラーと型エラーを段階的に修正し、各修正後にビルドを検証する。 |
| `/code-review` | 未コミットの変更に対する、セキュリティと品質の包括的なレビュー。 |
| `/e2e` | Playwright で end-to-end テストを生成・実行する。テストジャーニーを作成し、テストを実行し、スクリーンショット・動画・トレースを取得してアーティファクトをアップロードする。 |
| `/go-build` | Go のビルドエラー、go vet の警告、linter の問題を段階的に修正する。最小限で surgical な修正のために go-build-resolver agent を呼び出す。 |
| `/go-review` | イディオマティックなパターン、並行処理の安全性、エラーハンドリング、セキュリティに関する Go コードの包括的なレビュー。go-reviewer agent を呼び出す。 |
| `/go-test` | Go の TDD ワークフロー。TODO リストを作り、失敗するテーブル駆動テストを 1 つずつ書いてから実装する。`go test -race` で検証し、カバレッジは目標ではなく手がかりとして扱う。 |
| `/plan` | 要件を整理し直し、リスクを評価し、段階的な実装計画を作成する。コードに触れる前に確認を待つ。 |
| `/refactor-clean` | デッドコードを特定して安全に削除し、各削除の前後でテストを検証する。 |
| `/review-pr` | GitHub の PR/Issue URL から、複数の視点によるクロスリポジトリの PR レビューを実行し、指摘をレビューコメントとして投稿する。 |
| `/tdd` | テスト駆動で変更を進める: TODO リスト、失敗するテストを 1 つずつ、仮実装 / 三角測量 / 明白な実装、グリーンのままリファクタリング。 |
| `/test-coverage` | カバレッジレポートからテストされていない振る舞いを見つけ、リスクの高い経路に振る舞い名のテストを書く。数値を追わず、リポジトリ設定の閾値があればそれに従う。 |
| `/update-docs` | `package.json` と `.env.example` を正として、CONTRIB.md と RUNBOOK.md を同期する。 |
| `/verify` | プロジェクトの検証チェック（ビルド、型、lint、テスト、セキュリティ、git の状態）を実行し、準備状況を報告する。 |

## Agents

| Agent | Description |
|-------|-------------|
| `architect` | 設計判断にトレードオフの分析が要るときに使う。新機能の構造、大きなリファクタリング、スケーラビリティの検討など。読み取り専用。 |
| `build-error-resolver` | TypeScript/JavaScript のビルドや型チェックが失敗したときに使う。最小限の diff でエラーを直し、アーキテクチャは変えない。 |
| `code-reviewer` | diff や直近に変更したコードのレビュー（品質、セキュリティ、保守性）を頼まれたときに使う。Go の変更には go-reviewer を使う。 |
| `database-reviewer` | PostgreSQL の SQL、マイグレーション、スキーマ設計、遅いクエリのレビューが要るときに使う。Supabase のプラクティスを含む。 |
| `design-mockup-author` | ui-directions skill からのみ使う。与えられたデザイントークンとコンポーネント仕様から、Claude Design canvas 用の `.dc.html` artboard 一式を生成する必要があるときに使う。 |
| `doc-updater` | README、ガイド、アーキテクチャ文書がコードから乖離したときに使う。package のスクリプト、env の例、ソースコードからドキュメントを再生成・更新する。 |
| `e2e-runner` | ユーザージャーニーの Playwright end-to-end テストを生成・実行・デバッグするときに使う。ジャーニーを管理し、flaky なテストを隔離し、スクリーンショット・動画・トレースを収集する。 |
| `go-build-resolver` | Go のビルド、go vet、linter が失敗したときに使う。最小限の変更でエラーを直す。 |
| `go-reviewer` | Go の変更のレビュー（イディオム、並行処理の安全性、エラーハンドリング、パフォーマンス）を頼まれたときに使う。 |
| `planner` | 複数ステップにわたる機能やリファクタリングの実装計画を頼まれたときに使う。計画を作るだけで、コードは編集しない。 |
| `refactor-cleaner` | JS/TS プロジェクトのデッドコードや重複の検出と削除を頼まれたときに使う。knip、depcheck、ts-prune を実行し、未使用と確認できたものを削除する。 |
| `security-reviewer` | ユーザー入力、認証、API エンドポイント、シークレットを扱うコードのセキュリティレビューを頼まれたときに使う。 |
| `tdd-guide` | TODO リストと red-green-refactor のサイクルでテスト先行に変更を進めるよう頼まれたとき、または見慣れないコードを変える前に特性化テストを足すときに使う。 |
| `ui-verifier` | UI の変更をユーザーの実際の Chrome（Claude in Chrome）で確かめる必要があるとき、または PR にスクリーンショットや計測値などの検証エビデンスが要るときに使う。 |

## Skills

**ワークフローとメタ**
- `everything-coding-agent` — Codex と Claude Code の両方で共有される PR レビューワークフロー（`review-pr` Codex skill と `/review-pr` command も参照）。
- `continuous-learning` — SessionEnd 時に長いセッションを検出し、再利用可能なパターンを掘り起こす価値があると示す。学習済み skill として保存するのは手動のステップ。
- `strategic-compact` — タスクのフェーズを通じてコンテキストを保持するため、論理的な区切りで手動でのコンテキスト圧縮を提案する。
- `iterative-retrieval` — subagent のコンテキスト問題を解決するために、コンテキスト取得を段階的に洗練させていくパターン。
- サンプルテンプレート: `docs/examples/project-guidelines-skill.md`（skill としてはインストールされない）。
- `security-review` — 認証、認可、シークレットの扱い、ファイルアップロード、決済フローのためのセキュリティチェックリストとパターン。
- `github-issue-ops` — issue の管理: フィールドを設定する前に確認する、着手時に自分を assign する、status を同期する、PR を issue の Development パネルに紐づける。
- `skill-review` — 書いたばかりの skill を、commit する前に OpenAI の skill 執筆ガイダンスに照らしてレビューする。

**言語とフレームワーク**

ここにあるのは実例だけ。コーディング規約（命名、型、不変、エラーハンドリング、テストの方針）は自分の rules に置く。[Not distributed](#not-distributed) を参照。

- `frontend-patterns` — React の実例集: コンポジション、compound components、小さな hook、reducer、メモ化とコード分割、フォームの検証、リトライ付きの error boundary、キーボードとフォーカスの扱い。
- `backend-patterns` — ルーティング、リポジトリ、キャッシュ、認証ミドルウェア、バックグラウンドジョブに関する Node.js/Express/Next.js API のパターン。
- `golang-patterns` — Go の実例集: 呼び出し側が判別できるエラー型、functional options、キャンセルとタイムアウト、errgroup、goroutine リークの直し方、graceful shutdown、パッケージ構成。
- `golang-testing` — Go のテストの実例集: エラーケースを含むテーブル駆動テスト、並列サブテスト、ヘルパー、golden file、fake、HTTP ハンドラのテスト、ベンチマーク、fuzzing、synctest による fake clock のテスト。

**データ**
- `postgres-patterns` — クエリ最適化、スキーマ設計、インデックス、セキュリティに関する PostgreSQL のパターン。

**UI**
- `ui-directions` — ユーザーが選択できるよう、複数の UI 方向性の候補を並べて配置する。
- `ui-verify` — Claude in Chrome を介して実ブラウザで UI の変更を検証する。

**個人の好み**
- `seiji-communication-prefs`、`seiji-judgment-prefs`、`seiji-tech-prefs`、`seiji-workflow-prefs` — メンテナーの作業上の好み（コミュニケーションスタイル、意思決定、コーディング／技術的な好み、ワークフローの習慣）。自分自身の好み skill を作るテンプレートとして有用。

## Hooks

Hook は `hooks/hooks.json` で定義されており、実装は `scripts/hooks/` にある。

| Event | What it does |
|-------|--------------|
| `PreToolUse` (Bash) | tmux の中にいない場合、長時間実行するコマンド（install、test、build、docker など）で tmux を使うようリマインドする。 |
| `PreToolUse` (Bash) | `git push` の前に変更内容をレビューするようリマインドする。 |
| `PreToolUse` (Write) | ドキュメントを一箇所にまとめるため、少数の例外的な場所を除いて新しい `.md`/`.txt` ファイルの作成をブロックする。 |
| `PreToolUse` (Edit/Write) | 論理的な区切りで手動でのコンテキスト圧縮を提案する。 |
| `PreCompact` | コンテキスト圧縮の前に状態を保存する。 |
| `SessionStart` | 新しいセッションで、以前のコンテキストを読み込み、プロジェクトのパッケージマネージャーを検出する。 |
| `PostToolUse` (Bash) | `gh pr create` の後に PR の URL とレビューコマンドをログに記録する。 |
| `PostToolUse` (Bash) | ビルドコマンドの後、ブロックせずに非同期のビルド分析 hook を実行する。 |
| `PostToolUse` (Edit/Write) | 編集後に Prettier で JS/TS ファイルを自動フォーマットする。 |
| `PostToolUse` (Edit/Write) | `.ts`/`.tsx` ファイルの編集後に TypeScript のチェックを実行する。 |
| `PostToolUse` (Edit/Write) | 編集された JS/TS ファイルに残っている `console.log` 文について警告する。 |
| `Stop` | 各レスポンスの後、変更されたファイルに `console.log` がないか確認する。 |
| `SessionEnd` | セッションの状態を永続化し、抽出可能なパターンがないかセッションを評価する。 |

1 つの hook はツール呼び出し自体をブロックする: 新規 markdown ファイルチェック（README/CLAUDE/AGENTS/CONTRIBUTING ファイル、`skills/`、`agents/`、`commands/`、`docs/`、`.claude/`、`.claude-plugin/` 配下の `.md`、`/tmp` または `/private/tmp` 配下のファイルを例外とする）。邪魔になる場合は、`hooks/hooks.json` からそのエントリを削除するか、自分の設定で上書きすること。

## Prerequisites

- Node.js
- [`gh`](https://cli.github.com/)（GitHub CLI）
- [`rg`](https://github.com/BurntSushi/ripgrep)（ripgrep）
- Optional: [`ghq`](https://github.com/x-motemen/ghq)（`/review-pr` がローカルのクローンを見つけるために使う）、Claude in Chrome extension（`ui-verifier` が使う）、Playwright（e2e ワークフローが使う）

## Not distributed

`rules/`、`settings.json`、`plugins/config.json` は [Claude Code plugin reference](https://code.claude.com/docs/en/plugins-reference) における plugin コンポーネントではないため、自分の dotfiles で管理すること。

この plugin が前提にしている棲み分け: 常に守らせたい短い規約は `rules/` に置く（言語別のものは `paths` で絞ると、該当ファイルを触ったときに読み込まれる）。この plugin には rule で配れないもの、つまり実例、パターン集、agent、command、hook を置く。ここの skill は規約を書き直さない。skill の `paths` は該当ファイルを触るまで一覧から隠すだけで、本文を自動では読み込まない。

## Manifest gotchas

Claude Code の plugin manifest validator が課しているが十分に文書化されていない制約については `.claude-plugin/PLUGIN_SCHEMA_NOTES.md` を参照。

## License

MIT.

affaan-m/everything-claude-code (MIT) から派生。
