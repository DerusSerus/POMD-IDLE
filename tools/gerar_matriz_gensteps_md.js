const fs=require('fs');
const m=JSON.parse(fs.readFileSync('docs/matriz-gensteps-zonas.json','utf8'));
const support={
  TeamSpawnZoneStep:'suportado (data/zone_spawns.json via gerar_zone_spawns.cjs; usado por ZoneLoader/entidades)',
  ItemSpawnZoneStep:'suportado (data/item_spawns.json via gerar_item_spawns.cjs; usado por itensChao/ZoneLoader)',
  MoneySpawnZoneStep:'suportado (data/item_spawns.json; usado por itensChao)',
  TileSpawnZoneStep:'parcial (armadilhas exportadas em data/zone_traps.json via gerar_zone_traps.cjs; efeitos/terreno do tile nao executam GenStep)',
  FloorNameDropZoneStep:'parcial (metadado de nome/andar; sem executor de GenStep)',
  SaveVarsZoneStep:'nao suportado (meta/estado de script PMDO)',
  ScriptZoneStep:'nao suportado (Lua/script PMDO)',
  SpreadStepZoneStep:'nao suportado (layout/floor gerado por MapGeneratorPMDO fixo)',
  SpreadStepRangeZoneStep:'nao suportado (layout)',
  SpreadRoomZoneStep:'nao suportado (layout)',
  SpreadHouseZoneStep:'nao suportado (salas especiais)',
  SpreadVaultZoneStep:'nao suportado (vaults)',
  SpreadBossZoneStep:'nao suportado (boss room)',
  SpreadCombinedZoneStep:'nao suportado (layout combinado)',
  RangeStepZoneStep:'nao suportado (container de range)'
};
const totals={};
for(const r of m.rows) for(const [k,v] of Object.entries(r.allTypes)) totals[k]=(totals[k]||0)+v;
const lines=[];
lines.push('# Matriz de GenSteps por Zona (PMDO 0.8.12)');
lines.push('');
lines.push('Fonte canonica: `third_party/PMDOSetup/PMDO/Data/Zone/*.json`.');
lines.push('Gerado por `tools/gerar_matriz_gensteps_pmdo.js` -> `docs/matriz-gensteps-zonas.json`.');
lines.push('');
lines.push('## Resumo');
lines.push('');
lines.push(`- Zonas mapeadas: ${m.totalZonas} (todas as zonas do Data/Zone).`);
lines.push('- Zonas ativas no jogo (ZoneLoader): geracoes 1-3, excluidas `debug_zone` e `guildmaster_trail`; progressao ciclica por `Level`.');
lines.push('- Gerador atual JS: `src/world/mapGenerator.js` (grid fixo de salas/corredores), nao executa GenSteps.');
lines.push('- Suporte atual vem de JSONs pre-gerados (spawns/itens/traps/temas/terrenos), nao de um executor de pipeline.');
lines.push('');
lines.push('## Suporte JS por tipo de GenStep');
lines.push('');
lines.push('| GenStep | Ocorrencias (inclui aninhadas) | Suporte JS |');
lines.push('|---|---:|---|');
for(const [k,v] of Object.entries(totals).sort((a,b)=>b[1]-a[1])){
  lines.push(`| ${k} | ${v} | ${support[k]||'nao mapeado (avaliar)'} |`);
}
lines.push('');
lines.push('## Zonas (resumo)');
lines.push('');
lines.push('| Zona | Nome | Released | Seg | Andares (seg0) | GenSteps top-level (seg0) | Tipos principais |');
lines.push('|---|---|:---:|---:|---:|---:|---|');
for(const r of m.rows){
  const s0=r.segSumm[0]||{floors:0,total:0,steps:{}};
  const tipos=Object.entries(r.allTypes).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>`${k}:${v}`).join(', ');
  lines.push(`| ${r.id} | ${r.name.replace(/\|/g,'/')} | ${r.released?'sim':'nao'} | ${r.segments} | ${s0.floors} | ${s0.total} | ${tipos} |`);
}
lines.push('');
lines.push('## Leitura para B2/B3');
lines.push('');
lines.push('- B2 precisa de um executor de pipeline por segmento/andar: ler `ZoneSteps` por `FloorSpan` e despachar por tipo.');
lines.push('- B3 precisa substituir/parametrizar o layout fixo por passos de layout (`SpreadStepZoneStep`/`SpreadRoomZoneStep`/`SpreadHouseZoneStep`/`SpreadVaultZoneStep`/`SpreadBossZoneStep`).');
lines.push('- Os dados de spawn/item/trap ja existem em JSON; o executor deve poder consumi-los diretamente ou ler o GenStep canonico.');
fs.writeFileSync('docs/MATRIZ-GENSTEPS-ZONAS.md', lines.join('\n'));
console.log('ok linhas', lines.length);
