// Teste headless da aplicacao das AIFlags nos planos do motor (Task 2 da 2.1).
// Uso: node tools/test_ai_flags_comportamento_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

global.window = globalThis;
window.hud = { enviarMensagemLog() {} };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.requestAnimationFrame = () => {};
global.setTimeout = () => 0;
global.setInterval = () => 0;
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};

for (const rel of ['src/entities/aiFlags.js', 'src/entities/pokemonai.js']) {
    (0, eval)(fs.readFileSync(path.join(ROOT, rel), 'utf8') + '\n//# sourceURL=' + rel);
}

const F = window.AIFlags;
const M = window.TATICAS_AI_CANONICAS;

// --- 1. AITactic guarda as flags e as repassa aos planos -------------------
class PlanoStub {
    constructor() { this.flags = null; }
    executar() { return { tipo: 'WAIT' }; }
}
const planoStub = new PlanoStub();
const flagsStick = F.TeamPartner | F.PlayerSense;
const taticaTeste = new window.AITactic('teste', 'Teste', [planoStub], flagsStick);
assert(taticaTeste.flags === flagsStick, 'AITactic guarda as flags recebidas');
assert(planoStub.flags === flagsStick, 'AITactic repassa as flags ao plano sem flags proprias');
assert(window.AITactic.STICK_TOGETHER.flags === M.stick_together.flags,
    'stick_together recebe as flags canonicas');
assert(window.AITactic.WANDER_NORMAL.flags === M.wander_normal.flags,
    'wander_normal recebe as flags canonicas');

// --- Ambiente minimo de dungeon/motor --------------------------------------
let armadilha = null;
window.dungeon = {
    isChao() { return true; },
    verificarChaoCaminhavel() { return true; },
    obterArmadilha() { return armadilha; },
    obterTipoTerreno() { return 'floor'; }
};
window.skillDataBank = { obterFichaTecnica() { return { range: 1, charges: 20 }; } };
const padroes = [];
window.AIChoiceEngine = {
    escolher(pattern) { padroes.push(pattern); return { skillId: 33, valor: 10 }; },
    hasOffensivePotential() { return true; },
    canAttackTarget() { return true; },
    choiceEhStatusSemDano() { return false; }
};
const ai = {
    distanciaChebyshev(x1, y1, x2, y2) { return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2)); },
    calcularProximoPasso() { return { x: 2, y: 1, dx: 1, dy: 0 }; },
    podePisarTileIA() { return true; }
};
const ator = { gridX: 1, gridY: 1, equipadas: [33], hpAtual: 10, obterVidaMaxima() { return 10; } };
const alvo = { gridX: 2, gridY: 1, hpAtual: 10, obterVidaMaxima() { return 10; } };

// --- 2. KnowsMatchups usa SmartAttack (pattern 4 do canonico) --------------
padroes.length = 0;
new window.AttackFoesPlan({ attackPattern: 2, flags: F.None }).executar(ator, alvo, ai);
assert(padroes[0] === 2, 'sem KnowsMatchups o plano usa o padrao configurado');
padroes.length = 0;
new window.AttackFoesPlan({ attackPattern: 2, flags: F.KnowsMatchups }).executar(ator, alvo, ai);
assert(padroes[0] === 4, 'com KnowsMatchups o plano usa SmartAttack');

// --- 3. TrapAvoider bloqueia armadilha nao revelada ------------------------
armadilha = { revelada: false };
const planoComum = new window.AttackFoesPlan({ flags: F.None });
const planoSeguro = new window.AttackFoesPlan({ flags: F.TrapAvoider });
const motor = new window.PokemonAI(null);
assert(motor.podePisarTileIA(3, 1, ator, planoComum) === true,
    'sem TrapAvoider a armadilha nao revelada nao bloqueia o passo');
assert(motor.podePisarTileIA(3, 1, ator, planoSeguro) === false,
    'com TrapAvoider a armadilha nao revelada bloqueia o passo');
armadilha = null;

// --- 4. ItemGrabber habilita a coleta de item ------------------------------
window.itensNoChao = [{ id: 10, x: 2, y: 1 }];
const semPegar = new window.FindItemPlan({ flags: F.None }).executar(ator, null, ai);
assert(semPegar === null, 'sem ItemGrabber o plano nao coleta item');
const comPegar = new window.FindItemPlan({ flags: F.ItemGrabber }).executar(ator, null, ai);
assert(comPegar && comPegar.tipo === 'MOVE', 'com ItemGrabber o plano vai ate o item');
window.itensNoChao = [];

