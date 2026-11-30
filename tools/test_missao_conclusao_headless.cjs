// Teste headless da conclusao e recompensa das missoes na saida da dungeon.
// Uso: node tools/test_missao_conclusao_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = globalThis;
global.document = { addEventListener() {}, getElementById: () => null };
global.navigator = {};
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(valor) { this._src = valor; }
    get src() { return this._src; }
};

let total = 0;
let falhas = 0;
function check(condicao, mensagem) {
    total++;
    if (condicao) console.log('[OK] ' + mensagem);
    else { console.error('[FALHA] ' + mensagem); falhas++; }
}
function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}
function encerrar() {
    console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
    if (falhas) process.exitCode = 1;
}

const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
const inicio = html.indexOf('window.concluirMissaoNaSaida = function(');
const fim = html.indexOf('window.sairDaDungeon = function(', inicio);
check(inicio >= 0 && fim > inicio, 'a funcao de conclusao existe no HTML');
if (inicio < 0 || fim <= inicio) { encerrar(); return; }
(0, eval)(html.slice(inicio, fim) + '\n//# sourceURL=jogo.html:concluirMissaoNaSaida');

const recompensa = { poke: 200, oran: 1, leppa: 1, fama: 20 };
const listaLogs = [];
const listaItens = [];
let famaDefinida = null;
let resposta = { concluida: false, motivo: 'outro' };
const motivos = [];
window.ouro = 500;
window.fame = 100;
window.inventarioJogador = [];
window.itensChaoManager = {
    adicionarAoInventario(id, qtd) { listaItens.push([id, qtd]); }
};
window.rankSystem = { definirFama(valor) { famaDefinida = valor; } };
window.hud = { enviarMensagemLog(texto) { listaLogs.push(String(texto)); } };
window.missoes = {
    registrarFimDungeon(motivo) {
        motivos.push(motivo);
        return resposta;
    }
};

const fn = window.concluirMissaoNaSaida;
check(typeof fn === 'function', 'concluirMissaoNaSaida foi instalada no window');

check(fn('outro') === null && window.ouro === 500 && famaDefinida === null
    && listaItens.length === 0, 'sem conclusao nao credita nada');
check(motivos[motivos.length - 1] === 'outro', 'o motivo e encaminhado ao modulo de missoes');

resposta = {
    concluida: true, motivo: 'concluida', recompensa,
    especie: 'bulbasaur', nome: 'Bulbasaur', dungeon: 'Zona A'
};
const resultado = fn('concluida');
check(!!resultado && resultado.concluida === true
    && resultado.especie === 'bulbasaur' && resultado.dungeon === 'Zona A'
    && resultado.recompensa === recompensa,
    'o relatorio recebe o objeto da missao concluida');
check(window.ouro === 700, 'o ouro da recompensa e creditado');
check(listaItens.length === 2 && listaItens[0][0] === 'berry_oran'
    && listaItens[0][1] === 1 && listaItens[1][0] === 'berry_leppa'
    && listaItens[1][1] === 1, 'Oran e Lepa entram na bolsa');
check(famaDefinida === 120, 'a fama e absoluta: fama atual mais o ganho');
check(listaLogs.some(t => t.includes('MISSAO CONCLUIDA') && t.includes('BULBASAUR')
    && t.includes('ZONA A')), 'o log registra a especie e a dungeon');

for (const motivo of ['concluida', 'fugir', 'escapou', 'derrota']) {
    const antes = window.ouro;
    resposta = { concluida: true, motivo, recompensa, especie: 'pikachu', dungeon: 'Zona B' };
    const pago = fn(motivo);
    check(!!pago && pago.concluida === true && window.ouro === antes + 200,
        'o motivo ' + motivo + ' paga a recompensa cheia');
    check(motivos[motivos.length - 1] === motivo,
        'o motivo ' + motivo + ' chega intacto ao modulo de missoes');
}

const corpoSaida = html.slice(fim, html.indexOf('window.alternarModoJogo', fim));
check(corpoSaida.includes('window.concluirMissaoNaSaida?.(motivoNormalizado)'),
    'sairDaDungeon aciona a conclusao com o motivo normalizado');
check(corpoSaida.indexOf('concluirMissaoNaSaida') < corpoSaida.indexOf('snapshotDungeon?.finalizar'),
    'a recompensa entra antes do snapshot para o relatorio ver o ouro');
check(corpoSaida.indexOf('concluirMissaoNaSaida') < corpoSaida.indexOf("saveSystem?.salvar?.(motivoNormalizado)"),
    'a recompensa entra no checkpoint gravado na saida');
check(corpoSaida.includes('relatorio.missao = missao'),
    'o relatorio recebe o resultado da missao');
check(/registrarSaidaPorRecarga[\s\S]{0,400}?concluirMissaoNaSaida\?.\('fugir'\)/.test(html),
    'a saida por recarga tambem conta como fuga para a missao');

const textosDesenhados = [];
const ctx = {
    fillStyle: '', font: '', lineWidth: 1,
    fillRect() {}, strokeRect() {}, clearRect() {}, save() {}, restore() {},
    createLinearGradient() { return { addColorStop() {} }; },
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, closePath() {}, arc() {},
    drawImage() {}, measureText(t) { return { width: String(t).length * 8 }; },
    fillText(t) { textosDesenhados.push(String(t)); }
};
const canvas = {
    width: 640, height: 480, getContext: () => ctx, addEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 480 })
};
global.requestAnimationFrame = () => 1;
global.cancelAnimationFrame = () => {};
load('src/data/ranksPmdo.js');
load('src/ui/telaResultadoDungeon.js');
const tela = new window.TelaResultadoDungeon(canvas);
const dados = {
    motivo: 'concluida', semSnapshot: false,
    deltas: { nivel: 1, exp: 100, ouro: 200, fame: 20 },
    rank: { rankAntes: 'none', rankDepois: 'bronze', fameAntes: 100, fameDepois: 120, promocoes: [] },
    itens: [], equipe: [], serie: [],
    totais: { itensDistintos: 0, unidadesColetadas: 0, turnosRegistrados: 0 },
    missao: { concluida: true, especie: 'bulbasaur', dungeon: 'Zona A', recompensa }
};
tela._desenharFama(ctx, dados, 640);
check(textosDesenhados.includes('MISSAO DE RESGATE CONCLUIDA'),
    'a tela de resultado desenha o aviso da missao');
check(textosDesenhados.includes('+200 POKE | 1 ORAN | 1 LEPA | +20 FAMA'),
    'a tela mostra a recompensa completa');

encerrar();
