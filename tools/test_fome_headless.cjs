// Teste headless da fome passiva e do alias belly/barriga (src/world/fome.js).
// Uso: node tools/test_fome_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

const mensagens = [];
global.window = globalThis;
window.hud = { enviarMensagemLog(m) { mensagens.push(String(m)); } };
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

const codigo = fs.readFileSync(path.join(ROOT, 'src/world/fome.js'), 'utf8');
(0, eval)(codigo + '\n//# sourceURL=src/world/fome.js');

assert(!!window.fome, 'o modulo de fome carregou');
assert(typeof window.fome.aplicar === 'function'
    && typeof window.fome.tickRodada === 'function'
    && typeof window.fome.limpar === 'function',
    'a API de fome esta completa');

const ator = { nome: 'Fominha', belly: 100, barriga: 100 };
assert(window.fome.aplicar(ator, -8) === 92, 'aplicar devolve o valor final');
assert(ator.belly === 92 && ator.barriga === 92, 'aplicar sincroniza belly e barriga');

const legado = { nome: 'Legado', barriga: 50 };
window.fome.aplicar(legado, 3);
assert(legado.belly === 53 && legado.barriga === 53, 'campo antigo barriga e lido e preservado');

// Canonico PMDO (Universal.json): 80/1000 por rodada -> 1 ponto a cada 12,5 rodadas (13 rodadas -> 1 ponto, 25 rodadas -> 2 pontos).
for (let i = 0; i < 12; i++) window.fome.tickRodada(ator);
assert(ator.belly === 92 && ator.fullnessRemainder === 960, '12 rodadas acumulam 960/1000 sem perder ponto inteiro');
window.fome.tickRodada(ator);
assert(ator.belly === 91 && ator.fullnessRemainder === 40, '13a rodada consome 1 ponto de barriga e guarda resto 40');
for (let i = 0; i < 12; i++) window.fome.tickRodada(ator);
assert(ator.belly === 90 && ator.fullnessRemainder === 0, '25 rodadas consomem exatamente 2 pontos (2000/1000)');
window.fome.aplicar(ator, -1000);
assert(ator.belly === 0 && ator.barriga === 0, 'a fome nunca passa de zero');
assert(window.fome.estaFaminto(ator) === true, 'estaFaminto retorna true com barriga zerada');
window.fome.aplicar(ator, 1000);
assert(ator.belly === 100 && ator.barriga === 100, 'a fome nunca passa de cem');
assert(window.fome.estaFaminto(ator) === false, 'estaFaminto retorna false com barriga cheia');

const aviso = { nome: 'Aviso', belly: 21, barriga: 21 };
window.fome.aplicar(aviso, -2);
assert(mensagens.some(m => /20/.test(m)), 'cruzar 20 envia um aviso');
const quantidade = mensagens.length;
aviso.belly = 20;
aviso.barriga = 20;
window.fome.aplicar(aviso, -1);
assert(mensagens.length === quantidade, 'o aviso de 20 nao se repete');

window.fome.limpar();
assert(typeof window.fome.listarAvisos === 'function'
    && window.fome.listarAvisos().length === 0,
    'limpar zera os avisos emitidos');
