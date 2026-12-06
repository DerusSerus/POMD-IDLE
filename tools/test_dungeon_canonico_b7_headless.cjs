// Teste headless abrangente da Fase B (B2-B7) e pendencia BlockLight (A4):
// - Conectividade, escadas e spawns em todas as 50 zonas do zone_floor_plan.json
// - Determinismo por seed, GridPath*, RoomFloorGen, RoomGen*
// - Terreno espacial (PerlinWaterStep/BlobWaterStep/grass), BlockLight e StalkerPlan
// - Spawns canonicos (DueSpawnStep, itemSteps por seg/range, extraItems)
// - MonsterHouse (ItemTheme/MobTheme/warningTiles), ShopSystem por ShopStep,
//   SalasEspeciais (Vault Switch/Key, Boss, EvoAltar) e Respawn.
// Uso: node tools/test_dungeon_canonico_b7_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
function ok(cond, msg) {
  if (cond) console.log('OK: ' + msg);
  else { console.error('FALHOU: ' + msg); falhas++; }
}

function loadJson(rel) {
  let s = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
  return JSON.parse(s);
}

const zfpData = loadJson('data/zone_floor_plan.json');
const zoneSpawns = loadJson('data/zone_spawns.json');
const itemSpawns = loadJson('data/item_spawns.json');
const terrenosZone = loadJson('data/terrenos_zone.json');

global.window = globalThis;
global.Image = class {
  constructor() { this.complete = true; this.naturalWidth = 24; this.naturalHeight = 24; }
  set src(v) { this._src = v; }
  get src() { return this._src; }
};
global.requestAnimationFrame = () => {};
global.setTimeout = () => 0;
global.setInterval = () => 0;
global.document = {
  addEventListener() {},
  getElementById() { return null; },
  createElement() { return { width: 24, height: 24, style: {}, getContext() { return { imageSmoothingEnabled: false, drawImage() {}, fillRect() {}, getImageData() { return { data: new Uint8ClampedArray(16) }; }, putImageData() {} }; } }; },
  head: { appendChild() {} },
  documentElement: { style: { removeProperty() {}, setProperty() {} }, removeAttribute() {}, setAttribute() {} }
};
global.fetch = async (url) => {
  const u = String(url).replace(/\?.*$/, '');
  return { ok: true, json: async () => loadJson(u) };
};

const arquivos = [
  'src/data/itensPmdo.js',
  'src/data/precosItensPmdo.js',
  'src/data/itensClassificacaoPmdo.js',
  'data/monsters_gen1_data.js',
  'src/world/visao.js',
  'src/data/ZoneLoader.js',
  'src/world/zoneFloorPlan.js',
  'src/world/terreno.js',
  'src/world/mapGenerator.js',
  'src/world/dungeon.js',
  'src/world/itensChao.js',
  'src/world/monsterHouse.js',
  'src/world/shopSystem.js',
  'src/world/salasEspeciais.js',
  'src/world/respawn.js',
  'src/entities/aiChoices.js',
  'src/entities/aiFlags.js',
  'src/entities/aiItens.js',
  'src/entities/pokemonai.js'
];

for (const rel of arquivos) {
  const p = path.join(ROOT, rel);
  if (!fs.existsSync(p)) continue;
  (0, eval)(fs.readFileSync(p, 'utf8') + '\n//# sourceURL=' + rel);
}

// Popula dados nos loaders
window.zoneFloorPlan.dados = zfpData;
window.zoneFloorPlan.porZona = {};
for (const z of zfpData.zonas) window.zoneFloorPlan.porZona[z.id] = z;

window.zoneLoader.dados = zoneSpawns;
window.zoneLoader.floorPlan = window.zoneFloorPlan;
window.zoneLoader.itemSpawns = {
  bruto: itemSpawns,
  porZona: Object.fromEntries((itemSpawns.zonas || []).map(z => [z.id, z]))
};
window.zoneLoader.terrenosPorAndar = {
  bruto: terrenosZone,
  porZona: Object.fromEntries((terrenosZone.zonas || []).map(z => [z.id, z.terrenos || []]))
};

