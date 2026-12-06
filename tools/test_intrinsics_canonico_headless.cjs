// Suite headless canonica de Intrinsics/Habilidades do PMDO (Gen 1-9).
// Valida catalogo completo (298 intrinsics, 1010 especies, SkillStates),
// motor data-driven de hooks, auras ProximityEvent e integracao com combate/status/estagios.
// Uso: node tools/test_intrinsics_canonico_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

Math.random = () => 0.5;

global.window = globalThis;
global.Image = class {
  constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
  set src(v) { this._src = v; }
  get src() { return this._src; }
};
global.document = { getElementById: () => null, createElement: () => ({ style: {}, getContext: () => ({}) }), addEventListener: () => {} };
global.navigator = {};
global.hud = { enviarMensagemLog: () => {}, atualizarHPDisplay: () => {} };
global.audio = { tocar: () => {}, tocarSFX: () => {} };
window.listaAliados = [];
window.listaInimigos = [];
window.player = null;

function load(arquivo) {
  const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
  (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

load('data/gen1_intrinsics_data.js');
load('data/gen1_species_intrinsics.js');
load('src/combat/abilities.js');
load('src/combat/statStages.js');
load('src/combat/statusEngine.js');
load('src/combat/combate.js');

let okCount = 0;
let failCount = 0;
function assert(cond, msg) {
  if (cond) { console.log('OK: ' + msg); okCount++; }
  else { console.error('FALHOU: ' + msg); failCount++; process.exitCode = 1; }
}

const ab = window.abilities;
const stg = window.statStageEngine;
const se = window.statusEngine;
const cmb = window.combate;

const BASE = {
  nivelAtacante: 20,
  poderMagia: 60,
  categoriaAtaque: 1,
  tipoAtaque: 'NORMAL',
  tipo1Alvo: 'NORMAL',
  tipo2Alvo: 'NENHUM',
  atkFisicoUsuario: 40,
  atkMagicoUsuario: 40,
  defFisicaAlvo: 20,
  defMagicaAlvo: 20,
  tiposAtacante: [],
  idGolpe: 33
};
const calc = (patch) => cmb.calcularDanoFinal({ ...BASE, ...patch });

console.log('=== 1. Catalogo 298 intrinsics, 1010 especies e SkillStates ===');
const totalIntr = Object.keys(window.GEN1_INTRINSIC_DATA).length;
const releasedIntr = Object.values(window.GEN1_INTRINSIC_DATA).filter(x => x.r).length;
const totalSp = Object.keys(window.GEN1_SPECIES_INTRINSICS).length;
assert(totalIntr === 298, `catalogo tem 298 intrinsics (atual: ${totalIntr})`);
assert(releasedIntr === 240, `catalogo tem 240 intrinsics Released (atual: ${releasedIntr})`);
assert(totalSp >= 1010, `mapeamento tem >= 1010 especies (atual: ${totalSp})`);
assert(ab.speciesIntrinsics('cyndaquil')?.i1 === 'blaze', 'Gen 2 Cyndaquil mapeado para blaze');
assert(ab.speciesIntrinsics('mudkip')?.i1 === 'torrent', 'Gen 3 Mudkip mapeado para torrent');
assert(ab.speciesIntrinsics('shedinja')?.i1 === 'wonder_guard', 'Gen 3 Shedinja mapeado para wonder_guard');
assert(ab.speciesIntrinsics('chi_yu')?.i1 === 'beads_of_ruin', 'Gen 9 Chi-Yu mapeado para beads_of_ruin');
assert(ab.description('wonder_guard').length > 10, 'abilities.description retorna descricao canonica');
assert(window.SKILL_STATES_PMDO && window.SKILL_STATES_PMDO.FistState.includes(7), 'SKILL_STATES_PMDO identifica Fire Punch (7) como FistState');
assert(window.SKILL_STATES_PMDO && window.SKILL_STATES_PMDO.SoundState.includes(304), 'SKILL_STATES_PMDO identifica Hyper Voice (304) como SoundState');

console.log('=== 2. Conversao de elemento e Matchup ===');
assert(ab.modifyMoveElement({ intrinsic: 'aerilate' }, { id: 33 }, 'NORMAL') === 'VOADOR', 'Aerilate converte NORMAL para VOADOR');
assert(ab.modifyMoveElement({ intrinsic: 'pixilate' }, { id: 33 }, 'NORMAL') === 'FADA', 'Pixilate converte NORMAL para FADA');
assert(ab.modifyMoveElement({ intrinsic: 'refrigerate' }, { id: 33 }, 'NORMAL') === 'GELO', 'Refrigerate converte NORMAL para GELO');
assert(ab.modifyMoveElement({ intrinsic: 'galvanize' }, { id: 33 }, 'NORMAL') === 'ELÉTRICO', 'Galvanize converte NORMAL para ELETRICO');
assert(ab.modifyMoveElement({ intrinsic: 'normalize' }, { id: 52 }, 'FOGO') === 'NORMAL', 'Normalize converte FOGO para NORMAL');
assert(ab.modifyMoveElement({ intrinsic: 'liquid_voice' }, { id: 304 }, 'NORMAL') === 'ÁGUA', 'Liquid Voice converte golpe SoundState para AGUA');
assert(calc({ atacanteRef: { intrinsic: 'scrappy' }, tipoAtaque: 'NORMAL', tipo1Alvo: 'FANTASMA' }).valorDano > 0, 'Scrappy acerta Fantasma com Normal');
assert(calc({ atacanteRef: { intrinsic: 'none' }, tipoAtaque: 'NORMAL', tipo1Alvo: 'FANTASMA' }).isImune === true, 'Sem Scrappy, Normal nao acerta Fantasma');

console.log('=== 3. Multiplicadores ofensivos e SkillStates ===');
const baseDano = calc({ dadosGolpe: { id: 7, category: 1, basePower: 60 } }).valorDano;
const ironFistDano = calc({ atacanteRef: { intrinsic: 'iron_fist' }, dadosGolpe: { id: 7, category: 1, basePower: 60 } }).valorDano;
assert(ironFistDano > baseDano, `Iron Fist amplifica Fire Punch (${baseDano} -> ${ironFistDano})`);
const toughClawsDano = calc({ atacanteRef: { intrinsic: 'tough_claws' }, dadosGolpe: { id: 33, category: 1, basePower: 60 } }).valorDano;
assert(toughClawsDano > baseDano, `Tough Claws amplifica golpe ContactState (${baseDano} -> ${toughClawsDano})`);
const strongJawDano = calc({ atacanteRef: { intrinsic: 'strong_jaw' }, dadosGolpe: { id: 44, category: 1, basePower: 60 } }).valorDano;
assert(strongJawDano > baseDano, `Strong Jaw amplifica Bite (44) (${baseDano} -> ${strongJawDano})`);
const sharpDano = calc({ atacanteRef: { intrinsic: 'sharpness' }, dadosGolpe: { id: 163, category: 1, basePower: 60 } }).valorDano;
assert(sharpDano > baseDano, `Sharpness amplifica Slash (163) (${baseDano} -> ${sharpDano})`);
const sheerDano = calc({ atacanteRef: { intrinsic: 'sheer_force' }, dadosGolpe: { id: 53, category: 2, basePower: 60 }, categoriaAtaque: 2 }).valorDano;
const semSheerDano = calc({ dadosGolpe: { id: 53, category: 2, basePower: 60 }, categoriaAtaque: 2 }).valorDano;
assert(sheerDano > semSheerDano, `Sheer Force amplifica golpe com AdditionalEffectState (${semSheerDano} -> ${sheerDano})`);
assert(ab.modifySecondaryChance({ intrinsic: 'sheer_force' }, {}, { id: 53 }, 30) === 0, 'Sheer Force zera chance secundaria');
assert(ab.modifySecondaryChance({ intrinsic: 'serene_grace' }, {}, { id: 53 }, 30) === 60, 'Serene Grace dobra chance secundaria');
assert(ab.modifySecondaryChance({ intrinsic: 'none' }, { intrinsic: 'shield_dust' }, { id: 53 }, 30) === 0, 'Shield Dust zera chance secundaria inimiga');
assert(ab.modifySecondaryChance({ intrinsic: 'infiltrator' }, { intrinsic: 'shield_dust' }, { id: 53 }, 30) === 30, 'Infiltrator atravessa Shield Dust');

let climaAtual = 'sunny';
window.mapStatus = { obterClima: () => climaAtual, isStatusAtivo: (x) => x === climaAtual, definir: (id) => { climaAtual = id; } };
const baseSolSp = calc({ categoriaAtaque: 2, dadosGolpe: { id: 53, category: 2, basePower: 60 } }).valorDano;
const solarPowerDano = calc({ atacanteRef: { intrinsic: 'solar_power' }, categoriaAtaque: 2, dadosGolpe: { id: 53, category: 2, basePower: 60 } }).valorDano;
assert(solarPowerDano > baseSolSp, `Solar Power amplifica Especial sob sol (${baseSolSp} -> ${solarPowerDano})`);
climaAtual = 'sandstorm';
const basePedra = calc({ tipoAtaque: 'PEDRA', dadosGolpe: { id: 88, category: 1, basePower: 60 } }).valorDano;
const sandForceDano = calc({ atacanteRef: { intrinsic: 'sand_force' }, tipoAtaque: 'PEDRA', dadosGolpe: { id: 88, category: 1, basePower: 60 } }).valorDano;
assert(sandForceDano > basePedra, `Sand Force amplifica Pedra na sandstorm (${basePedra} -> ${sandForceDano})`);
climaAtual = null;

console.log('=== 4. Defesa, Imunidades, Mold Breaker, Unaware, Infiltrator, Corrosion ===');
const fogoBase = calc({ tipoAtaque: 'FOGO', dadosGolpe: { id: 52, category: 2, basePower: 60 }, categoriaAtaque: 2 }).valorDano;
const thickFatDano = calc({ alvoRef: { intrinsic: 'thick_fat', hpAtual: 100, maxHp: 100 }, tipoAtaque: 'FOGO', dadosGolpe: { id: 52, category: 2, basePower: 60 }, categoriaAtaque: 2 }).valorDano;
assert(thickFatDano === Math.floor(fogoBase / 2), `Thick Fat reduz dano de Fogo pela metade (${fogoBase} -> ${thickFatDano})`);
const iceScalesDano = calc({ alvoRef: { intrinsic: 'ice_scales', hpAtual: 100, maxHp: 100 }, categoriaAtaque: 2, dadosGolpe: { id: 52, category: 2, basePower: 60 } }).valorDano;
assert(iceScalesDano === Math.floor(fogoBase / 2), `Ice Scales reduz dano Especial pela metade (${fogoBase} -> ${iceScalesDano})`);
const wgNeutro = calc({ alvoRef: { intrinsic: 'wonder_guard', hpAtual: 1, maxHp: 1 }, tipoAtaque: 'NORMAL', tipo1Alvo: 'INSETO', tipo2Alvo: 'FANTASMA' });
assert(wgNeutro.isImune === true && wgNeutro.valorDano === 0, 'Wonder Guard bloqueia golpe nao super efetivo');
const wgSuper = calc({ alvoRef: { intrinsic: 'wonder_guard', hpAtual: 1, maxHp: 1 }, tipoAtaque: 'FOGO', tipo1Alvo: 'INSETO', tipo2Alvo: 'FANTASMA' });
assert(wgSuper.isImune === false && wgSuper.valorDano > 0, 'Wonder Guard permite golpe super efetivo');
const wgMold = calc({ atacanteRef: { intrinsic: 'mold_breaker' }, alvoRef: { intrinsic: 'wonder_guard', hpAtual: 1, maxHp: 1 }, tipoAtaque: 'NORMAL', tipo1Alvo: 'NORMAL' });
assert(wgMold.isImune === false && wgMold.valorDano > 0, 'Mold Breaker atravessa Wonder Guard');
const levMold = calc({ atacanteRef: { intrinsic: 'mold_breaker' }, alvoRef: { intrinsic: 'levitate', hpAtual: 50, maxHp: 50 }, tipoAtaque: 'TERRA', tipo1Alvo: 'NORMAL' });
assert(levMold.isImune === false && levMold.valorDano > 0, 'Mold Breaker atravessa Levitate');
const soundBlk = calc({ alvoRef: { intrinsic: 'soundproof', hpAtual: 50, maxHp: 50 }, dadosGolpe: { id: 304, category: 2, basePower: 60 }, categoriaAtaque: 2 });
assert(soundBlk.isImune === true, 'Soundproof bloqueia Hyper Voice (SoundState)');
const unawDefDano = calc({ alvoRef: { intrinsic: 'unaware' }, estagioAtk: 4 }).valorDano;
const normalBuffDano = calc({ estagioAtk: 4 }).valorDano;
assert(unawDefDano < normalBuffDano, `Unaware no defensor ignora +4 Atk do atacante (${normalBuffDano} -> ${unawDefDano})`);

const steelAlvo = { nome: 'Steelix', tiposElementais: ['METAL'], hpAtual: 100, obterVidaMaxima: () => 100 };
assert(se.aplicarStatus(steelAlvo, 'poison', { atacante: { intrinsic: 'none' }, silencioso: true }).ok === false, 'Metal e imune a veneno normalmente');
assert(se.aplicarStatus(steelAlvo, 'poison', { atacante: { intrinsic: 'corrosion' }, silencioso: true }).ok === true, 'Corrosion envenena tipo Metal');

const safeAlvo = { nome: 'AlvoSafe', tiposElementais: ['NORMAL'], volateis: { safeguard: { contador: 5 } }, hpAtual: 100, obterVidaMaxima: () => 100 };
assert(se.aplicarStatus(safeAlvo, 'burn', { atacante: { intrinsic: 'none' }, silencioso: true }).ok === false, 'Safeguard bloqueia Burn');
assert(se.aplicarStatus(safeAlvo, 'burn', { atacante: { intrinsic: 'infiltrator' }, silencioso: true }).ok === true, 'Infiltrator atravessa Safeguard');

console.log('=== 5. ProximityEvent / Auras ===');
const lider = { nome: 'Lider', intrinsic: 'none', gridX: 5, gridY: 5, hpAtual: 100, maxHp: 100, obterVidaMaxima: () => 100 };
const aliadoFG = { nome: 'Clefairy', intrinsic: 'friend_guard', gridX: 6, gridY: 5, hpAtual: 100, maxHp: 100, obterVidaMaxima: () => 100 };
const inimigoInt = { nome: 'Arbok', intrinsic: 'intimidate', gridX: 5, gridY: 6, hpAtual: 100, maxHp: 100, obterVidaMaxima: () => 100 };
window.player = lider;
window.listaAliados = [];
window.listaInimigos = [];
const danoSolo = calc({ atacanteRef: lider, alvoRef: { intrinsic: 'none', gridX: 5, gridY: 6, hpAtual: 100, maxHp: 100 } }).valorDano;
window.listaInimigos = [inimigoInt];
const danoIntimidado = calc({ atacanteRef: lider, alvoRef: inimigoInt }).valorDano;
assert(danoIntimidado < danoSolo, `Intimidate (ProximityEvent rad 1) reduz dano fisico adjacente (${danoSolo} -> ${danoIntimidado})`);

window.listaInimigos = [];
const danoRecebSolo = calc({ atacanteRef: { intrinsic: 'none', gridX: 4, gridY: 5 }, alvoRef: lider }).valorDano;
window.listaAliados = [aliadoFG];
const danoRecebFG = calc({ atacanteRef: { intrinsic: 'none', gridX: 4, gridY: 5 }, alvoRef: lider }).valorDano;
assert(danoRecebFG < danoRecebSolo, `Friend Guard (ProximityEvent rad 1) reduz dano em aliado (${danoRecebSolo} -> ${danoRecebFG})`);

const inimigoDarkrai = { nome: 'Darkrai', intrinsic: 'bad_dreams', gridX: 7, gridY: 5, hpAtual: 100, maxHp: 100, obterVidaMaxima: () => 100 };
lider.statusAtual = 'sleep';
lider.hpAtual = 80;
window.heroiHP = 80;
window.listaAliados = [];
window.listaInimigos = [inimigoDarkrai];
ab.onTurnEnds(lider, {});
assert(window.heroiHP === 68, `Bad Dreams (ProximityEvent rad 3) drena 1/8 MaxHP de alvo dormindo (80 -> ${window.heroiHP})`);

const aliadoSweet = { nome: 'Alcremie', intrinsic: 'sweet_veil', gridX: 6, gridY: 5, hpAtual: 100, maxHp: 100, obterVidaMaxima: () => 100 };
window.listaAliados = [aliadoSweet];
window.listaInimigos = [];
assert(ab.onBeforeStatusAdd(lider, 'sleep', { silencioso: true }).block === true, 'Sweet Veil protege aliado contra sleep');

console.log('=== 6. AfterActions, AfterBeingHits, OnStatusAdds, OnDeaths, OnMapStarts, Estagios ===');
climaAtual = null;
ab.afterAction({ nome: 'Groudon', intrinsic: 'drought' }, { id: 33, category: 1 });
assert(climaAtual === 'sunny', 'Drought ativa clima sunny em AfterActions');
ab.afterAction({ nome: 'TapuKoko', intrinsic: 'electric_surge' }, { id: 33, category: 1 });
assert(climaAtual === 'electric_terrain', 'Electric Surge ativa electric_terrain em AfterActions');

const atkPP = { nome: 'Pikachu', golpes: [{ id: 85, pp: 10 }], hpAtual: 80, maxHp: 80, obterVidaMaxima: () => 80 };
ab.afterBeingHit({ nome: 'Mewtwo', intrinsic: 'pressure', hpAtual: 100, maxHp: 100 }, atkPP, { dadosGolpe: { id: 85, category: 2 }, dano: 20, contact: false });
assert(atkPP.golpes[0].pp === 9, 'Pressure drena +1 PP extra do golpe do atacante');

const alvoAnger = { nome: 'Primeape', intrinsic: 'anger_point', hpAtual: 50, maxHp: 100, obterVidaMaxima: () => 100 };
ab.afterBeingHit(alvoAnger, atkPP, { dadosGolpe: { id: 33, category: 1 }, dano: 20, critico: true });
assert(stg.obterEstagio(alvoAnger, 'atk') === 6, 'Anger Point maximiza Atk (+6) ao receber critico');

const alvoJust = { nome: 'Lucario', intrinsic: 'justified', hpAtual: 50, maxHp: 100, obterVidaMaxima: () => 100 };
ab.afterBeingHit(alvoJust, atkPP, { dadosGolpe: { id: 44, category: 1, element: 'dark' }, tipoAtaquePt: 'SOMBRIO', dano: 10 });
assert(stg.obterEstagio(alvoJust, 'atk') === 1, 'Justified sobe +1 Atk ao receber golpe Sombrio');

// Contrary e Simple
const malamar = { nome: 'Malamar', intrinsic: 'contrary' };
stg.aplicarEstagio(malamar, 'atk', -1, { silencioso: true });
assert(stg.obterEstagio(malamar, 'atk') === 1, 'Contrary inverte -1 para +1');
const bidoof = { nome: 'Bidoof', intrinsic: 'simple' };
stg.aplicarEstagio(bidoof, 'def', 1, { silencioso: true });
assert(stg.obterEstagio(bidoof, 'def') === 2, 'Simple dobra +1 para +2');

// Synchronize e Steadfast
const syncUser = { nome: 'Espeon', intrinsic: 'synchronize', gridX: 5, gridY: 5, hpAtual: 80, maxHp: 80, obterVidaMaxima: () => 80, tiposElementais: ['PSIQUICO'] };
const syncFoe = { nome: 'Rattata', intrinsic: 'none', gridX: 7, gridY: 5, hpAtual: 80, maxHp: 80, obterVidaMaxima: () => 80, tiposElementais: ['NORMAL'] };
window.player = syncUser;
window.listaAliados = [];
window.listaInimigos = [syncFoe];
se.aplicarStatus(syncUser, 'burn', { silencioso: true });
assert(syncFoe.statusAtual === 'burn', 'Synchronize compartilha Burn com inimigo no raio 3');

const steadUser = { nome: 'Lucario', intrinsic: 'steadfast', hpAtual: 80, maxHp: 80, obterVidaMaxima: () => 80, tiposElementais: ['LUTADOR'] };
ab.onStatusAdded(steadUser, 'flinch', {});
assert(stg.obterEstagio(steadUser, 'spd') === 1, 'Steadfast sobe +1 Spd ao tomar flinch');

// Aftermath com e sem Damp
const mortoAfter = { nome: 'Voltorb', intrinsic: 'aftermath', gridX: 5, gridY: 5, hpAtual: 0, maxHp: 100, obterVidaMaxima: () => 100 };
const foePerto = { nome: 'Heroi', intrinsic: 'none', gridX: 6, gridY: 5, hpAtual: 100, maxHp: 100, obterVidaMaxima: () => 100 };
window.player = foePerto;
window.heroiHP = 100;
window.listaAliados = [];
window.listaInimigos = [mortoAfter];
ab.onDeath(mortoAfter, foePerto, {});
assert(window.heroiHP === 75, `Aftermath causa 1/4 MaxHP no inimigo adjacente (100 -> ${window.heroiHP})`);

const aliadoDamp = { nome: 'Psyduck', intrinsic: 'damp', gridX: 7, gridY: 5, hpAtual: 100, maxHp: 100, obterVidaMaxima: () => 100 };
window.heroiHP = 100;
window.listaAliados = [aliadoDamp];
ab.onDeath(mortoAfter, foePerto, {});
assert(window.heroiHP === 100, 'Damp impede explosao de Aftermath no raio 5');

// Pickup e Honey Gather
window.bolsaItens = [];
const meowth = { nome: 'Meowth', intrinsic: 'pickup' };
window.player = meowth;
const achado = ab.onMapStart(meowth, { forcarChance: true });
assert(!!achado && window.bolsaItens.length === 1, `Pickup coleta item no inicio do andar (${achado})`);
const combee = { nome: 'Combee', intrinsic: 'honey_gather' };
window.player = combee;
const mel = ab.onMapStart(combee, { forcarChance: true });
assert(mel === 'boost_nectar', 'Honey Gather coleta boost_nectar no inicio do andar');

// Soul-Heart
const magearna = { nome: 'Magearna', intrinsic: 'soul_heart', gridX: 5, gridY: 5, hpAtual: 100, maxHp: 100, obterVidaMaxima: () => 100 };
const caido = { nome: 'Alvo', gridX: 6, gridY: 5, hpAtual: 0, maxHp: 50, estaMorrendo: true };
window.player = magearna;
window.listaAliados = [];
window.listaInimigos = [caido];
ab.onFoeFainted(null, caido, {});
assert(stg.obterEstagio(magearna, 'spAtk') === 1, 'Soul-Heart sobe +1 SpAtk quando Pokemon cai no raio 5');

console.log(`\nResumo Intrinsics Canonico: ${okCount} OK, ${failCount} falhas.`);
