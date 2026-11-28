// Teste headless do sistema de status canônico (item 6 do ROADMAP)
// Uso: node tools/test_status_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// ---------- Stubs de navegador ----------
const logs = [];
global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 100; this.naturalHeight = 32; }
    set src(v) { this._src = v; } get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {} }),
    addEventListener: () => {}
};
global.navigator = {};
global.hud = {
    enviarMensagemLog: (m) => logs.push(String(m).replace(/<[^>]+>/g, '')),
    atualizarHPDisplay: () => {}
};
global.audio = { tocar: () => {} };
global.levelUpAberto = false;

function load(file) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    (0, eval)(code + '\n//# sourceURL=' + file);
}

load('data/skill_stats_auto_data.js');
load('data/skill_statuses_data.js');
load('data/skill_learnsets_data.js');
load('data/monsters_gen1_data.js');
load('data/monster_stats_data.js');
load('data/growth_tables_data.js');
load('src/data/speciesData.js');
load('src/combat/SkillData.js');
load('src/combat/combate.js');
load('src/combat/statusEngine.js');
load('src/combat/SkillLogic.js');
load('src/entities/entidades.js');
load('src/entities/player.js');
load('src/world/itensChao.js');

const assert = (cond, msg) => {
    if (!cond) { console.error('❌ FALHOU:', msg); process.exitCode = 1; }
    else console.log('✅ OK:', msg);
};

const xmlConfig = {
    Idle:   { width: 24, height: 32, frames: 2, durations: [8, 8] },
    Hurt:   { width: 24, height: 32, frames: 2, durations: [6, 6] },
    Attack: { width: 24, height: 32, frames: 2, durations: [6, 6], hitFrame: 1 }
};
const mkP = () => new global.Player(0, 0, 'Squirtle', xmlConfig);

// =========================================================================
// 1. Aplicação e exclusividade de MajorStatus
// =========================================================================
const p1 = mkP();
let r = window.statusEngine.aplicarStatus(p1, 'poison');
assert(r.ok === true, 'Poison aplicou');
assert(p1.statusAtual === 'poison', 'statusAtual = poison');
assert(p1.statusCount === 6, 'count de poison = 6');
r = window.statusEngine.aplicarStatus(p1, 'burn');
assert(p1.statusAtual === 'burn', 'Major replace: burn substituiu poison');
assert(logs.some(l => /substitu/i.test(l)), 'log de substituição de major registrado');
r = window.statusEngine.aplicarStatus(p1, 'sleep');
assert(p1.statusAtual === 'sleep', 'sleep substituiu burn');
r = window.statusEngine.aplicarStatus(p1, 'sleep');
assert(r.ok === false, 'SameStatusCheck: sleep já existente é recusado');

// =========================================================================
// 2. Imunidades de tipo
// =========================================================================
const p2 = new global.Player(1, 1, 'Charmander', xmlConfig); // FOGO
window.pika = p2; window.player = p2;
r = window.statusEngine.aplicarStatus(p2, 'burn');
assert(r.ok === false && r.motivo === 'tipo', 'Charmander (FOGO) imune a queimadura');
const p3 = new global.Player(2, 2, 'Bulbasaur', xmlConfig); // PLANTA/VENENOSO → imune a poison
window.pika = p3; window.player = p3;
r = window.statusEngine.aplicarStatus(p3, 'poison');
assert(r.ok === false && r.motivo === 'tipo', 'Bulbasaur (VENENOSO) imune a Envenenamento');
const p4 = new global.Player(3, 3, 'Squirtle', xmlConfig); // ÁGUA
window.pika = p4; window.player = p4;
r = window.statusEngine.aplicarStatus(p4, 'paralyze');
assert(r.ok === true, 'Squirtle (ÁGUA) não imune à paralisia');

// Inimigo selvagem com tipos (Gastly ghost/poison — imune a poison)
const inim = new global.InimigoSelvagem(4, 4, 'Gastly', xmlConfig);
console.log('     Gastly tipos:', JSON.stringify([inim.tipoElemental, inim.tipoElemental2]));
r = window.statusEngine.aplicarStatus(inim, 'poison');
assert(r.ok === false && r.motivo === 'tipo', 'Gastly (FANTASMA/VENENOSO) imune a poison');

