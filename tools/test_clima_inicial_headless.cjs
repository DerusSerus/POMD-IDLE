// Teste headless do clima inicial canonico do piso.
// Uso: node tools/test_clima_inicial_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

global.window = globalThis;
window.hud = { enviarMensagemLog() {} };
global.fetch = () => Promise.resolve({ ok: false });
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

for (const rel of ['src/world/climaEngine.js', 'src/data/ZoneLoader.js']) {
    const codigo = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + rel);
}

assert(typeof window.zoneLoader.climaDoAndar === 'function', 'ZoneLoader expoe climaDoAndar');
assert(typeof window.climaEngine.aplicarClimaDoAndar === 'function', 'climaEngine expoe aplicarClimaDoAndar');

const zonaNeve = { id: 'barren_tundra', climasIniciais: [{ piso: 0, ids: ['snow'] }] };
assert(window.zoneLoader.climaDoAndar(zonaNeve, 1) === zonaNeve.climasIniciais[0],
    'climaDoAndar encontra o piso 0 no andar 1');
assert(window.zoneLoader.climaDoAndar(zonaNeve, 99) === null,
    'climaDoAndar devolve null para andar sem definicao');

assert(window.climaEngine.aplicarClimaDoAndar(zonaNeve, 1) === 'snow', 'aplicarClimaDoAndar aplica snow');
assert(window.climaEngine.get() === 'snow', 'o clima atual passa a ser snow');

const zonaLimpa = { id: 'teste', climasIniciais: [{ piso: 0, ids: ['clear'] }] };
assert(window.climaEngine.aplicarClimaDoAndar(zonaLimpa, 1) === 'clear', 'clear e uma definicao canonica');
assert(window.climaEngine.get() === null, 'clear limpa o clima atual');

const antes = window.climaEngine.get();
assert(window.climaEngine.aplicarClimaDoAndar({ id: 'sem_clima' }, 1) === null,
    'zona sem climasIniciais devolve null');
assert(window.climaEngine.get() === antes, 'zona sem definicao nao altera o clima atual');

const dados = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/zone_spawns.json'), 'utf8'));
const comClima = (dados.zonas || []).filter(z => Array.isArray(z.climasIniciais) && z.climasIniciais.length);
assert(comClima.length > 0, 'o exportador gravou climasIniciais em pelo menos uma zona');
const tundra = (dados.zonas || []).find(z => z.id === 'barren_tundra');
assert(!!tundra && tundra.climasIniciais.some(c => (c.ids || []).includes('snow')),
    'barren_tundra exportou snow como clima canonico');
