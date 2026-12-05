// Teste headless de Monster House (B3/B5) - adaptacao canonica.
// Fonte: PMDC SpreadHouseZoneStep/MonsterHouseStep (range/chance, sala, itens/mobs, trigger por entrada).
// Uso: node tools/test_monster_house_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
const ok = (cond, msg) => { if (cond) console.log('OK: ' + msg); else { console.error('FALHOU: ' + msg); falhas++; } };

global.window = globalThis;
window.hud = { enviarMensagemLog() {} };
window.audio = { tocarBGMPorArquivo() {} };
window.DevSandbox = { enviarMensagemDevLog() {}, async adicionar() { window.__mobsSpawnados.push(Array.from(arguments)); } };
window.itensChaoManager = { adicionarAoChao(id, x, y, opts) { window.__itensColocados.push({ id, x, y, opts }); } };

const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/zone_floor_plan.json'), 'utf8').replace(/^\uFEFF/, ''));
const porId = {}; for (const z of plan.zonas) porId[z.id] = z;
window.zoneFloorPlan = {
  dados: plan, porZona: porId,
  obterPassos(zoneId, floor) {
    const z = porId[zoneId]; const seg = z && z.segments && z.segments[0]; if (!seg) return [];
    const idx = Math.max(1, Number(floor) || 1) - 1;
    return (seg.steps || []).filter(st => { const r = st.range; if (!r) return true; return idx >= Number(r.min || 0) && idx <= Number(r.max ?? r.min ?? 0); });
  }
};

(0, eval)(fs.readFileSync(path.join(ROOT, 'src/world/monsterHouse.js'), 'utf8') + '\n//# sourceURL=src/world/monsterHouse.js');

function mapaFake() {
  // 20x12 com duas salas
  const w = 20, h = 12;
  const matriz = Array.from({ length: h }, () => Array.from({ length: w }, () => 1));
  const salas = [
    { x: 1, y: 1, w: 5, h: 4 },   // sala do spawn
    { x: 10, y: 2, w: 7, h: 6 }   // sala candidata
  ];
  for (const s of salas) for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) matriz[y][x] = 0;
  return { largura: w, altura: h, matriz, salas, spawnLider: { x: 2, y: 2 }, escada: { x: 18, y: 10 } };
}

(async () => {
// Andar 7 de ambush_forest: house range 1-10 (idx 1..10) e mob spiritomb range 6-20.
{
  window.__itensColocados = [];
  window.__mobsSpawnados = [];
  const origRandom = Math.random;
  Math.random = () => 0.01; // chance 20 passa; escolhas determinísticas
  try {
    const estado = window.MonsterHouse.planejar({ andar: 7, zonaId: 'ambush_forest', mapa: mapaFake() });
    ok(!!estado, 'planejar cria estado quando house aplicável e chance passa');
    ok(estado && estado.disparada === false, 'estado inicia não disparado');
    ok(estado && estado.sala && estado.sala.x === 10, 'seleciona sala que não contém spawn do líder');
    ok(Array.isArray(estado && estado.mobsPendentes) && estado.mobsPendentes.length > 0, 'mobs pendentes vêm da pool canonica');
    ok(window.__itensColocados.length > 0, 'itens da house são colocados no chão');
    const fora = await window.MonsterHouse.checarEntrada(2, 2);
    ok(fora === false, 'não dispara fora da sala');
    const dentro = await window.MonsterHouse.checarEntrada(11, 3);
    ok(dentro === true, 'dispara ao entrar na sala');
    ok(window.__mobsSpawnados.length > 0, 'spawna mobs ao disparar');
    const deNovo = await window.MonsterHouse.checarEntrada(11, 4);
    ok(deNovo === false, 'não dispara duas vezes');
  } finally { Math.random = origRandom; }
}

// Andar 1 de ambush_forest (idx0) está fora do range 1-10.
{
  window.__itensColocados = [];
  window.__mobsSpawnados = [];
  const origRandom = Math.random;
  Math.random = () => 0.01;
  try {
    const estado = window.MonsterHouse.planejar({ andar: 1, zonaId: 'ambush_forest', mapa: mapaFake() });
    ok(estado === null, 'não planeja fora do range canonico');
  } finally { Math.random = origRandom; }
}

// Chance falha.
{
  window.__itensColocados = [];
  window.__mobsSpawnados = [];
  const origRandom = Math.random;
  Math.random = () => 0.99; // chance 20 falha
  try {
    const estado = window.MonsterHouse.planejar({ andar: 7, zonaId: 'ambush_forest', mapa: mapaFake() });
    ok(estado === null, 'não planeja quando chance canonica falha');
  } finally { Math.random = origRandom; }
}

console.log(falhas === 0 ? `\nMonsterHouse OK.` : `\n${falhas} falha(s).`);
process.exit(falhas === 0 ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
