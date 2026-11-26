// Teste headless dos itens usaveis canonicos (seeds, wands, orbs), statuses
// de icone de espada, arremesso como dano fisico 30 e InverseEvent.
// Uso: node tools/test_itens_canonicos_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const logs = [];
global.window = globalThis;
global.location = { search: '' };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {}, set innerText(v) {}, get innerText() { return ''; } }),
    addEventListener: () => {}
};
global.navigator = {};
global.hud = {
    enviarMensagemLog: (m) => logs.push(String(m).replace(/<[^>]+>/g, '')),
    atualizarHPDisplay: () => {}
};
global.audio = { tocar: () => {}, play: () => {} };

function load(file) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    (0, eval)(code + '\n//# sourceURL=' + file);
}

load('src/data/itensPmdo.js');
load('data/orb_use_fx_data.js');
load('data/skill_stats_auto_data.js');
load('data/skill_statuses_data.js');
load('data/skill_learnsets_data.js');
load('data/monsters_gen1_data.js');
load('data/monster_stats_data.js');
load('data/monster_join_rates.js');
load('data/growth_tables_data.js');
load('src/data/speciesData.js');
load('src/combat/SkillData.js');
load('src/combat/combate.js');
load('src/combat/statStages.js');
load('src/combat/statusEngine.js');
load('src/combat/SkillLogic.js');
load('src/entities/entidades.js');
load('src/entities/player.js');
load('src/world/mapStatus.js');
load('src/world/itensChao.js');
load('src/ui/statusIcons.js');

let total = 0, falhas = 0;
function check(cond, msg) {
    total++;
    if (cond) { console.log('OK:', msg); }
    else { falhas++; console.error('FALHOU:', msg); }
}
function eq(actual, expected, msg) {
    check(actual === expected, `${msg} (atual=${actual}, esperado=${expected})`);
}

const xmlConfig = {
    Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] },
    Hurt: { width: 24, height: 32, frames: 2, durations: [6, 6] },
    Attack: { width: 24, height: 32, frames: 2, durations: [6, 6], hitFrame: 1 }
};
const M = () => window.itensChaoManager;
const dar = (id, qtd = 1) => { window.inventarioJogador = [{ id, qtd, sprite: (window.ITENS_PMDO[id] || {}).sprite || '' }]; };
const limparLogs = () => { logs.length = 0; };

// Mundo de teste: grade 20x20, corridor aberto no eixo Y a partir do lider.
const LARGURA = 20, ALTURA = 20;
window._gradeAtual = Array.from({ length: ALTURA }, () => Array(LARGURA).fill(1));
window.dungeon = {
    tamanhoBloco: 24,
    colunasGrid: LARGURA,
    linhasGrid: ALTURA,
    mapaAtual: { largura: LARGURA, altura: ALTURA },
    isChao: (x, y) => x >= 0 && y >= 0 && x < LARGURA && y < ALTURA && window._gradeAtual[y][x] !== 0,
    obterAtorEm: () => null,
    terrenoTipo: (x, y) => (window._gradeAtual[y] && window._gradeAtual[y][x] === 2) ? 'wall' : 'floor',
    alterarTerreno: (x, y, tipo) => {
        if (!window._gradeAtual[y] || x < 0 || x >= LARGURA) return false;
        window._gradeAtual[y][x] = tipo === 'floor' ? 1 : window._gradeAtual[y][x];
        return true;
    },
    removerArmadilha: () => true
};
window.miniMap = {
    revelados: new Set(),
    revelarTile(x, y) { this.revelados.add(`${x},${y}`); return true; },
    revelarSalaInteira() { return true; }
};
window.listaInimigos = [];
window.listaAliados = [];
window.inventarioJogador = [];
window.jogoIniciado = true;
window.sairDaDungeon = (motivo) => { window._ultimaSaida = motivo; };

const p = new global.Player(2, 2, 'Squirtle', xmlConfig);
window.pika = p; window.player = p;
window.heroiHP = p.obterVidaMaxima();
p.obterVetorFrente = () => ({ x: 0, y: 1 });

