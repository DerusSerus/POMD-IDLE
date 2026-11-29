// Teste headless da tela de resultado da dungeon.
// Uso: node tools/test_tela_resultado_dungeon_headless.cjs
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

const quadros = [];
const cancelados = [];
global.requestAnimationFrame = (fn) => { quadros.push(fn); return quadros.length; };
global.cancelAnimationFrame = (id) => { cancelados.push(id); };
const listeners = { add: [], remove: [] };
window.addEventListener = (tipo, fn, opcoes) => listeners.add.push({ tipo, fn, opcoes });
window.removeEventListener = (tipo, fn, opcoes) => listeners.remove.push({ tipo, fn, opcoes });

function load(arquivo) {
    const caminho = path.join(ROOT, arquivo);
    if (!fs.existsSync(caminho)) { console.warn('AVISO: arquivo ainda nao existe: ' + arquivo); return; }
    const codigo = fs.readFileSync(caminho, 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

['src/data/itensPmdo.js', 'src/core/snapshotDungeon.js', 'src/ui/telaResultadoDungeon.js'].forEach(load);

function relatorio(motivo, extra) {
    return Object.assign({
        motivo: motivo,
        semSnapshot: false,
        itens: [{ id: 'berry_oran', nome: 'Fruta Oran', qtd: 5 }],
        deltas: { nivel: 1, exp: 110, ouro: 125, fame: 100 },
        rank: {
            rankAntes: 'none', rankDepois: 'bronze', fameAntes: 0, fameDepois: 100,
            promocoes: ['normal', 'bronze']
        },
        serie: [],
        totais: { itensDistintos: 1, unidadesColetadas: 5, turnosRegistrados: 0 }
    }, extra || {});
}

console.log('--- modulo carregado ---');
assert(!!window.TelaResultadoDungeon, 'TelaResultadoDungeon carregada');

if (window.TelaResultadoDungeon) {
    console.log('--- abertura e titulo ---');
    textos.length = 0;
    const tela = new window.TelaResultadoDungeon(canvas);
    let cliques = 0;
    assert(tela.abrir(relatorio('concluida'), () => { cliques += 1; }) === true,
        'abrir retorna true na primeira vez');
    assert(listeners.add.length === 2 &&
        listeners.add.some(l => l.tipo === 'keydown') &&
        listeners.add.some(l => l.tipo === 'pointerdown'),
        'abrir registra listeners de teclado e ponteiro');
    assert(listeners.add.every(l => l.opcoes && l.opcoes.capture === true),
        'listeners instalados com capture');
    assert(textos.some(t => t.texto === 'DUNGEON CONCLUIDA'),
        'titulo de conclusao desenhado');
    assert(textos.some(t => t.texto.includes('FAMA ANTERIOR')),
        'fama anterior aparece na aba inicial');
    textos.length = 0;
    tela.irParaPagina(1);
    assert(textos.some(t => t.texto.includes('Fruta Oran') && t.texto.includes('5')),
        'item aparece com nome e quantidade na aba EQUIPE');
    assert(textos.some(t => t.texto.includes('SUPPLY ANALYSIS')),
        'area reservada do Supply Analysis desenhada na aba EQUIPE');
    tela.irParaPagina(0);
    assert(tela.abrir(relatorio('concluida'), () => {}) === false,
        'abrir retorna false quando ja esta aberta');

    function tituloPara(motivo, extra) {
        textos.length = 0;
        const nova = new window.TelaResultadoDungeon(canvas);
        nova.abrir(relatorio(motivo, extra), () => {});
        const encontrados = textos.map(t => t.texto);
        nova.fechar();
        return encontrados;
    }
    assert(tituloPara('fugir').includes('FUGIU DA DUNGEON'), 'titulo de fuga com penalidade');
    assert(tituloPara('escapou').includes('ESCAPOU DA DUNGEON'), 'titulo de Orbe de Fuga');
    assert(tituloPara('derrota').includes('DERROTA'), 'titulo de derrota');
    assert(tituloPara('concluida', { semSnapshot: true }).includes('DADOS DE ENTRADA INDISPONIVEIS'),
        'sem snapshot marca os deltas como indisponiveis');

    console.log('--- botao continuar ---');
    textos.length = 0;
    const cliqueTela = new window.TelaResultadoDungeon(canvas);
    cliqueTela.abrir(relatorio('concluida'), () => { cliques += 1; });
    const ponteiro = listeners.add.filter(l => l.tipo === 'pointerdown').pop();
    const teclado = listeners.add.filter(l => l.tipo === 'keydown').pop();
    ponteiro.fn({ clientX: 570, clientY: 436, preventDefault() {} });
    assert(cliques === 1, 'clique dentro do botao chama o callback uma vez');
    ponteiro.fn({ clientX: 570, clientY: 436, preventDefault() {} });
    assert(cliques === 1, 'segundo clique nao chama o callback de novo');
    teclado.fn({ key: 'Enter', preventDefault() {} });
    assert(cliques === 1, 'Enter repetido nao chama o callback de novo');

    console.log('--- fechamento ---');
    const removeAntes = listeners.remove.length;
    tela.fechar();
    tela.fechar();
    assert(listeners.remove.length - removeAntes === 2,
        'fechar remove os dois listeners uma unica vez');
    assert(cancelados.length >= 1, 'fechar cancela o quadro');
    assert(cliques === 2, 'fechar da tela aberta chamou o callback uma vez');

    console.log('--- relatorio real do snapshot ---');
    window.player = { nivel: 3, expAtual: 5, calcularExpNecessaria: () => 100 };
    window.ouro = 40;
    window.inventarioJogador = [];
    window.rank = 'none';
    window.fame = 0;
    window.snapshotDungeon.iniciar();
    window.snapshotDungeon.registrarItem('berry_pecha', 2);
    textos.length = 0;
    const real = new window.TelaResultadoDungeon(canvas);
    real.abrir(window.snapshotDungeon.finalizar('concluida'), () => {});
    real.irParaPagina(1);
    assert(textos.some(t => t.texto.includes('Fruta Pecha')),
        'relatorio gerado pelo snapshot aparece na tela');
    real.fechar();
}
