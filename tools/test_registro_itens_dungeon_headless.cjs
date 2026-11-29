// Teste headless do registro de itens coletados durante a dungeon.
// Uso: node tools/test_registro_itens_dungeon_headless.cjs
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
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};
global.requestAnimationFrame = () => {};
global.navigator = {};
window.hud = { enviarMensagemLog() {} };
window.audio = { tocar() {} };

function load(arquivo) {
    const caminho = path.join(ROOT, arquivo);
    const codigo = fs.readFileSync(caminho, 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

load('src/world/itensChao.js');

const chamadas = [];
window.snapshotDungeon = {
    registrarItem(id, qtd) { chamadas.push([id, qtd]); return true; }
};
window.ITENS_PMDO = {
    berry_oran: { sprite: 'Berry_Oran', nomePt: 'Fruta Oran' },
    berry_pecha: { sprite: 'Berry_Pecha', nomePt: 'Fruta Pecha' }
};
window.inventarioJogador = [];
window.capacidadeBolsa = 20;
const gerenciador = window.itensChaoManager;

console.log('--- modulo carregado ---');
assert(!!gerenciador, 'gerenciador de itens carregado');

if (gerenciador) {
    console.log('--- registro de coletas ---');
    assert(gerenciador.adicionarAoInventario('berry_oran', 2) === true,
        'coleta com id valido retorna true');
    assert(JSON.stringify(chamadas) === JSON.stringify([['berry_oran', 2]]),
        'coleta registra id e quantidade no snapshot');
    gerenciador.adicionarAoInventario('berry_oran', 3);
    assert(chamadas.length === 2 && chamadas[1][0] === 'berry_oran' && chamadas[1][1] === 3,
        'segunda coleta do mesmo id e registrada outra vez');

    console.log('--- bolsa cheia ---');
    window.inventarioJogador = [{ id: 'berry_oran', sprite: 'Berry_Oran', qtd: 5 }];
    const capacidadeOriginal = gerenciador.obterCapacidadeBolsa;
    gerenciador.obterCapacidadeBolsa = () => 1;
    const antesCheio = chamadas.length;
    assert(gerenciador.adicionarAoInventario('berry_pecha', 1) === false,
        'id novo com bolsa cheia retorna false');
    assert(chamadas.length === antesCheio,
        'id novo com bolsa cheia nao e registrado');
    gerenciador.obterCapacidadeBolsa = capacidadeOriginal;

    console.log('--- id vazio ---');
    const antesVazio = chamadas.length;
    assert(gerenciador.adicionarAoInventario('', 1) === false,
        'id vazio retorna false');
    assert(chamadas.length === antesVazio,
        'id vazio nao e registrado');

    console.log('--- sem snapshotDungeon ---');
    delete window.snapshotDungeon;
    window.inventarioJogador = [];
    window.capacidadeBolsa = 20;
    assert(gerenciador.adicionarAoInventario('berry_oran', 1) === true,
        'sem modulo de snapshot a coleta continua funcionando');
    assert(window.inventarioJogador.length === 1 && window.inventarioJogador[0].qtd === 1,
        'item entrou no inventario mesmo sem snapshot');
}