// =========================================================================
// 3. Pode agir (Sleep/Freeze/Paralyze)
// =========================================================================
const p5 = mkP();
window.pika = p5; window.player = p5;
window.statusEngine.aplicarStatus(p5, 'sleep');
assert(window.statusEngine.podeAgir(p5, { silencioso: true }).pode === false, 'dormindo não age');
window.statusEngine.removerStatus(p5, 'sleep');
assert(window.statusEngine.podeAgir(p5, { silencioso: true }).pode === true, 'acordou e age');
window.statusEngine.aplicarStatus(p5, 'freeze');
assert(window.statusEngine.podeAgir(p5, { silencioso: true }).pode === false, 'congelado não age');
window.statusEngine.removerStatus(p5, 'freeze');
window.statusEngine.aplicarStatus(p5, 'paralyze');
assert(window.statusEngine.podeAgir(p5, { silencioso: true }).pode === true, 'paralisado: fase Recent=false, pode agir');
window.statusEngine.tickFimDaRodada(p5); // recent → true
assert(window.statusEngine.podeAgir(p5, { silencioso: true }).pode === false, 'paralisado: fase Recent=true, NÃO age');
window.statusEngine.tickFimDaRodada(p5); // recent → false
assert(window.statusEngine.podeAgir(p5, { silencioso: true }).pode === true, 'paralisado: voltando a poder agir');

// =========================================================================
// 4. Contadores e cura natural por rodada
// =========================================================================
const p6 = mkP();
window.statusEngine.aplicarStatus(p6, 'sleep');
window.statusEngine.tickInicioDeTurno(p6); // turno da aplicacao nao decrementa
for (let i = 0; i < 5; i++) window.statusEngine.tickInicioDeTurno(p6);
assert(p6.statusAtual === null, 'sleep expirou após 5 rodadas uteis de OnTurnStarts');
window.statusEngine.aplicarStatus(p6, 'paralyze');
for (let i = 0; i < 7; i++) window.statusEngine.tickFimDaRodada(p6);
assert(p6.statusAtual === null, 'paralyze expirou após 7 rodadas');
window.statusEngine.aplicarStatus(p6, 'freeze');
for (let i = 0; i < 5; i++) window.statusEngine.tickFimDaRodada(p6);
assert(p6.statusAtual === null, 'freeze expirou após 5 rodadas');

// =========================================================================
// 5. DoT: Veneno normal (1/8 por ação) vs Toxic (escalada)
// =========================================================================
const p7 = mkP();
const maxHp7 = p7.obterVidaMaxima();
window.statusEngine.aplicarStatus(p7, 'poison');
window.heroiHP = maxHp7;
window.statusEngine.registrarAgressao(p7); // golpe um: 2/16 = 1/8
const danoUm = maxHp7 - window.heroiHP;
assert(danoUm === Math.floor(maxHp7 * 2 / 16), `Attack tick poison = 1/8 (atual=${danoUm}, esp=${Math.floor(maxHp7 * 2 / 16)})`);

const p8 = mkP();
const maxHp8 = p8.obterVidaMaxima();
window.statusEngine.aplicarStatus(p8, 'poison_toxic');
window.heroiHP = maxHp8;
window.statusEngine.registrarAgressao(p8);
const antes1 = window.heroiHP;
assert(maxHp8 - antes1 === Math.floor(maxHp8 * 2 / 16), 'toxic primeiro tick igual');
assert(p8.statusTickCount === 4, 'toxic escalou 2→4 após ataque');
window.statusEngine.registrarAgressao(p8);
const antes2 = window.heroiHP;
assert(antes2 < antes1, 'segundo tick do toxic causa mais dano proporcional');
assert(p8.statusTickCount === 8, 'toxic escalou 4→8');

