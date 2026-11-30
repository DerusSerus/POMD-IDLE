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
let chamadasDevSandbox = 0;
window.hud = { enviarMensagemLog: texto => logs.push(String(texto)) };
window.player = {
    nome: 'Pikachu', gridX: 1, gridY: 1, nivel: 5, hpAtual: 30,
    atkFisicoUsuario: 10, atkMagicoUsuario: 10
};
window.listaInimigos = [];
window.andarAtual = 1;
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
    adicionar() { chamadasDevSandbox++; return null; }
};

// Fabrica de gameplay espelhada do padrao do shopSystem: o alvo e um
// InimigoSelvagem com AnimData carregado de forma assincrona.
let cargas = 0;
let resolverCarga = null;
window.animDataLoader = {
    carregar() {
        cargas++;
        return new Promise(resolve => { resolverCarga = resolve; });
    }
};
global.InimigoSelvagem = class {
    constructor(x, y, especie, obterXml, tatica, andar) {
        this.nome = 'Bulbasaur';
        this.especie = especie;
        this.gridX = x;
        this.gridY = y;
        this.taticaId = tatica;
        this.andar = andar;
        this.nivel = 5;
        this.hpAtual = 30;
        this.vidaMaximaBase = 30;
        this._xml = obterXml();
    }
};
window.InimigoSelvagem = global.InimigoSelvagem;

let zonaAtual = 'zona_a';
const cardAtivo = {
    id: 'zona_a:bulbasaur:1', especie: 'bulbasaur', nome: 'Bulbasaur',
    zonaId: 'zona_a', zonaNome: 'Zona A', maxAndar: 12,
    andarInicio: 1, andarFim: 12, nivelPMDO: 15
};
window.missoes = {
    alvoAtivo: () => cardAtivo,
    registrarResgate: alvo => { resgates.push(alvo); return true; }
};
window.zoneLoader = { zonaDoAndar: () => ({ id: zonaAtual, nome: 'Zona A' }) };
window.dungeon = {
    mapaAtual: { escada: { x: 20, y: 20 } },
    isChao: (x, y) => !(x === 5 && y === 5),
    verificarChaoCaminhavel: (x, y) => !(x === 5 && y === 5),
    obterAtorEm: () => null,
    ehEscada: (x, y) => x === 20 && y === 20
};

load('src/world/respawn.js');
load('src/world/missaoSpawn.js');
load('src/input/controles.js');
let tilesFallback = [{ x: 11, y: 10 }];
window.respawnInimigos.tilesLivresForaDaVisao = () => tilesFallback;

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

check(spawn.chanceNoAndar(1, 12) === 0.25,
    'o primeiro andar tem chance baixa de 25%');
check(spawn.chanceNoAndar(10, 12) === 1 && spawn.chanceNoAndar(12, 12) === 1,
    'os tres ultimos andares tem chance cheia');
check(spawn.chanceNoAndar(5, 12) > spawn.chanceNoAndar(2, 12)
    && spawn.chanceNoAndar(2, 12) > spawn.chanceNoAndar(1, 12),
    'a chance cresce monotonicamente entre o primeiro e o penultimo bloco');

(async () => {
    Math.random = () => 0.9;
    window.andarAtual = 1;
    check((await spawn.tentarSpawn([{ x: 10, y: 10 }])) === null
        && window.listaInimigos.length === 0 && cargas === 0,
        'no primeiro andar, com sorte fora da chance, nada nasce');

    window.andarAtual = 12;
    const promessa = spawn.tentarSpawn([{ x: 10, y: 10 }]);
    check(window.listaInimigos.length === 0 && !window.missaoAlvo && cargas === 1,
        'antes do await da fabrica o alvo ainda nao entrou no mapa');
    resolverCarga({});
    const alvo = await promessa;
    check(!!alvo && alvo.alvoMissao === true && alvo.ehAlvoMissao === true
        && alvo.taticaId === 'slow_wander',
        'com sorte dentro da chance o alvo nasce neutro e vagaroso');
    check(alvo.gridX === 10 && alvo.gridY === 10,
        'o alvo nasce em um tile candidato do gerador');
    check(window.listaInimigos.includes(alvo) && window.missaoAlvo === alvo,
        'depois do await o alvo entra na lista e na referencia da missao');
    check(!!alvo._ordemSpawnTurno && Number.isFinite(alvo._ordemSpawnTurno),
        'o alvo recebe ordem de turno como qualquer inimigo de gameplay');
    check(window.respawnInimigos.inimigosVivos() === 0,
        'a reposicao nao conta o alvo da missao');
    check(logs.some(t => t.includes('ALVO DE RESGATE')),
        'o log avisa que o alvo apareceu');
    check(chamadasDevSandbox === 0,
        'o spawn do alvo nunca usa DevSandbox');

    zonaAtual = 'zona_b';
    window.andarAtual = 12;
    check((await spawn.tentarSpawn([{ x: 12, y: 10 }])) === null
        && window.listaInimigos.length === 1 && cargas === 1,
        'em outra dungeon o alvo nao nasce');
    zonaAtual = 'zona_a';

    spawn.limpar();
    const antesFallback = window.listaInimigos.length;
    const promessaFallback = spawn.tentarSpawn([]);
    resolverCarga({});
    const alvoFallback = await promessaFallback;
    check(!!alvoFallback && alvoFallback.gridX === 11 && alvoFallback.gridY === 10
        && window.listaInimigos.length === antesFallback + 1,
        'sem candidatos do gerador o alvo usa tiles livres de gameplay');

    tilesFallback = [];
    window.andarAtual = 12;
    check((await spawn.tentarSpawn([{ x: 5, y: 5 }])) === null,
        'tile bloqueado sem alternativa nao gera alvo');

    window.listaInimigos.length = 0;
    window.listaInimigos.push(alvo);
    window.missaoAlvo = alvo;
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

    const inimigoComum = { nome: 'Rattata', gridX: 2, gridY: 1, hpAtual: 20 };
    window.listaInimigos.push(inimigoComum);
    const antesAtaques2 = ataques;
    ctrl.executarAtaqueBasicoDirecional();
    check(ataques === antesAtaques2 + 1,
        'sem alvo de missao a tecla F mantem o ataque normal');

    console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
    if (falhas) process.exitCode = 1;
})();
