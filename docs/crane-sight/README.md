# 港町クレーンの真上視点

ドパミンゲームセンター → クレーン → 港町クレーン（無料試遊）で「真上から」を押し、盤上の狙いたい場所をタップします。十字が移動先で、白い点が揺れている爪の位置です。矢印や Shift＋矢印でも調整できます。「爪を降ろす」を押すと斜めの視点に戻ります。

[従来の照準・390px](390-before-aim.png) ｜ [真上の照準・390px](390-after-aim.png) ｜ [獲得後](390-after-receipt.png) ｜ [320px](320-after-aim.png) ｜ [PC](1365-after-aim.png)

変更前後の単体版で同じクマを狙う Chromium 試験です。従来の右3回・手前4回に相当する地点を、真上視点に切り替えて1回タップします。景品の中心への吸着やつかみ判定の補正はありません。出力はゲーム内の通常操作を記録したものです。

```sh
node src/build.js
node scripts/verify.js
CRANE_BEFORE=/path/to/baseline.html CRANE_SHOTS=/tmp/crane-sight node scripts/crane-overhead.cjs
```

環境変数を省略すると、新しい単体版を3幅で検査します。景品は既存のモデルを使用し、照準と床は Canvas で描いています。外部素材や新規依存はありません。
