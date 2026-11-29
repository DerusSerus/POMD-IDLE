// Teste headless da cobertura de AdditionalEvent/AdditionalEndEvent (Task 3 da 2.1).
// Uso: node tools/test_additional_event_cobertura_headless.cjs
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

const battle = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/skills_battle_data.json'), 'utf8'));
const effects = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/skill_effects.json'), 'utf8'));

const comEstado = Object.entries(battle).filter(([, v]) =>
    JSON.stringify(v).includes('AdditionalEffectState'));
assert(comEstado.length === 145, 'o bundle tem 145 skills com AdditionalEffectState');

const semEvento = comEstado.filter(([, v]) => {
    const ev = JSON.stringify((v.data && v.data.events) || {});
    return !ev.includes('AdditionalEvent') && !ev.includes('AdditionalEndEvent');
});
assert(semEvento.length === 0,
    'todas as 145 tem evento em onHits ou afterActions: ' + JSON.stringify(semEvento.map(([id]) => id)));

const semChance = comEstado.filter(([id]) =>
    !(Array.isArray(effects[id]) && effects[id].some(e => e && Number(e.chance) > 0)));
assert(semChance.length === 0,
    'todas as 145 tem efeito com chance em skill_effects.json: ' + JSON.stringify(semChance.map(([id]) => id)));

const fases = { onHits: 0, afterActions: 0 };
for (const [, v] of comEstado) {
    const ev = (v.data && v.data.events) || {};
    if (JSON.stringify(ev.onHits || []).includes('AdditionalEvent')) fases.onHits++;
    if (JSON.stringify(ev.afterActions || []).includes('AdditionalEndEvent')) fases.afterActions++;
}
assert(fases.onHits === 132 && fases.afterActions === 13,
    'as fases canonicas tem 132 AdditionalEvent e 13 AdditionalEndEvent: ' + JSON.stringify(fases));
console.log('COBERTURA: ' + (145 - semEvento.length - semChance.length) + '/145 skills com evento e chance');

// --- Handler real registrado no despachante --------------------------------
const eventos = [];
const dispatcher = {
    _handlers: {},
    registrarHandler(tipo, fn) { this._handlers[tipo] = fn; },
    despacharEvento(ctx, ev) { eventos.push({ ctx, ev }); return { handled: true, tipo: ev.$type }; },
    despacharAninhados(base, ctx, ev) { eventos.push({ ctx, ev }); return base.length; }
};
window.battleEventDispatcher = dispatcher;
(0, eval)(fs.readFileSync(path.join(ROOT, 'src/combat/battleEventHandlers.js'), 'utf8')
    + '\n//# sourceURL=src/combat/battleEventHandlers.js');

const handlerAdditional = dispatcher._handlers['PMDC.Dungeon.AdditionalEvent'];
const handlerFim = dispatcher._handlers['PMDC.Dungeon.AdditionalEndEvent'];
assert(typeof handlerAdditional === 'function', 'handler AdditionalEvent registrado');
assert(typeof handlerFim === 'function', 'handler AdditionalEndEvent registrado');

const evento = { $type: 'PMDC.Dungeon.AdditionalEvent',
    BaseEvents: [{ $type: 'PMDC.Dungeon.StatusBattleEvent', StatusID: 'burn' }] };
const ficha = { estados: { chanceAdicional: 100 } };

eventos.length = 0;
let ret = handlerAdditional({ dano: 10, ficha }, evento);
assert(ret && ret.ok === true && eventos.length === 1,
    'com dano e chance 100 o efeito adicional e despachado');

eventos.length = 0;
ret = handlerAdditional({ dano: 0, ficha }, evento);
assert(ret && ret.ok === false && ret.motivo === 'sem_dano' && eventos.length === 0,
    'sem dano o efeito adicional nao e despachado');

eventos.length = 0;
ret = handlerAdditional({ dano: 10, ficha: { estados: { chanceAdicional: 0 } } }, evento);
assert(ret && ret.ok === false && ret.motivo === 'chance' && eventos.length === 0,
    'com chance zero o efeito adicional nao e despachado');

eventos.length = 0;
ret = handlerFim({ danoTotal: 10, ficha },
    { $type: 'PMDC.Dungeon.AdditionalEndEvent', BaseEvents: evento.BaseEvents });
assert(ret && ret.ok === true && eventos.length === 1,
    'AdditionalEndEvent respeita dano total e chance');