function bfsAlcanca(mapa, sx, sy, tx, ty) {
  const w = mapa.largura, h = mapa.altura;
  const vis = Array.from({ length: h }, () => new Uint8Array(w));
  const q = [[sx, sy]];
  if (mapa.matriz[sy]?.[sx] !== 0) return false;
  vis[sy][sx] = 1;
  let head = 0;
  while (head < q.length) {
    const [x, y] = q[head++];
    if (x === tx && y === ty) return true;
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && !vis[ny][nx] && mapa.matriz[ny][nx] === 0) {
        vis[ny][nx] = 1;
        q.push([nx, ny]);
      }
    }
  }
  return false;
}

// 1. Validação massiva por zona/andar (todas as 50 zonas)
const gen = new window.MapGeneratorPMDO();
let zonasTestadas = 0;
let andaresTestados = 0;
let falhasConectividade = 0;
let falhasSpawns = 0;

for (const z of zfpData.zonas) {
  const seg0 = z.segments && z.segments[0];
  if (!seg0) continue;
  const maxF = Math.max(1, seg0.floorCount || 1);
  const amostras = [...new Set([1, Math.max(1, Math.ceil(maxF / 2)), maxF])];
  zonasTestadas++;
  for (const andar of amostras) {
    const floorDef = window.zoneFloorPlan.obterFloorDef(z.id, andar, 0, () => 0.1);
    const terrenos = window.zoneLoader.terrenosDoAndar(z, andar);
    const mapa = gen.gerar({
      floorDef,
      terrenos,
      seed: `b7:${z.id}:${andar}`
    });
    andaresTestados++;

    if (!mapa || !mapa.spawnLider || !mapa.escada) {
      falhasConectividade++;
      continue;
    }
    if (mapa.matriz[mapa.spawnLider.y]?.[mapa.spawnLider.x] !== 0
        || mapa.matriz[mapa.escada.y]?.[mapa.escada.x] !== 0
        || !bfsAlcanca(mapa, mapa.spawnLider.x, mapa.spawnLider.y, mapa.escada.x, mapa.escada.y)) {
      falhasConectividade++;
      console.error(`FALHA conectividade em ${z.id} B${andar}F (${floorDef?.floorType}/${floorDef?.path?.type})`);
    }
    for (const sp of (mapa.spawnsInimigos || [])) {
      if (mapa.matriz[sp.y]?.[sp.x] !== 0
          || (sp.x === mapa.escada.x && sp.y === mapa.escada.y)
          || (Math.abs(sp.x - mapa.spawnLider.x) <= 11 && Math.abs(sp.y - mapa.spawnLider.y) <= 9)) {
        falhasSpawns++;
      }
    }
  }
}

ok(zonasTestadas === 50, `todas as 50 zonas testadas (atual=${zonasTestadas})`);
ok(andaresTestados >= 100, `andares representativos gerados (${andaresTestados})`);
ok(falhasConectividade === 0, `100% conectividade spawn->escada em todas as zonas/andares (falhas=${falhasConectividade})`);
ok(falhasSpawns === 0, `spawns fora da visao/escada e em chao valido (falhas=${falhasSpawns})`);

// 2. Determinismo por seed + RoomFloorGen + GridPath variantes
{
  const defGarden = window.zoneFloorPlan.obterFloorDef('secret_garden', 1, 0);
  const m1 = gen.gerar({ floorDef: defGarden, seed: 'seed_fixa_123' });
  const m2 = gen.gerar({ floorDef: defGarden, seed: 'seed_fixa_123' });
  const m3 = gen.gerar({ floorDef: defGarden, seed: 'outra_seed_456' });
  ok(JSON.stringify(m1.spawnLider) === JSON.stringify(m2.spawnLider)
     && JSON.stringify(m1.escada) === JSON.stringify(m2.escada)
     && m1.largura === m2.largura && m1.altura === m2.altura,
     'mesma seed gera layout identico (determinismo B6)');
  ok(JSON.stringify(m1.matriz.map(r => Array.from(r))) === JSON.stringify(m2.matriz.map(r => Array.from(r))),
     'mesma seed gera matriz de tiles identica');
  ok(JSON.stringify(m1.matriz.map(r => Array.from(r))) !== JSON.stringify(m3.matriz.map(r => Array.from(r))),
     'seeds diferentes geram mapas diferentes');

  const defLava = window.zoneFloorPlan.obterFloorDef('lava_floe_island', 1, 0);
  const mLava = gen.gerar({ floorDef: defLava, seed: 'lava_1' });
  ok(defLava && defLava.floorType === 'RoomFloorGen', 'lava_floe_island usa RoomFloorGen');
  ok(mLava.salas.length >= 4 && bfsAlcanca(mLava, mLava.spawnLider.x, mLava.spawnLider.y, mLava.escada.x, mLava.escada.y),
     'RoomFloorGen conecta salas livres com 100% de alcancabilidade');
}

