/* Read a recorded morning breakdown without fabricating or duplicating transactions. */
(() => {
  'use strict';
  function latestDawn(diaries, today) {
    if (!Array.isArray(diaries) || !Number.isSafeInteger(today) || today<1) return null;
    for (const entry of diaries.slice(0,42)) {
      if (typeof entry!=='string' || entry.length>1800) continue;
      const m=entry.match(/^DAY(\d+)\s+[^\s]+\s+DAY(\d+) 朝起床 \(([^\r\n]*)\)$/u);
      if(!m || m[1]!==m[2])continue;
      const day=Number(m[1]);
      if(!Number.isSafeInteger(day)||day<=1||day>today)continue;
      const items=m[3].split(' / ').map(x=>x.trim()).filter(Boolean);
      if(items.length&&items.length<=16&&items.every(x=>x.length<=180))return {day,items};
    }
    return null;
  }
  const area=Object.freeze({latestDawn});
  if(typeof module==='object'&&module.exports)module.exports=area;
  else if(typeof window==='object')window.__JUN_LEDGER_READ=area;
})();
