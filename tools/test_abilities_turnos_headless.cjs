// Teste headless dos hooks OnTurnStarts e OnTurnEnds das habilidades.
// Uso: node tools/test_abilities_turnos_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

global.window = globalThis;
window.hud = { enviarMensagemLog() {}, atualizarHPDisplay() {} };
window.listaAliados = [];
window.listaInimigos = [];
window.statStageEngine = {
    aplicarEstagio(ator, stat, delta) {
        if (!Array.isArray(ator._stages)) ator._stages = [];
        ator._stages.push({ stat, delta });
        return { ok: true, mudou: true };
    }
};
let climaAtual = null;
window.climaEngine = { get() { return climaAtual; } };
window.statusEngine = {
    removerStatus(ator) { ator.statusAtual = null; return true; }
};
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

const codigo = fs.readFileSync(path.join(ROOT, 'src/combat/abilities.js'), 'utf8');
(0, eval)(codigo + '\n//# sourceURL=src/combat/abilities.js');

assert(typeof window.abilities.onTurnEnds === 'function'
    && typeof window.abilities.onTurnStarts === 'function',
    'abilities expoe os hooks de inicio e fim de turno');

const setHP = function (alvo, valor) { this.hpAtual = (valor === undefined ? alvo : valor); };
const ator = {
    nome: 'Regenerador', intrinsic: 'regenerator', hpAtual: 10,
    obterVidaMaxima() { return 40; }, _setHP: setHP
};
window.abilities.onTurnEnds(ator, {});
assert(ator.hpAtual === 12, 'onTurnEnds aplica Regenerator uma vez');
window.abilities.onTurnEnds(ator, {});
assert(ator.hpAtual === 14, 'uma segunda chamada aplica Regenerator mais uma vez');

const curado = {
    nome: 'Curado', intrinsic: 'natural_cure', hpAtual: 40,
    obterVidaMaxima() { return 40; }, statusAtual: 'burn', _setHP: setHP
};
window.abilities.onTurnStarts(curado, {});
assert(curado.statusAtual === null, 'onTurnStarts aplica Natural Cure');

climaAtual = 'hail';
const slush = { nome: 'Slush', intrinsic: 'slush_rush', hpAtual: 40, obterVidaMaxima() { return 40; }, _setHP: setHP };
window.abilities.onTurnEnds(slush, {});
assert(slush._stages && slush._stages.length === 1
    && slush._stages[0].stat === 'spd' && slush._stages[0].delta === 1,
    'onTurnEnds aplica Slush Rush uma vez');

climaAtual = 'sunny';
const seco = { nome: 'Seco', intrinsic: 'dry_skin', hpAtual: 40, obterVidaMaxima() { return 40; }, _setHP: setHP };
window.abilities.onTurnEnds(seco, {});
assert(seco.hpAtual === 35, 'onTurnEnds drena 1/8 do HP com Dry Skin sob sol');
climaAtual = 'rain';
window.abilities.onTurnEnds(seco, {});
assert(seco.hpAtual === 40, 'onTurnEnds cura 1/8 do HP com Dry Skin sob chuva');
