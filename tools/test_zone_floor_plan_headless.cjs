// Teste headless do plano de GenSteps por zona (B2).
// Valida data/zone_floor_plan.json contra os Zone JSONs canonicos do PMDO.
// Uso: node tools/test_zone_floor_plan_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
const ok = (cond, msg) => { if (cond) console.log('OK: ' + msg); else { console.error('FALHOU: ' + msg); falhas++; } };

function loadJson(p) { let s = fs.readFileSync(p, 'utf8'); if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1); return JSON.parse(s); }
function tipo(t) { return String(t || '').replace(/,.*/, '').replace(/^.*\./, ''); }

const plan = loadJson(path.join(ROOT, 'data/zone_floor_plan.json'));
ok(plan && Array.isArray(plan.zonas) && plan.zonas.length === 50, 'plano tem 50 zonas');

const porId = {};
for (const z of plan.zonas) porId[z.id] = z;

const tiny = porId.tiny_tunnel;
ok(!!tiny, 'tiny_tunnel existe no plano');
ok(tiny && tiny.segments && tiny.segments[0] && tiny.segments[0].floorCount === 9, 'tiny_tunnel seg0 floorCount=9');
const tinyTipos = new Set((tiny.segments[0].steps || []).map(s => s.type));
for (const t of ['SaveVarsZoneStep', 'FloorNameDropZoneStep', 'MoneySpawnZoneStep', 'ItemSpawnZoneStep', 'TeamSpawnZoneStep', 'TileSpawnZoneStep', 'SpreadStepZoneStep', 'SpreadVaultZoneStep', 'SpreadRoomZoneStep', 'SpreadCombinedZoneStep']) {
  ok(tinyTipos.has(t), 'tiny_tunnel contem ' + t);
}

// Comparacao direta com canonico: tiny_tunnel top-level types e nome
const tinyCanon = loadJson(path.join(ROOT, 'third_party/PMDOSetup/PMDO/Data/Zone/tiny_tunnel.json'));
const tinyCanonTypes = (tinyCanon.Object.Segments[0].ZoneSteps || []).map(s => tipo(s.$type));
const tinyPlanTypes = (tiny.segments[0].steps || []).map(s => s.type);
ok(JSON.stringify(tinyCanonTypes) === JSON.stringify(tinyPlanTypes),
  'tiny_tunnel: sequencia top-level de tipos bate com ZoneSteps canonico');
const tinyNome = (tiny.segments[0].steps || []).find(s => s.type === 'FloorNameDropZoneStep');
const tinyCanonNome = (tinyCanon.Object.Segments[0].ZoneSteps || []).find(s => tipo(s.$type) === 'FloorNameDropZoneStep').Name.DefaultText;
ok(tinyNome && tinyNome.name === tinyCanonNome, 'tiny_tunnel nome canonico bate com Zone JSON');

// Ambush Forest: ranges e houses
const ambush = porId.ambush_forest;
ok(!!ambush, 'ambush_forest existe');
const ambushSeg = ambush.segments[0];
ok(ambushSeg.floorCount === 20, 'ambush_forest seg0 floorCount=20');
const houses = ambushSeg.steps.filter(s => s.type === 'SpreadHouseZoneStep');
ok(houses.length >= 4, 'ambush_forest tem >=4 SpreadHouseZoneStep');
ok(houses.some(h => h.range && h.range.min === 1 && h.range.max === 10 && h.chance === 20), 'ambush_forest house tem range/chance canonicos (1-10, chance 20)');
ok(houses.some(h => Number(h.items) > 0 && Number(h.mobs) > 0), 'ambush_forest house expoe contagens de items/mobs');
const ranged = ambushSeg.steps.filter(s => s.type === 'SpreadStepRangeZoneStep' && s.range);
ok(ranged.length >= 1, 'ambush_forest tem SpreadStepRangeZoneStep com range');
ok(ranged.some(s => s.range.min === 2 && s.range.max === 20), 'ambush_forest tem range 2-20');

// API do accessor (carrega modulo)
global.window = globalThis;
global.fetch = async (url) => {
  const p = path.join(ROOT, String(url).replace(/\?.*$/, ''));
  return { ok: true, json: async () => loadJson(p) };
};
(0, eval)(fs.readFileSync(path.join(ROOT, 'src/world/zoneFloorPlan.js'), 'utf8') + '\n//# sourceURL=src/world/zoneFloorPlan.js');
const loader = new window.ZoneFloorPlan();
loader.dados = plan;
loader.porZona = porId;
ok(loader.obterNomeAndar('tiny_tunnel', 3) === tinyCanonNome.replace('{0}', '3'), 'obterNomeAndar formata {0}');
const passos3 = loader.obterPassos('ambush_forest', 3);
ok(passos3.some(s => s.type === 'SpreadStepRangeZoneStep'), 'obterPassos inclui passo com range que cobre andar 3 (idx 2)');
const passos1 = loader.obterPassos('ambush_forest', 1);
const range220 = (s) => s.type === 'SpreadStepRangeZoneStep' && s.range && s.range.min === 2 && s.range.max === 20;
ok(!passos1.some(range220), 'obterPassos exclui range 2-20 no andar 1 (idx 0)');
ok(passos3.some(range220), 'obterPassos inclui range 2-20 no andar 3 (idx 2)');
// SpreadHouseZoneStep em ambush_forest tem FloorRange 1-10 (idx 0-based) => andares 2..11.
ok(loader.temPasso('ambush_forest', 1, 'SpreadHouseZoneStep') === false, 'temPasso respeita range da house (andar 1 fora de 1-10)');
ok(loader.temPasso('ambush_forest', 2, 'SpreadHouseZoneStep') === true, 'temPasso encontra house no andar 2 (idx 1 dentro de 1-10)');

const resumoTiny = loader.resumirAndar('tiny_tunnel', 1, 0);
ok(resumoTiny.temVault === true, 'resumirAndar marca vault em tiny_tunnel');
ok(resumoTiny.temHouse === false, 'resumirAndar nao marca house em tiny_tunnel');
ok(resumoTiny.temMoneySpawn === true && resumoTiny.temItemSpawn === true && resumoTiny.temTeamSpawn === true, 'resumirAndar marca spawns basicos');
const resumoAmbushF1 = loader.resumirAndar('ambush_forest', 1, 0);
ok(resumoAmbushF1.temHouse === false, 'resumirAndar respeita range: sem house no andar 1 de ambush_forest');
const resumoAmbushF2 = loader.resumirAndar('ambush_forest', 2, 0);
ok(resumoAmbushF2.temHouse === true, 'resumirAndar marca house no andar 2 de ambush_forest (range 1-10)');

// ZoneLoader integration surface
const zlSrc = fs.readFileSync(path.join(ROOT, 'src/data/ZoneLoader.js'), 'utf8');
ok(zlSrc.includes('_lerFloorPlan') && zlSrc.includes('obterFloorPlan'), 'ZoneLoader expoe _lerFloorPlan/obterFloorPlan');

console.log(falhas === 0 ? `\nZoneFloorPlan B2 OK (${plan.totalZonas} zonas).` : `\n${falhas} falha(s).`);
process.exit(falhas === 0 ? 0 : 1);
