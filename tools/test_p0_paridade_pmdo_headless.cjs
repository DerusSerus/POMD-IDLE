// Teste headless consolidado das 8 correcoes criticas P0 de paridade PMDO (2026-12-06).
// Uso: node tools/test_p0_paridade_pmdo_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let total = 0;
let falhas = 0;
function ok(cond, msg) {
  total++;
  if (cond) console.log('OK: ' + msg);
  else { falhas++; console.error('FALHOU: ' + msg); }
}

global.window = globalThis;
global.location = { search: '' };
global.Image = class {
  constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
  set src(v) { this._src = v; }
  get src() { return this._src; }
};
global.document = {
  getElementById: () => null,
  createElement: () => ({
    width: 640, height: 480, style: {},
    classList: { toggle() {}, add() {}, remove() {} },
    appendChild() {},
    getContext: () => ({
      canvas: { width: 640, height: 480 },
      save() {}, restore() {}, fillRect() {}, drawImage() {},
      createPattern() { return null; }
    })
  }),
  addEventListener: () => {},
  head: { appendChild() {} }
};
global.navigator = {};
global.requestAnimationFrame = () => 0;
global.setTimeout = () => 0;
global.clearTimeout = () => {};
global.setInterval = () => 0;
const logs = [];
global.hud = {
  enviarMensagemLog: (m) => logs.push(String(m).replace(/<[^>]+>/g, '')),
  atualizarHPDisplay: () => {}
};
global.audio = { tocar() {}, tocarSFX() {}, pararBGM() {} };
global.audioManager = global.audio;

function load(rel) {
  const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  (0, eval)(code + '\n//# sourceURL=' + rel);
}

load('data/skill_stats_auto_data.js');
load('data/skills_battle_data_data.js');
load('data/skill_statuses_data.js');
load('data/skill_learnsets_data.js');
load('data/monsters_gen1_data.js');
load('data/monster_stats_data.js');
load('data/monster_join_rates.js');
load('data/growth_tables_data.js');
load('data/gen1_intrinsics_data.js');
load('data/gen1_species_intrinsics.js');
load('data/held_items_pmdo_data.js');
load('data/evolucoes_pmdo.js');
load('src/data/itensPmdo.js');
load('src/data/precosItensPmdo.js');
load('src/data/maxStackItensPmdo.js');
load('src/data/speciesData.js');
load('src/core/economiaPmdo.js');
load('src/combat/SkillData.js');
load('src/combat/battleEventDispatcher.js');
load('src/combat/battleEventHandlers.js');
load('src/combat/abilities.js');
load('src/combat/statStages.js');
load('src/combat/combate.js');
load('src/combat/statusEngine.js');
load('src/combat/SkillLogic.js');
load('src/combat/regen.js');
load('src/items/heldSystem.js');
load('src/world/timeLimit.js');
load('src/world/fome.js');
load('src/world/mapStatus.js');
load('src/world/climaEngine.js');
load('src/entities/entidades.js');
load('src/entities/player.js');
load('src/world/itensChao.js');
load('src/entities/aiFlags.js');
load('src/entities/aiChoices.js');
load('src/entities/pokemonai.js');
load('src/turns/turnos.js');
load('src/world/cidadeRegras.js');
load('src/world/cidadeEstado.js');

const xmlConfig = {
  Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] },
  Hurt: { width: 24, height: 32, frames: 2, durations: [6, 6] },
  Attack: { width: 24, height: 32, frames: 2, durations: [6, 6], hitFrame: 1 }
};

// =========================================================================
// 1. TimeLimit expulsa o jogador da dungeon ao completar fade
// =========================================================================
{
  const saidas = [];
  window.jogoIniciado = true;
  window._resultadoDerrotaDisparado = false;
  window.sairDaDungeon = (motivo, opcoes) => { saidas.push({ motivo, opcoes }); window.jogoIniciado = false; return true; };
  window.timeLimit.iniciar(1);
  window.timeLimit.tick();
  ok(window.resultadoSegmento === 'TimedOut', 'TimeLimit marca resultadoSegmento = TimedOut');
  const ctxMock = { canvas: { width: 640, height: 480 }, save() {}, restore() {}, fillRect() {} };
  for (let f = 0; f < 65; f++) window.timeLimit.desenhar(ctxMock);
  ok(saidas.length === 1 && saidas[0].motivo === 'derrota' && saidas[0].opcoes?.motivoDetalhe === 'TimedOut',
    'TimeLimit dispara sairDaDungeon(derrota, TimedOut) exatamente uma vez apos o fade');
}

