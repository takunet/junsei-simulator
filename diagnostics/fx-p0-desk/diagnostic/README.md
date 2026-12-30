# FX P0 本編実ブラウザ計器（未実行）
対象：#253公式市場397（main a83f3faa846c63f6344163c4035e823474f32e8d／tree 40375a19fab045994f8503c787abaa24fb63e122）に、表示差分だけを適用した隔離HTML SHA256 121f7a731432bc0f6ff330e800a57dbfbdf5f036385a299bcb585a0674e3fc59。#253の商品・会計・保存・市場には書き込みなし。大学先行公開後の最新公式基底に対象4ソースを照合し、正式な隔離build/product tree/CIを親の別ゲートで行う。

| 4独立実条件 | 主な確認 |
|---|---|
| 320×690 Web | seed550・freshから40自然tickでSNB発生。保有中の決済側価格/含み損益/維持率を同じ正式tickで照合。別銘柄選択でも保有ペアを使用。ドック表示・main領域との非遮蔽・iframe内外実hit・急変前後scroll位置・決済確認戻る／実確定、実画像。 |
| 390×844 Web | 公表済みWTIの正準モデルfixture。実ニュース8指標・出典・関連チャート移動が保有ペア/会計を変更しない。指値による決済予約登録/変更/戻る/実取消、取引後の確定を確認。公開済イベントを再現したfixtureであり新たに自然発生させた証拠とは別。 |
| 780×360 単体 | seed4のショックなし通常口座で横画面。ネイティブCDP専用帯の横swipe1、縦・二指swipeの誤選択回避、チャートの二指pinchで実描画本数縮小、パン→直近。銘柄選択/ピンチの意図しない注文・seq変化なし。固定決済ドックの実hitと確定。 |
| 1365×900 Web | 通常市場、左相場板・中央チャート・右注文維持、PC下段の建玉・予約・取引履歴3領域の実座標。建値、現在の決済側価格、損益、維持率。予約登録/変更/戻る/取消、実決済。PC初期表示の建玉情報がviewport内かを測定し原票化。 |

共通：本編自由生活の通常入口→実ゲーム口座→実子iframe。現在のコミット済V5と同tickのE.forAccount()で全数値を比較。実正準確認ダイアログを経てのみseqが1進み、戻るは0。実決済1回、wallet/生活積立/cashLedger等一致。LS・IDBのhead/backup 4一致を確認してから本編へ戻り通常ロード、V5一致、既存合成save不変。Web SW controller、単体はSWなし。外部通信拒否0、JS例外0。タッチ操作のforce・DOM click注入・市場時計の改変を行わない。計器のcanvas/event observerは実native関数をそのまま呼び出して記録するだけ。

今回のP0原本はPC下段3列・ニュースの現行詳細移動（PC下段タブや折りたたみ、PC上部の固定含損益・決済は未実装）。スマホの急変中無スクロールを必須判定。新規機能のない部分を合格と表現せず、PC実座標で次段の改善を判断する。分割チャート・経済カレンダーは別設計。

## 実行
node diagnostic/p0-smoke.cjs /path/to/frozen-product-workroot /path/to/new-evidence-dir
必要：正式runnerのNode/Playwright/Chromium、作成された workroot/on/src の4製品原本、workroot/on/web-verified、workroot/on/index.html 単体。試験開始時に4原本SHAとWeb/単体の埋込HTML SHAを検証。入力/出力は隔離先のみ。合格/NGは各幅独立JSON、PNG・nativeイベント・quote・会計raw、summary.jsonに保存。未実行/途中中断を合格にしない。一条件の失敗で別条件を止めない。

node diagnostic/preflight.cjs は正準Nodeモデルの4合成フィクスチャだけを照合した事前成功。ブラウザの4条件が通った証拠ではない。

## R2：再読の完全V5証拠（計器だけの修正）
初回計器の「全V5 raw byte equality」の誤ラベルを撤回。実ゲームのFXを閉じた直後と、通常画面へ実再読した後（FXを再び開く前）の通算2観測を行う。各観測でLS/IDBの主・予備4原文を同一ハッシュで収束確認。4原文の再読前後rawそのものの同一性と、現在の全V5 bodyの正規化一致は別判定。正規化は唯一のトップレベルlastSavedAtだけ（単調・整数必須）。それ以外はnestedを含む全差分パスを出力し一致を要求。金融9キー一致は補助であり全bodyの代用ではない。

実Storage.setItem・IDB put/add/delete/clearのnative呼び出しを置換せずラップし、成功/IDB commit・abort、主/予備raw、文書世代、実時刻、観測ordinalを記録。再読前後の観測境界より外のwriteは証拠に混ぜない。実LS書込を再生し、変更された主には直前の主が予備版6の原文として保存済みであること、変化したIDB原文に対応する実commitを確認。予備の世代変更は正当な実保存先行原文として判定し、現主の全body比較とは別に報告。途中で無関係ゲーム項目が変わって元に戻るケースも不合格。再読後のFX起動では市場の自然tickを許容するため、別のjournal/epoch/seq/口座確認を行う。未実行時点の証拠は0/4。

reload-preflight.cjs は実ブラウザとは独立した純粋計器検査。原文一致、時刻限定の世代変化、連続世代、JSONキー順の違い：4合格。全body変更、未帰属write、IDB issueのみ、誤予備、時刻逆行、破壊write、ミラー不一致、観測時刻/ordinal以降write、live body差、一時変異の復帰：11拒否。実モデル4フィクスチャも事前合格。
