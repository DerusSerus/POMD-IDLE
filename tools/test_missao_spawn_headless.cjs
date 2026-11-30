// Teste headless do spawn e da interacao com o alvo de resgate.
// Uso: node tools/test_missao_spawn_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = globalThis;
global.document = { addEventListener() {}, getElementById: () => null };
global.navigator = {};
global.requestAnimationFrame = () => 0;
global.setInterval = () => 0;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(valor) { this._src = valor; }
    get src() { return this._src; }
};
function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

let total = 0;
let falhas = 0;
function check(condicao, mensagem) {
    total++;
    if (condicao) console.log('[OK] ' + mensagem);
    else { console.error('[FALHA] ' + mensagem); falhas++; }
}

const logs = [];
const resgates = [];
let acoes = 0;
let ataques = 0;
window.hud = { enviarMensagemLog: texto => logs.push(String(texto)) };
window.player = {
    nome: 'Pikachu', gridX: 1, gridY: 1, nivel: 5, hpAtual: 30,
    atkFisicoUsuario: 10, atkMagicoUsuario: 10
};
window.listaInimigos = [];
window.andarAtual = 2;
window.mapaDebugSemCriaturas = false;
window.turnos = {
    estadoAtual: 'AGUARDANDO_PLAYER',
    registrarAcaoJogador() { acoes++; }
};
window.obterAtorControlado = () => window.player;
window.vetorDoOlhar = () => ({ dx: 1, dy: 0 });
window.alvoNaVisaoDoOlhar = () => null;
window.shopSystem = null;
window.itensChaoManager = null;
window.skillDataBank = {
    obterFichaTecnica: () => ({ nome: 'Attack', element: 'normal', basePower: 0,
        category: 1, animFrameType: 5 })
};
window.skillLogicEngine = { calcularEExecutarAtaque() { ataques++; return true; } };
window.combate = { calcularDanoFinal: () => ({ multiplicador: 1, valorDano: 0 }) };
window.DevSandbox = {
    adicionar(especie, x, y, tatica, nivel) {
        const entidade = { nome: especie, gridX: x, gridY: y, taticaId: tatica,
            nivel, hpAtual: 30, vidaMaximaBase: 30 };
        window.listaInimigos.push(entidade);
        return entidade;
    }
};
const cardAtivo = {
    id: 'zona_a:bulbasaur:1', especie: 'bulbasaur', nome: 'Bulbasaur',
    zonaId: 'zona_a', zonaNome: 'Zona A', andarInicio: 1, andarFim: 3, nivelPMDO: 15
};
window.missoes = {
    alvoAtivo: () => cardAtivo,
    registrarResgate: alvo => { resgates.push(alvo); return true; }
};
window.zoneLoader = { zonaDoAndar: () => ({ id: 'zona_a', nome: 'Zona A' }) };

load('src/world/respawn.js');
load('src/world/missaoSpawn.js');
load('src/input/controles.js');
window.respawnInimigos.tilesLivresForaDaVisao = () => [{ x: 10, y: 10 }, { x: 11, y: 10 }];

check(typeof window.missaoSpawn === 'object' && !!window.missaoSpawn,
    'o modulo de spawn da missao existe');
if (!window.missaoSpawn) {
    console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
    process.exitCode = 1;
    return;
}

const spawn = window.missaoSpawn;
const ctrl = new window.GerenciadorControles();
ctrl.validarProntoParaAgir = () => true;
window.engineControles = ctrl;

Math.random = () => 0.9;
check(spawn.tentarSpawn() === null && window.listaInimigos.length === 0,
    'fora da chance de 25% nenhum alvo aparece');

Math.random = () => 0.1;
const alvo = spawn.tentarSpawn();
check(!!alvo && alvo.alvoMissao === true && alvo.taticaId === 'slow_wander',
    'com sorte dentro de 25% o alvo nasce neutro e vagaroso');
check(!!window.missaoAlvo && window.missaoAlvo === alvo,
    'o alvo fica registrado como referencia da missao');
check(window.respawnInimigos.inimigosVivos() === 0,
    'a reposicao nao conta o alvo da missao');
check(logs.some(t => t.includes('ALVO DE RESGATE')),
    'o log avisa que o alvo apareceu');

alvo.gridX = window.player.gridX + 1;
alvo.gridY = window.player.gridY;
const antesAcoes = acoes;
const antesAtaques = ataques;
ctrl.executarAtaqueBasicoDirecional();
check(resgates.length === 1 && resgates[0] === alvo,
    'F olhando para o alvo registra o resgate');
check(!window.listaInimigos.includes(alvo) && !window.missaoAlvo,
    'o alvo sai do mapa e da referencia apos o resgate');
check(ataques === antesAtaques,
    'o resgate nao dispara o motor de ataques');
check(acoes === antesAcoes + 1,
    'o resgate consome o turno do jogador');

spawn.tentarSpawn();
const inimigoComum = { nome: 'Rattata', gridX: 2, gridY: 1, hpAtual: 20 };
window.listaInimigos.push(inimigoComum);
const antesAtaques2 = ataques;
window.missaoAlvo = null;
ctrl.executarAtaqueBasicoDirecional();
check(ataques === antesAtaques2 + 1,
    'sem alvo de missao a tecla F mantem o ataque normal');

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