// =========================================================================
// 2. Fome canonica (80/1000 so no lider) + Starvation em regen.js
// =========================================================================
{
  const lider = new global.Player(2, 2, 'Bulbasaur', xmlConfig);
  const inim = new global.InimigoSelvagem(8, 8, 'Charmander', () => xmlConfig);
  lider.belly = 100; lider.barriga = 100; lider.fullnessRemainder = 0;
  inim.belly = 100; inim.barriga = 100;
  window.player = lider;
  window.heroiHP = lider.obterVidaMaxima();
  window.listaInimigos = [inim];
  window.listaAliados = [];

  for (let i = 0; i < 25; i++) {
    window.fome.tickRodada(lider, { apenasLider: true });
    window.fome.tickRodada(inim, { apenasLider: true });
  }
  ok(lider.belly === 98, 'Lider perde exatamente 2 pontos de barriga em 25 rodadas (80/1000)');
  ok(inim.belly === 100, 'Inimigo nao sofre dreno passivo de barriga (apenasLider)');

  // Starvation: barriga 0 bloqueia regen e drena -6% MaxHP (min 1) mesmo em combate
  lider.belly = 0; lider.barriga = 0;
  const maxHp = lider.obterVidaMaxima();
  window.heroiHP = maxHp;
  window.turnos.estaEmCombate = () => true;
  window.regen.aplicarRegeneracaoRodada();
  const esperadoDano = Math.max(1, Math.floor((maxHp * 60) / 1000));
  ok(window.heroiHP === maxHp - esperadoDano, `Starvation drena ${esperadoDano} HP com barriga 0 mesmo em combate`);
  ok(window.regen.aplicarRegeneracao(lider, { aplicarFome: false }) === 0, 'Com barriga 0 nao ha regeneracao de HP');
}

// =========================================================================
// 3. AutoReviveEvent do Lider (seed_reviver -> seed_plain) em turnos.js
// =========================================================================
{
  const lider = new global.Player(2, 2, 'Pikachu', xmlConfig);
  window.player = lider;
  window.listaInimigos = [];
  window.listaAliados = [];
  window.jogoIniciado = true;
  window._resultadoDerrotaDisparado = false;
  let saiuPorDerrota = false;
  window.sairDaDungeon = () => { saiuPorDerrota = true; return true; };
  window.inventarioJogador = [{ id: 'seed_reviver', qtd: 1, sprite: 'Seed_Yellow' }];
  window.heroiHP = 0;
  window.turnos._jogoPronto = () => true;
  window.turnos.moveToUsableTurn(8);
  ok(!saiuPorDerrota, 'Lider com seed_reviver nao aciona derrota ao zerar HP');
  ok(window.heroiHP === lider.obterVidaMaxima(), 'Lider revive com HP maximo');
  ok(!window.inventarioJogador.some(i => i.id === 'seed_reviver'), 'seed_reviver foi consumida pelo lider');
  ok(window.inventarioJogador.some(i => i.id === 'seed_plain'), 'seed_plain foi gerada na bolsa');
}

