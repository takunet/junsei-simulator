// Post-build sanity checks: node scripts/verify.js
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.resolve(__dirname, '..');
let fail = 0;
const check = (name, ok) => { console.log(`${ok ? 'OK ' : 'FAIL'} ${name}`); if (!ok) fail++; };

for (const f of fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.js'))) {
  try { execFileSync(process.execPath, ['--check', path.join(root, 'src', f)]); check(`syntax src/${f}`, true); }
  catch (_) { check(`syntax src/${f}`, false); }
}
const a = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const b = fs.readFileSync(path.join(root, 'junsei-simulator.html'), 'utf8');
check('generated files identical', a === b);
check('generated size sane (>500KB)', a.length > 500000);
for (const marker of ['Junsei', 'nextActionHint', '返済マイルストーン', 'toastQueue', 'junSub', 'END 12', 'autoPausedNoBalls', 'tulipOpen', 'halowsScan', 'FEVER', 'soft-guide', 'pkAssistBtn', 'pc-corner', '__JUN_CENTER', 'CHECKER', 'タワーチャンス', 'JACKPOT', 'DOPA BEAT', 'locCenter']) {
  check(`marker: ${marker}`, a.includes(marker));
}
check('save schema v5', a.includes('const SAVE_SCHEMA_VERSION = 5;'));
check('save backup rotation', a.includes("const SAVE_BACKUP_SUFFIX = '::backup';"));
check('legacy save compatibility', a.includes('dopamine_pachinko_debt_hell_v4') && a.includes('junchan_gamble_rpg_v7'));
check('save normalization', a.includes('function normalizeSaveData(parsed)'));
check('future save protection', a.includes('新しい形式のセーブを保護中'));
check('manual save slots', a.includes('SAVE_SLOTS_KEY') && a.includes('function saveToSlot(slotId)') && a.includes('function loadFromSlot(slotId)'));
check('local diagnostics', a.includes("addEventListener('unhandledrejection'") && a.includes('function getDiagnostics()'));
check('manual save UI', a.includes('手動セーブスロット（3枠）'));
const design = fs.readFileSync(path.join(root, 'src', 'design_system.css'), 'utf8');
const builder = fs.readFileSync(path.join(root, 'src', 'build.js'), 'utf8');
check('design system stylesheet exists', design.includes('--ui-surface-raised') && design.includes('.rpg-nav-btn'));
check('design system is bundled', builder.includes("design_system.css") && a.includes('--ui-surface-raised'));
check('responsive UI tokens', design.includes('@media (max-width: 380px)') && design.includes('prefers-reduced-motion'));
check('grouped settings UI', a.includes('MACHINE & ECONOMY') && a.includes('CONTROLS & VISUALS') && a.includes('settings-group'));
check('settings interpolation is active', !a.includes('\\${saveData.settings.autoRightRush'));



check('no duplicate END 1 label', !/END 1[^0-9]/.test(a.split('EXTRA_ENDINGS')[1] || ''));
console.log(fail ? `VERIFY_FAIL (${fail})` : 'VERIFY_OK');
process.exit(fail ? 1 : 0);