// --- 5. WontDisturb espera o alvo dormir em vez de ataca-lo ----------------
const alvoDormindo = { gridX: 2, gridY: 1, hpAtual: 10, statusAtual: 'sleep',
    obterVidaMaxima() { return 10; } };
const atqNormal = new window.AttackFoesPlan({ attackPattern: 2, flags: F.None })
    .executar(ator, alvoDormindo, ai);
assert(atqNormal && atqNormal.tipo === 'ATTACK', 'sem WontDisturb o alvo dormindo e atacado');
const atqCalmo = new window.AttackFoesPlan({ attackPattern: 2, flags: F.WontDisturb })
    .executar(ator, alvoDormindo, ai);
assert(atqCalmo && atqCalmo.tipo === 'WAIT', 'com WontDisturb o plano espera o alvo dormindo');

// --- 6. Cannibal permite atacar outro inimigo da mesma faccao -------------
const segundoInimigo = { gridX: 4, gridY: 4, hpAtual: 10, obterVidaMaxima() { return 10; } };
window.player = { gridX: 8, gridY: 8, hpAtual: 10, obterVidaMaxima() { return 10; } };
window.listaAliados = [];
window.listaInimigos = [ator, segundoInimigo];
ator.tatica = new window.AITactic('teste', 'Teste', [], F.None);
assert(motor.obterAlvosAceitaveis(ator).includes(segundoInimigo) === false,
    'sem Cannibal outro inimigo da mesma faccao nao e alvo');
ator.tatica = new window.AITactic('teste', 'Teste', [], F.Cannibal);
assert(motor.obterAlvosAceitaveis(ator).includes(segundoInimigo) === true,
    'com Cannibal outro inimigo da mesma faccao passa a ser alvo');

// --- 7. PlayerSense ignora alvo passivo que nao atacou primeiro ------------
const alvoPassivo = { gridX: 4, gridY: 4, hpAtual: 10, taticaId: 'weird_tree',
    obterVidaMaxima() { return 10; } };
window.listaAliados = [ator];
window.listaInimigos = [alvoPassivo];
ator.tatica = new window.AITactic('teste', 'Teste', [], F.None);
assert(motor.obterAlvosAceitaveis(ator).includes(alvoPassivo) === true,
    'sem PlayerSense o alvo passivo continua elegivel');
ator.tatica = new window.AITactic('teste', 'Teste', [], F.PlayerSense);
assert(motor.obterAlvosAceitaveis(ator).includes(alvoPassivo) === false,
    'com PlayerSense o alvo passivo sem last_targeted_by e ignorado');

// --- 8. AttackToEscape usa teleport (skill 100) quando ferido -------------
const atorFerido = { gridX: 1, gridY: 1, equipadas: [33, 100], hpAtual: 4,
    obterVidaMaxima() { return 10; } };
const fuga = new window.AttackFoesPlan({ attackPattern: 2, flags: F.AttackToEscape })
    .executar(atorFerido, alvo, ai);
assert(fuga && fuga.skillId === 100, 'com AttackToEscape usa teleport quando ferido');

// --- 9. ItemMaster permite usar o item equipado sem perguntar -------------
window.itensChaoManager = { usarItemEquipado() { return true; } };
const aliadoItem = { gridX: 1, gridY: 1, equipadoItem: 'orb_rebound', hpAtual: 4,
    obterVidaMaxima() { return 10; } };
window.player = { gridX: 1, gridY: 1, hpAtual: 10, obterVidaMaxima() { return 10; } };
aliadoItem.tatica = new window.AITactic('teste', 'Teste', [], F.None);
assert(motor._tentarUsarItemTatico(aliadoItem, window.player, null) === null,
    'sem ItemMaster o aliado nao usa o item equipado');
aliadoItem.tatica = new window.AITactic('teste', 'Teste', [], F.ItemMaster);
const usoItem = motor._tentarUsarItemTatico(aliadoItem, window.player, null);
assert(usoItem && usoItem.tipo === 'ITEM', 'com ItemMaster o aliado usa o item equipado');