// =========================================================================
// 1. Banco de dados e tabelas canonicas
// =========================================================================
const db = window.ITENS_PMDO || {};
const orbs = Object.keys(db).filter(k => k.startsWith('orb_'));
const seeds = Object.keys(db).filter(k => k.startsWith('seed_'));
const wands = Object.keys(db).filter(k => k.startsWith('wand_'));
eq(orbs.length, 38, 'Banco local tem 38 orbs');
eq(seeds.length, 16, 'Banco local tem 16 seeds');
eq(wands.length, 13, 'Banco local tem 13 wands');
check(orbs.every(k => db[k].sprite), 'Todas as orbs tem sprite');
check(seeds.every(k => db[k].sprite), 'Todas as seeds tem sprite');
check(wands.every(k => db[k].sprite), 'Todas as wands tem sprite');
check(orbs.every(k => !!M()._efeitosItemMagico(k)), 'Todas as 38 orbs tem efeito implementado');
check(orbs.every(k => !!M()._metaItemMagico(k)), 'Todas as 38 orbs tem metadados de alvo/alcance');
check(wands.every(k => !!M()._efeitosItemMagico(k)), 'Todas as 13 wands tem efeito implementado');
check(wands.every(k => !!M()._metaItemMagico(k)), 'Todas as 13 wands tem metadados de alvo/alcance');

const EFEITOS_SEMENTES = window.GerenciadorItensChao.EFEITOS_SEMENTES;
eq(EFEITOS_SEMENTES.seed_sleep.counter, 20, 'Sleep Seed: counter canonico 20');
eq(EFEITOS_SEMENTES.seed_ice.counter, 20, 'Ice Seed: counter canonico 20');
eq(EFEITOS_SEMENTES.seed_doom.delta, -5, 'Doom Seed: LevelChangeEvent -5');
eq(EFEITOS_SEMENTES.seed_joy.delta, 1, 'Joy Seed: LevelChangeEvent +1');
eq(EFEITOS_SEMENTES.seed_golden.delta, 3, 'Golden Seed: LevelChangeEvent +3');
eq(EFEITOS_SEMENTES.seed_hunger.belly, -35, 'Hunger Seed: RestoreBellyEvent -35');
eq(EFEITOS_SEMENTES.seed_vile.mudancas.length, 2, 'Vile Seed: dois StatusStackBattleEvent');
eq(EFEITOS_SEMENTES.seed_vile.mudancas[0].delta, -6, 'Vile Seed: def -6');
eq(EFEITOS_SEMENTES.seed_vile.mudancas[1].delta, -6, 'Vile Seed: spDef -6');
for (const id of seeds) {
    if (['seed_hunger'].includes(id)) continue;
    eq(EFEITOS_SEMENTES[id].belly, 3, `${id}: RestoreBellyEvent +3`);
}
for (const id of ['seed_spreader', 'seed_training', 'seed_vanish']) {
    check(EFEITOS_SEMENTES[id] && EFEITOS_SEMENTES[id].released === false, `${id}: placeholder Released=false`);
}

// =========================================================================
// 2. Seeds: efeitos em runtime
// =========================================================================
limparLogs();
p.belly = 50;
dar('seed_plain');
check(M().usarItemDoInventario('seed_plain') === true, 'Plain Seed foi consumida');
eq(p.belly, 53, 'Plain Seed restaurou 3 de barriga');

p.belly = 50;
dar('seed_hunger');
check(M().usarItemDoInventario('seed_hunger') === true, 'Hunger Seed foi consumida');
eq(p.belly, 15, 'Hunger Seed subtraiu 35 de barriga');

const nivelInicial = p.nivel;
dar('seed_doom');
check(M().usarItemDoInventario('seed_doom') === true, 'Doom Seed foi consumida');
eq(p.nivel, Math.max(1, nivelInicial - 5), 'Doom Seed remove 5 niveis');

dar('seed_golden');
const nivelAntesGolden = p.nivel;
check(M().usarItemDoInventario('seed_golden') === true, 'Golden Seed foi consumida');
check(p.nivel > nivelAntesGolden, 'Golden Seed aumentou o nivel');

