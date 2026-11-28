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

// 2. Elegibilidade por tier (TurnState.cs:135-152). A tabela usa turnWait = 0
// para todas as velocidades; as duas divergencias aceitas sao verificadas a parte.
const TIERS = [
    TurnTier.TIER_0, TurnTier.TIER_1_4, TurnTier.TIER_1_3,
    TurnTier.TIER_1_2, TurnTier.TIER_2_3, TurnTier.TIER_3_4
];
const tabelaEsperada = {
    '-3': [true, false, false, false, false, false],
    '-2': [true, false, false, false, false, false],
    '-1': [true, false, false, false, false, false],
    '0': [true, false, false, false, false, false],
    '1': [true, false, false, false, false, false],
    '2': [true, false, true, false, true, false],
    '3': [true, true, false, true, false, true]
};
for (let velocidade = -3; velocidade <= 3; velocidade++) {
    const ator = criarAtor('v' + velocidade, 'Velocidade ' + velocidade, velocidade);
    const esperado = tabelaEsperada[String(velocidade)];
    for (let i = 0; i < TIERS.length; i++) {
        assert(t.canCharacterMoveOnTier(ator, TIERS[i]) === esperado[i],
            'velocidade ' + velocidade + ' no tier ' + TIERS[i] + ' segue a tabela canonica');
    }
}
const lentoEspera = criarAtor('lentoEspera', 'Lento com espera', -1);
lentoEspera.turnWait = 2;
// Divergencia aceita pelo dono do jogo: a faixa neutra local e -1..+1.
assert(t.canCharacterMoveOnTier(lentoEspera, TurnTier.TIER_0) === true,
    'divergencia aceita: velocidade -1 com turnWait 2 age no TIER_0');
const medioLocal = criarAtor('medioLocal', 'Medio local', 1);
assert(t.canCharacterMoveOnTier(medioLocal, TurnTier.TIER_1_2) === false,
    'divergencia aceita: velocidade +1 nao ganha turno extra no TIER_1_2');
const morto = criarAtor('morto', 'Morto', 3);
morto.dead = true;
assert(t.getEligibleTierList(morto).length === 0,
    'ator morto nao e elegivel em nenhum tier');