// =========================================================================
// 4. MapStatus multi-slot + Magic Room + Wonder Room + Gravity + Fog
// =========================================================================
{
  window.mapStatus.limpar({ tudo: true, silencioso: true });
  window.mapStatus.aplicar('rain', 50, { silencioso: true });
  window.mapStatus.aplicar('thief', 9999, { silencioso: true });
  window.mapStatus.aplicar('scanner', 50, { silencioso: true });
  window.mapStatus.aplicar('gravity', 50, { silencioso: true });
  window.mapStatus.aplicar('magic_room', 50, { silencioso: true });
  window.mapStatus.aplicar('wonder_room', 50, { silencioso: true });
  ok(window.mapStatus.isStatusAtivo('rain')
    && window.mapStatus.isStatusAtivo('thief')
    && window.mapStatus.isStatusAtivo('scanner')
    && window.mapStatus.isStatusAtivo('gravity')
    && window.mapStatus.isStatusAtivo('magic_room')
    && window.mapStatus.isStatusAtivo('wonder_room'),
    'MapStatus mantem clima, thief, scanner, gravity e rooms simultaneamente');

  window.mapStatus.limpar({ silencioso: true }); // Defog
  ok(!window.mapStatus.isStatusAtivo('rain') && window.mapStatus.isStatusAtivo('thief') && window.mapStatus.isStatusAtivo('gravity'),
    'Defog remove apenas clima/terreno preservando thief e gravity');

  // Magic Room anula HeldSystem.modifyDamage
  const portador = { nome: 'Machop', equipadoItem: { id: 'held_black_belt' } };
  const multComMagic = window.HeldSystem.modifyDamage({ atacante: portador, alvo: {}, tipoAtaque: 'LUTADOR', categoriaAtaque: 1, efetividade: 1 });
  ok(multComMagic.total === 1, 'Magic Room anula multiplicadores de HeldSystem');
  window.mapStatus.remover('magic_room');
  const multSemMagic = window.HeldSystem.modifyDamage({ atacante: portador, alvo: {}, tipoAtaque: 'LUTADOR', categoriaAtaque: 1, efetividade: 1 });
  ok(multSemMagic.total > 1, 'Sem Magic Room, Black Belt volta a amplificar dano Lutador');

  // Gravity anula imunidade Terra em alvo Voador e amplia precisao (5/3)
  const rGrav = window.combate.calcularDanoFinal({
    nivelAtacante: 20, poderMagia: 80, tipoAtaque: 'TERRA', categoriaAtaque: 1,
    atkFisicoUsuario: 40, defFisicaAlvo: 20, tipo1Alvo: 'VOADOR', tipo2Alvo: 'NENHUM'
  });
  ok(rGrav.isImune === false && rGrav.valorDano > 0, 'Gravity permite golpe Terra acertar tipo Voador');
  const precGrav = window.skillLogicEngine.calcularPrecisaoEfetiva({}, {}, { id: 89, hitRate: 60 });
  ok(precGrav === 100, 'Gravity multiplica precisao por 5/3 (60 -> 100)');

  // Fog reduz precisao (2/3)
  window.mapStatus.remover('gravity');
  window.mapStatus.aplicar('fog', 50, { silencioso: true });
  const precFog = window.skillLogicEngine.calcularPrecisaoEfetiva({}, {}, { id: 33, hitRate: 90 });
  ok(precFog === 60, 'Fog reduz precisao para 2/3 (90 -> 60)');

  // Wonder Room troca Def fisica e Def especial
  const origRand = Math.random;
  Math.random = () => 0.5;
  const rWonder = window.combate.calcularDanoFinal({
    nivelAtacante: 20, poderMagia: 80, tipoAtaque: 'NORMAL', categoriaAtaque: 1,
    atkFisicoUsuario: 50, defFisicaAlvo: 100, defMagicaAlvo: 10, tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM'
  });
  window.mapStatus.remover('wonder_room');
  const rNormal = window.combate.calcularDanoFinal({
    nivelAtacante: 20, poderMagia: 80, tipoAtaque: 'NORMAL', categoriaAtaque: 1,
    atkFisicoUsuario: 50, defFisicaAlvo: 100, defMagicaAlvo: 10, tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM'
  });
  Math.random = origRand;
  ok(rWonder.valorDano > rNormal.valorDano * 5, 'Wonder Room faz golpe fisico usar SpDef (10) em vez de Def (100)');
  window.mapStatus.limpar({ tudo: true, silencioso: true });
}

