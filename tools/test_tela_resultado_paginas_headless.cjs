// Teste headless das abas de Fama e Equipe na tela de resultado.
// Uso: node tools/test_tela_resultado_paginas_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    addEventListener() {}, getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return ctx; } }; },
    head: { appendChild() {} }
};
global.navigator = {};

const textos = [];
const ctx = {
    fillStyle: '', strokeStyle: '', font: '', lineWidth: 1, textAlign: '',
    imageSmoothingEnabled: true, globalAlpha: 1,
    fillRect() {}, strokeRect() {}, clearRect() {}, save() {}, restore() {},
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, closePath() {},
    arc() {}, drawImage() {},
    measureText(t) { return { width: String(t).length * 8 }; },
    fillText(t, x, y) { textos.push({ texto: String(t), x: Number(x), y: Number(y) }); }
};
const canvas = {
    width: 640, height: 480,
    getContext() { return ctx; },
    addEventListener() {},
    getBoundingClientRect() { return { left: 0, top: 0, width: 640, height: 480 }; }
};

global.requestAnimationFrame = () => 1;
global.cancelAnimationFrame = () => {};
const listeners = { add: [], remove: [] };
window.addEventListener = (tipo, fn, opcoes) => listeners.add.push({ tipo, fn, opcoes });
window.removeEventListener = (tipo, fn, opcoes) => listeners.remove.push({ tipo, fn, opcoes });

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};
const contem = (parte) => textos.some(t => t.texto.includes(parte));

['src/data/ranksPmdo.js', 'src/ui/telaResultadoDungeon.js'].forEach(load);
window.portraitRend = { desenharRetrato() {} };

function relatorio(extra) {
    return Object.assign({
        motivo: 'concluida',
        semSnapshot: false,
        itens: [{ id: 'berry_oran', nome: 'Fruta Oran', qtd: 5 }],
        deltas: { nivel: 1, exp: 110, ouro: 125, fame: 100 },
        rank: {
            rankAntes: 'none', rankDepois: 'bronze', fameAntes: 0, fameDepois: 100,
            promocoes: ['normal', 'bronze']
        },
        equipe: [
            { chave: 'lider', nome: 'Pikachu', nivelAntes: 2, nivelDepois: 3, expAntes: 110, expDepois: 220, deltaExp: 110 },
            { chave: 'aliado-1', nome: 'Bulbasaur', nivelAntes: 3, nivelDepois: 4, expAntes: 180, expDepois: 245, deltaExp: 65 }
        ],
        serie: [],
        totais: { itensDistintos: 1, unidadesColetadas: 5, turnosRegistrados: 0 }
    }, extra || {});
}

console.log('--- aba FAMA ---');
const tela = new window.TelaResultadoDungeon(canvas);
let cliques = 0;
textos.length = 0;
assert(tela.abrir(relatorio(), () => { cliques += 1; }) === true, 'tela abre');
assert(typeof tela.paginaAtual === 'function' && tela.paginaAtual() === 0, 'abre na pagina 0');
assert(contem('FAMA ANTERIOR') && contem('FAMA GANHA'), 'fama anterior e ganha desenhadas');
assert(contem('RANK:'), 'rank desenhado');
assert(contem('FALTAM'), 'quanto falta para o proximo rank desenhado');
assert(!contem('ITENS OBTIDOS'), 'itens nao aparecem na aba FAMA');

console.log('--- aba EQUIPE ---');
textos.length = 0;
tela.irParaPagina(1);
assert(tela.paginaAtual() === 1, 'irParaPagina troca para a pagina 1');
assert(contem('EXP:') && contem('ANTES') && contem('FINAL'), 'EXP antes e final desenhadas');
assert(contem('+110') && contem('+65'), 'diferencas de EXP dos membros desenhadas');
assert(contem('ITENS OBTIDOS') && contem('Fruta Oran'), 'itens no rodape da aba EQUIPE');
assert(contem('SUPPLY ANALYSIS - EM PREPARACAO'), 'espaco reservado do Supply Analysis');

console.log('--- navegacao ---');
const ponteiro = listeners.add.filter(l => l.tipo === 'pointerdown').pop();
const teclado = listeners.add.filter(l => l.tipo === 'keydown').pop();
ponteiro.fn({ clientX: 220, clientY: 83, preventDefault() {} });
assert(tela.paginaAtual() === 1 && cliques === 0, 'clique na aba EQUIPE nao fecha a tela');
ponteiro.fn({ clientX: 90, clientY: 83, preventDefault() {} });
assert(tela.paginaAtual() === 0, 'clique na aba FAMA volta para a pagina 0');
teclado.fn({ key: 'ArrowRight', preventDefault() {} });
assert(tela.paginaAtual() === 1, 'ArrowRight avanca de aba');
teclado.fn({ key: 'ArrowLeft', preventDefault() {} });
assert(tela.paginaAtual() === 0, 'ArrowLeft volta de aba');
ponteiro.fn({ clientX: 570, clientY: 436, preventDefault() {} });
assert(cliques === 1, 'clique em CONTINUAR chama o callback uma vez');
teclado.fn({ key: 'ArrowRight', preventDefault() {} });
assert(cliques === 1, 'seta apos fechar nao chama o callback');
tela.fechar();

console.log('--- rank maximo ---');
textos.length = 0;
const maxima = new window.TelaResultadoDungeon(canvas);
maxima.abrir(relatorio({
    rank: { rankAntes: 'grandmaster', rankDepois: 'grandmaster', fameAntes: 150000, fameDepois: 150100, promocoes: [] }
}), () => {});
assert(contem('MAXIMO'), 'rank sem proximo mostra MAXIMO');
assert(!contem('NaN') && !contem('undefined'), 'sem NaN ou undefined no rank maximo');
maxima.fechar();

console.log('--- sem snapshot ---');
textos.length = 0;
const vazia = new window.TelaResultadoDungeon(canvas);
vazia.abrir(relatorio({ semSnapshot: true, deltas: null, rank: null, equipe: null }), () => {});
assert(contem('DADOS DE ENTRADA INDISPONIVEIS'), 'aba FAMA sem snapshot');
textos.length = 0;
vazia.irParaPagina(1);
assert(contem('DADOS DE ENTRADA INDISPONIVEIS'), 'aba EQUIPE sem snapshot');
assert(!contem('NaN') && !contem('undefined'), 'sem NaN ou undefined sem snapshot');
vazia.fechar();
