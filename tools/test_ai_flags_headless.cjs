// Teste headless do enum AIFlags e do mapa canonico de tacticas (Task 1 da 2.1).
// Uso: node tools/test_ai_flags_headless.cjs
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

const modulo = path.join(ROOT, 'src/entities/aiFlags.js');
if (fs.existsSync(modulo)) {
    const codigo = fs.readFileSync(modulo, 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=src/entities/aiFlags.js');
}

const F = window.AIFlags || {};
const M = window.TATICAS_AI_CANONICAS || {};
const tem = (flags, bit) => typeof F.tem === 'function' && F.tem(flags, bit);

assert(F.TeamPartner === 1 && F.Cannibal === 2 && F.ItemGrabber === 4
    && F.ItemMaster === 8 && F.KnowsMatchups === 16 && F.AttackToEscape === 32
    && F.WontDisturb === 64 && F.TrapAvoider === 128 && F.PlayerSense === 256,
    'os nove bits do enum conferem com AIPlan.cs');
assert(Object.keys(M).length === 37,
    'os 37 IDs unicos dos 38 blocos de AIInfo.cs estao mapeados');

const stick = M.stick_together || {};
assert(tem(stick.flags, F.TeamPartner) && tem(stick.flags, F.ItemMaster)
    && tem(stick.flags, F.PlayerSense), 'stick_together tem as flags canonicas');

const wander = M.wander_normal || {};
assert(tem(wander.flags, F.AttackToEscape) && tem(wander.flags, F.WontDisturb)
    && !tem(wander.flags, F.TeamPartner), 'wander_normal nao e parceiro de equipe');

const thief = M.thief || {};
assert(tem(thief.flags, F.AttackToEscape), 'thief usa AttackToEscape');

const dumb = M.wander_dumb || {};
assert(dumb.flags != null && tem(dumb.flags, F.TrapAvoider),
    'wander_dumb carrega TrapAvoider sem erro');