// =========================================================================
// 5. StatusEngine multi-status (Major exclusivo + secundarios coexistentes)
// =========================================================================
{
  const alvo = new global.Player(2, 2, 'Squirtle', xmlConfig);
  window.statusEngine.aplicarStatus(alvo, 'burn', { silencioso: true });
  window.statusEngine.aplicarStatus(alvo, 'reflect', { silencioso: true });
  window.statusEngine.aplicarStatus(alvo, 'light_screen', { silencioso: true });
  window.statusEngine.aplicarStatus(alvo, 'focus_energy', { silencioso: true });
  ok(window.statusEngine.temStatus(alvo, 'burn')
    && window.statusEngine.temStatus(alvo, 'reflect')
    && window.statusEngine.temStatus(alvo, 'light_screen')
    && window.statusEngine.temStatus(alvo, 'focus_energy'),
    'burn, reflect, light_screen e focus_energy coexistem simultaneamente');
  ok(window.statusEngine.temBarreira(alvo, 'blocksPhysical') && window.statusEngine.temBarreira(alvo, 'blocksSpecial'),
    'temBarreira detecta Reflect e Light Screen ao mesmo tempo');

  // Trocar major (burn -> sleep) mantem secundarios intactos
  window.statusEngine.aplicarStatus(alvo, 'sleep', { silencioso: true });
  ok(window.statusEngine.temStatus(alvo, 'sleep') && !window.statusEngine.temStatus(alvo, 'burn'),
    'Major sleep substituiu major burn');
  ok(window.statusEngine.temStatus(alvo, 'reflect') && window.statusEngine.temStatus(alvo, 'focus_energy'),
    'Substituicao de major preserva status secundarios');

  // Protect dura exatamente 3 rodadas (sem bug de decremento duplo)
  const pProt = new global.Player(3, 3, 'Squirtle', xmlConfig);
  window.statusEngine.aplicarStatus(pProt, 'protect', { silencioso: true });
  window.statusEngine.tickFimDaRodada(pProt);
  window.statusEngine.tickFimDaRodada(pProt);
  ok(window.statusEngine.temStatus(pProt, 'protect'), 'Protect ainda ativo apos 2 rodadas');
  window.statusEngine.tickFimDaRodada(pProt);
  ok(!window.statusEngine.temStatus(pProt, 'protect'), 'Protect expira exatamente na 3a rodada');
}

