// Suite headless canonica de Terrenos, Mobility, LandedOnTiles, ShotBlocked e ItemLand (PMDO).
// Uso: node tools/test_terrenos_canonico_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;
global.Image = class {
  constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
  set src(v) { this._src = v; }
  get src() { return this._src; }
};
global.document = { getElementById: () => null, createElement: () => ({ style: {}, getContext: () => ({ fillRect() {}, drawImage() {}, save() {}, restore() {}, beginPath() {}, ellipse() {}, fill() {} }) }), addEventListener: () => {} };
global.navigator = {};
const logs = [];
global.hud = { enviarMensagemLog: (m) => logs.push(String(m)), atualizarHPDisplay: () => {} };
global.audio = { tocar: () => {}, tocarSFX: () => {} };
window.listaAliados = [];
window.listaInimigos = [];
window.player = null;
window.ITENS_PMDO = { berry_oran: { nomePt: 'Oran Berry', sprite: '' } };

function load(arquivo) {
  const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
  (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

load('data/gen1_intrinsics_data.js');
load('data/gen1_species_intrinsics.js');
load('src/combat/abilities.js');
load('src/combat/statStages.js');
load('src/combat/statusEngine.js');
load('src/world/fome.js');
load('src/world/terreno.js');
load('src/world/dungeon.js');
load('src/combat/attackArea.js');
load('src/world/itensChao.js');

let ok = 0, fail = 0;
function assert(cond, msg) {
  if (cond) { console.log('OK: ' + msg); ok++; }
  else { console.error('FALHOU: ' + msg); fail++; process.exitCode = 1; }
}

const t = window.terreno;
const d = window.dungeon;

// Monta mapa 7x7 controlado:
// borda = unbreakable; (2,2)=water; (3,2)=water_poison; (4,2)=lava; (2,3)=pit; (3,3)=grass; (4,3)=floor_cloud; (3,4)=wall
const mat = Array.from({ length: 7 }, (_, y) =>
  Array.from({ length: 7 }, (_, x) => (x === 0 || y === 0 || x === 6 || y === 6 || (x === 3 && y === 4)) ? 1 : 0)
);
const cam = Array.from({ length: 7 }, (_, y) =>
  Array.from({ length: 7 }, (_, x) => {
    if (x === 0 || y === 0 || x === 6 || y === 6) return 'unbreakable';
    if (x === 3 && y === 4) return 'wall';
    return 'floor';
  })
);
cam[2][2] = 'water';
cam[2][3] = 'water_poison';
cam[2][4] = 'lava';
cam[3][2] = 'pit';
cam[3][3] = 'grass';
cam[3][4] = 'floor_cloud';

d.colunasGrid = 7;
d.linhasGrid = 7;
d.matrizTiles = mat;
d.mapaAtual = { matriz: mat, salas: [] };
t.definirCamada(cam);

console.log('=== 1. Metadados canonicos dos 9 terrenos ===');
assert(d.terrenoTipo(0, 0) === 'unbreakable', 'borda e unbreakable');
assert(d.terrenoTipo(3, 4) === 'wall', 'parede interna e wall');
assert(d.terrenoTipo(2, 2) === 'water', '(2,2) e water');
assert(d.terrenoTipo(3, 2) === 'water_poison', '(3,2) e water_poison');
assert(d.terrenoTipo(4, 2) === 'lava', '(4,2) e lava');
assert(d.terrenoTipo(2, 3) === 'pit', '(2,3) e pit');
assert(d.terrenoTipo(3, 3) === 'grass', '(3,3) e grass');
assert(d.terrenoTipo(4, 3) === 'floor_cloud', '(4,3) e floor_cloud');
assert(d.tileBloqueiaDiagonal(3, 4) === true && d.tileBloqueiaDiagonal(0, 0) === true, 'wall e unbreakable bloqueiam diagonal');
assert(d.tileBloqueiaDiagonal(2, 2) === false && d.tileBloqueiaDiagonal(4, 2) === false && d.tileBloqueiaDiagonal(2, 3) === false, 'water/lava/pit nao bloqueiam diagonal');
assert(d.tileBloqueiaLuz(3, 3) === true && d.tileBloqueiaLuz(2, 2) === false, 'grass bloqueia luz, water nao');

console.log('=== 2. Mobility e verificarChaoCaminhavel ===');
const pika = { nome: 'Pikachu', tiposElementais: ['ELETRICO'], gridX: 1, gridY: 1 };
const squirtle = { nome: 'Squirtle', tiposElementais: ['AGUA'], gridX: 1, gridY: 2 };
const charmander = { nome: 'Charmander', tiposElementais: ['FOGO'], gridX: 1, gridY: 3 };
const dratini = { nome: 'Dratini', tiposElementais: ['DRAGAO'], gridX: 1, gridY: 4 };
const pidgey = { nome: 'Pidgey', tiposElementais: ['NORMAL', 'VOADOR'], gridX: 1, gridY: 5 };
const gastly = { nome: 'Gastly', tiposElementais: ['FANTASMA'], intrinsic: 'levitate', gridX: 5, gridY: 1 };
const gengar = { nome: 'Gengar', tiposElementais: ['FANTASMA'], intrinsic: 'cursed_body', gridX: 5, gridY: 2 };
const pikaScarf = { nome: 'PikachuScarf', tiposElementais: ['ELETRICO'], equipadoItem: 'held_mobile_scarf', gridX: 5, gridY: 3 };

assert(d.verificarChaoCaminhavel(3, 3, pika) === true, 'Pikachu passa em grass');
assert(d.verificarChaoCaminhavel(2, 2, pika) === false, 'Pikachu e bloqueado por water');
assert(d.verificarChaoCaminhavel(4, 2, pika) === false, 'Pikachu e bloqueado por lava');
assert(d.verificarChaoCaminhavel(2, 3, pika) === false, 'Pikachu e bloqueado por pit');
assert(d.verificarChaoCaminhavel(3, 4, pika) === false, 'Pikachu e bloqueado por wall');
assert(d.verificarChaoCaminhavel(2, 2, null) === false && d.verificarChaoCaminhavel(3, 3, null) === true, 'spawn sem ator so aceita BlockType=0');

assert(d.verificarChaoCaminhavel(2, 2, squirtle) === true && d.verificarChaoCaminhavel(3, 2, squirtle) === true, 'Agua atravessa water e water_poison');
assert(d.verificarChaoCaminhavel(4, 2, squirtle) === false, 'Agua nao atravessa lava');
assert(d.verificarChaoCaminhavel(4, 2, charmander) === true && d.verificarChaoCaminhavel(2, 2, charmander) === false, 'Fogo atravessa lava e nao agua');
assert(d.verificarChaoCaminhavel(2, 2, dratini) === true && d.verificarChaoCaminhavel(4, 2, dratini) === true && d.verificarChaoCaminhavel(2, 3, dratini) === false, 'Dragao atravessa water+lava e nao pit');
assert(d.verificarChaoCaminhavel(2, 2, pidgey) === true && d.verificarChaoCaminhavel(4, 2, pidgey) === true && d.verificarChaoCaminhavel(2, 3, pidgey) === true, 'Voador atravessa water+lava+pit');
assert(d.verificarChaoCaminhavel(3, 4, gengar) === true && d.verificarChaoCaminhavel(0, 0, gengar) === false, 'Fantasma atravessa wall mas nunca unbreakable');
assert(d.verificarChaoCaminhavel(2, 3, gastly) === true && d.verificarChaoCaminhavel(3, 4, gastly) === true, 'Gastly (Fantasma+Levitate) atravessa pit e wall');
assert(d.verificarChaoCaminhavel(3, 4, pikaScarf) === true && d.verificarChaoCaminhavel(2, 3, pikaScarf) === true, 'Mobile Scarf concede mobilidade All');

// Gravidade anula Flying/Levitate
window.mapStatus = { temGravidade: () => true, temMagicRoom: () => false };
assert(d.verificarChaoCaminhavel(2, 3, pidgey) === false, 'Gravidade impede Voador sobre pit');
assert(d.verificarChaoCaminhavel(2, 3, gastly) === false, 'Gravidade impede Levitate sobre pit');
window.mapStatus = { temGravidade: () => false, temMagicRoom: () => true };
assert(d.verificarChaoCaminhavel(3, 4, pikaScarf) === false, 'Magic Room desativa Mobile Scarf');
window.mapStatus = null;

console.log('=== 3. LandedOnTiles ===');
// Water apaga burn
const queimado = { nome: 'Squirtle', tiposElementais: ['AGUA'], statusAtual: 'burn', statusMajor: 'burn' };
assert(t.aplicarLandedOnTiles(queimado, 2, 2) === 'water_extinguish' && !queimado.statusAtual, 'Water remove status burn ao pisar');

// Water_poison envenena nao-Poison, ignora Poison
const alvoAgua = { nome: 'Squirtle', tiposElementais: ['AGUA'], hpAtual: 50, obterVidaMaxima: () => 50 };
assert(t.aplicarLandedOnTiles(alvoAgua, 3, 2) === 'water_poison_applied' && alvoAgua.statusAtual === 'poison', 'water_poison aplica poison');
const alvoVen = { nome: 'Tentacool', tiposElementais: ['AGUA', 'VENENOSO'], hpAtual: 50, obterVidaMaxima: () => 50 };
assert(t.aplicarLandedOnTiles(alvoVen, 3, 2) === null && !alvoVen.statusAtual, 'water_poison nao envenena tipo Venenoso');

// Lava queima nao-Fire, ignora Fire
const alvoVoa = { nome: 'Pidgey', tiposElementais: ['VOADOR'], hpAtual: 50, obterVidaMaxima: () => 50 };
assert(t.aplicarLandedOnTiles(alvoVoa, 4, 2) === 'lava_burn_applied' && alvoVoa.statusAtual === 'burn', 'lava aplica burn em nao-Fogo');
const alvoFogo = { nome: 'Charmander', tiposElementais: ['FOGO'], hpAtual: 50, obterVidaMaxima: () => 50 };
assert(t.aplicarLandedOnTiles(alvoFogo, 4, 2) === null && !alvoFogo.statusAtual, 'lava nao queima tipo Fogo');

// Wall drena 800 de fome no lider (2 passos em wall = 1600/1000 -> -1 ponto e resto 600)
const liderGhost = { nome: 'Gengar', tiposElementais: ['FANTASMA'], belly: 100, barriga: 100, fullnessRemainder: 0 };
window.player = liderGhost;
t.aplicarLandedOnTiles(liderGhost, 3, 4);
assert(liderGhost.belly === 100 && liderGhost.fullnessRemainder === 800, '1 passo em wall acumula 800/1000 de fome');
t.aplicarLandedOnTiles(liderGhost, 3, 4);
assert(liderGhost.belly === 99 && liderGhost.fullnessRemainder === 600, '2 passos em wall drenam 1 ponto inteiro e deixam resto 600');

console.log('=== 4. ShotBlocked diagonal e projeteis sobre terrenos ===');
// Coloca alvo em (5,2) atras de water(2,2), water_poison(3,2), lava(4,2); dir 2 = Direita (+1,0)
const atirador = { nome: 'Heroi', gridX: 1, gridY: 2 };
const alvoAtrasAgua = { nome: 'Inimigo', gridX: 5, gridY: 2, estaMorrendo: false };
window.listaInimigos = [alvoAtrasAgua];
const tilesLinha = window.hitboxEngine._tilesLinha(atirador, 2, 5, { stopAtWall: true, vivos: [alvoAtrasAgua] });
assert(tilesLinha.some(p => p.x === 5 && p.y === 2), 'Projetil atravessa water, water_poison e lava ate o alvo em (5,2)');

// Diagonal dir 1 = SE (+1,+1) passando por quina de water(2,2) + floor(1,3) -> NAO bloqueia (BlockDiagonal=false)
const atirDiag = { nome: 'Heroi', gridX: 1, gridY: 2 };
const tilesDiagAgua = window.hitboxEngine._tilesLinha(atirDiag, 1, 2, { stopAtWall: true, blockedDiagonal: true, vivos: [] });
assert(tilesDiagAgua.some(p => p.x === 2 && p.y === 3), 'Quina diagonal de water nao bloqueia disparo (BlockDiagonal=false)');

// Diagonal dir 1 = SE (+1,+1) de (3,3) para (4,4) passando por quina de duas walls (4,3) e (3,4) -> BLOQUEIA
cam[3][4] = 'wall'; mat[3][4] = 1;
const tilesDiagWall = window.hitboxEngine._tilesLinha({ gridX: 3, gridY: 3 }, 1, 2, { stopAtWall: true, blockedDiagonal: true, vivos: [] });
assert(!tilesDiagWall.some(p => p.x === 4 && p.y === 4), 'Quina diagonal fechada por walls bloqueia disparo (BlockDiagonal=true)');
cam[3][4] = 'floor_cloud'; mat[3][4] = 0;

console.log('=== 5. Fisica de itens (ItemAllow / ItemLand / ItemDraw) ===');
window.itensChaoManager.itens = [];
assert(window.itensChaoManager.largarItemNoChao(1, 1, 'berry_oran') === true, 'Item pousa normalmente em floor');
assert(window.itensChaoManager.largarItemNoChao(2, 2, 'berry_oran') === true && t.itemDrawEm(2, 2) === 1, 'Item pousa em water com ItemDraw=Transparent (1)');
assert(window.itensChaoManager.largarItemNoChao(4, 2, 'berry_oran') === false, 'Item queima e desaparece na lava (ItemLand=Destroy)');
assert(window.itensChaoManager.largarItemNoChao(2, 3, 'berry_oran') === false, 'Item cai no abismo em pit (ItemLand=Fall)');
assert(window.itensChaoManager.largarItemNoChao(4, 3, 'berry_oran') === false, 'Item cai no abismo em floor_cloud (ItemLand=Fall)');
assert(window.itensChaoManager.largarItemNoChao(3, 4, 'berry_oran') === false && t.itemDrawEm(3, 4) === 2, 'Item proibido em wall (ItemAllow=Forbid, ItemDraw=Hide)');

console.log('=== 6. Renderizacao dos 6 terrenos especiais + alterarTerreno ===');
const fakeCtx = { fillStyle: '', fillRectCalls: 0, fillRect() { this.fillRectCalls++; } };
for (const [tipo, gx, gy] of [['water',2,2], ['water_poison',3,2], ['lava',4,2], ['pit',2,3], ['grass',3,3], ['floor_cloud',4,3]]) {
  d._desenharTerrenoEspecial(fakeCtx, tipo, gx, gy, gx * 24, gy * 24, 24);
}
assert(fakeCtx.fillRectCalls >= 15, `Renderizador desenhou os 6 terrenos especiais (${fakeCtx.fillRectCalls} fillRects)`);
assert(d.alterarTerreno(2, 2, 'floor') === true && d.terrenoTipo(2, 2) === 'floor', 'alterarTerreno sincroniza matrizTiles e window.terreno');
assert(d.alterarTerreno(0, 0, 'floor') === false && d.terrenoTipo(0, 0) === 'unbreakable', 'alterarTerreno nunca modifica unbreakable');

console.log(`\nResumo Terrenos Canonico: ${ok} OK, ${fail} falhas.`);