// 5b. Rodada idle (sem atacar) recebe tick reduzido (ReducedDamage)
const p9 = mkP();
const maxHp9 = p9.obterVidaMaxima();
window.statusEngine.aplicarStatus(p9, 'poison');
window.heroiHP = maxHp9;
p9.statusAttackedThisTurn = false; // não atacou
p9.statusWalkedThisTurn = false;
window.statusEngine.tickFimDaRodada(p9);
const danoIdle = maxHp9 - window.heroiHP;
assert(danoIdle === Math.floor(maxHp9 * 1 / 16), `Tick de rodada ociosa = 1/16 (${danoIdle})`);

// 5c. Queimadura: só causa dano no fim de turnos com ataque (PMDO canônico, AttackedThisTurnState)
const p10 = mkP();
const maxHp10 = p10.obterVidaMaxima();
window.statusEngine.aplicarStatus(p10, 'burn');
window.heroiHP = maxHp10;
window.statusEngine.registrarAgressao(p10);
window.statusEngine.tickFimDaRodada(p10);
const danoBurn = maxHp10 - window.heroiHP;
assert(danoBurn === Math.floor(maxHp10 / 8), `Burn tick 1/8 (${danoBurn})`);
// rodada completa sem ação → burn não dói
window.heroiHP = maxHp10;
window.statusEngine.tickFimDaRodada(p10);
assert(window.heroiHP === maxHp10, 'PMDO canônico: burn não dói em rodada sem ações (só com ataque)');