// =========================================================================
// 6. Combate: critico canonico, Battle Armor, Sniper, CrossCategory, DamageRecoil, RelativeEXP, Joy Seed
// =========================================================================
{
  const origRand = Math.random;
  Math.random = () => 0.5;
  const danoSemCrit = window.combate.calcularDanoFinal({
    nivelAtacante: 30, poderMagia: 80, tipoAtaque: 'NORMAL', categoriaAtaque: 1,
    atkFisicoUsuario: 60, defFisicaAlvo: 40, estagioAtk: -3, estagioDef: 3,
    tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM', critico: false
  });
  const danoComCrit = window.combate.calcularDanoFinal({
    nivelAtacante: 30, poderMagia: 80, tipoAtaque: 'NORMAL', categoriaAtaque: 1,
    atkFisicoUsuario: 60, defFisicaAlvo: 40, estagioAtk: -3, estagioDef: 3,
    tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM', critico: true
  });
  ok(danoComCrit.critico === true && danoComCrit.valorDano > danoSemCrit.valorDano * 3,
    'Critico ignora debuff de Atk (-3) e buff de Def (+3)');

  const danoBattleArmor = window.combate.calcularDanoFinal({
    nivelAtacante: 30, poderMagia: 80, tipoAtaque: 'NORMAL', categoriaAtaque: 1,
    atkFisicoUsuario: 60, defFisicaAlvo: 40, tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM',
    critico: true, alvoRef: { nome: 'Kabuto', intrinsic: 'battle_armor' }
  });
  ok(danoBattleArmor.critico === false, 'Battle Armor bloqueia golpe critico');

  const danoSniper = window.combate.calcularDanoFinal({
    nivelAtacante: 30, poderMagia: 80, tipoAtaque: 'NORMAL', categoriaAtaque: 1,
    atkFisicoUsuario: 60, defFisicaAlvo: 40, tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM',
    critico: true, intrinsicAtacante: 'sniper'
  });
  const danoCritNormal = window.combate.calcularDanoFinal({
    nivelAtacante: 30, poderMagia: 80, tipoAtaque: 'NORMAL', categoriaAtaque: 1,
    atkFisicoUsuario: 60, defFisicaAlvo: 40, tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM',
    critico: true
  });
  ok(danoSniper.valorDano > danoCritNormal.valorDano, 'Sniper eleva multiplicador critico para 2.5x');

  // CrossCategory (Psyshock id 473: Especial contra Defesa Fisica)
  const danoPsyshock = window.combate.calcularDanoFinal({
    idGolpe: 473, nivelAtacante: 30, poderMagia: 80, tipoAtaque: 'PSIQUICO', categoriaAtaque: 2,
    atkMagicoUsuario: 60, defFisicaAlvo: 10, defMagicaAlvo: 100, tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM'
  });
  const danoPsychic = window.combate.calcularDanoFinal({
    idGolpe: 94, nivelAtacante: 30, poderMagia: 80, tipoAtaque: 'PSIQUICO', categoriaAtaque: 2,
    atkMagicoUsuario: 60, defFisicaAlvo: 10, defMagicaAlvo: 100, tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM'
  });
  Math.random = origRand;
  ok(danoPsyshock.valorDano > danoPsychic.valorDano * 5, 'CrossCategory (Psyshock) usa Def fisica em vez de SpDef');

  // DamageRecoilEvent
  let danoRecuo = 0;
  const userRec = { nome: 'Staraptor', hpAtual: 50, receberDano(q) { danoRecuo += q; } };
  const rRec = window.battleEventDispatcher.despacharEvento(
    { atacante: userRec, danoTotal: 30 },
    { $type: 'PMDC.Dungeon.DamageRecoilEvent', Fraction: 3 },
    'afterActions'
  );
  ok(rRec.handled && danoRecuo === 10, 'DamageRecoilEvent aplica floor(dano/Fraction) = 10');
  let danoRockHead = 0;
  const userRH = { nome: 'Aerodactyl', intrinsic: 'rock_head', hpAtual: 50, receberDano(q) { danoRockHead += q; } };
  window.battleEventDispatcher.despacharEvento(
    { atacante: userRH, danoTotal: 30 },
    { $type: 'PMDC.Dungeon.DamageRecoilEvent', Fraction: 3 },
    'afterActions'
  );
  ok(danoRockHead === 0, 'Rock Head bloqueia DamageRecoilEvent');

  // HandoutRelativeExpEvent (nivel 5 ganha muito mais EXP que nivel 50 ao abater lv 20)
  const liderBaixo = new global.Player(1, 1, 'Bulbasaur', xmlConfig);
  liderBaixo.nivel = 5; liderBaixo.expAtual = 0;
  let expGanhoBaixo = 0;
  liderBaixo.ganharExp = (q) => { expGanhoBaixo += q; };
  window.player = liderBaixo;
  window.listaAliados = [];
  const inimExp1 = new global.InimigoSelvagem(2, 2, 'Bulbasaur', () => xmlConfig, 'wander_normal', 20);
  inimExp1.expYield = 100;
  inimExp1.morrer();

  const liderAlto = new global.Player(1, 1, 'Bulbasaur', xmlConfig);
  liderAlto.nivel = 50; liderAlto.expAtual = 0;
  let expGanhoAlto = 0;
  liderAlto.ganharExp = (q) => { expGanhoAlto += q; };
  window.player = liderAlto;
  const inimExp2 = new global.InimigoSelvagem(2, 2, 'Bulbasaur', () => xmlConfig, 'wander_normal', 20);
  inimExp2.expYield = 100;
  inimExp2.morrer();
  ok(expGanhoBaixo > expGanhoAlto * 2, `HandoutRelativeExpEvent escala por nivel (lv5=${expGanhoBaixo} > lv50=${expGanhoAlto})`);

  // seed_joy e seed_golden sobem 1 e 3 niveis
  const pJoy = new global.Player(1, 1, 'Pikachu', xmlConfig);
  window.player = pJoy;
  window.heroiHP = pJoy.obterVidaMaxima();
  window.inventarioJogador = [
    { id: 'seed_joy', qtd: 1, sprite: 'Seed_Yellow' },
    { id: 'seed_golden', qtd: 1, sprite: 'Seed_Gold' }
  ];
  const lvIni = pJoy.nivel;
  window.itensChaoManager.usarItemDoInventario('seed_joy', pJoy);
  ok(pJoy.nivel === lvIni + 1, 'seed_joy sobe exatamente 1 nivel');
  window.itensChaoManager.usarItemDoInventario('seed_golden', pJoy);
  ok(pJoy.nivel === lvIni + 4, 'seed_golden sobe exatamente 3 niveis');
}

