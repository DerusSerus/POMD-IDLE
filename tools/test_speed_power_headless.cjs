// Teste headless de SpeedPowerEvent com velocidade efetiva de batalha.
// Uso: node tools/test_speed_power_headless.cjs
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

for (const relativo of ['src/combat/battleEventDispatcher.js', 'src/combat/battleEventHandlers.js']) {
    const codigo = fs.readFileSync(path.join(ROOT, relativo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + relativo);
}

const disp = window.battleEventDispatcher;
const criarCtx = (user, alvo, extra = {}) => ({
    atacante: user, alvo, basePower: 10, flags: {}, ...extra
});
const despachar = (ctx, reverse = false) => disp.despacharEvento(ctx, {
    $type: 'PMDC.Dungeon.SpeedPowerEvent, PMDC',
    Reverse: reverse
}, 'onActions');

window.turnos = { getMovementSpeed: (ator) => ator.velocidadeEfetiva };

const ctx = criarCtx(
    { velocidade: 0, velocidadeEfetiva: 3 },
    { velocidade: 0, velocidadeEfetiva: 0 }
);
const r = despachar(ctx);
assert(r.handled === true, 'o evento SpeedPowerEvent possui handler');
assert(ctx.basePower === 40, 'SpeedPowerEvent usa velocidade efetiva do atacante');

const ctxReverse = criarCtx(
    { velocidade: 0, velocidadeEfetiva: 0 },
    { velocidade: 0, velocidadeEfetiva: 3 }
);
despachar(ctxReverse, true);
assert(ctxReverse.basePower === 40, 'Reverse inverte a diferenca de velocidade efetiva');

const ctxInline = criarCtx(
    { velocidadeEfetiva: 3 },
    { velocidadeEfetiva: 0 },
    { flags: { basePowerInline: true } }
);
despachar(ctxInline);
assert(ctxInline.basePower === 10, 'basePowerInline preserva o poder definido na skill');

const turnosSalvo = window.turnos;
delete window.turnos;
const ctxFallback = criarCtx({ velocidade: 2 }, { velocidade: 0 });
despachar(ctxFallback);
assert(ctxFallback.basePower === 30, 'sem TurnManager, o handler usa a velocidade bruta do ator');
window.turnos = turnosSalvo;
