# 潮鋼タワー｜薄いメダルと二段式プッシャー
実ブラウザ試作（未公開）。上段でメダルが増えてから押し出され、同じメダルが空中を通って下段に着地します。下段の前縁と受け皿は別です。静止画は[同じChromium試験](https://github.com/takunet/junsei-simulator/actions/runs/49720328467)から採取しています。390pxタッチ、1365pxマウス、390pxの録画付きの3試験が通過しました。

| 段階 | 実際の描画 |
| --- | --- |
| スマホ幅の操作と初期盤面 | [全体](01-phone-initial.jpg) |
| 往復する上段に金銀メダルが溜まる | [上段](02-upper-pooled.png) |
| 前縁を越えて空中へ | [落下中](03-fall-in-progress.png) |
| 下段に接触 | [下段](04-lower-contact.png) |
| 下段前縁の先の試作受け皿 | [PCの回収床](05-desktop-receiver.png) |

[旧試作の斜めの画面](https://github.com/takunet/junsei-simulator/blob/2a6b43f2638aad1e8cd1d98bd80524984cb7d0b8/docs/visual-overhaul/shiogane-tower/browser-integrated/README.md)との比較では、メダルを薄く小さくし、上段を独立させ、正面で二段の高低差を見られるようにしました。現段階では外装を外した物理の検証画面。筐体への最終合成、高密度時の安定性、スマホ実機、既存ゲームへの接続や払い出しは未検証。診断の100投入は固定再現で、回収表示は接触の観測数、配当ではありません。

参考：[実機写真](https://www.sega-mag.com/jeux/medal-tower-babel-w-4551)・[上段投入の公式説明](https://babeltower.sega.jp/babel/advice/)・[上段から下段への公式解説](https://www.konami.com/amusement/corporate/ja/topics/20221031/)・[一般メダルの寸法例](https://www.token-osaka.co.jp/usage/amusement_medals/)。