// =========================================================================
// 7. IA FindItemPlan (dinheiro/bolsa/visao) + MobSpawnMovesOff + BossPlan
// =========================================================================
{
  window.dungeon = { tamanhoBloco: 24, colunasGrid: 20, linhasGrid: 20, isChao: () => true, verificarChaoCaminhavel: () => true };
  window.ouro = 100;
  window.inventarioJogador = [];
  window.itensNoChao = [{ id: 'money', isMoney: true, amount: 75, x: 5, y: 5 }];
  window.itensChaoManager.removerDoChao = (it) => {
    const idx = window.itensNoChao.indexOf(it);
    if (idx >= 0) { window.itensNoChao.splice(idx, 1); return true; }
    return false;
  };
  const aiInst = window.ia || window.pokemonAI || new window.PokemonAI();
  const aliadoMoney = { nome: 'Eevee', ehAliado: true, aliado: true, gridX: 5, gridY: 5, equipadoItem: null };
  const planMoney = new window.FindItemPlan({ includeMoney: true, flags: window.AIFlags.ItemGrabber });
  planMoney.executar(aliadoMoney, null, aiInst, {});
  ok(window.ouro === 175 && aliadoMoney.equipadoItem === null,
    'FindItemPlan coleta dinheiro em window.ouro sem equipar "money" no slot Held');

  // Visao Dark (raio 3): item a distancia 8 e ignorado
  window.visao = { iluminacaoAtual: 'Dark' };
  window.itensNoChao = [{ id: 'berry_oran', isMoney: false, x: 15, y: 5 }];
  const npcLonge = { nome: 'Rattata', ehInimigo: true, gridX: 5, gridY: 5, equipadoItem: null };
  const planItem = new window.FindItemPlan({ includeMoney: false, flags: window.AIFlags.ItemGrabber });
  ok(planItem.executar(npcLonge, null, aiInst, {}) === null,
    'FindItemPlan ignora item fora do alcance de visao (Dark)');
  window.visao = null;

  // MobSpawnMovesOff + BossPlan
  const boss = new global.InimigoSelvagem(4, 4, 'Charizard', () => xmlConfig, 'staged_boss', 36, [10, 52, 53, 89], null, ['MobSpawnMovesOff']);
  const insts = boss.skillInstances || {};
  const idSlot0 = boss.skillsEquipadas?.[0]?.id ?? boss.equipadas?.[0];
  const idSlot2 = boss.skillsEquipadas?.[2]?.id ?? boss.equipadas?.[2];
  ok(idSlot0 != null && insts[idSlot0]?.enabled !== false, 'MobSpawnMovesOff mantem slot 0 habilitado');
  ok(idSlot2 != null && (boss.skillsEquipadas?.[2]?.enabled === false || insts[idSlot2]?.enabled === false),
    'MobSpawnMovesOff desabilita slot >= 2 ao nascer');
  boss.hpAtual = Math.floor(boss.obterVidaMaxima() / 4);
  const bossPlan = new window.BossPlan({});
  bossPlan.executar(boss, null, aiInst, {});
  ok(boss._bossUnlockAllMoves === true && (boss.skillsEquipadas?.[2]?.enabled === true || insts[idSlot2]?.enabled === true),
    'BossPlan destrava golpes desligados por MobSpawnMovesOff abaixo de 50% HP');
}

// =========================================================================
// 8. Evolucao real com multiplos ramos e recalculo completo
// =========================================================================
{
  const ramosEevee = window.obterRamosEvolucaoPMDO('eevee');
  ok(ramosEevee.length === 8, 'EVOLUCOES_RAMOS_PMDO contem todos os 8 ramos do Eevee');

  const pEevee = new global.Player(1, 1, 'Eevee', xmlConfig);
  pEevee.nivel = 20;
  window.player = pEevee;
  window.listaAliados = [];
  window.baseAliados = [];
  window.ouro = 500;
  window.inventarioJogador = [{ id: 'evo_water_stone', qtd: 1, sprite: 'Evo_Water_Stone' }];
  const est = window.CidadeEstado.criar();
  const okEvo = window.CidadeRegras.regraEvoluir(est, 0);
  ok(okEvo === true && est.time[0].nome === 'Vaporeon', 'Eevee com Water Stone evolui para Vaporeon automaticamente');
  const hpAntes = pEevee.vidaMaximaBase;
  window.CidadeEstado.aplicar(est);
  ok(pEevee.nome === 'Vaporeon', 'Nome atualizado para Vaporeon no Player real');
  ok(pEevee.vidaMaximaBase > hpAntes, `Stats reais recalculados na evolucao (HP base ${hpAntes} -> ${pEevee.vidaMaximaBase})`);
  ok(Array.isArray(pEevee.tiposElementais) && pEevee.tiposElementais.some(t => /AGUA|ÁGUA/i.test(t)),
    'Tipos elementais atualizados para AGUA na evolucao para Vaporeon');
  ok(pEevee.dex === 134, 'Numero da Pokedex atualizado para 134 (Vaporeon)');
}

console.log(`TOTAL ${total} OK ${total - falhas} FALHOU ${falhas}`);
if (falhas) process.exit(1);