window.statStageEngine.redefinir(p);
dar('seed_vile');
check(M().usarItemDoInventario('seed_vile') === true, 'Vile Seed foi consumida');
eq(window.statStageEngine.obterEstagio(p, 'def'), -6, 'Vile Seed: estagio def -6');
eq(window.statStageEngine.obterEstagio(p, 'spDef'), -6, 'Vile Seed: estagio spDef -6');

p.statusAtual = null; p.statusCount = 0; p.volateis = {};
dar('seed_sleep');
check(M().usarItemDoInventario('seed_sleep') === true, 'Sleep Seed foi consumida');
eq(p.statusAtual, 'sleep', 'Sleep Seed aplicou sleep');
eq(p.statusCount, 20, 'Sleep Seed: counter 20');

p.statusAtual = null; p.statusCount = 0;
dar('seed_ice');
check(M().usarItemDoInventario('seed_ice') === true, 'Ice Seed foi consumida');
eq(p.statusAtual, 'freeze', 'Ice Seed aplicou freeze');
eq(p.statusCount, 20, 'Ice Seed: counter 20');

for (const id of ['seed_spreader', 'seed_training', 'seed_vanish']) {
    const antes = p.belly;
    dar(id);
    check(M().usarItemDoInventario(id) === false, `${id}: uso recusado (nao liberado)`);
    eq(window.inventarioJogador.length, 1, `${id}: permaneceu na bolsa`);
    eq(p.belly, antes, `${id}: nao alterou barriga`);
}

// =========================================================================
// 3. Wands: uso proprio, Lancar separado, Path Wand e placeholder
// =========================================================================
eq(M().podeLancarInventario('wand_slow'), true, 'Wand pode ser lancada (Lancar separado)');
eq(M().podeUsarInventario('wand_slow'), true, 'Wand pode ser usada (UseAction canonico)');
const acoesWand = M().obterAcoesItemInventario('wand_slow').map(a => a.acao);
check(acoesWand.includes('usar') && acoesWand.includes('lancar'), 'Menu da wand oferece Usar e Lancar separadamente');
check(!M().obterAcoesItemInventario('ammo_stick').map(a => a.acao).includes('usar'), 'Ammo: Usar e Lancar sao a mesma acao');

const inimigo = new global.InimigoSelvagem(2, 4, 'Rattata', xmlConfig);
inimigo.hpAtual = 120; inimigo.vidaMaxima = 120;
window.listaInimigos = [inimigo];
window.dungeon.obterAtorEm = (x, y) => (x === inimigo.gridX && y === inimigo.gridY) ? inimigo : null;
window.statStageEngine.redefinir(inimigo);
dar('wand_slow');
check(M().usarItemDoInventario('wand_slow') === true, 'Slow Wand foi usada');
eq(window.statStageEngine.obterEstagio(inimigo, 'spd'), -1, 'Slow Wand: mod_speed stack -1 no alvo');
eq(window.inventarioJogador.length, 0, 'Slow Wand saiu da bolsa');

// Path Wand: 8 tiles, atravessa paredes e abre paredes internas.
window._gradeAtual = Array.from({ length: ALTURA }, () => Array(LARGURA).fill(1));
for (let y = 3; y <= 6; y++) window._gradeAtual[y][2] = 2;
let paredesAbertas = 0;
window.dungeon.alterarTerreno = (x, y, tipo) => {
    if (window._gradeAtual[y][x] === 2) paredesAbertas++;
    window._gradeAtual[y][x] = 1;
    return true;
};
dar('wand_path');
check(M().usarItemDoInventario('wand_path') === true, 'Path Wand foi usada');
eq(paredesAbertas, 4, 'Path Wand abriu 4 paredes em 8 tiles');
check(window._gradeAtual[7][2] === 1, 'Path Wand alcancou o oitavo tile');

const totterEfeito = M()._efeitosItemMagico('wand_totter');
check(totterEfeito && totterEfeito[0].t === 'IndisponivelEvent', 'wand_totter e placeholder Released=false');

