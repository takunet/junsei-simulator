# 品質ゲート

## 現在実行できる必須チェック
Node.js 24を推奨（CIと同一）。リポジトリルートで実行。

```sh
node src/build.js
node scripts/verify.js
npm install --no-save --no-package-lock playwright
npx playwright install chromium
node scripts/browser-smoke.cjs
```

Linuxでブラウザ依存が不足する場合は npx playwright install --with-deps chromium を使用。ネットワーク制約などで実行できなければ理由を記載。成功ログを捏造しない。

## PR受入条件
- BUILD_OK、VERIFY_OK、BROWSER_SMOKE_OK。既存テストを弱めない。
- UI変更は320/360pxとデスクトップで対象画面を開き、横はみ出し、主要操作、フォーカス、状態通知を確認。対象画面の比較画像を添付。
- 保存変更はv4→v5、破損復旧、未来版保護、手動枠を回帰確認。
- ゲームロジック変更は別承認と決定的な勝敗・精算・境界値テストを必要とする。
- テストは隔離ブラウザで実行し、本番セーブを触らない。イベントモーダルは正規操作で閉じる。
- 性能変更は同一環境・同一場面で前後測定。未測定のFPS改善を主張しない。
- 生成HTMLは子PRではコミットせず、統合時に単体オフラインHTML双子を再生成し、静的Web版と単体版の完全再現を検証する。公開PRは生成Web双子・内容ハッシュ付き資産・service worker・manifestを含める。単体HTMLはQuality Gate成果物として保存する。
- `node scripts/verify-web-release.cjs` で再生成したWeb配信ファイル全件・manifestとコミットのバイト一致、単体版のSHA256・Git blob SHAを厳密に確認する。既存の同一ファイル確認を置き換えるだけで既存遊技検査は削除しない。実Web版の保存引継ぎ、音源デコード、320/390pxの発射とキャッシュ完了後のオフライン再訪・発射、配信資産欠損時の再読込回復を別途検証する。

## CIと統合
現行quality.ymlはmain/phase-1/**へのpush、main向けPR、手動実行を対象とする。codex/**から共通ブランチへの子PRは現状自動実行対象外なので、ローカルチェックを必須とし、統合担当がCI対象拡張を別途行うまでは共通ブランチ統合後のCIを確認する。失敗時は公開不可。
最終公開前にはiOS Safari/Android Chrome実機、WebGL比較、音声、長時間プレイ、全体経済の検証を行う。これらは現在の自動テストで保証されない。ブランチ保護の設定有無も別途確認する。
