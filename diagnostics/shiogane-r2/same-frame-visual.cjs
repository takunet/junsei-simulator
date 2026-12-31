'use strict';
const assert=require('node:assert/strict');
function buildVisual(candidate,old,before,after){
 const a='    const drawMedal = (ctx) => {',b='    const drawSmart = (ctx) => {';
 const section=s=>{assert.equal(s.split(a).length,2);assert.equal(s.split(b).length,2);const start=s.indexOf(a),end=s.indexOf(b,start);assert(end>start);return s.slice(start,end);};
 const c=section(candidate),o=section(old);assert.equal(c.split(after).length,2);assert.equal(o.split(before).length,2);assert.equal(c.replace(after,before),o);
 const clone=o.replace(a,'    const __abDrawOldMaterial = (ctx) => {');
 const hook=`    window.__AB_PAINT_PAIR__=()=>{
      const canvas=bodyEl.querySelector('#centerCanvas');if(!canvas||!canvas.width||canvas.width!==W*2||canvas.height!==H*2)throw Error('live geometry');
      function capture(f){const el=document.createElement('canvas');el.width=canvas.width;el.height=canvas.height;const c=el.getContext('2d');c.setTransform(2,0,0,2,0,0);
        __abLast=null;__abArm=true;f(c);const proof=__abLast;if(!proof||__abArm)throw Error('draw proof');return {proof,rgba:c.getImageData(0,0,el.width,el.height).data};}
      const a=capture(__abDrawOldMaterial),b=capture(drawMedal),w=canvas.width,h=canvas.height;
      const mask=new Uint8Array(w*h);for(const {bounds:[x0,y0,x1,y1]} of a.proof.rects)for(let y=Math.max(0,y0);y<Math.min(h,y1);y++)mask.fill(1,y*w+Math.min(w,Math.max(0,x0)),y*w+Math.max(0,Math.min(w,x1)));
      let diff=0,ext=0;for(let p=0;p<w*h;p++){const i=p*4;if(a.rgba[i]!==b.rgba[i]||a.rgba[i+1]!==b.rgba[i+1]||a.rgba[i+2]!==b.rgba[i+2]||a.rgba[i+3]!==b.rgba[i+3]){diff++;if(!mask[p])ext++;}}
      return{old:a.proof,new:b.proof,changedPixels:diff,outsideSpriteChanged:ext,totalPixels:w*h};
    };\n`;
 return candidate.replace(b,()=>clone+hook+b);
}
module.exports={buildVisual};