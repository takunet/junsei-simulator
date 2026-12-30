# 雷光103/106 赤→金20話の正式ブラウザdriver（原本固定・未実行）

2026/12/30 R1 18:37–18:50 / R2 計器修正18:51–18:54 JST、商品source・生成物・Gitは未変更。原候補R1 6fba201f…、旧source 25feda6b… を保持。独立前のNode検査 static-proof.json は実公開済み大学祖先だけの静的検査であり、新市場P0/500適用後に全413コミット正本を再照合し、候補正式buildを作るまではこのdriverを実行しない。

## 実行方法（次の別GO）
公式最新mainと商品候補の全413 Git blob/mode/size、source1ファイル・生成物、8MiB制限・逆byteを独立検証した後、同じ正本から次のcfgを作る。out は未作成の独立フォルダ。source と engine、scripts はそれぞれ対応する固定祖先の src/pachinko_base.html、src/jun-finance-lifecycle-engine.js、scripts/、single は正規 build 完成品 index.html、web は正式 Web 配信dir。tree は実商品tree。singleSHA、runtimeSHA、manifestSHA、engineSHA を固定照合結果から明記し、driver 内で元source SHA/全manifest（旧祖先46）/SRI/公式7スクリプトSHAを改めて検証する。

例（値は正式build後に埋める、現時点実行不可）:

    {"old":{"tree":"<actual 40 hex>","single":"<path>","web":"<path>","source":"<path>","scripts":"<path>","engine":"<path>","singleSHA":"<sha256>","runtimeSHA":"<sha256>","manifestSHA":"<sha256>","engineSHA":"<sha256>"},"next":{"tree":"<actual 40 hex>","single":"<path>","web":"<path>","source":"<path>","scripts":"<path>","engine":"<path>","singleSHA":"<sha256>","runtimeSHA":"<sha256>","manifestSHA":"<sha256>","engineSHA":"<sha256>"},"out":"<fresh isolated path>"}

正規Playwright／Chromiumを既存公式CIと同じバージョンで使用。node driver.cjs cfg.json。GUIはクラウド内の隔離Chromeのみ、ユーザーのPC/実機/ユーザー保存は使わない。期限はネット/性能/自然当選待ちも含めて既存runnerの明示的な上限を設定し、一度だけ実行。GitHub専用非mergeの診断runnerと通常商品CIを分離する（旧7公式scriptは書き換えない）。

- 固定20家族×12組（3幅×Web/単体×1x/3x）旧新240pair、7age=1680pair。実ゲームに着席して実キャンバスmatrix/通常movieを取得し、同じソースの+66 tuck寸法・字幕clear laneで現物原画を本物paintImage/paintWordsによって描画。実routerにredを描画済みcommitして同じgoldへの一度きりpromotion。焦点/片側wipeの実描画座標と画素差、字幕の全コマンド・位置一致、実クリップ外0、360ms/400msの画素一致、同raw時刻の1x/3x一致。実画像デコードした40原画SHA一致。これは固定比較であり、自然抽選やフル筐体のプレイ録画とは別。
- 非対象103条件（各12組7種類: 既存青、単発赤、直接金、旧絵欠落、負age、実設定マイルド、ブラウザreduced-motion、全20家族の欠落の追加19）。青は既存低予告の本物paintLowと実router、赤→金20家族とは別の独立コントロール。 quiet は本物設定画面、OS相当はChromiumのメディア設定のみ。
- 自然24組（旧新×3幅×Web/単体×103/106）各1x/3x=48。元配信一切改変なし。実物理遊技は真のUI固定ボタン・貸玉125発および最初のゲーム内千円（残り500円から2回目の125発）のみ、自動払出を強制しない。元Canvasの実fillTextを成功後に読むことで入賞保留0–10、移動→三数字止まり→次の実変動開始を確認。3xは三数字が250ms以上の実観測を要求、1xは停止描画一回以上。保留>0・実変動・残玉と実払出/発射数のつじつまを検証。源乱数、抽選券、実時間の強制変更なし。自然の旧新の当落/枚数は別々の観測で比較しない。旧正式脚本が保有する固定当落/速度/保留/PUSH/ラッシュ回帰の結果を別途保持。
- 自然V5は合格済み大学関連の全保存・バックアップ・旧Storyカード保全手続きを移植。隔離開始前に実エンジンで市場V6の予約2番を作る（仮想ゲーム内の合成seed、ユーザーの金融口座ではない）。着席後seed書換なし。実wallet/玉・予約/銀行・V5主4/予備4全原文、旧Story LS/IDB、旧10札カード原文もrawへ保存。実退出クリック直前に時計をarmし、実trustedクリックのcapture phase（元ハンドラ実行前）を境界とする。その後のseated=falseと実 Foley/Sample 両stop、残音0、新規startなしを確認し、街退出→受動保存→再読直前まで観測を継続。quiet/mute時の先行stopを退出と誤認しない。退出後の再読一致・実残音停止、quiet/mute後の新規声なし。自然音声開始の有無は WebAudio 非侵襲start/stop/ended・実buffer peakで記録し、聴感/音源の全チャンネル監査ではない。
- 自然昇格のみ別のread-only観測版4組（旧新×390 Web103/1365 単体106）。実router sealで実画像・成功voiceの発生後のみ記録し、前絵の演出再描画を赤発生とみなさない。90秒/30変動まで、必要なら残り500円の実追加玉貸し。実赤・金の同turn/family commit、実直後Canvasを保存（360ms以内）。発生しなければ明記 UNOBSERVED、全結果ステータスを COMPLETE_FIXED_AND_NATURAL_BASE_PROMOTION_UNOBSERVED、終了code1のまま。自然昇格を強制/自然成立と偽装しない。根拠を親へ戻し判断を得る。
- 画素データはブラウザからlossless deflateで転送しNodeで元bytesに復元、全240×7の差数・SHA・描画/字幕座標を保存。原票の自然frame・全V5・音はlossless gzip。Webの各代表RK037、390の全20話0/70/400ms、既存青赤を260px以下の実描画PNGとして保存。掛け合わせ全画像の保管はしない。NGペアは実native RGBA＋周辺snapshotを保存、NG条件があっても他独立ケースは継続し、成功だけで完結させない。出力全体は厳密96MiB（原票、代表/NG画像、現report.json、同時存在のreport.json.tmp、64KiB緊急NG受領票の合計）、代表/NG画像は最大40MiB。原票保存と一時report書込前に集計し、容量超過時は旧report・原票を保持して緊急NG受領票を作成、非成功exit。商品/公開先へQAファイル混入禁止。
- 原本監査: node verify-static.cjs /tmp/campus-assessment-r2-253-canonical-1755 raiko-red-gold-motion-r1（現保存済み大学先祖専用。別祖先の実結果は流用不可）。Node静的: 原本46ファイル、現行公式7script、候補source可逆、ルーター20family/画40 SHA、V6 seed、人工反例8、実退出境界の人工反例6、4KiB縮小上限による実ファイル旧/一時report/NG受領票集計検証。全ケース画像/自然の実結果はまだない。
