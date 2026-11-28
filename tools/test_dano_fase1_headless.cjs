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

console.log('--- Tarefa 2: estagios de stat com base 4 ---');
const mult = (s) => window.statStageEngine.multiplicador(s);
assert(mult(0) === 1, 'estagio 0 = 1');
assert(mult(1) === 1.25, 'estagio +1 = 5/4');
assert(mult(2) === 1.5, 'estagio +2 = 6/4');
assert(mult(-1) === 0.8, 'estagio -1 = 4/5');
assert(mult(-3) === 4 / 7, 'estagio -3 = 4/7');
assert(dano({ estagioAtk: 1 }) === 17, 'estagio +1 em A = 25 e dano 17');

console.log('--- Tarefa 3: critico e piso do ataque basico ---');
Math.random = () => 0.1;
assert(calc({ critBoost: 1 }).critico === true, 'critBoost 1 com rolagem 1 critica (tabela 3/12)');
assert(calc({ critBoost: 0 }).critico === false, 'critBoost 0 nao critica com rolagem 1');
assert(calc({ critBoost: 4 }).critico === true, 'critBoost limitado a 4');
Math.random = () => 0.5;
const fraco = {
  nivelAtacante: 1, poderMagia: 1, atkFisicoUsuario: 1,
  defFisicaAlvo: 1000, tipoAtaque: 'NORMAL', tipo1Alvo: 'PEDRA'
};
assert(calc({ ...fraco, idGolpe: 0 }).valorDano === 0, 'ataque basico pode causar 0');
assert(calc({ ...fraco, idGolpe: 33 }).valorDano === 1, 'golpe comum mantem piso 1');
assert(calc({ ...fraco, idGolpe: undefined }).valorDano === 1, 'idGolpe ausente mantem piso 1');

console.log('--- Tarefa 4: multiplicadores de habilidade ---');
// Dados controlados para isolar o PinchEvent real de outros intrinsics.
window.GEN1_INTRINSIC_DATA = {
  overgrow: { ev: [{ h: 'OnActions', t: 'PinchEvent', PinchElement: 'grass' }] }
};
const atkPinch = { intrinsic: 'overgrow', hpAtual: 1, maxHp: 10 };
assert(window.abilities.pinchGolpe(atkPinch, 'PLANTA') === 2, 'Pinch = 2,0');
assert(window.abilities.modifyDamageDealt({ intrinsic: 'tinted_lens' }, null, { category: 1 }, 'FOGO', 10, { efetividade: 0.5 }).dano === 15, 'Tinted Lens = 1,5 uma vez');
assert(window.abilities.modifyDamageDealt({ intrinsic: 'adaptability' }, null, { category: 1 }, 'NORMAL', 100, { stab: 4 / 3 }).dano === 125, 'Adaptabilidade = 5/4');
assert(window.abilities.modifyAccuracy({ intrinsic: 'hustle' }, null, { category: 1 }, 100) === 100, 'Hustle sem penalidade de precisao');
assert(window.abilities.modifyAccuracy(null, null, {}, 200) === 200, 'sem teto superior em modifyAccuracy');
// O pacote de dano precisa levar idGolpe aos hooks: com dano base 1 e um
// multiplicador redutor, o piso so some se o hook souber que o golpe e basico.
const PACOTE_REDUTOR = { poderMagia: 6, atkFisicoUsuario: 20, defFisicaAlvo: 10, dadosGolpe: { category: 1 } };
const defensorMultiscale = { intrinsic: 'multiscale', hpAtual: 10, maxHp: 10 };
assert(calc({ ...PACOTE_REDUTOR, idGolpe: 0, alvoRef: defensorMultiscale }).valorDano === 0, 'modifyDamageTaken respeita piso zero no basico');
assert(calc({ ...PACOTE_REDUTOR, idGolpe: 33, alvoRef: defensorMultiscale }).valorDano === 1, 'modifyDamageTaken mantem piso 1 no golpe comum');
assert(calc({ ...PACOTE_REDUTOR, alvoRef: defensorMultiscale }).valorDano === 1, 'chamada legada sem idGolpe mantem piso 1');
// moveCategory() le category/categoria da ficha, entao o fixture fornece dadosGolpe.category.
window.GEN1_INTRINSIC_DATA.redutor_teste = { ev: [{ h: 'OnActions', t: 'MultiplyCategoryEvent', Category: 1, Numerator: 1, Denominator: 2 }] };
const atacanteRedutor = { intrinsic: 'redutor_teste' };
assert(calc({ ...PACOTE_REDUTOR, idGolpe: 0, atacanteRef: atacanteRedutor }).valorDano === 0, 'modifyDamageDealt respeita piso zero no basico');
assert(calc({ ...PACOTE_REDUTOR, idGolpe: 33, atacanteRef: atacanteRedutor }).valorDano === 1, 'modifyDamageDealt mantem piso 1 no golpe comum');

console.log('--- Tarefa 5: precisao com estagios e velocidade ---');
window.turnos = {
  getMovementSpeed: (ator) => (ator && Number.isFinite(ator.vel)) ? ator.vel : 1
};
const fichaPrec = (id, hitRate) => ({ id, hitRate, category: 1 });
const precisao = window.skillLogicEngine.calcularPrecisaoEfetiva.bind(window.skillLogicEngine);
assert(precisao({ vel: 1 }, { vel: 1 }, fichaPrec(33, 90)) === 90, 'precisao neutra = 90');
assert(precisao({ vel: 1, statStages: { acc: 1 } }, { vel: 1 }, fichaPrec(33, 90)) === 135, 'acc +1 = 135');
assert(precisao({ vel: 1 }, { vel: 1, statStages: { eva: 1 } }, fichaPrec(33, 90)) === 60, 'eva +1 = 60');
assert(precisao({ vel: 2 }, { vel: 1 }, fichaPrec(33, 90)) === 180, 'velocidade 2x = 180');
assert(precisao({ vel: 0 }, { vel: 1 }, fichaPrec(33, 90)) === 90, 'velocidade zero tem piso 1');
assert(precisao({ vel: 1, statStages: { acc: 6 } }, { vel: 1 }, fichaPrec(33, 90)) === 360, 'acc +6 = 360 (acima de 100)');
assert(precisao({ vel: 1 }, { vel: 1 }, fichaPrec(0, 90)) === 90, 'ataque basico usa hitRate e pode errar');
assert(precisao({ vel: 1 }, { vel: 1 }, fichaPrec(33, -1)) === 101, 'hitRate -1 continua acerto garantido');

console.log('Asserções: ' + total);
