# 港湾編・筐体キャラクターボイス / Cabinet voice credits

`src/reveal_voice.js` bundles 24 original Japanese lines for fictional
characters. The redistributed recordings in the bundle (not the playable
characters, text, code, or illustrations) are available under
[Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/).
No author, institution or source project endorses this game.

| Characters | Voice source and credit |
| --- | --- |
| 灯里 (Akari)、志乃 (Shino) | HTS Voice “Mei”, copyright © 2009–2013 Nagoya Institute of Technology, Department of Computer Science; released by the MMDAgent Project Team. [Voice notice](https://raw.githubusercontent.com/r9y9/pyopenjtalk/master/pyopenjtalk/htsvoice/LICENSE_mei_normal.htsvoice) · [First-party license for generated waveforms](https://mmdagent.wordpress.com/2013/12/13/license-terms-of-for-the-all-files-other-than-the-3-d-model-mei/) |
| 蓮 (Ren)、黒鉄 (Kurogane) | HTS Voice “NIT ATR503 M001” 1.05, copyright © 2003–2012 Nagoya Institute of Technology, Department of Computer Science, and © 2003–2008 Tokyo Institute of Technology, Interdisciplinary Graduate School of Science and Engineering; released by the HTS Working Group. [Original voice model notice](https://open-jtalk.sourceforge.net/readme_hts_voice_nitech_jp_atr503_m001.php) · [Debian mirror origin](https://packages.debian.org/bookworm/all/hts-voice-nitech-jp-atr503-m001/download) |

These are newly synthesized waveforms, not quoted lines or samples from
another game. Changes to the acoustic output include character- and line-specific
pitch and speech rate, trim and normalization, presence EQ and low-pass
filtering, plus mono MP3 encoding. We did not use the MMDAgent character
art, 3D models, animations or sample lines.

## Build provenance

- Offline generation: Open JTalk / HTS Engine through
  [pyopenjtalk-plus 0.4.1.post10](https://pypi.org/project/pyopenjtalk-plus/0.4.1.post10/),
  with its bundled dictionary, then FFmpeg and libmp3lame.
- Male voice acquired as Debian `hts-voice-nitech-jp-atr503-m001_1.05-7_all.deb`
  and checked against the upstream Debian SHA-256
  `b93783792cc0cf0eeeed0df43ff710c6eb16170f0fa2ab55f39cae49b398e328`.
- Output: 24 kHz mono MP3 at 40 kb/s, 1.128–2.424 seconds each. The clips and
  their Japanese subtitles are embedded in the single-file build. Models,
  tools, binaries, original speaker recordings and synthesis dependencies
  are not distributed. No browser or cloud speech service or font is needed
  to play the waveforms.
