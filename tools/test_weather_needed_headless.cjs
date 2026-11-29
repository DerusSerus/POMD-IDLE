// Teste headless do handler WeatherNeededEvent (src/combat/battleEventHandlers.js).
// Uso: node tools/test_weather_needed_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

global.window = globalThis;
let climaAtual = 'sunny';
window.climaEngine = { get() { return climaAtual; } };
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

const despachos = [];
const dispatcher = {
    _handlers: {},
    registrarHandler(tipo, fn) { this._handlers[tipo] = fn; },
    despacharAninhados(base, ctx, ev) { despachos.push({ base, ctx, ev }); return base.length; }
};
window.battleEventDispatcher = dispatcher;

const codigo = fs.readFileSync(path.join(ROOT, 'src/combat/battleEventHandlers.js'), 'utf8');
(0, eval)(codigo + '\n//# sourceURL=src/combat/battleEventHandlers.js');

const handler = dispatcher._handlers['PMDC.Dungeon.WeatherNeededEvent'];
assert(typeof handler === 'function', 'handler WeatherNeededEvent registrado');

const eventoChuva = {
    $type: 'PMDC.Dungeon.WeatherNeededEvent',
    WeatherID: 'rain',
    BaseEvents: [{ $type: 'PMDC.Dungeon.MultiplyDamageEvent', Numerator: 2, Denominator: 3 }]
};

climaAtual = 'rain';
let ret = handler({}, eventoChuva);
assert(ret && ret.ok === true, 'sob chuva o WeatherNeededEvent aplica');
assert(despachos.length === 1 && despachos[0].base.length === 1, 'sob chuva o BaseEvent e despachado uma vez');

climaAtual = 'sunny';
despachos.length = 0;
ret = handler({}, eventoChuva);
assert(ret && ret.ok === false, 'sob sol o WeatherNeededEvent nao aplica');
assert(despachos.length === 0, 'sob sol nenhum BaseEvent e despachado');

despachos.length = 0;
ret = handler({}, { $type: 'PMDC.Dungeon.WeatherNeededEvent', BaseEvents: eventoChuva.BaseEvents });
assert(ret && ret.ok === false, 'sem WeatherID o evento nao aplica');
assert(despachos.length === 0, 'sem WeatherID nenhum BaseEvent e despachado');
