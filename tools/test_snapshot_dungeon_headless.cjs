// Teste headless da tela de resultado: snapshot da dungeon e calculo dos deltas.
// Uso: node tools/test_snapshot_dungeon_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;
global.document = {
    addEventListener() {}, getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};
global.requestAnimationFrame = () => {};
global.navigator = {};
window.hud = { enviarMensagemLog() {} };
window.audio = { tocar() {} };
window.saveSystem = { carregar() { return null; }, salvar() {} };

function load(arquivo) {
    const caminho = path.join(ROOT, arquivo);
    if (!fs.existsSync(caminho)) {
        console.warn('AVISO: arquivo ainda nao existe: ' + arquivo);
        return;
    }
    const codigo = fs.readFileSync(caminho, 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

[
    'src/data/ranksPmdo.js',
    'src/data/itensPmdo.js',
    'src/core/rankSystem.js',
    'src/core/snapshotDungeon.js'
].forEach(load);

console.log('--- modulo carregado ---');
assert(typeof window.expAcumulada === 'function', 'expAcumulada exposta para teste puro');
assert(!!window.snapshotDungeon, 'snapshotDungeon carregado');

if (window.snapshotDungeon && typeof window.expAcumulada === 'function') {
    const snap = window.snapshotDungeon;
    const calcularExpNecessaria = () => 100;

    console.log('--- exp acumulada ---');
    assert(window.expAcumulada(5, 10, calcularExpNecessaria) === 410,
        'exp acumulada ate o nivel 5 com 10 de exp e 100 por nivel e 410');

    function prepararMundo() {
        window.player = {
            nivel: 5, expAtual: 10, expProximoNivel: 100, calcularExpNecessaria
        };
        window.ouro = 50;
        window.inventarioJogador = [{ id: 'berry_oran', qtd: 2 }];
        window.rankSystem.setRank('none');
        window.rankSystem.definirFama(0);
    }

    console.log('--- snapshot de entrada ---');
    prepararMundo();
    const entrada = snap.iniciar();
    assert(entrada && entrada.nivel === 5 && entrada.ouro === 50,
        'iniciar guarda nivel 5 e ouro 50');
    assert(Array.isArray(entrada.inventario) && entrada.inventario.length === 1 &&
        entrada.inventario[0].id === 'berry_oran' && entrada.inventario[0].qtd === 2,
        'iniciar guarda uma copia do inventario');
    window.inventarioJogador.push({ id: 'berry_pecha', qtd: 9 });
    assert(entrada.inventario.length === 1,
        'mutar o inventario original nao altera o snapshot');

    console.log('--- itens coletados e deltas ---');
    snap.registrarItem('berry_oran', 2);
    snap.registrarItem('berry_oran', 3);
    snap.registrarItem('berry_pecha', 1);
    snap.registrarItem('', 5);
    snap.registrarItem('berry_oran', 0);
    window.player.nivel = 6;
    window.player.expAtual = 20;
    window.ouro = 175;
    const resultado = snap.finalizar('concluida');
    const nomeOran = (window.ITENS_PMDO.berry_oran || {}).nomePt || 'berry_oran';
    const nomePecha = (window.ITENS_PMDO.berry_pecha || {}).nomePt || 'berry_pecha';
    const esperado = [
        { id: 'berry_oran', nome: nomeOran, qtd: 5 },
        { id: 'berry_pecha', nome: nomePecha, qtd: 1 }
    ];
    assert(JSON.stringify(resultado.itens) === JSON.stringify(esperado),
        'itens agregados por id com nomePt do catalogo, ignorando id vazio e qtd <= 0');
    assert(resultado.deltas && resultado.deltas.nivel === 1 && resultado.deltas.exp === 110 &&
        resultado.deltas.ouro === 125 && resultado.deltas.fame === 100,
        'deltas de nivel, exp, ouro e fama');
    assert(resultado.rank && resultado.rank.rankAntes === 'none' &&
        resultado.rank.rankDepois === 'bronze',
        'rank antes none e depois bronze');
    assert(Array.isArray(resultado.rank.promocoes) &&
        resultado.rank.promocoes[0] === 'normal' &&
        resultado.rank.promocoes[resultado.rank.promocoes.length - 1] === 'bronze',
        'promocoes percorrem a cadeia ate o rank final');
    assert(resultado.motivo === 'concluida' && resultado.semSnapshot === false,
        'motivo concluida com snapshot presente');

    console.log('--- finalizar sem snapshot ---');
    const sem = snap.finalizar('fugir');
    assert(sem.semSnapshot === true && sem.deltas === null &&
        Array.isArray(sem.itens) && sem.itens.length === 0,
        'finalizar sem iniciar nao lanca e devolve estrutura vazia');
    assert(window.rankSystem.estado().fame === 100,
        'fuga nao concede fama');

    console.log('--- fama concedida uma unica vez ---');
    prepararMundo();
    let chamadasDefinirFama = 0;
    const definirFamaOriginal = window.rankSystem.definirFama;
    window.rankSystem.definirFama = function (valor) {
        chamadasDefinirFama += 1;
        return definirFamaOriginal.call(this, valor);
    };
    snap.iniciar();
    const primeira = snap.finalizar('concluida');
    assert(chamadasDefinirFama === 1 && primeira.deltas.fame === 100,
        'conclusao concede 100 de fama com uma chamada a definirFama');
    const segunda = snap.finalizar('concluida');
    assert(chamadasDefinirFama === 1 && segunda.semSnapshot === true,
        'finalizar repetido nao concede fama outra vez');
    window.rankSystem.definirFama = definirFamaOriginal;
}
