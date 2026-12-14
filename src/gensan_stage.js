/* =========================================================
   DAIKU NO JUNGEN (大工の順源 〜極源炎舞〜) CHARACTER & SCENARIO ENGINE
   Shared original character art (SVG + 60fps Canvas), cut-in builder,
   and multi-act Gen-san motif story scenarios for Pachinko & Slot!
========================================================= */
(() => {
  'use strict';

  const CHARS = {
    jungen: {
      id: 'jungen',
      name: '棟梁・順源',
      title: '熱血大工',
      accent: '#ff3b30',
      subAccent: '#ffd24c',
      lines: {
        ready: '「てやんでぇ!! 十日市の祭りは俺が守るぜ!!」',
        fire: '「燃えろ俺の魂!! 極源炎舞、いくぜぇぇ!!」',
        attack: '「食らえ!! 漢の極源ハンマー一撃ぃぃ!!」',
        win: '「よっしゃぁぁ!! これぞ大工の意地だぜ!!」',
        rush: '「超源RUSH突入!! 3カウントでブチ抜くぜ!!」'
      }
    },
    kanna: {
      id: 'kanna',
      name: 'カンナ',
      title: '祭りの看板娘',
      accent: '#ff4d94',
      subAccent: '#ffe4e6',
      lines: {
        ready: '「順源さん頑張って!! みんな応援してるよ!!」',
        fire: '「お願いっ!! 順源さんのハンマーよ、届いて!!」',
        revive: '「まだ終わってないよ順源さん!! 立ち上がって!!」',
        win: '「やったぁ!! さすが順源さん、一番カッコいい!!」'
      }
    },
    dan: {
      id: 'dan',
      name: '弟弟子・弾',
      title: '一番弟子',
      accent: '#38bdf8',
      subAccent: '#fde047',
      lines: {
        ready: '「棟梁!! 黒龍組の重機が十日市神社に迫ってるぜ!!」',
        fire: '「俺も加勢するぜ棟梁!! 気合いでブッ飛ばそう!!」',
        step: '「まだまだこれからだぜ!! 棟梁の炎を見せてやれ!!」'
      }
    },
    genzo: {
      id: 'genzo',
      name: '師匠・源蔵',
      title: '伝説の鉄槌棟梁',
      accent: '#facc15',
      subAccent: '#fff7cc',
      lines: {
        fire: '「見せてみろ順源…伝説の『極源炎舞』の真髄をな!!」',
        freeze: '「天地を揺るがす黄金の一撃…極源の極み、今ここに!!」',
        win: '「見事なり!! お前こそ真の十日市棟梁だ!!」'
      }
    },
    onigawara: {
      id: 'onigawara',
      name: '黒龍組・鬼瓦',
      title: '悪徳地上げ建設',
      accent: '#a855f7',
      subAccent: '#f43f5e',
      lines: {
        ready: '「フハハハ!! 十日市神社も商店街も、鉄球で更地にしてやるぜ!!」',
        attack: '「ちっぽけな木槌で俺の重機が止められるかよ!!」',
        lose: '「ぐわぁぁっ!! バカな…俺の鉄球クレーンが砕けただと!?」'
      }
    }
  };

  const SCENARIOS = [
    {
      id: 'shrine_defend',
      act: '第壱幕',
      title: '十日市神社・祭り防衛戦',
      boss: 'onigawara',
      ally: 'kanna',
      intro: '黒龍組のブルドーザーが十日市神社の鳥居に迫る!!',
      climax: 'カンナの祈りを背に、順源の炎の木槌が唸る!!'
    },
    {
      id: 'street_crane',
      act: '第弐幕',
      title: '十日市商店街・鉄球粉砕戦',
      boss: 'onigawara',
      ally: 'dan',
      intro: '鬼瓦の巨大鉄球クレーンが商店街に振り下ろされる!!',
      climax: '弟弟子・弾の援護で隙を作れ!! 順源の渾身一撃!!'
    },
    {
      id: 'kiwami_enbu',
      act: '最終幕',
      title: '極源炎舞・伝説棟梁決戦',
      boss: 'onigawara',
      ally: 'genzo',
      intro: '師匠・源蔵が黄金の大槌を掲げ、極源炎舞が覚醒!!',
      climax: '師弟一体の炎の極源ハンマーで黒龍組を完全粉砕せよ!!'
    }
  ];

  function pickScenario(hot = false) {
    if (hot && Math.random() < 0.62) return SCENARIOS[2];
    return SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
  }

  // Crisp Anime-Style Character Portrait SVG for HTML Cut-ins
  function getPortraitSVG(charId = 'jungen', mood = 'fire', size = 74) {
    const aura = mood === 'rainbow'
      ? 'url(#gsRain)'
      : mood === 'gold'
        ? '#facc15'
        : mood === 'fire'
          ? '#ff3b30'
          : (CHARS[charId] ? CHARS[charId].accent : '#38bdf8');

    const bgDefs = `
      <defs>
        <radialGradient id="gsBg_${charId}_${mood}" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="${mood === 'gold' ? '#fef08a' : mood === 'fire' ? '#fb923c' : '#38bdf8'}" stop-opacity="0.95"/>
          <stop offset="100%" stop-color="#14081f" stop-opacity="0.98"/>
        </radialGradient>
        <linearGradient id="gsRain" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ff2a85"/>
          <stop offset="50%" stop-color="#facc15"/>
          <stop offset="100%" stop-color="#38bdf8"/>
        </linearGradient>
      </defs>`;

    let bodyArt = '';
    if (charId === 'jungen') {
      // Spiky dark hair, red/white twisted hachimaki, fierce eyes, happi collar, wooden mallet behind
      bodyArt = `
        <g>
          <!-- Giant Mallet head peeking behind -->
          <rect x="44" y="8" width="24" height="15" rx="3" fill="#d97706" stroke="#78350f" stroke-width="2" transform="rotate(18 56 16)"/>
          <line x1="48" y1="22" x2="36" y2="56" stroke="#b45309" stroke-width="4.5"/>
          <!-- Happi shoulders -->
          <path d="M10 74 Q14 54 37 54 Q60 54 64 74 Z" fill="#1e3a8a" stroke="#fff" stroke-width="2"/>
          <path d="M27 55 L37 70 L47 55" fill="none" stroke="#dc2626" stroke-width="4.5"/>
          <!-- Neck & Face -->
          <rect x="31" y="46" width="12" height="10" fill="#fbd3b0"/>
          <ellipse cx="37" cy="36" rx="16.5" ry="17" fill="#fde0c4" stroke="#7c2d12" stroke-width="1.5"/>
          <!-- Spiky Hero Hair -->
          <path d="M18 32 L14 18 L24 22 L28 9 L36 19 L44 8 L49 20 L59 16 L54 31 Z" fill="#111827"/>
          <!-- Red/White Nejiri Hachimaki -->
          <path d="M19 25 Q37 19 55 25 L54 30 Q37 25 20 30 Z" fill="#fff" stroke="#dc2626" stroke-width="2"/>
          <path d="M24 24 L29 29 M34 23 L39 28 M44 23 L49 28" stroke="#dc2626" stroke-width="2.5"/>
          <circle cx="54" cy="26" r="4" fill="#dc2626"/>
          <!-- Fierce Eyebrows & Eyes -->
          <path d="M25 32 L33 35 M49 32 L41 35" stroke="#111827" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="30" cy="37" r="2.7" fill="#111827"/><circle cx="29.3" cy="36.2" r="1" fill="#fff"/>
          <circle cx="44" cy="37" r="2.7" fill="#111827"/><circle cx="43.3" cy="36.2" r="1" fill="#fff"/>
          <!-- Shouting / Grinning Mouth -->
          <path d="M30 44 Q37 51 44 44 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.3"/>
          <path d="M32 45 L42 45" stroke="#fff" stroke-width="1.8"/>
        </g>`;
    } else if (charId === 'kanna') {
      // Long chestnut hair, red sakura ribbon, pink festival kimono collar, bright sparkling eyes
      bodyArt = `
        <g>
          <path d="M14 50 Q12 20 37 14 Q62 20 60 50 L62 66 L12 66 Z" fill="#7c2d12"/>
          <path d="M12 74 Q18 55 37 55 Q56 55 62 74 Z" fill="#f43f5e" stroke="#ffe4e6" stroke-width="2"/>
          <path d="M29 56 L37 68 L45 56" fill="#fde047"/>
          <ellipse cx="37" cy="37" rx="15.5" ry="16" fill="#ffe6d4" stroke="#9a3412" stroke-width="1.3"/>
          <path d="M20 33 Q24 18 37 18 Q50 18 54 33 Q46 25 37 26 Q28 25 20 33 Z" fill="#9a3412"/>
          <!-- Red Festival Ribbon -->
          <circle cx="51" cy="21" r="5" fill="#fb7185" stroke="#fff" stroke-width="1.4"/>
          <circle cx="55" cy="25" r="3.5" fill="#fde047"/>
          <!-- Big Sparkling Eyes -->
          <ellipse cx="30" cy="38" rx="3.2" ry="3.8" fill="#1e1b4b"/><circle cx="29" cy="36.6" r="1.4" fill="#fff"/>
          <ellipse cx="44" cy="38" rx="3.2" ry="3.8" fill="#1e1b4b"/><circle cx="43" cy="36.6" r="1.4" fill="#fff"/>
          <!-- Blush & Smile -->
          <ellipse cx="25" cy="42" rx="3" ry="1.6" fill="#fb7185" opacity="0.55"/>
          <ellipse cx="49" cy="42" rx="3" ry="1.6" fill="#fb7185" opacity="0.55"/>
          <path d="M32 45 Q37 50 42 45" fill="none" stroke="#be123c" stroke-width="2.2" stroke-linecap="round"/>
        </g>`;
    } else if (charId === 'dan') {
      // Energetic apprentice with yellow hachimaki, grin, green/blue work vest
      bodyArt = `
        <g>
          <path d="M12 74 Q16 55 37 55 Q58 55 62 74 Z" fill="#0284c7" stroke="#e0f2fe" stroke-width="2"/>
          <ellipse cx="37" cy="37" rx="15.5" ry="16" fill="#fcd5b5" stroke="#7c2d12" stroke-width="1.4"/>
          <path d="M19 30 Q22 14 37 14 Q52 14 55 30 L50 24 L37 22 L24 24 Z" fill="#334155"/>
          <path d="M20 24 Q37 19 54 24 L53 29 Q37 24 21 29 Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.5"/>
          <circle cx="30" cy="37" r="2.7" fill="#0f172a"/><circle cx="29.3" cy="36" r="1" fill="#fff"/>
          <circle cx="44" cy="37" r="2.7" fill="#0f172a"/><circle cx="43.3" cy="36" r="1" fill="#fff"/>
          <path d="M29 44 Q37 51 45 44 Z" fill="#fff" stroke="#7c2d12" stroke-width="1.6"/>
        </g>`;
    } else if (charId === 'genzo') {
      // Legendary master with golden happi, white eyebrows & grand white beard!
      bodyArt = `
        <g>
          <rect x="44" y="6" width="24" height="16" rx="3" fill="#facc15" stroke="#b45309" stroke-width="2" transform="rotate(15 56 14)"/>
          <path d="M8 74 Q14 53 37 53 Q60 53 66 74 Z" fill="#b45309" stroke="#fef08a" stroke-width="2.4"/>
          <ellipse cx="37" cy="35" rx="16.5" ry="17" fill="#f6c79c" stroke="#78350f" stroke-width="1.5"/>
          <path d="M19 29 Q24 12 37 12 Q50 12 55 29 Z" fill="#e2e8f0"/>
          <path d="M20 24 Q37 19 54 24 L53 28 Q37 24 21 28 Z" fill="#facc15" stroke="#78350f" stroke-width="1.5"/>
          <!-- Bushy White Brows & Beard -->
          <path d="M23 32 L34 35 M51 32 L40 35" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
          <circle cx="30" cy="37" r="2.3" fill="#1e293b"/>
          <circle cx="44" cy="37" r="2.3" fill="#1e293b"/>
          <path d="M22 43 Q37 62 52 43 Q44 48 37 47 Q30 48 22 43 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/>
          <path d="M32 45 L42 45" stroke="#991b1b" stroke-width="2.2" stroke-linecap="round"/>
        </g>`;
    } else {
      // Onigawara: Rival evil foreman, dark purple suit, slick hair, gold-rimmed sunglasses, wicked grin
      bodyArt = `
        <g>
          <path d="M10 74 Q15 53 37 53 Q59 53 64 74 Z" fill="#1e1b2e" stroke="#a855f7" stroke-width="2"/>
          <path d="M31 54 L37 70 L43 54" fill="#dc2626"/>
          <ellipse cx="37" cy="36" rx="16.5" ry="17" fill="#e2b48d" stroke="#4c1d95" stroke-width="1.5"/>
          <path d="M19 31 Q20 12 37 13 Q54 12 55 31 L50 22 L24 22 Z" fill="#18181b"/>
          <!-- Sharp Sunglasses -->
          <rect x="22" y="31" width="13" height="8" rx="2" fill="#09090b" stroke="#facc15" stroke-width="1.6"/>
          <rect x="39" y="31" width="13" height="8" rx="2" fill="#09090b" stroke="#facc15" stroke-width="1.6"/>
          <line x1="35" y1="34" x2="39" y2="34" stroke="#facc15" stroke-width="1.8"/>
          <line x1="25" y1="33" x2="31" y2="37" stroke="#f43f5e" stroke-width="1.4" opacity="0.8"/>
          <line x1="42" y1="33" x2="48" y2="37" stroke="#f43f5e" stroke-width="1.4" opacity="0.8"/>
          <!-- Wicked Smirk & Scar -->
          <path d="M26 24 L29 30" stroke="#dc2626" stroke-width="1.6"/>
          <path d="M28 45 Q37 50 47 43" fill="none" stroke="#18181b" stroke-width="2.4" stroke-linecap="round"/>
        </g>`;
    }

    return `<svg viewBox="0 0 74 74" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" style="display:block;flex-shrink:0;border-radius:10px;border:2.5px solid ${mood === 'rainbow' ? '#fde047' : aura};box-shadow:0 0 14px rgba(0,0,0,0.75);">
      ${bgDefs}
      <rect width="74" height="74" fill="url(#gsBg_${charId}_${mood})"/>
      <!-- Manga speedlines -->
      <g stroke="rgba(255,255,255,0.22)" stroke-width="1.4">
        <line x1="0" y1="8" x2="26" y2="26"/><line x1="74" y1="10" x2="48" y2="26"/>
        <line x1="0" y1="42" x2="20" y2="40"/><line x1="74" y1="44" x2="54" y2="40"/>
      </g>
      ${bodyArt}
    </svg>`;
  }

  // Rich HTML Character Cut-in markup for both Pachinko & Slot overlays!
  function buildCutinHTML({ charId = 'jungen', speaker = '', mainText = '', subText = '', mood = 'fire', badge = '' }) {
    const ch = CHARS[charId] || CHARS.jungen;
    const sp = speaker || `${ch.title} ${ch.name}`;
    const portrait = getPortraitSVG(charId, mood, 62);
    return `
      <div style="display:flex;align-items:center;justify-content:center;gap:10px;max-width:356px;margin:0 auto;text-align:left;">
        ${portrait}
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:2px;">
            <span style="background:rgba(0,0,0,0.68);color:#fde047;border:1px solid rgba(255,255,255,0.45);border-radius:4px;padding:1px 6px;font-size:10px;font-style:normal;font-weight:900;">${sp}</span>
            ${badge ? `<span style="background:#dc2626;color:#fff;border-radius:4px;padding:1px 5px;font-size:9.5px;font-style:normal;font-weight:900;">${badge}</span>` : ''}
          </div>
          <span class="main" style="font-size:clamp(16px,5.2vw,23px);line-height:1.15;">${mainText}</span>
          ${subText ? `<span class="sub" style="font-size:10.5px;margin-top:2px;">${subText}</span>` : ''}
        </div>
      </div>
    `;
  }

  // 60fps Canvas 2D Original Character Portrait + Action Renderer (for Pachinko & Slot LCDs!)
  function drawCharCanvas(c, charId, cx, cy, scale = 1, tick = 0, mood = 'normal') {
    c.save();
    c.translate(cx, cy);
    c.scale(scale, scale);
    const bob = Math.sin(tick * 7) * 1.8;
    c.translate(0, bob);

    // Aura glow for fire / gold / rainbow
    if (mood === 'fire' || mood === 'gold' || mood === 'rainbow') {
      const auraCol = mood === 'rainbow'
        ? `hsla(${(tick * 280) % 360}, 95%, 60%, 0.45)`
        : mood === 'gold' ? 'rgba(250, 204, 21, 0.48)' : 'rgba(255, 65, 35, 0.48)';
      c.fillStyle = auraCol;
      c.beginPath();
      c.arc(0, -4, 24 + Math.sin(tick * 16) * 2.5, 0, Math.PI * 2);
      c.fill();
    }

    if (charId === 'jungen') {
      // Happi body
      c.fillStyle = '#1e3a8a';
      c.beginPath(); c.arc(0, 20, 17, Math.PI, 0); c.fill();
      c.strokeStyle = '#ef4444'; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(-7, 8); c.lineTo(0, 18); c.lineTo(7, 8); c.stroke();
      // Face
      c.fillStyle = '#fde0c4';
      c.beginPath(); c.arc(0, -2, 13.5, 0, Math.PI * 2); c.fill();
      // Spiky hair
      c.fillStyle = '#111827';
      c.beginPath();
      c.moveTo(-14, -4); c.lineTo(-16, -15); c.lineTo(-8, -12); c.lineTo(-4, -22);
      c.lineTo(2, -14); c.lineTo(8, -22); c.lineTo(12, -12); c.lineTo(17, -15); c.lineTo(14, -4);
      c.closePath(); c.fill();
      // Twisted red/white hachimaki
      c.fillStyle = '#ffffff'; c.fillRect(-13.5, -11, 27, 4.2);
      c.strokeStyle = '#dc2626'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-10, -11); c.lineTo(-6, -6.8); c.moveTo(-1, -11); c.lineTo(3, -6.8); c.moveTo(8, -11); c.lineTo(12, -6.8); c.stroke();
      // Fierce eyes & mouth
      c.strokeStyle = '#111827'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-9, -5); c.lineTo(-3, -3); c.moveTo(9, -5); c.lineTo(3, -3); c.stroke();
      c.fillStyle = '#111827';
      c.beginPath(); c.arc(-5.5, -1.5, 2.2, 0, Math.PI * 2); c.arc(5.5, -1.5, 2.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#dc2626';
      c.beginPath(); c.arc(0, 5.5, mood === 'fire' ? 4.5 : 3.2, 0, Math.PI); c.fill();
    } else if (charId === 'kanna') {
      // Hair back
      c.fillStyle = '#7c2d12';
      c.beginPath(); c.arc(0, 0, 16, 0, Math.PI * 2); c.fill();
      // Pink kimono
      c.fillStyle = '#f43f5e';
      c.beginPath(); c.arc(0, 20, 16, Math.PI, 0); c.fill();
      // Face
      c.fillStyle = '#ffe6d4';
      c.beginPath(); c.arc(0, -1, 13, 0, Math.PI * 2); c.fill();
      // Bangs + Red Ribbon
      c.fillStyle = '#9a3412';
      c.beginPath(); c.arc(0, -5, 13, Math.PI, 0); c.fill();
      c.fillStyle = '#fb7185'; c.beginPath(); c.arc(11, -12, 4.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fde047'; c.beginPath(); c.arc(11, -12, 2, 0, Math.PI * 2); c.fill();
      // Eyes & Smile
      c.fillStyle = '#1e1b4b';
      c.beginPath(); c.arc(-5, -1, 2.6, 0, Math.PI * 2); c.arc(5, -1, 2.6, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(-5.8, -2, 1, 0, Math.PI * 2); c.arc(4.2, -2, 1, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#be123c'; c.lineWidth = 1.8;
      c.beginPath(); c.arc(0, 4, 3.8, 0.15, Math.PI - 0.15); c.stroke();
    } else if (charId === 'dan') {
      c.fillStyle = '#0284c7';
      c.beginPath(); c.arc(0, 20, 16, Math.PI, 0); c.fill();
      c.fillStyle = '#fcd5b5';
      c.beginPath(); c.arc(0, -2, 13, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#334155';
      c.beginPath(); c.arc(0, -6, 13, Math.PI, 0); c.fill();
      c.fillStyle = '#facc15'; c.fillRect(-13, -10.5, 26, 4);
      c.fillStyle = '#0f172a';
      c.beginPath(); c.arc(-5, -1, 2.2, 0, Math.PI * 2); c.arc(5, -1, 2.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(0, 4.5, 4, 0, Math.PI); c.fill();
    } else if (charId === 'genzo') {
      c.fillStyle = '#b45309';
      c.beginPath(); c.arc(0, 20, 17, Math.PI, 0); c.fill();
      c.fillStyle = '#f6c79c';
      c.beginPath(); c.arc(0, -2, 13.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e2e8f0';
      c.beginPath(); c.arc(0, -6, 13.5, Math.PI, 0); c.fill();
      c.fillStyle = '#facc15'; c.fillRect(-13, -10.5, 26, 3.5);
      // White brows & grand beard
      c.strokeStyle = '#fff'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-10, -5); c.lineTo(-2, -3); c.moveTo(10, -5); c.lineTo(2, -3); c.stroke();
      c.fillStyle = '#f8fafc';
      c.beginPath(); c.moveTo(-12, 3); c.quadraticCurveTo(0, 19, 12, 3); c.closePath(); c.fill();
    } else {
      // Onigawara rival
      c.fillStyle = '#1e1b2e';
      c.beginPath(); c.arc(0, 20, 17, Math.PI, 0); c.fill();
      c.fillStyle = '#dc2626';
      c.beginPath(); c.moveTo(-4, 9); c.lineTo(0, 19); c.lineTo(4, 9); c.fill();
      c.fillStyle = '#e2b48d';
      c.beginPath(); c.arc(0, -2, 13.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#18181b';
      c.beginPath(); c.arc(0, -7, 13.5, Math.PI, 0); c.fill();
      // Sunglasses
      c.fillStyle = '#09090b'; c.strokeStyle = '#facc15'; c.lineWidth = 1.4;
      c.fillRect(-11, -6, 9.5, 6); c.strokeRect(-11, -6, 9.5, 6);
      c.fillRect(1.5, -6, 9.5, 6); c.strokeRect(1.5, -6, 9.5, 6);
      c.strokeStyle = '#18181b'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-6, 6); c.quadraticCurveTo(1, 9, 8, 4); c.stroke();
    }
    c.restore();
  }

  // Blazing Carpenter Wooden Mallet (極源ハンマー) renderer for Canvas!
  function drawMalletCanvas(c, x, y, angle = 0, scale = 1, blazing = true, tick = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(scale, scale);
    // Handle
    c.fillStyle = '#b45309';
    c.strokeStyle = '#451a03';
    c.lineWidth = 1.6;
    c.fillRect(-3.5, 0, 7, 30);
    c.strokeRect(-3.5, 0, 7, 30);
    // Mallet head
    const grad = c.createLinearGradient(-18, -14, 18, 4);
    if (blazing) {
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#f97316');
      grad.addColorStop(1, '#dc2626');
    } else {
      grad.addColorStop(0, '#f59e0b');
      grad.addColorStop(1, '#92400e');
    }
    c.fillStyle = grad;
    c.beginPath();
    c.roundRect ? c.roundRect(-18, -14, 36, 18, 4) : c.rect(-18, -14, 36, 18);
    c.fill();
    c.strokeStyle = blazing ? '#fff' : '#fde68a';
    c.lineWidth = 2;
    c.stroke();
    // 「源」emblem on mallet!
    c.fillStyle = blazing ? '#1c0a00' : '#fef08a';
    c.font = '900 11px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('源', 0, -4.5);
    if (blazing) {
      for (let i = 0; i < 4; i++) {
        const fx = -14 + i * 9 + Math.sin(tick * 24 + i) * 2;
        const fy = -16 - Math.abs(Math.cos(tick * 20 + i * 2)) * 8;
        c.fillStyle = i % 2 === 0 ? '#fde047' : '#ff3b30';
        c.beginPath(); c.arc(fx, fy, 3.2, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
  }

  window.__JUN_GENSAN = {
    CHARS,
    SCENARIOS,
    pickScenario,
    getPortraitSVG,
    buildCutinHTML,
    drawCharCanvas,
    drawMalletCanvas
  };
})();