// 3. Terreno espacial + BlockLight + FOV + StalkerPlan
{
  const defCastaway = window.zoneFloorPlan.obterFloorDef('castaway_cave', 1, 0);
  const mWater = gen.gerar({ floorDef: defCastaway, seed: 'castaway_1' });
  const temAgua = mWater.camadaTerreno && mWater.camadaTerreno.some(row => row.some(c => c === 'water'));
  ok(temAgua, 'PerlinWaterStep gera agua na camadaTerreno sem alterar matriz binaria');
  ok(mWater.camadaTerreno[mWater.spawnLider.y][mWater.spawnLider.x] === 'floor', 'spawnLider fica em floor seguro');

  // BlockLight canonico (grass = true, floor = false)
  window.dungeon.colunasGrid = 10;
  window.dungeon.linhasGrid = 10;
  window.dungeon.matrizTiles = Array.from({ length: 10 }, () => new Uint8Array(10).fill(0));
  window.terreno.gerarCamada(['floor'], 10, 10);
  window.terreno.camada[5][5] = 'grass';
  ok(window.dungeon.tileBloqueiaLuz(5, 5) === true, 'grass tem BlockLight=true');
  ok(window.dungeon.tileBloqueiaLuz(4, 5) === false, 'floor tem BlockLight=false');

  // Visao Dark bloqueada por grass
  window.visao.definirVisao({ tileSight: 1, charSight: 1, tileSightRadius: 6, charSightRadius: 6 });
  const observador = { gridX: 3, gridY: 5, ehInimigo: false };
  const atrasDaGrama = { gridX: 7, gridY: 5, ehInimigo: true };
  ok(window.visao.podeVer(observador, atrasDaGrama, 'char') === false, 'FOV Dark bloqueia visao atras de grass (BlockLight)');

  // StalkerPlan com BlockLight
  window.listaAliados = [];
  window.player = { gridX: 2, gridY: 2, estaMorrendo: false };
  const stalker = new window.StalkerPlan({ statusIndex: 'last_targeted_by', darkRange: 10 });
  const inimNoClaro = { gridX: 4, gridY: 2, estaMorrendo: false, foiAlvejado: false };
  const aiMock = { distanciaChebyshev: (x1,y1,x2,y2) => Math.max(Math.abs(x1-x2), Math.abs(y1-y2)), podePisarTileIA: () => true };
  ok(stalker.executar(inimNoClaro, null, aiMock, {}) === null, 'StalkerPlan nao age no claro sem suspeita');

  // Coloca bloco 3x3 de grass ao redor de (5,5) e (4,5) para o Stalker agir no escuro
  for (let y = 3; y <= 7; y++) for (let x = 2; x <= 7; x++) window.terreno.camada[y][x] = 'grass';
  window.player = { gridX: 1, gridY: 5, estaMorrendo: false };
  const inimNaGrama = { gridX: 5, gridY: 5, estaMorrendo: false, foiAlvejado: false };
  const acaoEscuro = stalker.executar(inimNaGrama, null, aiMock, {});
  ok(acaoEscuro && acaoEscuro.tipo === 'MOVE', 'StalkerPlan age dentro de grass 3x3 (BlockLight=true)');
}

