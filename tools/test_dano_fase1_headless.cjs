// Teste headless da fase 1 de canonicidade de dano (PMDO).
// Uso: node tools/test_dano_fase1_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// Fixa a rolagem de dano em 95% (90 + floor(0.5*11)) para asserções determinísticas.
Math.random = () => 0.5;

global.window = globalThis;
global.Image = class {
  constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
  set src(v) { this._src = v; }
  get src() { return this._src; }
};
global.document = { getElementById: () => null, createElement: () => ({}), addEventListener: () => {} };
global.navigator = {};
global.hud = { enviarMensagemLog: () => {}, atualizarHPDisplay: () => {} };
global.audio = { tocar: () => {} };

function load(arquivo) {
  const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
  (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

load('data/skill_stats_auto_data.js');
load('data/skill_learnsets_data.js');
load('data/monsters_gen1_data.js');
load('data/monster_stats_data.js');
load('data/growth_tables_data.js');
load('src/data/speciesData.js');
load('src/combat/SkillData.js');
load('data/gen1_intrinsics_data.js');
load('data/gen1_species_intrinsics.js');
load('src/combat/combate.js');
load('src/combat/statStages.js');
load('src/combat/SkillLogic.js');
load('src/combat/abilities.js');

const BASE = {
  nivelAtacante: 10,
  poderMagia: 40,
  categoriaAtaque: 1,
  tipoAtaque: 'NORMAL',
  tipo1Alvo: 'NORMAL',
  tipo2Alvo: 'NENHUM',
  atkFisicoUsuario: 20,
  defFisicaAlvo: 10,
  tiposAtacante: [],
  idGolpe: 33
};
const calc = (patch) => window.combate.calcularDanoFinal({ ...BASE, ...patch });
const dano = (patch) => calc(patch).valorDano;

let total = 0;
function assert(condicao, mensagem) {
  if (condicao) { console.log('OK: ' + mensagem); total++; }
  else { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
}

console.log('--- Tarefa 1: escala de eficacia e STAB ---');
assert(dano({}) === 13, 'base neutra = 13');
assert(dano({ tiposAtacante: ['NORMAL'] }) === 17, 'STAB 4/3');
assert(dano({ tipoAtaque: 'FOGO', tipo1Alvo: 'PLANTA' }) === 19, 'super efetivo 1,5');
assert(dano({ tipoAtaque: 'FOGO', tipo1Alvo: 'PLANTA', tipo2Alvo: 'INSETO' }) === 29, 'duplo super efetivo 2,25');
assert(dano({ tipoAtaque: 'NORMAL', tipo1Alvo: 'PEDRA' }) === 6, 'pouco efetivo 0,5');
assert(dano({ tipoAtaque: 'NORMAL', tipo1Alvo: 'FANTASMA' }) === 0, 'imunidade = 0');
assert(dano({ tipoAtaque: 'FOGO', tipo1Alvo: 'PLANTA', superEfetivoExtra: ['PLANTA'] }) === 19, 'TypeSuperEvent usa 1,5');

window.mapStatus = { id: 'inverse', obterId: () => 'inverse' };
assert(dano({ tipoAtaque: 'FOGO', tipo1Alvo: 'PLANTA' }) === 6, 'inverse: super vira 0,5');
assert(dano({ tipoAtaque: 'NORMAL', tipo1Alvo: 'PEDRA' }) === 19, 'inverse: pouco efetivo vira 1,5');
window.mapStatus = null;

console.log('Asserções: ' + total);
