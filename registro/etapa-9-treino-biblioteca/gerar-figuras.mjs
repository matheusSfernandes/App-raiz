import { optimize } from 'svgo';
import fs from 'fs';
const A='/home/claude/ext/wg/packages/workout-guide/assets';
const F=JSON.parse(fs.readFileSync('sel.json'));
const C=JSON.parse(fs.readFileSync('crop.json'));
const P=JSON.parse(fs.readFileSync('polys.json'));
const out={};
let total=0;
for (const [s,f] of Object.entries(F)) {
  let svg=fs.readFileSync(`${A}/${s}/frame-${f}.svg`,'utf8');
  const r=optimize(svg,{multipass:true,floatPrecision:0,plugins:[{name:'preset-default'}]}).data;
  const paths=[...r.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map(m=>m[1]);
  const fr=[...r.matchAll(/fill-rule="([^"]+)"/g)].length?'evenodd':'nonzero';
  const [x,y,sz]=C[s];
  const vb=[x,y,sz,sz].map(n=>Math.round(n)).join(' ');
  const red=(P[s]||[]).map(p=>p.map(([a,b])=>`${a},${b}`).join(' '));
  out[s]={vb,d:paths.join(''),red,rule:fr};
  total+=paths.join('').length;
}
fs.writeFileSync('figs.json',JSON.stringify(out));
console.log(Math.round(total/1024),'KB', Object.keys(out).length);
