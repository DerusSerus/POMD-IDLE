// Teste headless da R2 2.3 F4: resumo de equipe na cidade.
// Uso: node tools/test_resumo_equipe_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
function ok(condicao, mensagem) {
    if (!condicao) { console.error('FALHOU: ' + mensagem); falhas++; }
    else console.log('OK: ' + mensagem);
}
function bloco(nome, funcao) {
    try { funcao(); }
    catch (erro) { console.error('FALHOU: ' + nome + ': ' + (erro && erro.message)); falhas++; }
}
function load(rel) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) throw new Error('arquivo ausente ' + rel);
    (0, eval)(fs.readFileSync(arquivo, 'utf8') + '\n//# sourceURL=' + rel);
}
function loadSeExiste(rel) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) return false;
    load(rel);
    return true;
}

global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};
global.requestAnimationFrame = () => 0;
global.setTimeout = () => 0;

let textoDesenhado = [];
const ctxFalso = {
    fillStyle: '', font: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1,
    fillRect() {}, strokeRect() {}, drawImage() {},
    fillText(valor) { textoDesenhado.push(String(valor)); },
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}
};
load('src/world/cidadeEstado.js');
load('data/iqExplorers.js');
load('src/core/iqExplorers.js');
const apiCidadeEstado = window.CidadeEstado;

window.CidadeEstado = {
    tempoDoJogo: () => [
        { nome: 'Charmander', nivel: 5, iq: 100 },
        { nome: 'Rattata', nivel: 0 }
    ]
};

loadSeExiste('src/ui/resumoEquipe.js');

ok(apiCidadeEstado && typeof apiCidadeEstado.tempoDoJogo === 'function',
    'CidadeEstado exporta tempoDoJogo para o resumo');

bloco('estado inicial', () => {
    ok(!!window.resumoEquipe, 'window.resumoEquipe existe');
    if (!window.resumoEquipe) return;
    ok(typeof window.resumoEquipe.abrir === 'function', 'resumoEquipe.abrir existe');
    ok(typeof window.resumoEquipe.fechar === 'function', 'resumoEquipe.fechar existe');
    ok(typeof window.resumoEquipe.estado === 'function', 'resumoEquipe.estado existe');
    const atual = window.resumoEquipe.estado();
    ok(atual.aberto === false && Array.isArray(atual.membros) && atual.membros.length === 0,
        'estado comeca { aberto:false, membros:[] }');
});

bloco('abrir normaliza niveis', () => {
    if (!window.resumoEquipe) return;
    window.resumoEquipe.abrir(ctxFalso);
    const atual = window.resumoEquipe.estado();
    ok(atual.aberto === true, 'abrir marca aberto:true');
    ok(atual.membros.length === 2, 'abrir devolve dois membros');
    ok(atual.membros[0].nome === 'Charmander' && atual.membros[0].nivel === 5,
        'lider mantem nome e nivel 5');
    ok(atual.membros[1].nome === 'Rattata' && atual.membros[1].nivel === 1,
        'aliado com nivel 0 sobe para 1');
    ok(textoDesenhado.some(t => t.includes('Charmander'))
        && textoDesenhado.some(t => t.includes('Rattata')),
        'painel desenha os nomes dos membros');
    window.resumoEquipe.fechar();
    ok(window.resumoEquipe.estado().aberto === false, 'fechar volta a aberto:false');
});

bloco('iq e skills no tempoDoJogo', () => {
    window.player = { nome: 'Pikachu', nivel: 7, iq: 42 };
    window.listaAliados = [{ nome: 'Rattata', nivel: 3 }];
    window.baseAliados = [];
    const tempo = apiCidadeEstado.tempoDoJogo();
    ok(tempo[0].iq === 42, 'tempoDoJogo expoe o iq do lider');
    ok(tempo[1].iq === 0, 'tempoDoJogo normaliza aliado sem iq');
});

bloco('abrir mostra iq e skills', () => {
    if (!window.resumoEquipe) return;
    textoDesenhado = [];
    const estado = window.resumoEquipe.abrir(ctxFalso);
    ok(estado.membros[0].iq === 100, 'resumo preserva iq 100 do lider');
    ok(estado.membros[1].iq === 0, 'resumo normaliza iq ausente para 0');
    ok(Array.isArray(estado.membros[0].skillsIq) && estado.membros[0].skillsIq.length > 0,
        'resumo calcula skills desbloqueadas');
    ok(textoDesenhado.some(t => t.includes('IQ 100')), 'painel desenha IQ 100');
    ok(estado.membros[0].skillsIq.some(skill => textoDesenhado.some(t => t.includes(skill.nome))),
        'painel desenha pelo menos uma skill desbloqueada');
    window.resumoEquipe.fechar();
});

bloco('equipe vazia', () => {
    if (!window.resumoEquipe) return;
    window.CidadeEstado.tempoDoJogo = () => [];
    window.resumoEquipe.abrir(ctxFalso);
    ok(window.resumoEquipe.estado().membros.length === 0, 'abrir com equipe vazia nao lanca');
});

bloco('isolamento', () => {
    const codigo = path.join(ROOT, 'src/ui/resumoEquipe.js');
    if (!fs.existsSync(codigo)) return;
    const fonte = fs.readFileSync(codigo, 'utf8');
    ok(!fonte.includes('listaInimigos'), 'resumoEquipe.js nao referencia listaInimigos');
    ok(!fonte.includes('timeLimit'), 'resumoEquipe.js nao referencia timeLimit');
});

bloco('integracao com a cidade', () => {
    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    ok(/src\/ui\/resumoEquipe\.js\?v=/.test(html), 'jogo.html inclui resumoEquipe.js com cache-busting');
    const versoes = {
        'src/entities/entidades.js': '20261130_aliado_caido_v2',
        'src/core/saveSystem.js': '20261130_aliado_caido_v2',
        'src/world/itensChao.js': '20261130_aliado_caido_v2',
        'src/ui/resumoEquipe.js': '20261202_padrao_ui',
        'src/world/cidadeEstado.js': '20261129_iq_f2'
    };
    for (const [arquivo, versao] of Object.entries(versoes)) {
        ok(html.includes(arquivo + '?v=' + versao), arquivo + ' com cache-busting ' + versao);
    }
    const modo = fs.readFileSync(path.join(ROOT, 'src/ui/cidadeModo.js'), 'utf8');
    ok(!modo.includes('RESUMO DA EQUIPE'), 'cidadeModo nao desenha o botao RESUMO DA EQUIPE');
    ok(!modo.includes('resumoEquipe.abrir'), 'cidadeModo nao chama resumoEquipe.abrir por botao');
});

if (falhas) {
    console.error('FALHOU: ' + falhas + ' verificacao(oes) do resumo de equipe');
    process.exit(1);
}
console.log('OK: resumo de equipe verificado');
