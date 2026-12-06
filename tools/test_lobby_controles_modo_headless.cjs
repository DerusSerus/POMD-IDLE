// Regressao: o botao GERENCIAR e um controle do modo equipe do lobby.
// Ele so pode ficar visivel quando a LobbyCena estiver no modo equipe,
// inclusive depois de ir aos mapas e voltar.
// Uso: node tools/test_lobby_controles_modo_headless.cjs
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

const elementos = {
    'tela-lobby': { style: { display: 'block' } },
    'btn-gerenciador-mesa': { style: { display: '' } },
    'btn-entrar-cidade': { style: { display: '' }, className: 'btn-poke', onclick: null },
    'btn-abrir-mapas': { style: { display: '' }, className: 'btn-poke', onclick: null },
    'lobby-rodape': { style: { display: '' } },
    'lobby-acoes': { style: { display: '' } },
    'lobby-save-info': { style: { display: '' } }
};
global.document = {
    getElementById: id => elementos[id] || null,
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

const ctxFalso = {
    imageSmoothingEnabled: true,
    fillStyle: '', strokeStyle: '', font: '', lineWidth: 1,
    textAlign: '', textBaseline: '',
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    arc() {}, fill() {}, stroke() {}, strokeRect() {},
    createLinearGradient() { return { addColorStop() {} }; },
    fillRect() {}, fillText() {}, drawImage() {}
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
window.menuBau = { aberto: false, desenhar() {}, tratarCliqueCanvas() {} };
let quadroAberto = 0;
window.quadroMissoes = { abrir() { quadroAberto++; } };

load('src/world/cidadeRegras.js');
load('data/skills_battle_data_data.js');
load('src/world/kecleonCidade.js');
load('src/world/cidadeEstado.js');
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

const gerenciar = () => elementos['btn-gerenciador-mesa'].style.display !== 'none';
const botaoCidade = () => elementos['btn-entrar-cidade'].style.display !== 'none';
const botaoMapas = () => elementos['btn-abrir-mapas'].style.display !== 'none';
const rodapeCasa = () => elementos['lobby-rodape'].style.display !== 'none';
const visivel = valor => valor !== 'none';

check(!!window.LobbyCena, 'a classe LobbyCena carregou');

if (window.LobbyCena) {
    const lobby = new window.LobbyCena(canvasFalso);
    lobby.atores = [];
    window.lobbyCena = lobby;

    check(lobby.modo === 'equipe' && gerenciar() && botaoCidade() && botaoMapas() && rodapeCasa(),
        'GERENCIAR, a frase CASA DA EQUIPE e ABRIR MAPAS ficam visiveis no modo equipe');

    lobby.entrarCidade();
    check(lobby.modo === 'cidade' && !gerenciar() && !botaoCidade() && !botaoMapas() && !rodapeCasa(),
        'os tres botoes e a frase CASA DA EQUIPE ficam escondidos na cidade');

    clicarCanvas(320, 314);
    check(lobby.cidade && lobby.cidade.modo === 'area' && !gerenciar() && !botaoCidade() && !botaoMapas() && !rodapeCasa(),
        'os tres botoes e a frase continuam escondidos na Area Luminosa');

    lobby.voltarAoLobby();
    check(lobby.modo === 'equipe' && gerenciar() && botaoCidade() && botaoMapas() && rodapeCasa(),
        'os tres botoes e a frase voltam a ficar visiveis no lobby');

    clicarCanvas(556, 50);
    check(quadroAberto === 1 && lobby.modo === 'equipe',
        'o clique no mural abre o quadro de missoes');

    elementos['btn-entrar-cidade'].onclick = () => lobby.entrarCidade();
    elementos['btn-entrar-cidade'].onclick();
    check(lobby.modo === 'cidade', 'o clique no botao DOM abre a cidade');
    clicarCanvas(88, 440);
    check(lobby.modo === 'equipe' && gerenciar() && botaoCidade() && botaoMapas() && rodapeCasa(),
        'o botao VOLTAR AO LOBBY da cidade tambem restaura botoes e frase');

    // mostrarLobby() e uma funcao inline do jogo.html. Extrai-la e execut-la
    // com uma cena espiao prova que o retorno dos mapas restaura o modo.
    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    const codigoLobby = fs.readFileSync(path.join(ROOT, 'src/ui/lobby.js'), 'utf8');
    const iniAcoes = html.indexOf('<div id="lobby-acoes">');
    const trechoAcoes = iniAcoes >= 0 ? html.slice(iniAcoes, html.indexOf('</div>', iniAcoes)) : '';
    check(trechoAcoes.includes('id="btn-entrar-cidade"') &&
        trechoAcoes.includes('id="btn-abrir-mapas"') &&
        trechoAcoes.includes('class="btn-poke"') &&
        trechoAcoes.includes('window.lobbyCena?.entrarCidade?.()') &&
        trechoAcoes.includes('window.abrirMapasDesdeLobby?.()') &&
        trechoAcoes.indexOf('btn-entrar-cidade') < trechoAcoes.indexOf('btn-abrir-mapas'),
        'os botoes DOM da casa e dos mapas usam btn-poke e ficam juntos');
    check(/\['btn-gerenciador-mesa',\s*'btn-entrar-cidade',\s*'btn-abrir-mapas',\s*'lobby-rodape'\]/.test(codigoLobby),
        'lobby.js esconde e mostra os botoes e a frase CASA DA EQUIPE juntos');
    check(!codigoLobby.includes('_desenharBotaoCidade') &&
        !codigoLobby.includes('fillText("ENTRAR NA CIDADE"') &&
        !codigoLobby.includes('ponto.x >= 208'),
        'o desenho e o clique antigos do canvas foram removidos');
    check(html.includes('src/ui/lobby.js?v=20261206_lobby_sprite_lv5'),
        'jogo.html usa o cache-busting atualizado de lobby.js');
    check(html.includes('window.sincronizarCasaComEstado = async function()'),
        'jogo.html expoe a reconstrucao da casa para o gerenciador');
    const inicio = html.indexOf('window.mostrarLobby = async function() {');
    check(inicio >= 0, 'jogo.html define window.mostrarLobby');
    if (inicio >= 0) {
        let i = html.indexOf('{', inicio);
        let profundidade = 0;
        let fim = -1;
        for (; i < html.length; i++) {
            if (html[i] === '{') profundidade++;
            else if (html[i] === '}') {
                profundidade--;
                if (profundidade === 0) { fim = i + 1; break; }
            }
        }
        check(fim > inicio, 'o corpo de mostrarLobby foi extraido');
        if (fim > inicio) {
            (0, eval)(html.slice(inicio, fim) + '\n//# sourceURL=jogo.html#mostrarLobby');
            const cenaEspiao = {
                atores: [],
                modo: 'cidade',
                chamadasVoltar: 0,
                voltarAoLobby() { this.chamadasVoltar++; this.modo = 'equipe'; },
                async definirEquipe() {},
                iniciar() {}
            };
            window.lobbyCena = cenaEspiao;
            window.portraitRend = { atualizarMiniaturaLider() {} };
            window.saveSystem = { carregar() { return null; } };
            let sincronizouCasa = 0;
            window.sincronizarCasaComEstado = async function() { sincronizouCasa++; };
            window.mostrarLobby().then(() => {
                check(cenaEspiao.chamadasVoltar === 1 && cenaEspiao.modo === 'equipe',
                    'mostrarLobby restaura o modo equipe ao voltar dos mapas');
                check(sincronizouCasa === 1,
                    'mostrarLobby reconstrui a casa pelo ponto unico de sincronizacao');
                console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
                if (falhas) process.exitCode = 1;
            }).catch(erro => {
                console.error('ERRO: ' + erro.message);
                console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + (falhas + 1));
                process.exitCode = 1;
            });
        } else {
            console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
            if (falhas) process.exitCode = 1;
        }
    } else {
        console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
        if (falhas) process.exitCode = 1;
    }
} else {
    console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
    if (falhas) process.exitCode = 1;
}

// Mantem a funcao visivel para leitores do teste; nao e usada como assercao.
void visivel;
