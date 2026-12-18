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
  // Read-only what-if. Incomes and other bills are not predicted here.
  const moneyValue=n=>Number.isSafeInteger(n)&&n>=0;
  function livingOutlook(save,home,due,catalog,choices={}) {
    if(save?.gameMode!=='free'||!moneyValue(save.walletYen)||!moneyValue(save.rentArrears??0)||
      !Number.isSafeInteger(save.day)||save.day<1||!Number.isSafeInteger(due)||due<=save.day||
      !['rent','original','sale'].includes(home?.kind)||!moneyValue(home.weekly))return null;
    const lookup=id=>Array.isArray(catalog)?catalog.find(row=>row?.id===id):null;
    const rice=lookup('rice'),egg=lookup('egg');
    const foods=[rice,egg];
    const foodSum=foods.every(item=>moneyValue(item?.price))?rice.price+egg.price:null;
    const basket=moneyValue(foodSum)?foodSum:null;
    const arrears=save.rentArrears??0;
    const total=home.weekly+(choices.basket?basket??0:0)+(choices.arrears?arrears:0);
    if(!moneyValue(total))return null;
    return {wallet:save.walletYen,due,weekly:home.weekly,kind:home.kind==='sale'?'sale':'rent',basket,arrears,
      total,balance:save.walletYen-total};
  }
  const area=Object.freeze({latestDawn,livingOutlook});
  if(typeof module==='object'&&module.exports)module.exports=area;
  else if(typeof window==='object')window.__JUN_LEDGER_READ=area;
})();
