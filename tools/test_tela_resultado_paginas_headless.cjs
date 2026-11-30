// Teste headless das abas de Fama e Equipe na tela de resultado.
// Uso: node tools/test_tela_resultado_paginas_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;
const imagensCriadas = [];
let imagensProntas = true;
global.Image = class {
    constructor() {
        this.complete = imagensProntas;
        this.naturalWidth = 16;
        this.naturalHeight = 16;
        imagensCriadas.push(this);
    }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
function definirImagensProntas(prontas) {
    imagensProntas = prontas;
    imagensCriadas.forEach(img => { img.complete = prontas; });
}
global.document = {
    addEventListener() {}, getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return ctx; } }; },
    head: { appendChild() {} }
};
global.navigator = {};

const textos = [];
const eventos = [];
const ctx = {
    fillStyle: '', font: '', lineWidth: 1, textAlign: '',
    imageSmoothingEnabled: true, globalAlpha: 1,
    _strokeStyle: '',
    get strokeStyle() { return this._strokeStyle; },
    set strokeStyle(v) {
        this._strokeStyle = String(v);
        eventos.push({ tipo: 'borda', cor: String(v) });
    },
    fillRect() {}, strokeRect() {}, clearRect() {}, save() {}, restore() {},
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, closePath() {},
    arc() {},
    drawImage(img, ...args) {
        eventos.push({ tipo: 'imagem', src: String((img && img.src) || ''), args, suave: this.imageSmoothingEnabled });
    },
    measureText(t) { return { width: String(t).length * 8 }; },
    fillText(t, x, y) {
        textos.push({ texto: String(t), x: Number(x), y: Number(y) });
        eventos.push({ tipo: 'texto', texto: String(t) });
    }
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

['src/data/ranksPmdo.js', 'src/data/itensPmdo.js', 'src/ui/telaResultadoDungeon.js'].forEach(load);
const retratosRecebidos = [];
window.portraitRend = {
    desenharRetrato(canvas, personagem) {
        retratosRecebidos.push(personagem);
    }
};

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
eventos.length = 0;
tela.irParaPagina(1);
const iconeOran = eventos.find(e => e.tipo === 'imagem' && e.src === 'assets/itens/Berry_Oran.png');
assert(!!iconeOran && iconeOran.args.length === 4 &&
    iconeOran.args[2] === 16 && iconeOran.args[3] === 16,
    'icone da Fruta Oran desenhado em 16x16 na aba EQUIPE');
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

console.log('--- janela verde da bolsa ---');
textos.length = 0;
eventos.length = 0;
const telaJanela = new window.TelaResultadoDungeon(canvas);
telaJanela.abrir(relatorio(), () => {});
const desenhoFundo = eventos.some(e => e.tipo === 'imagem' && e.src.includes('MenuBG.png'));
const desenhoBorda = eventos.some(e => e.tipo === 'imagem' && e.src.includes('MenuBorder.png'));
assert(desenhoFundo && desenhoBorda, 'janela usa MenuBG e MenuBorder da bolsa');
let ultimoTextoFama = -1;
eventos.forEach((e, indice) => {
    if (e.tipo === 'texto' && /FALTAM|PROMOCOES/.test(e.texto)) ultimoTextoFama = indice;
});
const indiceBorda = eventos.findIndex(e => e.tipo === 'imagem' && e.src.includes('MenuBorder.png'));
assert(ultimoTextoFama >= 0 && indiceBorda > ultimoTextoFama,
    'borda desenhada depois do conteudo da aba FAMA');
definirImagensProntas(false);
eventos.length = 0;
telaJanela.desenhar();
assert(eventos.some(e => e.tipo === 'borda' && e.cor === '#2fa84f'),
    'fallback usa a borda verde #2fa84f da bolsa');
assert(!eventos.some(e => e.tipo === 'imagem' && /Menu(BG|Border)\.png/.test(e.src)),
    'sem sprites de janela quando as imagens nao estao prontas');
definirImagensProntas(true);
telaJanela.fechar();

console.log('--- itens sem sprite e limite ---');
textos.length = 0;
eventos.length = 0;
const telaSemSprite = new window.TelaResultadoDungeon(canvas);
telaSemSprite.abrir(relatorio({
    itens: [{ id: 'item_sem_sprite', nome: 'Item', qtd: 1 }]
}), () => {});
telaSemSprite.irParaPagina(1);
assert(!eventos.some(e => e.tipo === 'imagem' && e.src.startsWith('assets/itens/')),
    'item sem sprite no catalogo nao gera drawImage de icone');
assert(contem('Item x1'), 'item sem sprite continua com nome e quantidade');
telaSemSprite.fechar();

textos.length = 0;
eventos.length = 0;
const telaSete = new window.TelaResultadoDungeon(canvas);
telaSete.abrir(relatorio({
    itens: Array.from({ length: 7 }, (_, i) => ({
        id: 'berry_oran', nome: 'Item ' + (i + 1), qtd: i + 1
    }))
}), () => {});
telaSete.irParaPagina(1);
const ultimoItem = textos.filter(t => /Item [1-7]/.test(t.texto)).pop();
assert(!contem('NaN') && !contem('undefined'), 'sete itens nao geram NaN ou undefined');
assert(!!ultimoItem && ultimoItem.y < 410, 'ultimo item desenhado fica acima do botao CONTINUAR');
telaSete.fechar();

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

console.log('--- retratos com folha Idle ---');
const folha = (w, h, completa = true) => ({
    complete: completa, naturalWidth: w * 4, naturalHeight: h * 8, src: 'assets/idle.png'
});
const entidade = (nome, fw, fh, frames = 2, extra = {}) => Object.assign({
    nome,
    config: { Idle: { width: fw, height: fh, frames } },
    animationSheets: { Idle: folha(fw, fh) },
    fw, fh,
    acaoAtual: 'Idle',
    coluna: 0,
    linha: 0
}, extra);
const desenharAtores = (atores, equipe) => {
    textos.length = 0;
    eventos.length = 0;
    retratosRecebidos.length = 0;
    window.lobbyCena = { atores };
    const tela = new window.TelaResultadoDungeon(canvas);
    tela.abrir(relatorio(equipe ? { equipe } : null), () => {});
    tela.irParaPagina(1);
    const desenhos = eventos.filter(e => e.tipo === 'imagem' && e.src === 'assets/idle.png');
    tela.fechar();
    delete window.lobbyCena;
    return desenhos;
};
const membro = (nome, indice) => ({
    chave: indice === 0 ? 'lider' : 'aliado-' + indice,
    nome, nivelAntes: 1, nivelDepois: 2, expAntes: 0, expDepois: 10, deltaExp: 10
});

const atoresTres = [
    entidade('Mewtwo', 32, 64),
    entidade('Onix', 96, 104),
    entidade('Larga', 96, 40)
];
atoresTres.forEach(a => { a.sheetAtual = a.animationSheets.Idle; });
const desenhosTres = desenharAtores(
    atoresTres,
    ['Mewtwo', 'Onix', 'Larga'].map(membro)
);
assert(desenhosTres.length === 3, 'tres sprites desenhadas na aba EQUIPE');
assert(desenhosTres.every(d => d.suave === false) && ctx.imageSmoothingEnabled === false,
    'sprites usam pixel art nitido e mantem a suavizacao desligada da tela');
assert(retratosRecebidos.length === 0, 'helper nao usa mais portraitRend');
const mewtwo = (desenhosTres[0] && desenhosTres[0].args) || [];
assert(mewtwo.length === 8 && mewtwo[2] === 32 && mewtwo[3] === 64 &&
    mewtwo[6] === 20 && mewtwo[7] === 40 && mewtwo[4] === 54 && mewtwo[5] === 130,
    'Mewtwo 32x64 desenhado em 20x40, centralizado e sem distorcao');
const onix = (desenhosTres[1] && desenhosTres[1].args) || [];
assert(onix[6] === 37 && onix[7] === 40 && onix[1] === 0 &&
    onix.every(n => Number.isFinite(n) && n >= 0),
    'Onix 96x104 cabe em 37x40 com a cabeca dentro do card');
const larga = (desenhosTres[2] && desenhosTres[2].args) || [];
assert(larga[6] === 40 && larga[7] === 17 &&
    Number.isFinite(larga[6]) && Number.isFinite(larga[7]) &&
    Math.abs(larga[6] / larga[7] - 96 / 40) < 0.05,
    'sprite larga preserva a proporcao dentro de 40x40');

const semFolha = entidade('Pikachu', 32, 64);
semFolha.animationSheets.Idle = folha(32, 64, false);
semFolha.config.Idle = { width: 32, height: 64, frames: 2 };
const desenhosSem = desenharAtores([semFolha], [membro('Pikachu', 0)]);
assert(desenhosSem.length === 0 && textos.some(t => t.texto === 'P'),
    'sem folha pronta desenha a inicial e nenhuma sprite');

const limites = entidade('Limites', 32, 64, 2, { coluna: 99, linha: 99 });
limites.sheetAtual = limites.animationSheets.Idle;
const desenhosLimites = desenharAtores([limites], [membro('Limites', 0)]);
const argsLimites = (desenhosLimites[0] && desenhosLimites[0].args) || [];
assert(desenhosLimites.length === 1 &&
    argsLimites.length === 8 && argsLimites[0] === 0 && argsLimites[1] === 448,
    'coluna e linha fora da folha sao limitadas ao intervalo valido');
