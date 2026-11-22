// Gera data/item_spawns.json a partir do PMDO 0.8.12 (ItemSpawnZoneStep/MoneySpawnZoneStep).
// Uso: node scripts/gerar_item_spawns.cjs
const fs=require('fs');
const path=require('path');
const PMDO='F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data';
const SAIDA='F:/POMD IDLE/data/item_spawns.json';
function load(p){let s=fs.readFileSync(p,'utf8'); if(s.charCodeAt(0)===0xFEFF) s=s.slice(1); return JSON.parse(s);} 
function walk(o,cb){if(!o||typeof o!=='object')return; cb(o); if(Array.isArray(o)) o.forEach(x=>walk(x,cb)); else for(const k of Object.keys(o)) walk(o[k],cb);} 
const zonas=[];
for(const f of fs.readdirSync(path.join(PMDO,'Zone'))){
  if(!f.endsWith('.json')) continue;
  let z; try{z=load(path.join(PMDO,'Zone',f));}catch{continue;}
  const obj=z.Object||{};
  const nome=String(obj.Name?.DefaultText||f.replace(/\.json$/,'')).split('\n')[0];
  const itemSteps=[]; const moneySteps=[];
  for(const seg of (obj.Segments||[])){
    for(const step of (seg.ZoneSteps||[])){
      const t=String(step['$type']||'');
      if(t.includes('ItemSpawnZoneStep')){
        const cats={};
        for(const [cat,data] of Object.entries(step.Spawns||{})){
          const rates=(data.SpawnRates?.nodes||[]).map(n=>({rate:Number(n.Item)||0,min:Number(n.Range?.Min)||0,max:Number(n.Range?.Max)||0}));
          const items=(data.Spawns||[]).map(it=>({id:String(it.Spawn?.ID||''),rate:Number(it.Rate)||0,min:Number(it.Range?.Min)||0,max:Number(it.Range?.Max)||99,amount:Number(it.Spawn?.Amount)||0})).filter(it=>it.id);
          cats[cat]={rates,items};
        }
        itemSteps.push({cats});
      }
      if(t.includes('MoneySpawnZoneStep')){
        moneySteps.push({startMin:Number(step.StartAmount?.Min)||0,startMax:Number(step.StartAmount?.Max)||0,addMin:Number(step.AddAmount?.Min)||0,addMax:Number(step.AddAmount?.Max)||0,divMin:2,divMax:5});
      }
    }
    let divMin=2,divMax=5;
    walk(seg,o=>{const t=String(o['$type']||''); if(t.includes('TerminalSpawnStep')&&t.includes('MoneySpawn')){const da=o.Spawn?.DivAmount; if(da){divMin=Number(da.Min)||divMin; divMax=Number(da.Max)||divMax;}}});
    for(const m of moneySteps){m.divMin=divMin;m.divMax=divMax;}
  }
  if(itemSteps.length||moneySteps.length) zonas.push({id:f.replace(/\.json$/,''),nome,itemSteps,moneySteps});
}
const saida={geradoEm:new Date().toISOString().slice(0,10),fonte:'PMDO 0.8.12 Data/Zone (ItemSpawnZoneStep, MoneySpawnZoneStep, TerminalSpawnStep MoneyDiv)',zonas};
fs.mkdirSync(path.dirname(SAIDA),{recursive:true});
fs.writeFileSync(SAIDA,JSON.stringify(saida));
console.log('zonas:',zonas.length,'KB:',Math.round(fs.statSync(SAIDA).size/1024));
