# 順ちゃん試聴室からの採用曲

全点 OpenGameArt の [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 公開素材。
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
