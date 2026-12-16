# 潮鋼タワー｜筐体と盤面の統合試作
2026-12-16、[分離Chromium](https://github.com/takunet/junsei-simulator/actions/runs/49718485171)で通常UIを操作して撮影。幅390pxのタッチ相当と幅1365pxのマウス／キーの両方で、投入→3オーブ→抽選画面→積み上げ→押し→崩落→回収表示まで進行。素材は外部アセットなし。

| スマホ幅での操作 | PC幅での塔の動き |
| --- | --- |
| [筐体全景・投入](01-mobile-setup.jpg) | [積み上がり](04-desktop-assembled.jpg) |
| [サテライト画面](02-mobile-satellite.jpg) | [押し出されて傾く](05-desktop-topple.jpg) |
| [崩落後・回収の表示](03-mobile-receipt.jpg) | [メダルが散る](06-desktop-scatter.jpg) |

この段階では抽選と回収の数値は試作用の固定イベントです。実際のゲーム内残高、確率・配当、セーブには接続していません。盤面と実機風外装の間や受け口への物理的なつながり、筐体の音、大型／複数塔、正式な抽選と経済の検証は未完了。スマホ実機でも未計測。本番とは別の試作です。

元の解像度と途中フレーム：[390px](https://github.com/takunet/junsei-simulator/actions/runs/49718485171/artifacts/16962059460) / [1365px](https://github.com/takunet/junsei-simulator/actions/runs/49718485171/artifacts/16962264151)。