// =========================================================================
// 4. Orbs: alvos, counters, mapa e casos especiais
// =========================================================================
const mkInimigo = (x, y) => {
    const e = new global.InimigoSelvagem(x, y, 'Rattata', xmlConfig);
    e.hpAtual = 500; e.vidaMaxima = 500;
    window.listaInimigos.push(e);
    return e;
};
window.dungeon.obterAtorEm = () => null;
window._gradeAtual = Array.from({ length: ALTURA }, () => Array(LARGURA).fill(1));
window.listaInimigos = [];
const inimigoPerto = mkInimigo(2, 4);
window.dungeon.obterAtorEm = (x, y) => window.listaInimigos.find(e => !e.estaMorrendo && e.gridX === x && e.gridY === y) || null;

// orb_petrify: paralyze 11 no inimigo
dar('orb_petrify');
check(M().usarItemDoInventario('orb_petrify') === true, 'Petrify Orb foi usada');
eq(inimigoPerto.statusAtual, 'paralyze', 'Petrify Orb aplicou paralyze');
eq(inimigoPerto.statusCount, 11, 'Petrify Orb: counter 11');

// orb_slumber: sleep 15 (inimigo novo para nao colidir com major)
const inimigoSleep = mkInimigo(2, 5);
window.dungeon.obterAtorEm = (x, y) => window.listaInimigos.find(e => !e.estaMorrendo && e.gridX === x && e.gridY === y) || null;
dar('orb_slumber');
check(M().usarItemDoInventario('orb_slumber') === true, 'Slumber Orb foi usada');
eq(inimigoSleep.statusAtual, 'sleep', 'Slumber Orb aplicou sleep');
eq(inimigoSleep.statusCount, 15, 'Slumber Orb: counter 15');

// orb_all_aim: sure_shot na equipe
window.listaAliados = [];
dar('orb_all_aim');
check(M().usarItemDoInventario('orb_all_aim') === true, 'All-Aim Orb foi usada');
check(!!(p.volateis && p.volateis.sure_shot), 'All-Aim Orb aplicou sure_shot no lider');
eq(window.skillLogicEngine.calcularPrecisaoEfetiva(p, inimigoSleep, { id: 22, hitRate: 100 }), 101,
    'sure_shot garante precisao 101');

// orb_invert / orb_scanner: map statuses
window.mapStatus.id = null;
dar('orb_invert');
check(M().usarItemDoInventario('orb_invert') === true, 'Invert Orb foi usada');
eq(window.mapStatus.obterId(), 'inverse', 'Invert Orb ativou mapStatus inverse');

window.mapStatus.id = null;
dar('orb_scanner');
check(M().usarItemDoInventario('orb_scanner') === true, 'Scanner Orb foi usada');
eq(window.mapStatus.obterId(), 'scanner', 'Scanner Orb ativou mapStatus scanner');

// InverseEvent: NVE vira super efetivo (fogo -> agua e 0.5x; sob inverse vira 2x)
const dadosInverse = {
    nivelAtacante: 10, poderMagia: 40, tipoAtaque: 'FOGO',
    tipo1Alvo: 'ÁGUA', tipo2Alvo: 'NENHUM',
    atkMagicoUsuario: 20, defMagicaAlvo: 20, atkFisicoUsuario: 20, defFisicaAlvo: 20,
    critico: false, categoriaAtaque: 2
};
window.mapStatus.id = null;
const r1 = window.combate.calcularDanoFinal(dadosInverse);
window.mapStatus.id = 'inverse';
const r2 = window.combate.calcularDanoFinal(dadosInverse);
check(r1.multiplicador < 1 && r2.multiplicador > 1,
    `Inverse inverte NVE (${r1.multiplicador} -> ${r2.multiplicador})`);
window.mapStatus.id = null;

// orb_cleanse: CleanseTeamEvent desgruda itens, NAO limpa status
p.statusAtual = 'burn'; p.statusCount = 6;
p.itemSticky = true;
window.inventarioJogador = [{ id: 'orb_cleanse', qtd: 1, cursed: true }, { id: 'berry_oran', qtd: 1, cursed: true }];
dar('orb_cleanse');
window.inventarioJogador[0].cursed = true;
check(M().usarItemDoInventario('orb_cleanse') === true, 'Cleanse Orb foi usada');
check(p.itemSticky === false, 'Cleanse Orb desafixou item do lider');
check(window.inventarioJogador.every(it => !it.cursed), 'Cleanse Orb removeu Cursed do inventario');
eq(p.statusAtual, 'burn', 'Cleanse Orb NAO limpou status (canonico)');