// 4. Spawns canonicos (DueSpawnStep + itemSteps por seg/range + extraItems)
{
  const spTT = window.zoneLoader.itemSpawnsDoAndar({ id: 'tiny_tunnel' }, 1, 0);
  ok(spTT && spTT.dueItems && spTT.dueItems.min === 3 && spTT.dueItems.max === 6,
     'ZoneLoader.itemSpawnsDoAndar expoe DueSpawnStep canonico');

  const spBarren = window.zoneLoader.itemSpawnsDoAndar({ id: 'barren_tundra' }, 1, 0);
  ok(spBarren && spBarren.itemStep && Object.keys(spBarren.itemStep.cats || {}).length === 0,
     'zona sem itens aleatorios (barren_tundra) preserva cats={}');

  window.dungeon.colunasGrid = 20;
  window.dungeon.linhasGrid = 20;
  window.dungeon.matrizTiles = Array.from({ length: 20 }, (_, y) => new Uint8Array(20).map((_, x) => (x === 0 || y === 0 || x === 19 || y === 19) ? 1 : 0));
  window.dungeon.mapaAtual = { largura: 20, altura: 20, matriz: window.dungeon.matrizTiles, escada: { x: 18, y: 18 }, spawnLider: { x: 2, y: 2 }, salas: [{ id: 0, x: 2, y: 2, w: 15, h: 15, centroX: 9, centroY: 9 }] };
  window.zoneLoader.definirDungeonSelecionada('barren_tundra');
  const qtdBarren = window.itensChaoManager.spawnDoAndar(1);
  ok(qtdBarren === 0 || window.itensChaoManager.itens.every(it => it.isMoney), 'barren_tundra nao cai no dropTable inventado');
  window.zoneLoader.definirDungeonSelecionada(null);
}

