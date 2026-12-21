# 順ちゃん試聴室からの採用曲

以下の試聴室採用分は OpenGameArt の [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 公開素材。
BGMは原曲全長を音量調整し MP3 80 kbps に変換。効果音は試聴室と同じ低域調整済み MP3。

- S57 · phaserUp3.mp3 · Kenney · https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc
- S61 · phaserUp7.mp3 · Kenney · https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc
- S76 · tone1.mp3 · Kenney · https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc
- S100 · switch_01.ogg · rubberduck · https://opengameart.org/content/100-cc0-sfx
- M01 · 215_super_action_chiptunes_bgm_stage_6.ogg · Juhani Junkala · https://opengameart.org/content/12-music-loops
- M03 · 218_super_action_chiptunes_bgm_stage_9.ogg · Juhani Junkala · https://opengameart.org/content/12-music-loops
- M04 · 133_retro_sports_bgm_stage_final.ogg · Juhani Junkala · https://opengameart.org/content/12-music-loops
- M07 · 379_misc_extras_bgm_menu_title_1_relaxed.ogg · Juhani Junkala · https://opengameart.org/content/12-music-loops
- M08 · 384_misc_extras_bgm_menu_title_6_sporty.ogg · Juhani Junkala · https://opengameart.org/content/12-music-loops
- M09 · 397_misc_extras_bgm_space_upbeat_f.ogg · Juhani Junkala · https://opengameart.org/content/12-music-loops
- M10 · 399_misc_extras_bgm_storytime.ogg · Juhani Junkala · https://opengameart.org/content/12-music-loops
- M19 · ending.mp3 · Juhani Junkala · https://opengameart.org/content/5-chiptunes-action
- M20 · fanfare1.mp3 · aroachifoundonmypillow · https://opengameart.org/content/victory-fanfare
- M21 · Action1 - Encounter With The Witches.ogg · Juhani Junkala · https://opengameart.org/content/jrpg-pack-5-action
- M25 · Military Base.ogg · Juhani Junkala · https://opengameart.org/content/jrpg-pack-1-exploration
- M29 · Tropical Island.ogg · Juhani Junkala · https://opengameart.org/content/jrpg-pack-1-exploration
- M30 · Town1 - Home Town.ogg · Juhani Junkala · https://opengameart.org/content/jrpg-pack-2-towns
- M31 · Town2 - Where Time Stands Still.ogg · Juhani Junkala · https://opengameart.org/content/jrpg-pack-2-towns
- M32 · Town3 - Sunshine Coast.ogg · Juhani Junkala · https://opengameart.org/content/jrpg-pack-2-towns
- M33 · Town4 - Bazaar.ogg · Juhani Junkala · https://opengameart.org/content/jrpg-pack-2-towns

## 既存素材（今回も clink2 を変動開始に使用）

どちらも OpenGameArt で CC0 1.0 として公開。2026年12月15日に取得。
https://creativecommons.org/publicdomain/zero/1.0/

- BMacZero, Metal Impact Sounds
  https://opengameart.org/content/metal-impact-sounds
  bing1.wav、bong1.wav、clink2.wav、thud2.wav を音量正規化し MP3 128 kbps に変換。
- Juhani Junkala (SubspaceAudio), Epic Boss Battle
  https://opengameart.org/content/boss-battle-music
  Juhani Junkala - Epic Boss Battle [Seamlessly Looping].wav を battle.mp3（112 kbps ステレオ）に変換。

ビルド時に HTML 内に埋め込む。再生時の通信は不要。

## 尾道の環境音（AUDIO-01）

`src/onomichi_soundscape.js` は本作のために新規作成。12／24 kHz モノラルの
波形・独立した疑似乱数によるノイズ・フィルタを組み合わせてブラウザ内で合成。
外部音源、録音のサンプリング、追加ライブラリ、音声配信用の通信は使用しない。
店内放送の原稿とチャイムも本作用。音声は端末にインストール済みの
日本語ローカル音声があればその場で読み上げ、未対応時はチャイムだけを鳴らす。
端末の音声データは同梱・録音・再配布しない。上記の選定済み音源は変更なし。

## スマートボールの入賞ベル

- `smart-pocket-bell.mp3` · 順ちゃんシミュレーター用のオリジナル合成（2026-12-17）。
- 外部の録音・サンプルなし。打音・複数の金属共鳴を合成したモノラル 44.1 kHz / 0.32 秒。
- MP3 64 kbps、再生ゲイン 0.26。スマートボールの確定入賞だけに使用。
- 試聴室の採用済みBGM・効果音は置換していない。

## 建物・施設のBGM（AUDIO-01）

追加した6曲も、作者本人の配布ページに記載の [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。
音量をおおむね -20 LUFS に揃え、MP3（32 kHz・64 kbps）に変換した。
ループ版を優先し、通常版に長い無音がある場合は削って継ぎ目を整えた。ゲーム内で外部サイトへ通信しない。

| ファイル | 曲・作者 | 作者による配布元 | 使用先 |
|---|---|---|---|
| M40.mp3 | peacefull ville (2023) · Bobjt | [OpenGameArt](https://opengameart.org/content/peacefull-ville) | 自宅・台所 |
| M41.mp3 | City Loop · Wipics | [OpenGameArt](https://opengameart.org/content/city-loop-0) | ゲームセンター |
| M42.mp3 | Furniture Shop (loop) · SkyleTheFrench | [OpenGameArt](https://opengameart.org/content/furniture-shop) | 家具店 |
| M43.mp3 | relax_background1 · Joaquinton | [OpenGameArt](https://opengameart.org/content/relaxbackground1) | 金融窓口 |
| M44.mp3 | Buy Something! (Radio Edit) · Cleyton Kauffman | [OpenGameArt](https://opengameart.org/content/shop-theme) | ハローズ |
| M45.mp3 | Public Domain Jazz · Alex McCulloch (Pro Sensory) | [OpenGameArt](https://opengameart.org/content/public-domain-jazz) | 黒薔薇 |

同梱済み音源の再利用：実家 M30、大学 M31、面接センター・向島の売店 M07、
交番 M25、尾道駅／列車 M29、尾道駅前の海辺・渡船 M32、競艇 M04、競馬 WINS M08、
ドパロワの対戦ロビー M21、
尾道パーラーの入店制限画面 M09、スロット台 M01、住まいの窓口 M10、くじ売り場 M33。
パチンコの着席中・RUSH 等は従来の曲を使用する。

### 尾道パーラーの台選択フロア · M46.mp3

**Local Forecast** by **Kevin MacLeod** (incompetech.com), ISRC USUAN1300010.
[作者の曲紹介・帰属表記](https://incompetech.com/music/royalty-free/index.html?Search=Search&isrc=USUAN1300010) ·
[配布原版「Local Forecast.mp3」](https://incompetech.com/music/royalty-free/mp3-royaltyfree/Local%20Forecast.mp3) ·
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/).

原版 SHA-256: `c0b120cb91a62468f5024162c8942dd2310696c076b6a1df2b88892350575b87`。
ゲーム同梱版は 93 BPM の16小節（約 20.661–61.951 秒）を抽出し、8 ms の継ぎ目をブレンド。
モノラル・32 kHz に変換し、-14.5 dB、MP3 64 kbps に調整した。台選択画面の「店内放送の楽曲」からゲーム内でも確認できる。