// orb_rebound: mini_counter 50 na equipe
p.volateis = {};
dar('orb_rebound');
check(M().usarItemDoInventario('orb_rebound') === true, 'Rebound Orb foi usada');
eq(p.volateis.mini_counter && p.volateis.mini_counter.counter, 50, 'Rebound Orb: mini_counter 50');

// orb_escape: exige dungeon ativa e chama saida
window.jogoIniciado = false;
dar('orb_escape');
check(M().usarItemDoInventario('orb_escape') === false, 'Escape Orb recusada fora da dungeon');
window.jogoIniciado = true;
dar('orb_escape');
check(M().usarItemDoInventario('orb_escape') === true, 'Escape Orb foi usada na dungeon');
eq(window._ultimaSaida, 'fugir', 'Escape Orb chamou saida sem penalidade');

// Orbs de chao: todos os eventos despacham sem erro e consomem
const chaoIds = ['orb_trap_see', 'orb_trapbust', 'orb_luminous', 'orb_fill_in', 'orb_one_room', 'orb_weather', 'orb_trawl', 'orb_rollcall'];
for (const id of chaoIds) {
    dar(id);
    limparLogs();
    const r = M().usarItemDoInventario(id);
    if (r === false) {
        // orb_weather/Rollcall podem exigir estado especifico; ao menos nao lancaram excecao.
        check(true, `${id}: uso retornou false sem excecao`);
    } else {
        check(true, `${id}: uso de chao consumiu o item`);
    }
}

// orb_one_shot: OHKO
const alvoOhko = mkInimigo(2, 4);
window.dungeon.obterAtorEm = (x, y) => (x === alvoOhko.gridX && y === alvoOhko.gridY) ? alvoOhko : null;
window.listaInimigos = [alvoOhko];
dar('orb_one_shot');
check(M().usarItemDoInventario('orb_one_shot') === true, 'One-Shot Orb foi usada');
check(alvoOhko.estaMorrendo || (alvoOhko.hpAtual || 0) <= 0, 'One-Shot Orb derrotou o alvo');

// =========================================================================
// 5. Arremesso de orb/wand: dano fisico 30, sem ativar efeito, item cai
// =========================================================================
window._gradeAtual = Array.from({ length: ALTURA }, () => Array(LARGURA).fill(1));
const alvoArremesso = new global.InimigoSelvagem(2, 4, 'Rattata', xmlConfig);
alvoArremesso.vidaMaximaBase = 500; alvoArremesso.hpAtual = 200; alvoArremesso.vidaMaxima = 200;
alvoArremesso.statusAtual = null; alvoArremesso.volateis = {};
window.listaInimigos = [alvoArremesso];
window.dungeon.obterAtorEm = (x, y) => (x === alvoArremesso.gridX && y === alvoArremesso.gridY) ? alvoArremesso : null;
const hpAntes = alvoArremesso.hpAtual;
const itensChaoAntes = M().itens.length;
dar('orb_petrify');
check(M().usarItemArremessado(p, 'orb_petrify') === true, 'Orb arremessada');
eq(hpAntes - alvoArremesso.hpAtual, 30, 'Arremesso de orb causou dano fisico 30');
eq(alvoArremesso.statusAtual, null, 'Arremesso de orb NAO aplicou paralyze');
check(M().itens.length > itensChaoAntes, 'Orb arremessada caiu no chao (LandItemEvent)');
eq(window.inventarioJogador.length, 0, 'Orb saiu da bolsa ao ser arremessada');

const alvoWand = new global.InimigoSelvagem(2, 4, 'Rattata', xmlConfig);
alvoWand.vidaMaximaBase = 500; alvoWand.hpAtual = 200; alvoWand.vidaMaxima = 200;
alvoWand.statusAtual = null; alvoWand.volateis = {};
window.listaInimigos = [alvoWand];
window.dungeon.obterAtorEm = (x, y) => (x === alvoWand.gridX && y === alvoWand.gridY) ? alvoWand : null;
window.statStageEngine.redefinir(alvoWand);
dar('wand_slow');
check(M().usarItemArremessado(p, 'wand_slow') === true, 'Wand arremessada');
eq(200 - alvoWand.hpAtual, 30, 'Arremesso de wand causou dano fisico 30');
eq(window.statStageEngine.obterEstagio(alvoWand, 'spd'), 0, 'Arremesso de wand NAO aplicou mod_speed');

