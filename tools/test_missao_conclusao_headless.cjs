// Teste headless da entrega da missao pelo Board e do credito da recompensa.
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

// Contrato da entrega pelo Board, testado no modulo real antes de evalar o HTML.
const entrada = (especie, nome, dex, nivelPMDO) => ({
    especie, nome, dex, chave: especie, gen: 1,
    nivelMin: nivelPMDO, nivelMax: nivelPMDO, alcanceMin: 0, alcanceMax: 10,
    rate: 10, tatica: 'wander_normal'
});
const zonasEntrega = [
    { id: 'zona_a', nome: 'Zona A', nivelPMDO: 15, equipe: [entrada('bulbasaur', 'Bulbasaur', 1, 5)] },
    { id: 'zona_b', nome: 'Zona B', nivelPMDO: 28, equipe: [entrada('charmander', 'Charmander', 4, 8)] },
    { id: 'zona_c', nome: 'Zona C', nivelPMDO: 43, equipe: [entrada('squirtle', 'Squirtle', 7, 12)] },
    { id: 'zona_d', nome: 'Zona D', nivelPMDO: 61, equipe: [entrada('pikachu', 'Pikachu', 25, 16)] }
];
window.zoneLoader = {
    jornada: () => zonasEntrega,
    sortearEspecie: zona => (zona && zona.equipe && zona.equipe[0]) || null,
    maxAndarDaZona: () => 12
};
let savesModulo = 0;
window.saveSystem = { salvar() { savesModulo++; } };
let sementeEntrega = 0;
Math.random = () => { sementeEntrega = (sementeEntrega + 0.13) % 1; return sementeEntrega; };
load('src/core/missoes.js');
const moduloEntrega = new window.Missoes();
moduloEntrega.inicializar();
check(moduloEntrega.concluirNoBoard() === null,
    'sem missao ativa a entrega retorna null');
const cardsEntrega = moduloEntrega.estado().cards;
check(moduloEntrega.aceitar(cardsEntrega[0].id) === true,
    'a primeira missao e aceita');
check(moduloEntrega.concluirNoBoard() === null,
    'ativa sem resgate a entrega retorna null');
check(moduloEntrega.registrarResgate({ nome: 'Bulbasaur' }) === true,
    'o resgate e registrado');
const savesAntesEntrega = savesModulo;
const entrega = moduloEntrega.concluirNoBoard();
check(!!entrega && entrega.concluida === true && entrega.especie === cardsEntrega[0].especie
    && entrega.nome === cardsEntrega[0].nome && entrega.dungeon === cardsEntrega[0].zonaNome
    && entrega.cardId === cardsEntrega[0].id
    && entrega.recompensa.poke > 0 && entrega.recompensa.oran === 1
    && entrega.recompensa.leppa === 1 && entrega.recompensa.fama > 0,
    'a entrega devolve especie, nome, dungeon, cardId e recompensa');
check(moduloEntrega.estado().cards[0].concluido === true,
    'o card entregue fica marcado como concluido');
check(moduloEntrega.estado().ativaId === null && moduloEntrega.estado().resgatada === false
    && moduloEntrega.estado().alvoResgatado === null,
    'a entrega libera a missao ativa');
check(moduloEntrega.concluirNoBoard() === null,
    'clique duplo em CONCLUIR nao paga duas vezes');
check(savesModulo === savesAntesEntrega,
    'concluirNoBoard nao grava antes dos creditos do Board');
check(moduloEntrega.aceitar(cardsEntrega[0].id) === false,
        'um card entregue nao pode ser aceito de novo');
check(moduloEntrega.aceitar(cardsEntrega[1].id) === true,
    'outro card pode ser aceito na hora');

const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
const inicio = html.indexOf('window.concluirMissaoNoBoard = function(');
const fim = html.indexOf('window.sairDaDungeon = function(', inicio);
check(inicio >= 0 && fim > inicio, 'a funcao de entrega do Board existe no HTML');
if (inicio < 0 || fim <= inicio) { encerrar(); return; }
(0, eval)(html.slice(inicio, fim) + '\n//# sourceURL=jogo.html:concluirMissaoNoBoard');

