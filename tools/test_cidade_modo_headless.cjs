// Teste headless da cena e das janelas da cidade integrada ao canvas do jogo.
// Uso: node tools/test_cidade_modo_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const errosCarregamento = [];
global.window = globalThis;
global.location = { search: '' };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 40; this.naturalHeight = 40; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {}, set innerText(v) {}, get innerText() { return ''; } }),
    addEventListener: () => {}
};
global.navigator = {};
global.hud = { enviarMensagemLog() {}, atualizarHPDisplay() {} };
global.audio = { tocar() {}, play() {} };
global.requestAnimationFrame = () => 0;
global.setTimeout = () => 0;
global.setInterval = () => 0;

function load(file) {
    try {
        const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
        (0, eval)(code + '\n//# sourceURL=' + file);
    } catch (erro) {
        errosCarregamento.push(file + ': ' + erro.message);
    }
}

const codigoKecleon = fs.readFileSync(path.join(ROOT, 'src/world/kecleonCidade.js'), 'utf8');
const idsLoja = [...new Set([...codigoKecleon.matchAll(/id:\s*'([a-z0-9_]+)'/g)].map(m => m[1]))];
window.ITENS_PMDO = Object.fromEntries(idsLoja.map(id => [id, { sprite: id }]));
window.PRECOS_ITENS_PMDO = {};
window.ouro = 5000;
window.inventarioJogador = [];
window.player = {
    nome: 'charmander', nivel: 16, equipadoItem: null,
    learnedSkillIds: [52, 10], equipadas: [52, 10, null, null]
};
window.listaAliados = [];

load('src/world/cidadeRegras.js');
load('data/skills_battle_data_data.js');
load('src/world/kecleonCidade.js');
load('src/world/cidadeEstado.js');
load('src/ui/cidadeModo.js');

let total = 0;
let falhas = 0;
function check(cond, msg) {
    total++;
    if (cond) console.log('OK: ' + msg);
    else { falhas++; console.error('FALHOU: ' + msg); }
}
if (errosCarregamento.length) console.error('CARREGAMENTO: ' + errosCarregamento.join(' | '));

check(!!window.CidadeModo && typeof window.CidadeModo.criar === 'function',
    'a API da cena da cidade carregou');

if (window.CidadeModo && typeof window.CidadeModo.criar === 'function') {
    let textos = [];
    let imagens = [];
    const ctx = {
        imageSmoothingEnabled: true,
        fillStyle: '', font: '',
        fillRect() {}, beginPath() {}, arc() {}, fill() {},
        fillText(texto) { textos.push(String(texto)); },
        drawImage(imagem, x, y, w, h) { imagens.push({ src: imagem.src, x, y, w, h }); }
    };
    const canvas = {
        width: 640, height: 480,
        getContext() { return ctx; },
        getBoundingClientRect() { return { left: 0, top: 0, width: 640, height: 480 }; },
        addEventListener() {}
    };
    const cidade = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: window.CidadeEstado.criar()
    });

    const temTexto = trecho => textos.some(t => t.includes(trecho));
    const limpar = () => { textos = []; imagens = []; cidade.desenhar(); };

    check(cidade.modo === 'cidade', 'a cena comeca no modo cidade');
    limpar();
    check(temTexto('CIDADE'), 'o titulo CIDADE e desenhado');
    check(temTexto('LOJA DO KECLEON - ITENS'), 'a faixa do Kecleon e desenhada');
    check(temTexto('TUTOR DO BLAZIKEN'), 'a faixa do Blaziken e desenhada');
    check(temTexto('TROCA DE TESOURO DO SABLEYE'), 'a faixa do Sableye e desenhada');
    check(temTexto('AVALIACAO DO VOLTORB'), 'a faixa do Voltorb e desenhada');
    check(temTexto('AREA LUMINOSA'), 'a Area Luminosa e desenhada');
    check(temTexto('VOLTAR AO LOBBY'), 'o botao de voltar ao lobby e desenhado');

    const esperados = [
        { src: 'SpriteCollab/portrait/0352/Normal.png', x: 36, y: 128 },
        { src: 'SpriteCollab/portrait/0257/Normal.png', x: 348, y: 128 },
        { src: 'SpriteCollab/portrait/0302/Normal.png', x: 36, y: 208 },
        { src: 'SpriteCollab/portrait/0100/Normal.png', x: 348, y: 208 }
    ];
    for (const esperado of esperados) {
        check(imagens.some(img => img.src === esperado.src && img.x === esperado.x
            && img.y === esperado.y && img.w === 40 && img.h === 40),
        'a portrait ' + esperado.src + ' e desenhada em 40x40 na posicao correta');
    }

    check(cidade.clicar(400, 140) === true, 'o clique no tutor encontra uma regiao');
    limpar();
    check(cidade.janela === 'tutor', 'a janela do tutor abriu');
    check(temTexto('> Charmander'), 'o tutor mostra o aliado selecionado');
    check(temTexto('ember, scratch'), 'o tutor mostra os golpes atuais do aliado');
    cidade.clicar(94, 140);
    limpar();
    check(temTexto('> Charmander'), 'com a janela aberta, a cidade nao troca de janela');

    cidade.clicar(320, 360);
    limpar();
    check(cidade.janela === null, 'SAIR fecha a janela');
    cidade.clicar(94, 220);
    limpar();
    check(cidade.janela === 'troca', 'o clique na faixa do Sableye abre a troca');
    check(temTexto('Tributos na bolsa') && temTexto('TROCAR'), 'a janela da troca mostra os tributos');
    cidade.clicar(320, 360);
    cidade.clicar(400, 220);
    limpar();
    check(cidade.janela === 'avaliacao', 'o clique na faixa do Voltorb abre a avaliacao');
    check(temTexto('Custa 150 de ouro') && temTexto('AVALIAR'), 'a janela da avaliacao mostra o custo');

    cidade.clicar(320, 360);
    cidade.clicar(94, 140);
    cidade.clicar(320, 360);
    cidade.clicar(320, 310);
    limpar();
    check(cidade.modo === 'area', 'a Area Luminosa troca o modo para area');
    check(temTexto('EVOLUCAO') && temTexto('VOLTAR A CIDADE'), 'a area mostra evolucao e volta');
    cidade.clicar(528, 440);
    limpar();
    check(cidade.modo === 'cidade', 'VOLTAR A CIDADE retorna ao modo cidade');

    cidade.clicar(88, 440);
    check(cidade.pediuVoltarAoLobby === true, 'VOLTAR AO LOBBY sinaliza o retorno');
}

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