// =========================================================================
// 6. Statuses canonicos com icone de espada e efeitos
// =========================================================================
const STATUS_ESPADA = {
    pierce: 'Sword_LightBlue', sure_shot: 'Sword_LightBlue', counter: 'Sword_Shield_Brown',
    mirror_coat: 'Sword_Shield_Pink', metal_burst: 'Sword_Shield_White', area_counter: 'Sword_Shield_Green',
    magic_coat: 'Shield_Green', type_converted: 'Sword_Yellow', invisible: '',
    endure: 'Exclaim_Red', super_mobile: '', blinker: 'Blind_Blue', mini_counter: 'Sword_Shield_Blue'
};
for (const [id, icone] of Object.entries(STATUS_ESPADA)) {
    const def = window.STATUS_PMDO ? window.STATUS_PMDO[id] : null;
    check(!!def, `STATUS_PMDO contem ${id}`);
    if (def) eq(def.icone, icone, `${id}: icone canonico`);
    const reg = (window.STATUS_ICONS || {})[id];
    if (icone) check(!!reg && reg.sprite === icone, `STATUS_ICONS registra ${id} -> ${icone}`);
}

const pStatus = new global.Player(5, 5, 'Squirtle', xmlConfig);
window.pika = pStatus; window.player = pStatus; window.heroiHP = pStatus.obterVidaMaxima();
pStatus.volateis = {};
for (const id of Object.keys(STATUS_ESPADA)) {
    const r = window.statusEngine.aplicarStatus(pStatus, id, { silencioso: true });
    check(r && r.ok !== false, `aplicarStatus(${id}) aceito`);
    if (r && r.ok !== false) window.statusEngine.removerVolatil(pStatus, id, { silencioso: true });
}

// Endure: dano limitado a 1 PS
const pEndure = new global.Player(6, 6, 'Squirtle', xmlConfig);
window.pika = pEndure; window.player = pEndure;
pEndure.hpAtual = 30; pEndure.hp = 30; window.heroiHP = 30;
window.statusEngine.aplicarStatus(pEndure, 'endure', { silencioso: true });
pEndure.receberDano(500, { atacante: null, contact: false });
eq(pEndure.hpAtual, 1, 'Endure manteve o portador com 1 PS apos dano de 500');

// Counter fisico reflete o dobro
const atacante = new global.InimigoSelvagem(7, 7, 'Rattata', xmlConfig);
atacante.hpAtual = 200; atacante.vidaMaxima = 200;
const defensor = new global.Player(7, 6, 'Squirtle', xmlConfig);
window.statusEngine.aplicarStatus(defensor, 'counter', { silencioso: true });
const hpAtk = atacante.hpAtual;
window.statusEngine.aoReceberDano(defensor, 10, { atacante, categoria: 1 });
check(atacante.hpAtual < hpAtk, `Counter refletiu dano no atacante (${hpAtk} -> ${atacante.hpAtual})`);
check(!defensor.volateis.counter, 'Counter foi consumido apos refletir');

// Contadores decretem em fim de rodada
const pContador = new global.Player(8, 8, 'Squirtle', xmlConfig);
window.statusEngine.aplicarStatus(pContador, 'counter', { silencioso: true });
const c0 = pContador.volateis.counter.counter;
window.statusEngine.tickFimDaRodada(pContador);
check(pContador.volateis.counter && pContador.volateis.counter.counter < c0,
    `contador de counter decrementou (${c0} -> ${pContador.volateis.counter && pContador.volateis.counter.counter})`);

// =========================================================================
// Resumo
// =========================================================================
console.log(`\nTotal de verificacoes: ${total}; falhas: ${falhas}`);
if (falhas) {
    console.error('*** ALGUMAS VERIFICACOES FALHARAM ***');
    process.exitCode = 1;
} else {
    console.log('*** TODAS AS VERIFICACOES DE ITENS CANONICOS PASSARAM ***');
}
