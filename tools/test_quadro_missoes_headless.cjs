// Teste headless do quadro de missoes do lobby.
// Uso: node tools/test_quadro_missoes_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(valor) { this._src = valor; }
    get src() { return this._src; }
};

function elemento(tag) {
    return {
        tagName: String(tag).toUpperCase(),
        children: [],
        style: {},
        className: '',
        textContent: '',
        innerHTML: '',
        _ouvintes: {},
        appendChild(filho) { this.children.push(filho); return filho; },
        addEventListener(tipo, callback) { this._ouvintes[tipo] = callback; },
        click() { if (this._ouvintes.click) this._ouvintes.click({}); }
    };
}
const elementos = {};
for (const id of ['quadro-missoes', 'quadro-missoes-cards', 'quadro-missoes-titulo',
    'quadro-missoes-fechar']) {
    elementos[id] = elemento('div');
}
global.document = {
    addEventListener() {},
    getElementById: id => elementos[id] || null,
    createElement: tag => elemento(tag)
};

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}
load('src/ui/quadroMissoes.js');

let total = 0;
let falhas = 0;
function check(condicao, mensagem) {
    total++;
    if (condicao) console.log('[OK] ' + mensagem);
    else { console.error('[FALHA] ' + mensagem); falhas++; }
}

const cards = [
    { id: 'zona_a:bulbasaur:1', especie: 'bulbasaur', nome: 'Bulbasaur', zonaNome: 'Zona A',
        dex: '0001', nivelPMDO: 15, andarInicio: 1, andarFim: 3 },
    { id: 'zona_b:charmander:2', especie: 'charmander', nome: 'Charmander', zonaNome: 'Zona B',
        dex: '0004', nivelPMDO: 28, andarInicio: 2, andarFim: 4 },
    { id: 'zona_c:squirtle:3', especie: 'squirtle', nome: 'Squirtle', zonaNome: 'Zona C',
        dex: '0007', nivelPMDO: 43, andarInicio: 3, andarFim: 5 },
    { id: 'zona_d:pikachu:4', especie: 'pikachu', nome: 'Pikachu', zonaNome: 'Zona D',
        dex: '0025', nivelPMDO: 61, andarInicio: 4, andarFim: 6 }
];
let ativaId = null;
const aceitos = [];
window.missoes = {
    estado: () => ({ cards, ativaId }),
    aceitar(id) {
        if (ativaId) return false;
        ativaId = id;
        aceitos.push(id);
        return true;
    },
    dificuldade: () => 2,
    recompensa: () => ({ poke: 200, oran: 1, leppa: 1, fama: 20 })
};
window.animDataLoader = {
    obterCaminho: nome => 'SpriteCollab/sprite/'
        + String(cards.find(c => c.especie === nome).dex).padStart(4, '0')
};

check(typeof window.quadroMissoes === 'object' && !!window.quadroMissoes,
    'o modulo do quadro existe');
if (!window.quadroMissoes) {
    console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
    process.exitCode = 1;
    return;
}

const q = window.quadroMissoes;
q.inicializar();
check(elementos['quadro-missoes-fechar']._ouvintes.click
    && typeof elementos['quadro-missoes-fechar']._ouvintes.click === 'function',
    'inicializar liga o botao FECHAR');

q.abrir();
check(elementos['quadro-missoes'].style.display !== 'none', 'abrir mostra o quadro');
check(elementos['quadro-missoes-cards'].children.length === 4,
    'o quadro mostra os quatro cards');
const primeiro = elementos['quadro-missoes-cards'].children[0];
const img = primeiro.children.find(c => c.tagName === 'IMG');
check(!!img && img.src === 'SpriteCollab/portrait/0001/Normal.png',
    'o card usa o retrato canonico do dex');
const textos = primeiro.children.map(c => c.textContent).join(' | ');
check(textos.includes('BULBASAUR'), 'o card mostra o nome da especie');
check(textos.includes('ZONA A B1F-B3F'), 'o card mostra a dungeon e a faixa de andares');
check(textos.includes('200 POKE') && textos.includes('1 ORAN')
    && textos.includes('1 LEPA') && textos.includes('20 FAMA'),
    'o card mostra a recompensa completa');

q.aceitar(0);
check(aceitos.length === 1 && aceitos[0] === cards[0].id,
    'ACEITAR chama missoes.aceitar com o id do card');
check(elementos['quadro-missoes'].style.display === 'none',
    'o quadro fecha quando a missao e aceita');

q.abrir();
q.aceitar(1);
check(aceitos.length === 1 && aceitos[0] === cards[0].id,
    'um segundo aceitar nao troca a missao ativa');
q.fechar();
check(elementos['quadro-missoes'].style.display === 'none', 'fechar esconde o quadro');

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
