# 潮鋼有料旧盤・カード公開後だけの診断
本番main/Pages/既存quality、製品source変更なし。#225正式岸釣り互換＋金融R10全410blobを保持したカードR2候補tree `d34f6930d0e04e8148b226348b937fec07435c8f` 全412blobを比較元に予約。正式カードmainのGit treeがこの値と一致してからだけ診断を実行する。実装候補 `85361bec35fed4e5591c4987276a5dc49a93dd06` は表示差分のみ、旧カード/新カードpack/金融/会計/保存/8塔のsourceは全byte同一。カード正式候補の実ブラウザ/公開は現時点で未確定。
- 診断branch `diag/shiogane-paid-aftercard227` pushのみ、非merge、1job・12分上限。実操作は8分上限、root明示許可後だけ。
- 通常候補の3幅（320/390/1365）入口/狙い/退出、料金0。別に読取計器付き旧/新390各1のfreshゲーム、同仮想時刻・seedで実入力最大24、真自然中央回収（実IDと既存会計受領）1件以上を要求、実セーブ/V5/実reload一致。
- `freeSaveHeadVersion, lifeSavings, junTradeLinkV1, junTradeV1, junTradeTickWall`の実金融保存も比較する。実資金、合成セーブ、人工回収、強制配当、固定結果なし。計器の画素差は実sprite四角領域のみ、描画前後のゲーム状態/会計/RNG変化0。既存tower原則を保ち生成時のみ実状態比較。診断計器は製品へ入れない。
- CI内で正式main tree、両実standalone SHAを確認。新規5ファイルのみで製品branchへの書込なし。固定Node Canvas先行比較の原本を別保持。本番反映は正式カード公開後に関連操作と通常CIの全合格を別確認する。
