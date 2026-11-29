// Teste headless da integração da cidade como modo do LobbyCena.
// Uso: node tools/test_cidade_lobby_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const errosCarregamento = [];
global.window = globalThis;
global.location = { search: '' };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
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
global.cancelAnimationFrame = () => {};
global.setTimeout = () => 0;
global.setInterval = () => 0;
global.Renderer = class {
    desenharSombra() {}
    desenharPersonagem() {}
};

let textos = [];
let imagens = [];
const ctxFalso = {
    imageSmoothingEnabled: true,
    fillStyle: '', strokeStyle: '', font: '', lineWidth: 1,
    textAlign: '', textBaseline: '',
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    arc() {}, fill() {}, stroke() {}, strokeRect() {},
    createLinearGradient() { return { addColorStop() {} }; },
    fillRect() {},
    fillText(texto) { textos.push(String(texto)); },
    drawImage(imagem, x, y, w, h) { imagens.push({ src: imagem.src, x, y, w, h }); }
};
const handlers = {};
const canvasFalso = {
    width: 640, height: 480, style: {},
    getContext() { return ctxFalso; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 640, height: 480 }; },
    addEventListener(nome, funcao) { (handlers[nome] = handlers[nome] || []).push(funcao); }
};
function clicarCanvas(x, y) {
    const evento = { clientX: x, clientY: y, preventDefault() {} };
    for (const funcao of handlers.pointerdown || []) funcao(evento);
}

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
window.menuBau = null;
let bausAbertos = [];
window.menuBau = {
    aberto: false,
    abrir(id) { bausAbertos.push(id); },
    desenhar() {},
    tratarCliqueCanvas() {}
};

load('src/world/cidadeRegras.js');
load('data/evolucoes_pmdo.js');
load('data/skills_battle_data_data.js');
load('src/world/kecleonCidade.js');
load('src/world/cidadeEstado.js');
load('data/npcs_wiki.js');
load('src/ui/npcsCidade.js');
load('src/ui/cidadeModo.js');
load('src/ui/lobby.js');

let total = 0;
let falhas = 0;
function check(cond, msg) {
    total++;
    if (cond) console.log('OK: ' + msg);
    else { falhas++; console.error('FALHOU: ' + msg); }
}
if (errosCarregamento.length) console.error('CARREGAMENTO: ' + errosCarregamento.join(' | '));

check(!!window.LobbyCena, 'a classe LobbyCena carregou');

