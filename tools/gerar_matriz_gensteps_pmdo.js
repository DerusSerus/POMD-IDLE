const fs = require('fs');
const path = require('path');
const base = path.join(__dirname, '..', 'third_party', 'PMDOSetup', 'PMDO', 'Data', 'Zone');
function tipo(t){ return String(t||'').replace(/,.*/,'').replace(/^.*\./,''); }
function walk(obj, out, depth=0){
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) { obj.forEach(v=>walk(v,out,depth)); return; }
  if (typeof obj.$type === 'string') out.push(tipo(obj.$type));
  for (const v of Object.values(obj)) walk(v,out,depth+1);
}
const files = fs.readdirSync(base).filter(f=>f.endsWith('.json')).sort();
const rows=[];
for (const f of files) {
  const z = JSON.parse(fs.readFileSync(path.join(base,f),'utf8').replace(/^\uFEFF/,''));
  const obj = z.Object || {};
  const segs = obj.Segments || [];
  const segSumm = segs.map((s,idx)=>{
    const steps=(s.ZoneSteps||[]).map(st=>({type:tipo(st.$type), span:st.FloorSpan||null}));
    const names={};
    for (const st of steps) names[st.type]=(names[st.type]||0)+1;
    const floorCount = Number(s.FloorCount) || (Array.isArray(s.Floors) ? s.Floors.length : (Number(s.Floors) || 0));
    return {index:idx,floors:floorCount,steps:names,total:(s.ZoneSteps||[]).length};
  });
  const allTypes={};
  for (const seg of segSumm) for (const [k,v] of Object.entries(seg.steps)) allTypes[k]=(allTypes[k]||0)+v;
  rows.push({id:f.replace(/\.json$/,''),name:obj.Name?.DefaultText||'',released:!!obj.Released,segments:segs.length,segSumm,allTypes});
}
const out={geradoEm:new Date().toISOString(), totalZonas:rows.length, rows};
fs.mkdirSync(path.join(__dirname,'..','docs'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'..','docs','matriz-gensteps-zonas.json'), JSON.stringify(out,null,2));
console.log('zonas',rows.length);
const totals={};
for(const r of rows) for(const [k,v] of Object.entries(r.allTypes)) totals[k]=(totals[k]||0)+v;
console.log(Object.entries(totals).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+':'+v).join('\n'));
