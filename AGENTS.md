# AI開発者共通ルール

## 作業開始
- ROADMAP.md、GAME_DESIGN.md、ART_DIRECTION.md、BACKLOG.md、QUALITY_GATES.md、DEVELOPMENT.md を読む。実装と仕様が矛盾する場合は報告し、推測で仕様を変更しない。
- PR #1 が未マージの間は phase-1/quality-foundation の最新確認済みコミットを共通ベースとする。マージ後は main の最新を使用する。
- タスクIDを一つ選び、担当者が重複していないことを確認し、codex/<task-id>-<short-name> ブランチを作る。各タスクは独立した worktree またはクラウド環境で実施。
- PR #1 未マージ中の子PRの対象は phase-1/quality-foundation。main や共通ブランチへの直接push、強制push、無断マージは禁止。

## 編集境界
- BACKLOG の許可ファイルだけを変更する。共通ファイルが必要なら統合担当に依頼する。
- src/game_gambling.js、src/game_life.js、src/pachinko_base.html はそれぞれ単一担当とする。同じファイルの並列編集は禁止。
- 共通CSS、build.js、scripts、CI、仕様文書、生成HTMLは統合担当が管理する。各担当は必要なテスト追加案をPRに記載し、専用テストファイルは事前合意の上で追加する。
- 子PRでは生成HTML／生成Web配信資産をコミットしない。ローカルで単体HTMLを生成して検証し、統合担当が統合後に単体双子とWeb公開成果物を再生成する。公開PRではWeb配信ファイルとmanifestをコミットし、単体HTMLはQuality Gate成果物に保持する。
- 既存の公開API、セーブ互換性、ゲーム内経済、抽選・配当・時間進行を無断変更しない。外部通信、課金、追跡、依存追加は事前承認。
- 素材の出所・ライセンスを記録。実在企業・人物の素材の無断流用を避ける。

## 完了手順
QUALITY_GATES.md に従い、変更理由、変更ファイル、テストコマンドと実結果、未検証事項、スクリーンショット（UI変更時）、互換性、競合リスクをPRに記載。失敗を隠すためのassert削除は禁止。未実行を成功と記載しない。
統合担当が子PRを順にレビュー・統合し、全テストを再実行。公開はオーナー承認後のみ。