if (window.LobbyCena) {
    const lobby = new window.LobbyCena(canvasFalso);
    lobby.atores = [{ nome: 'Rattata', pixelX: 100, pixelY: 100, ehLider: false }];
    const limpar = () => { textos = []; imagens = []; lobby.desenhar(); };
    const temTexto = trecho => textos.some(t => t.includes(trecho));
    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');

    check(lobby.modo === 'equipe', 'o lobby comeca no modo equipe');
    limpar();
    check(!temTexto('ENTRAR NA CIDADE'), 'o botao de entrada nao e mais desenhado no canvas');
    check(!textos.includes('CIDADE'), 'o modo equipe nao desenha o titulo da cidade');

    check(typeof lobby.entrarCidade === 'function', 'entrarCidade existe');
    check(typeof lobby.voltarAoLobby === 'function', 'voltarAoLobby existe');

    if (typeof lobby.entrarCidade !== 'function' || typeof lobby.voltarAoLobby !== 'function') {
        console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
        process.exit(1);
    }

    lobby.entrarCidade();
    check(lobby.modo === 'cidade', 'entrarCidade muda o modo');
    limpar();
    check(temTexto('LOJA DO KECLEON - ITENS'), 'a cidade aparece no canvas do lobby');
    check(imagens.filter(img => img.w === 40 && img.h === 40).length === 4,
        'as quatro portraits aparecem no canvas do lobby');
    check(!textos.includes('RATTATA'), 'a cidade nao desenha as etiquetas dos atores do lobby');

    lobby.voltarAoLobby();
    check(lobby.modo === 'equipe', 'voltarAoLobby retorna ao modo equipe');
    bausAbertos = [];
    clicarCanvas(92, 164);
    check(bausAbertos.length === 1 && bausAbertos[0] === 'unico',
        'no modo equipe o clique no bau continua abrindo o menu do bau');
    lobby.entrarCidade();
    check(lobby.modo === 'cidade', 'o botao DOM de entrada abre a cidade');

    clicarCanvas(94, 220);
    check(lobby.cidade && lobby.cidade.janela === 'troca',
        'o clique na faixa do Sableye abre a janela da troca');
    clicarCanvas(320, 360);
    check(lobby.cidade.janela === null, 'SAIR fecha a janela antes de voltar ao lobby');
    clicarCanvas(88, 440);
    check(lobby.modo === 'equipe', 'o clique em VOLTAR AO LOBBY retorna a sala');

    check(html.includes('id="btn-entrar-cidade"') && html.includes('>ENTRAR NA CIDADE</button>'),
        'o botao de entrada e um botao DOM no lobby');
    for (const script of [
        'src/world/cidadeRegras.js?v=20261129_r2_2_3_storage',
        'data/evolucoes_pmdo.js?v=20261128_evolucoes_base',
        'src/world/cidadeEstado.js?v=20261129_r2_2_3_resumo',
        'src/ui/cidadeModo.js?v=20261129_sem_placeholder_npc',
        'src/world/kecleonCidade.js?v=20261129_r2_2_3_storage',
        'src/ui/lobby.js?v=20261129_r2_2_3_storage'
    ]) {
        check(html.includes(script), 'jogo.html inclui ' + script);
    }
    check(html.includes('window.CidadeEstado.unirBaseComSave(baseDtos, salvos)'),
        'o lobby preserva o recruta em memoria ao abrir a cidade');

    // O quadrado amarelo no canto dos retratos vinha do placeholder do Renderer,
    // chamado para NPCs que nao tem folha de sprite carregada na cidade.
    const codigoCidade = fs.readFileSync(path.join(ROOT, 'src/ui/cidadeModo.js'), 'utf8');
    check(!codigoCidade.includes('renderizadorNpcs.desenharPersonagem'),
        'a cidade nao desenha personagens sobre os retratos (sem placeholder amarelo)');
    check(!codigoCidade.includes('const renderizadorNpcs'),
        'a cidade nao instancia mais o Renderer para os balcoes');

    // Apos atualizar a pagina o checkpoint e a fonte de verdade do time: a
    // Area Luminosa le window.player e window.listaAliados, entao o lobby
    // precisa repovoar essa memoria antes de criar a cidade.
    const sincronizacao = html.match(/function sincronizarTimeComSave\(dados\) \{[\s\S]*?\n  \}/);
    check(!!sincronizacao && html.includes('sincronizarTimeComSave(save.data)'),
        'o refresh sincroniza lider e time do checkpoint com a memoria viva');
    if (sincronizacao) {
        window.sincronizarTimeComSave = (0, eval)('(' + sincronizacao[0] + ')');
        window.player = null;
        window.listaAliados = [];
        window.baseAliados = [];
        sincronizarTimeComSave({
            player: { nome: 'charmander', nivel: 16, equipadas: [], learnedSkillIds: [] },
            aliados: [{ nome: 'bulbasaur', nivel: 16, equipadas: [], learnedSkillIds: [] }]
        });
        check(window.player && window.player.nome === 'charmander'
            && window.listaAliados.length === 1 && window.listaAliados[0].nome === 'bulbasaur',
            'a sincronizacao repovoa o lider e o time vivos apos atualizar a pagina');
        const estadoAposRefresh = window.CidadeEstado.criar();
        check(estadoAposRefresh.time.length === 2
            && estadoAposRefresh.time.some(a => a.nome === 'Charmander')
            && estadoAposRefresh.time.some(a => a.nome === 'Bulbasaur'),
            'a Area Luminosa ve o time salvo apos atualizar a pagina');
    }
}

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