// 5. ShopSystem orientado por ShopStep + SalasEspeciais (Vault, Boss, Evo)
(async () => {
  window.zoneLoader.definirDungeonSelecionada('tiny_tunnel');
  const mapaSimples = gen.gerar({ floorDef: window.zoneFloorPlan.obterFloorDef('tiny_tunnel', 1, 0), seed: 'tt_1' });
  window.dungeon.mapaAtual = mapaSimples;
  window.dungeon.matrizTiles = mapaSimples.matriz;
  window.dungeon.colunasGrid = mapaSimples.largura;
  window.dungeon.linhasGrid = mapaSimples.altura;

  const origRandom = Math.random;
  Math.random = () => 0.01;
  const lojaTT = window.shopSystem.gerarLojaNoAndar(1, mapaSimples);
  ok(lojaTT === false, 'tiny_tunnel nao gera loja porque nao tem ShopStep no plano');

  window.zoneLoader.definirDungeonSelecionada('copper_quarry');
  const mapaCQ = gen.gerar({ floorDef: window.zoneFloorPlan.obterFloorDef('copper_quarry', 3, 0), seed: 'cq_3' });
  window.dungeon.mapaAtual = mapaCQ;
  window.dungeon.matrizTiles = mapaCQ.matriz;
  window.dungeon.colunasGrid = mapaCQ.largura;
  window.dungeon.linhasGrid = mapaCQ.altura;
  const lojaCQ = window.shopSystem.gerarLojaNoAndar(3, mapaCQ);
  ok(lojaCQ === true && window.shopSystem.ativa === true, 'copper_quarry B3F gera loja orientada por ShopStep');
  window.shopSystem.reset();

  // Salas Especiais: Vault SwitchSealStep (tiny_tunnel B1F tem SpreadVaultZoneStep SwitchSealStep)
  window.zoneLoader.definirDungeonSelecionada('tiny_tunnel');
  window.DevSandbox = { adicionar: async () => {}, enviarMensagemDevLog: () => {} };
  await window.salasEspeciais.planejar({ andar: 1, zonaId: 'tiny_tunnel', mapa: mapaSimples });
  ok(!!window.salasEspeciais.vault && window.salasEspeciais.vault.sealType === 'SwitchSealStep',
     'tiny_tunnel B1F planeja Vault com SwitchSealStep');
  const sw = window.salasEspeciais.vault.switchPos;
  const sealed = Array.from(window.salasEspeciais.sealedTiles.values())[0];
  ok(!!sw && !!sealed && window.salasEspeciais.ehTileBloqueado(sealed.x, sealed.y) === true,
     'Vault sela entrada antes de apertar interruptor');
  window.player = { gridX: sw.x, gridY: sw.y };
  window.salasEspeciais.aoPisarTile(sw.x, sw.y, window.player);
  ok(window.salasEspeciais.ehTileBloqueado(sealed.x, sealed.y) === false,
     'Pisar no Tile_Switch destranca a Vault');

  // Vault KeySealStep manual + chave no inventario
  window.salasEspeciais.limpar();
  window.salasEspeciais.keyDoors.set('5,5', { x: 5, y: 5, aberto: false });
  window.salasEspeciais.sealedTiles.set('5,5', { x: 5, y: 5, tipo: 'key', aberto: false });
  window.inventarioJogador = [{ id: 'key', qtd: 1 }];
  window.player = { gridX: 4, gridY: 5 };
  window.salasEspeciais.aoPisarTile(4, 5, window.player);
  ok(window.salasEspeciais.ehTileBloqueado(5, 5) === false && window.inventarioJogador.length === 0,
     'KeySealStep consome chave e destranca porta ao encostar');

  // Boss room (secret_garden B5F)
  window.listaInimigos = [];
  window.DevSandbox = {
    adicionar: async (chave, x, y, tac, lv) => {
      window.listaInimigos.push({ uid: 'boss_' + x + '_' + y, nome: chave, gridX: x, gridY: y, estaMorrendo: false });
    },
    enviarMensagemDevLog: () => {}
  };
  const mapaSG = gen.gerar({ floorDef: window.zoneFloorPlan.obterFloorDef('secret_garden', 5, 0), seed: 'sg_5' });
  window.dungeon.mapaAtual = mapaSG;
  window.dungeon.matrizTiles = mapaSG.matriz;
  await window.salasEspeciais.planejar({ andar: 5, zonaId: 'secret_garden', mapa: mapaSG });
  ok(!!window.salasEspeciais.boss && window.salasEspeciais.boss.bosses > 0, 'secret_garden B5F planeja Boss Room canonica');
  for (const e of window.listaInimigos) {
    if (e._ehBossSala) { e.estaMorrendo = true; window.salasEspeciais.aoDerrotarInimigo(e); }
  }
  ok(window.salasEspeciais.boss.derrotado === true, 'Derrotar bosses marca Boss Room como derrotada');

  // Respawn evita salas reservadas
  mapaSG.salas[0].ehVault = true;
  window.player = { gridX: mapaSG.spawnLider.x, gridY: mapaSG.spawnLider.y };
  const livresRP = window.respawnInimigos.tilesLivresForaDaVisao();
  const sV = mapaSG.salas[0];
  const caiuNaVault = livresRP.some(p => p.x >= sV.x && p.x < sV.x + sV.w && p.y >= sV.y && p.y < sV.y + sV.h);
  ok(!caiuNaVault, 'Respawn nunca coloca inimigo dentro de sala reservada (Vault/Boss/Shop)');

  // MonsterHouse ItemTheme + MobTheme + warningTiles
  window.DevSandbox = { adicionar: async () => {}, enviarMensagemDevLog: () => {} };
  const mapaAF = gen.gerar({ floorDef: window.zoneFloorPlan.obterFloorDef('ambush_forest', 3, 0), seed: 'af_3' });
  window.dungeon.mapaAtual = mapaAF;
  const mh = window.MonsterHouse.planejar({ andar: 3, zonaId: 'ambush_forest', mapa: mapaAF });
  ok(!!mh && Array.isArray(mh.warningTiles) && mh.warningTiles.length > 0 && Array.isArray(window.__intrusionChecks) && window.__intrusionChecks.length === 1,
     'MonsterHouse registra warningTiles e intrusion_check canonico');

  Math.random = origRandom;

  console.log(falhas === 0
    ? '\nDungeon Canonica B2-B7 OK (todas as 50 zonas, layouts, terrenos, BlockLight, spawns e salas especiais).'
    : `\n${falhas} falha(s) na validacao B7.`);
  process.exitCode = falhas ? 1 : 0;
})();
