// Teste headless do coordenador central de turnos (src/turns/turnos.js).
// Uso: node tools/test_turnos_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

global.window = globalThis;
window.hud = { enviarMensagemLog() {}, atualizarHPDisplay() {} };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.requestAnimationFrame = () => {};
// O modulo agenda watchdogs ao ser carregado; no teste a simulacao e sincrona.
global.setTimeout = () => 0;
global.setInterval = () => 0;
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};

const codigo = fs.readFileSync(path.join(ROOT, 'src/turns/turnos.js'), 'utf8');
(0, eval)(codigo + '\n//# sourceURL=src/turns/turnos.js');

const criarAtor = (id, nome, movementSpeed = 0) => ({
    id, nome, gridX: 0, gridY: 0, hpAtual: 20, hp: 20, movementSpeed
});

const t = window.turnos;

assert(!!t, 'o modulo carregou e expos window.turnos');

const Faction = t.constructor.Faction;
const TurnTier = t.constructor.TurnTier;
assert(!!Faction && Faction.PLAYER === 0 && Faction.FRIEND === 1 && Faction.FOE === 2,
    'as facoes canonicas Player, Friend e Foe estao disponiveis');
assert(!!TurnTier && TurnTier.TIER_0 === 0 && TurnTier.TIER_3_4 === 5,
    'os seis tiers canonicos estao disponiveis');

const metodos = [
    'canCharacterMoveOnTier', 'getEligibleTierList', 'getTotalTurnSlots',
    'canActorTakeAnotherTurnThisRound', 'isEligibleToMove', 'consumirTurnoAtor',
    'regenerateTurnMap', 'moveToUsableTurn', '_finalizarRodadaInterna', 'obterResumoTurno'
];
for (const nome of metodos) {
    assert(typeof t[nome] === 'function', 'TurnManager expoe ' + nome);
}
assert(criarAtor('tmp', 'Temporario', 3).movementSpeed === 3,
    'o helper criarAtor aceita velocidade explicita');