// =========================================================================
// 6. Queimadura reduz ataque físico para 2/3
// =========================================================================
const baseF = { nivelAtacante: 10, nivelDefensor: 10, poderMagia: 50, tipoAtaque: 'NORMAL', categoriaAtaque: 1, queimado: false, tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM', atkFisicoUsuario: 30, atkMagicoUsuario: 20, defFisicaAlvo: 15, defMagicaAlvo: 20 };
const dmgSem = window.combate.calcularDanoFinal({ ...baseF }).valorDano;
const dmgCom = window.combate.calcularDanoFinal({ ...baseF, queimado: true }).valorDano;
assert(dmgCom < dmgSem, `queimado reduz dano físico (${dmgSem} → ${dmgCom})`);

// =========================================================================
// 7. Fogo derrete gelo
// =========================================================================
const p11 = mkP();
window.statusEngine.aplicarStatus(p11, 'freeze');
const thawed = window.statusEngine.verificarDescongelamento(p11, 'fire');
assert(thawed === true && p11.statusAtual === null, 'golpe de fogo descongelou');
window.statusEngine.aplicarStatus(p11, 'freeze');
const sem = window.statusEngine.verificarDescongelamento(p11, 'water');
assert(sem === false && p11.statusAtual === 'freeze', 'golpe não-fogo não descongela');

// =========================================================================
// 8. Veneno reduz cura pela metade (RestoreHPMultEvent)
// =========================================================================
const p12 = mkP();
window.statusEngine.aplicarStatus(p12, 'poison');
window.heroiHP = 1;
logs.length = 0;
window.pika = p12; window.player = p12;
load('src/ui/menuBolsa.js');
window.inventarioJogador = [{ id: 'berry_oran', sprite: 'Berry_Oran', qtd: 1 }];
const HP0 = window.heroiHP;
window.itensChaoManager.usarItemDoInventario('berry_oran');
const ganho = window.heroiHP - HP0;
assert(ganho === 15, `cura de item pela metade por veneno (atual=${ganho})`);

// =========================================================================
// 9. Pecha cura a família inteira do veneno (poison E poison_toxic)
// =========================================================================
const p13 = mkP();
window.pika = p13; window.player = p13;
window.inventarioJogador = [{ id: 'berry_pecha', sprite: 'Pecha_Berry', qtd: 2 }];
// sem status → não consome
assert(window.itensChaoManager.usarItemDoInventario('berry_pecha') === false, 'Pecha com líder são é recusada');
assert(window.inventarioJogador.length === 1, 'Pecha não foi consumida quando recusada');
window.statusEngine.aplicarStatus(p13, 'poison_toxic');
window.heroiHP = 30;
assert(window.itensChaoManager.usarItemDoInventario('berry_pecha') === true, 'Pecha cura BURST envenenamento grave');
assert(p13.statusAtual === null, 'status limpo após Pecha');
assert(window.inventarioJogador.length === 1, 'Pecha foi consumida (restou 1 de 2)');

// =========================================================================
// 10. Skills com efeito adicional (da ROM) aplicadas no hit
// =========================================================================
assert(window.SKILLS_STATUSES && window.SKILLS_STATUSES['84'], 'Thunder Shock tem status mapeado');
assert(window.SKILLS_STATUSES['84'].status === 'paralyze', 'Thunder Shock → paralyze');
assert(window.SKILLS_STATUSES['52'].status === 'burn', 'Ember → burn');
assert(window.SKILLS_STATUSES['77'].status === 'poison', 'Poison Powder → poison');
console.log('SKILLS_STATUSES total mapeado:', Object.keys(window.SKILLS_STATUSES).length);

// 10b. Simulação de hit com rolagem: 200× Thunder Shock em alvo imune nunca aplica
const p14 = new global.Player(5, 5, 'Pikachu', xmlConfig);
window.pika = p14; window.player = p14;
p14.definirAnimacao = () => true;
const alvoF = new global.InimigoSelvagem(6, 6, 'Voltorb', xmlConfig); // elétrica (imune paralyze)
let aplicado = 0;
for (let i = 0; i < 50; i++) {
    window.statusEngine.rolarStatusEmHit(p14, alvoF, { status: 'paralyze', chance: 100 });
    if (alvoF.statusAtual === 'paralyze') { aplicado++; window.statusEngine.removerStatus(alvoF); }
}
assert(aplicado === 0, 'inimigo elétrico nunca recebe paralyze (imunidade)');

// =========================================================================
// 11. Poison⇄Toxic exclusividade recíproca (PreventStatusCheck)
// =========================================================================
const p15 = mkP();
window.statusEngine.aplicarStatus(p15, 'poison');
const r2 = window.statusEngine.aplicarStatus(p15, 'poison_toxic');
assert(r2.ok === false && r2.motivo === 'mesmo', 'toxic com poison pré-existente: recusado (MSG_POISON_ALREADY)');
window.statusEngine.removerStatus(p15, 'poison');
window.statusEngine.aplicarStatus(p15, 'poison_toxic');
const r3 = window.statusEngine.aplicarStatus(p15, 'poison');
assert(r3.ok === false && r3.motivo === 'mesmo', 'poison com toxic pré-existente: recusado');

// =========================================================================
// =========================================================================
// 12. Veneno/Toxic: dano TAMBÉM ao ANDAR (PMDO OnWalks → PoisonSingleEvent)
// =========================================================================
const p16 = mkP();
window.pika = p16; window.player = p16;
const maxHp16 = p16.obterVidaMaxima();
window.heroiHP = maxHp16;
window.statusEngine.aplicarStatus(p16, 'poison');
// Andar (registra o passo) — o líder perde HP
p16.statusWalkedThisTurn = false;
window.heroiHP = maxHp16;
const hpAntesAndando = window.heroiHP;
window.statusEngine.registrarMovimento(p16);
const danoAndando = hpAntesAndando - window.heroiHP;
assert(danoAndando === Math.floor(maxHp16 * 2 / 16), `Poison aplicou dano ao andar = 1/8 do HP (${danoAndando}, esp=${Math.floor(maxHp16 * 2 / 16)})`);

// Toxic também dá dano ao andar e escala
const p17 = mkP();
window.pika = p17; window.player = p17;
const maxHp17 = p17.obterVidaMaxima();
window.statusEngine.aplicarStatus(p17, 'poison_toxic');
window.heroiHP = maxHp17;
window.statusEngine.registrarMovimento(p17);
const antes17 = window.heroiHP;
window.statusEngine.registrarMovimento(p17);
assert(window.heroiHP < antes17, 'Toxic: segundo andar causa dano necessário (escalada funciona)');

// Não se move durante o dano de veneno:HP zero não gera negative stacking
const hero16Atual = window.heroiHP;

// Burn: NÃO dá dano ao andar (o PMDO só dispara BurnEvent depois de atacar)
const p18 = mkP();
window.pika = p18; window.player = p18;
const maxHp18 = p18.obterVidaMaxima();
window.heroiHP = maxHp18;
window.statusEngine.aplicarStatus(p18, 'burn');
window.statusEngine.registrarMovimento(p18);
assert(window.heroiHP === maxHp18, 'Burn não tira HP ao andar (só ao atacar)');
window.statusEngine.tickFimDaRodada(p18);
assert(window.heroiHP === maxHp18, 'PMDO canônico: roda sem ações não dói; só com ataque');

// =========================================================================
// 13. Sleep troca a sprite para deitada; acordar volta para Idle
// =========================================================================
const p19 = mkP();
// Stub definirAnimacao para verificar a chamada — o sleep pede a pose "Sleep"
const animChamadas = [];
p19.definirAnimacao = (nome, opcoes = {}) => { animChamadas.push({ nome, loop: !!opcoes.loop }); return true; };
window.statusEngine.aplicarStatus(p19, 'sleep');
assert(animChamadas.length > 0 && animChamadas.some(c => c.nome === 'Sleep' && c.loop === true), 'Aplicar sleep chama definirAnimacao("Sleep", loop=true)');
const antesRemover = animChamadas.length;
window.statusEngine.removerStatus(p19, 'sleep');
assert(animChamadas.length === antesRemover + 1 && animChamadas[animChamadas.length - 1].nome === p19.idleAnimName && animChamadas[animChamadas.length - 1].loop === true, 'Acordar devolve Idle em loop');

// Congelar não trava a sprite (o PMDO não troca sprite para gelo/fogo — só sleep)
const p20 = mkP();
const animChamadas20 = [];
p20.definirAnimacao = (nome, opcoes = {}) => { animChamadas20.push({ nome, loop: !!opcoes.loop }); return true; };
window.statusEngine.aplicarStatus(p20, 'freeze');
assert(!animChamadas20.some(c => c.nome === 'Sleep'), 'Freeze NÃO troca a sprite (o PMDO não troca)');

// =========================================================================
// 14. podeAgir bloqueia ataques/movimentos durante sleep/freeze/paralyze
// =========================================================================
const p21 = mkP();
window.statusEngine.aplicarStatus(p21, 'sleep');
assert(window.statusEngine.podeAgir(p21, { silencioso: true }).pode === false, 'Sleep bloqueia ações');
window.statusEngine.removerStatus(p21);
assert(window.statusEngine.podeAgir(p21, { silencioso: true }).pode === true, 'após acordar livre');

// =========================================================================
// 15. Contador de sleep em OnTurnStarts (fora do tick de fim de rodada)
// =========================================================================
const dormindo = { nome: 'Dormindo', statusAtual: 'sleep', statusCount: 3, hpAtual: 20, hpMaximo: 20 };
assert(typeof window.statusEngine.tickInicioDeTurno === 'function',
    'statusEngine expoe tickInicioDeTurno');
window.statusEngine.tickInicioDeTurno(dormindo);
assert(dormindo.statusCount === 2, 'sleep consome contador no inicio do turno');
window.statusEngine.tickFimDaRodada(dormindo);
assert(dormindo.statusCount === 2, 'sleep nao consome contador no fim da rodada');

const recem = { nome: 'Recem', statusAtual: null, statusCount: 0, hpAtual: 20, hpMaximo: 20 };
window.statusEngine.aplicarStatus(recem, 'sleep', { counter: 2 });
assert(recem.statusRecemAplicado === true, 'sleep aplicado marca o turno de aplicacao');
window.statusEngine.tickInicioDeTurno(recem);
assert(recem.statusCount === 2, 'status aplicado no proprio tick nao perde contador');
window.statusEngine.tickInicioDeTurno(recem);
assert(recem.statusCount === 1, 'no turno seguinte o contador de sleep decrementa');

// =========================================================================
// Resumo
// =========================================================================
if (process.exitCode) console.error('\n*** Alguns testes FALHARAM ***');
else console.log('\n*** TODOS OS TESTES DO SISTEMA DE STATUS PASSARAM ***');
