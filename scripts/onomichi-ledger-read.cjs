const assert=require('node:assert/strict');
const {latestDawn}=require('../src/onomichi_ledger.js');
const start='DAY2 🌅 DAY2 朝起床 (🍜 食費・雑費 -¥1,000)';
const entries=['DAY2 🌅 ご飯を購入 -¥120',start,'DAY1 🌅 起きた。'];
assert.deepEqual(latestDawn(entries,2),{day:2,items:['🍜 食費・雑費 -¥1,000']});
assert.deepEqual(latestDawn(['DAY16 🌅 DAY16 朝起床 (🍜 食費・雑費 -¥1,000 / 💵 給料日(半月分) +¥50,000 振込!!)'],16),
 {day:16,items:['🍜 食費・雑費 -¥1,000','💵 給料日(半月分) +¥50,000 振込!!']});
assert.equal(latestDawn(entries,1),null);
assert.equal(latestDawn(['DAY2 🌅 DAY3 朝起床 (食費・雑費 -¥1,000)'],4),null);
assert.equal(latestDawn(['DAY2 🛒 食材をまとめ買い -¥1,000'],2),null);
assert.equal(latestDawn(['DAY2 🌅 DAY2 朝起床 ()'],2),null);
assert.deepEqual(entries,['DAY2 🌅 ご飯を購入 -¥120',start,'DAY1 🌅 起きた。']);
console.log('ONOMICHI_LEDGER_READ_OK recorded notes, no synthetic transactions');