const recompensa = { poke: 200, oran: 1, leppa: 1, fama: 20 };
const listaLogs = [];
const listaItens = [];
const eventos = [];
const saves = [];
let famaDefinida = null;
let resposta = { concluida: false };
window.ouro = 500;
window.fame = 100;
window.inventarioJogador = [];
window.itensChaoManager = {
    adicionarAoInventario(id, qtd) { listaItens.push([id, qtd]); eventos.push('item'); }
};
window.rankSystem = { definirFama(valor) { famaDefinida = valor; eventos.push('fama'); } };
window.hud = { enviarMensagemLog(texto) { listaLogs.push(String(texto)); } };
window.saveSystem = {
    salvar(motivo) { saves.push(String(motivo)); eventos.push('save'); }
};
window.missoes = {
    concluirNoBoard() { return resposta; },
    registrarFimDungeon() { return resposta; }
};

const fn = window.concluirMissaoNoBoard;
check(typeof fn === 'function', 'concluirMissaoNoBoard foi instalada no window');
check(typeof window.concluirMissaoNaSaida !== 'function',
    'o alias antigo de pagamento na saida foi removido');

check(fn() === null && window.ouro === 500 && famaDefinida === null
    && listaItens.length === 0 && saves.length === 0,
    'sem conclusao nao credita nada');

resposta = {
    concluida: true, recompensa,
    especie: 'bulbasaur', nome: 'Bulbasaur', dungeon: 'Zona A'
};
const resultado = fn();
check(!!resultado && resultado.concluida === true
    && resultado.especie === 'bulbasaur' && resultado.dungeon === 'Zona A'
    && resultado.recompensa === recompensa,
    'a entrega do Board devolve o resultado da missao');
check(window.ouro === 700, 'o ouro da recompensa e creditado');
check(listaItens.length === 2 && listaItens[0][0] === 'berry_oran'
    && listaItens[0][1] === 1 && listaItens[1][0] === 'berry_leppa'
    && listaItens[1][1] === 1, 'Oran e Lepa entram na bolsa');
check(famaDefinida === 120, 'a fama e absoluta: fama atual mais o ganho');
check(listaLogs.some(t => t.includes('MISSAO CONCLUIDA') && t.includes('BULBASAUR')
    && t.includes('ZONA A')), 'o log registra a especie e a dungeon');
check(saves[0] === 'missao_concluida',
    'o save e gravado com o motivo da entrega');
check(eventos.slice(-4).join(',') === 'item,item,fama,save',
    'o save acontece depois de ouro, itens e fama');

for (const especie of ['pikachu', 'charmander', 'squirtle']) {
    const antes = window.ouro;
    resposta = { concluida: true, recompensa, especie, dungeon: 'Zona B' };
    const pago = fn();
    check(!!pago && pago.concluida === true && window.ouro === antes + 200,
        'a entrega de ' + especie + ' paga a recompensa cheia');
}

const corpoSaida = html.slice(fim, html.indexOf('window.alternarModoJogo', fim));
check(corpoSaida.includes('window.missoes?.registrarFimDungeon?.(motivoNormalizado)'),
    'sairDaDungeon so contabiliza a dungeon com o motivo normalizado');
check(!html.includes('concluirMissaoNaSaida'),
    'nenhum caminho de saida paga a recompensa');
check(!corpoSaida.includes('relatorio.missao'),
    'o relatorio nao recebe mais recompensa de missao');
check(corpoSaida.indexOf('registrarFimDungeon') < corpoSaida.indexOf('snapshotDungeon?.finalizar'),
    'a contagem entra antes do snapshot do relatorio');
check(corpoSaida.indexOf('registrarFimDungeon') < corpoSaida.indexOf("saveSystem?.salvar?.(motivoNormalizado)"),
    'a contagem entra no checkpoint gravado na saida');
check(/registrarSaidaPorRecarga[\s\S]{0,400}?registrarFimDungeon\?.\('fugir'\)/.test(html),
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
check(!textosDesenhados.includes('MISSAO DE RESGATE CONCLUIDA'),
    'a tela de resultado nao anuncia missao concluida na saida');
check(!textosDesenhados.some(t => t.includes('200 POKE') && t.includes('ORAN')),
    'a tela de resultado nao mostra a recompensa da missao');

encerrar();
