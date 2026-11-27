// Teste headless da coleta de item do chao pelo ator controlado.
// Uso: node tools/test_coleta_ator_controlado_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

global.window = globalThis;
const logs = [];
const aberturasMenu = [];
window.hud = { enviarMensagemLog(mensagem) { logs.push(String(mensagem)); } };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.requestAnimationFrame = () => {};
global.setTimeout = () => 0;
global.setInterval = () => 0;
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}
load('src/entities/entidades.js');
load('src/world/itensChao.js');

window.capacidadeBolsa = 8;
window.inventarioJogador = [];
window.listaAliados = [];
window.listaInimigos = [];
window.dungeon = { ehEscada: () => false, obterAtorEm: () => null };
window.ITENS_PMDO = { berry_oran: { id: 'berry_oran', sprite: 'Berry_Oran' } };
window.menuGround = { abrir(tipo, dados) { aberturasMenu.push({ tipo, dados }); } };
let chamadasLoja = 0;
let carrinho = 0;
window.shopSystem = {
    thief: false,
    onLiderMove() { chamadasLoja++; },
    obterItemLoja(x, y) { return window._itensDeLoja && window._itensDeLoja[x + ',' + y] ? { id: 'berry_oran' } : null; },
    registrarCarrinhoItem() { carrinho++; },
    limparRegistroItem() {}
};
window._itensDeLoja = {};

const xmlConfig = { Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] } };
const lider = new global.Personagem(1, 1, 'Lider', xmlConfig);
lider.ehLider = true;
window.player = lider;
const aliado = new global.Personagem(2, 2, 'Aliado', xmlConfig);
aliado.ehLider = false;
window.listaAliados.push(aliado);

function pisar(ator) {
    ator.estaAndando = true;
    ator.destinoPixelX = ator.pixelX;
    ator.destinoPixelY = ator.pixelY;
    ator.acaoAtual = 'Idle';
    ator._atualizarMovimento();
}
function reset(item) {
    window.inventarioJogador = [];
    window.itensChaoManager.itens = item ? [{ ...item, gridX: item.x, gridY: item.y }] : [];
    window._itensDeLoja = {};
    aberturasMenu.length = 0;
    logs.length = 0;
    chamadasLoja = 0;
    carrinho = 0;
    aliado.equipadoItem = null;
    aliado.podePegarItens = false;
}

// 1. Aliado controlado coleta item comum para a bolsa da equipe.
reset({ id: 'berry_oran', x: 2, y: 2 });
window.obterAtorControlado = () => aliado;
pisar(aliado);
assert(window.inventarioJogador.some(it => it.id === 'berry_oran') && window.itensChaoManager.itens.length === 0,
    'aliado controlado coleta item comum para a bolsa');

// 2. Lider continua coletando e avisando a loja.
reset({ id: 'berry_oran', x: 1, y: 1 });
window.obterAtorControlado = () => lider;
pisar(lider);
assert(window.inventarioJogador.some(it => it.id === 'berry_oran') && chamadasLoja === 1,
    'lider continua coletando e avisando a loja');

// 3. Sem ator controlado explicito, so o lider coleta.
reset({ id: 'berry_oran', x: 2, y: 2 });
window.obterAtorControlado = undefined;
pisar(aliado);
assert(window.itensChaoManager.itens.length === 1 && window.inventarioJogador.length === 0,
    'sem ator controlado explicito so o lider coleta (aliado ignorado)');
window.itensChaoManager.itens = [{ id: 'berry_oran', x: 1, y: 1, gridX: 1, gridY: 1 }];
pisar(lider);
assert(window.inventarioJogador.some(it => it.id === 'berry_oran'),
    'sem ator controlado explicito so o lider coleta (lider coletou)');

// 4. Aliado controlado nao pega item de loja nem abre prompt.
reset({ id: 'berry_oran', x: 2, y: 2, price: 50 });
window._itensDeLoja['2,2'] = true;
window.obterAtorControlado = () => aliado;
pisar(aliado);
assert(window.itensChaoManager.itens.length === 1 && window.inventarioJogador.length === 0
    && aberturasMenu.length === 0 && carrinho === 0,
    'aliado controlado nao pega item de loja');

// 5. Dinheiro no chao continua coletado pelo aliado controlado.
reset({ isMoney: true, amount: 7, id: 'money', x: 2, y: 2 });
window.ouro = 0;
window.obterAtorControlado = () => aliado;
pisar(aliado);
assert(window.ouro === 7 && window.itensChaoManager.itens.length === 0,
    'aliado controlado coleta dinheiro sem exigir bolsa');

// 6. Aliado NPC com item_finder continua equipando o item.
reset({ id: 'berry_oran', x: 2, y: 2 });
window.obterAtorControlado = () => lider;
aliado.podePegarItens = true;
pisar(aliado);
assert(aliado.equipadoItem === 'berry_oran' && window.inventarioJogador.length === 0
    && window.itensChaoManager.itens.length === 0,
    'NPC com item_finder continua equipando');

// 7. Bolsa cheia com aliado controlado nao abre prompt.
reset({ id: 'berry_oran', x: 2, y: 2 });
for (let i = 0; i < window.itensChaoManager.obterCapacidadeBolsa(); i++) {
    window.inventarioJogador.push({ id: 'fake_item_' + i, sprite: '', qtd: 1 });
}
window.obterAtorControlado = () => aliado;
pisar(aliado);
assert(window.itensChaoManager.itens.length === 1 && aberturasMenu.length === 0,
    'bolsa cheia com aliado controlado nao abre prompt');

if (!process.exitCode) console.log('*** TESTE DE COLETA PELO ATOR CONTROLADO PASSOU ***');
