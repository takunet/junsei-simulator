# 港灯ピンボール

自由生活で「ニューゲーム」→「街へ」→「ワンタッチ移動」→「ドパミンゲームセンター」→「メダル」→「港灯ピンボール」。無料の3球制。プレイ中に「台選択」で戻ると今回のゲームは終了します。

- 発射ボタンか Space を押すとばねを引き、離すと発射。約0.9秒で最大になります。左右のボタン、矢印キー、A・D でフリッパーを操作。両側を同時に押せます。
- バンパー100点、三角のキッカー25点、上のレーンを下向きに通過すると150点。S・E・A をそろえるとさらに500点を加え、次から倍率が1上がります。上限は5倍で、落球すると1倍に戻ります。
- P で一時停止・再開。画面を離れるとばねを戻して停止します。3球終了後は「もう一度遊ぶ」で再挑戦できます。
- 最高点は終了または退台時に同じブラウザの専用キー `om.harborPin.best.v1` に記録。保存を拒否する環境ではページを開いている間だけ保持します。本編セーブの書き出しには含みません。景品・メダル・円の増減はありません。

## 画面記録

Chromium のオフライン単体版で通常の入口から撮影。WebGL を無効化したブラウザで、スマートフォンは画面幅とタッチの模擬です。

[320×568・軽減](320-play.png) ｜ [360×800](360-play.png) ｜ [390×844・プレイ](390-play.png) ｜ [390×844・終了](390-over.png) ｜ [1365×900・PC](1365-ready.png)

## 検証

Node.js 24 と既存の Playwright Chromium を使用します。

```sh
node src/build.js
node scripts/verify.js
node scripts/harbor-pinball-core.cjs
node scripts/harbor-pinball-switches.cjs
PIN_NO_GL=1 node scripts/harbor-pinball-browser.cjs
PIN_WIDTHS=390 PIN_NO_GL=1 PIN_ROUND=1 node scripts/harbor-pinball-browser.cjs
node scripts/browser-smoke.cjs
```

盤面・灯台・鋼球はこの台専用に描いた Canvas 2D の図形です。衝突音などは既存の音声ミキサーに接続する自作の Web Audio 効果音です。外部画像・録音・音楽・追加ライブラリは使っていません。
