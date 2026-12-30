# JUN TRADE 指標UIの独立評価契約（P1本番を保持）
P1公式 main 35fbd3468ee2c67b9d57418c93f1c0962b9a18c9 / tree61a18f45c32810b3736bc9cffef53e71ba92721d 全413。イベント担当の指標R1候補HTML6b248803ff029f1c5b26401c61aa335273d167c60e736ca329a5e53ef0ed54f4（ZIP SHA0b47d764a3df3ad5350c79394d0a2a113ea4835cafcbc11067acde8f9587eccc）を独立検証。このディレクトリは商品ソースではない。カード等で main が変われば最新全path/blob/sha と source祖先を再確認・別原本固定。Chromium / CI / Git 実行前。

## FR/DP
|FR|正準数値 oracle|UI/描画観測|実操作・6幅|CPU計器|保存・差分|
|---|---:|---:|---:|---:|---:|
|確定値・形成中値・不足・同一履歴|X|0|0|0|0|
|見読性・独立価格/RSI/MACD軸|X|X|0|0|0|
|タッチ/回転/ダイアログ/決済非遮蔽|X|X|X|0|0|
|表示応答と同tick cache/CPU|X|X|X|X|0|
|誤注文ゼロ、旧口座/全V5/配信維持|X|X|X|X|X|

## 操作・数値
- indicator-oracle.cjs は正準 E.forAccount(a).candles のみ、tick0から連続OHLCを250以下のバッチで再取得。独立した5種類数式で値を再計算し、前回監査済の純指標と別実装で照合する。純粋試験554行、共通確定足400、不足・形成・未来拒否。実価格の別生成や売買指示なし。
- #indicatorSettings / #indicatorFocusSettings の実hit、#indicatorDialog の price/rsi/macd 切替。SMA CSV/EMA/BB/RSI/MACDの実入力、SMA重複、期間201、BB0、MACD短期≥長期はエラー/未適用。戻る/Escは前設定、初期値→適用は指標OFF・価格図。dialog操作44px; checkboxは44px label全体を native hit（20px input単独を合格扱いしない）。
- #indicatorCurrentStatus / #indicatorCurrent の選択足数値を同一account revisionの独立式と比較。形成中は現時点までの仮値、確定足は確定表示、初期不足は—/未算出。拡大縮小/過去パン/回転だけでは同一確定Bar値が変化しない。pair/TF/設定変更は正しい系列、旧market自然migration時は再計算・以前の系列の混入なし。
- 価格mode: 指標OFF時P1価格レール/BID/ASK/ENTRY/予約線/plot geometryは同tick既得値と比較。SMA/EMA/BBは同価格軸でclip、長い凡例や確定表示が価格ラベルを覆わない。RSI/MACDの全plotは元キャンバスの幅高を維持し独立尺度（RSI[0,100]、MACD0中心、価格値を軸に混ぜない）。#ohlc先頭「現在 BID … ASK … ENTRY …」が実clientWidth内、説明残りに加え、focusでの全指標値はcanvasまたは常時見える読出しで実表示、dialogで同じ値も独立照合。heldDockの現値/P&L/維持率/実決済ラベルは常時正準。
- 6実case: 320×568 (最小portrait modal/keyboard/不正設定), 390×844 (portrait USD/JPY、価格/RSIと実決済), 667×375 (P1全plot243px相当、native右端3px/左/中央スワイプ・49px/縦/cancel/二本指、ピンチ・回転・保持設定・誤注文ゼロ、売買/決済表示と指標UI), 780×360 (自然SNB seed550の注文/held価格と指標loading/急変、P1全plot228px相当), 844×390 standalone (GBP/JPY、P1全plot258px相当、MACD・価格と実決済), 1365×900 (PC3列、同Bar pan/zoom invariant、予約/取消/数値比較)。旧高さは既得原票目安。全plot実Hitと非遮蔽を確かめる。価格modeは既存P1 focus-measure.cjs、oscillatorは新geometry。通常portrait/PCは元から縦スクロールがあるため、実plot測定と設定modalボタンhitを異なる自然スクロール位置で検証する。
- ネイティブtarget: 内外Canvas中心・四隅、設定/適用/戻る/決済の中心 actual elementFromPoint、同primary pointerup/no-cancel、focus semantic buttonが隣SELECTへretargetしない。#focusPairControl はR6のまま。Keyboard Enter/タップは意図しない銘柄/取引変更をしない。指標dialogのEsc/戻るではFX退出しない。表示設定メモリのみ、退出・再読時の元P1/口座と全V5を保全。
- 計測器を分離: indicator-browser-observe.cjs のCanvas labels/line/clip観測は元メソッドへそのまま転送、描画correctness runのみ。価格candle数は元P1の色・位置・幅で、指標凡例や点をcandle誤計数しない。MACD histogramとは別modeで判定。

## ブラウザ負荷（別計器）
- 同固定商品・同synthetic口座で indicator OFF vs ON、Canvas詳細wrapper無し、PC Chromium/スマホviewportは実機FPSではない。固定tick0初回：loading→ready実時間、LongTask実測（対応可否）、raf gaps p50/p95/p99、CPU/browser版/画面/mode/TF/visible count/tick・操作回数を別原票。
- 指標設定変更/自然市場tick/同tick再描画/過去pan/拡縮/回転を個別測定。warmupは240raw tick/slice、512rows/96checkpoints上限をUI担当の純stats原票と照合。同tick同設定cache・旧job停止を確認。Nodeの長尾69msは実ブラウザでも直接追跡する。目標：初期loading中も入力が詰まらず、定常時はLongTask>50msを常態化させない。数値合格閾値は正式runner前にroot/独立監査で確定し、実測値を開示。スマホ実機は未確認。
- 同商品に単一Chromium、各条件は逐次、重いbuildやGitはroot承認以前なし。計測器自身の描画負荷と実商品の負荷を混同しない。

## V5 / 商品差分 / 公開
- 先行P1 #272（表示/FX5幅）＋#274（Story所有者境界）を保全。synthetic save・レビューなしの強制注文/強制保存なし。native実取引前後同revision/seq、取消seq不変、既存注文/維持率/価格・決済/会計/旧市場の仕様。指標設定独立LS/IDBキー/金融チャネルcommand追加なし、現実資金接続なし。
- 全V5 LS/IDB head+backup、実owner ordinal、単純時刻もraw記録しlastSavedAtだけ正規化、Story書込ゼロ、旧doc終端書込正確帰属、別Free新doc自然final head/backup commitはR7の計器を再利用。非Story他施設（カード等）保存データ不変。
- 商品変更は当該埋込HTMLのみ（正式配信生成を除く。純JS内包の新規source扱いはroot同意が必要）。最新mainの親/engine/host/channel/会計・大学・カード等全source sha exact。R6→候補の局所逆fuzz0/byte, 最新Web/単体ON逆、OFF（子HTML未内包の旧全runtime/単体）byte exact、child size/8MiB・変更path/Git全tree。先行カードで最新main変更なら旧結果別原票、新正本実fixture・source逆を再固定。CI19/Pages3/HTTPS46/main19なし公開しない。

## R2 独立監査反映
商品/実操作/observer はR1完全同一。性能の生原票4段階（OFF→cold/restart→ready→disabled）を順番・名称・生配列全集計・p50/p95/p99/max・rAF推定・LongTask表・初期OFF/終端停止と照合。再現正常1、欠損・重複・順序・集計改変・停止後継続を含む不合格14純fixture。正式実測の母数は10のまま。R1旧ZIP8fe8e267…を保持し、このR2計器のみ更新。
