// Teste headless das regras puras da cidade integrada ao jogo.
// Uso: node tools/test_cidade_regras_headless.cjs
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

load('src/world/cidadeRegras.js');

let total = 0;
let falhas = 0;
function check(cond, msg) {
    total++;
    if (cond) console.log('OK: ' + msg);
    else { falhas++; console.error('FALHOU: ' + msg); }
}

const R = window.CidadeRegras;
check(!!R && typeof R.criarEstado === 'function', 'a API das regras da cidade carregou');
if (errosCarregamento.length) console.error('CARREGAMENTO: ' + errosCarregamento.join(' | '));

if (R && typeof R.criarEstado === 'function') {
    const e = R.criarEstado();
    check(e.cena === 'lobby' && e.ouro === 5000, 'o estado comeca no lobby com 5000 de ouro');
    const catalogoA = R.gerarCatalogo(20261128);
    const catalogoB = R.gerarCatalogo(20261128);
    check(catalogoA.length >= 9 && catalogoA.length <= 12,
        'o catalogo sorteado tem entre 9 e 12 linhas');
    check(catalogoA.every(linha => linha.id && Number.isFinite(linha.preco)
        && Number.isFinite(linha.quantidade) && !!linha.categoria),
        'toda linha do catalogo tem id, quantidade, preco e categoria');
    check(JSON.stringify(catalogoA) === JSON.stringify(catalogoB),
        'a mesma semente gera o mesmo catalogo');
    check(R.alternarCena(e, 'cidade') === 'cidade', 'entrar na cidade muda a cena');
    check(R.alternarCena(e, 'invalido') === 'cidade', 'cena invalida nao altera a cena atual');
    R.registrar(e, 'teste');
    check(e.registro[e.registro.length - 1] === 'teste', 'registrar empurra a mensagem');
    for (let i = 0; i < 45; i++) R.registrar(e, 'linha ' + i);
    check(e.registro.length === 40, 'o registro guarda no maximo 40 mensagens');
}

const comprar = R && R.regraComprarItem;
const vender = R && R.regraVenderItem;
check(typeof comprar === 'function', 'regraComprarItem existe');
check(typeof vender === 'function', 'regraVenderItem existe');
if (typeof comprar === 'function' && typeof vender === 'function') {
    const c1 = R.criarEstado();
    c1.catalogo = [{ id: 'food_apple', quantidade: 1, preco: 50, categoria: 'essenciais' }];
    check(comprar(c1, 'food_apple') === true, 'comprar item do catalogo retorna true');
    check(c1.ouro === 4950, 'comprar debita o preco do ouro');
    check(c1.bolsa.food_apple === 3, 'comprar entrega o item a bolsa');
    check(c1.catalogo.length === 0, 'comprar remove a linha do catalogo');

    const c2 = R.criarEstado();
    c2.ouro = 0;
    c2.catalogo = [{ id: 'food_apple', quantidade: 1, preco: 50, categoria: 'essenciais' }];
    const antesC2 = JSON.stringify({ ouro: c2.ouro, bolsa: c2.bolsa, catalogo: c2.catalogo });
    check(comprar(c2, 0) === false, 'comprar sem ouro retorna false');
    check(JSON.stringify({ ouro: c2.ouro, bolsa: c2.bolsa, catalogo: c2.catalogo }) === antesC2,
        'comprar sem ouro nao altera ouro, bolsa ou catalogo');

    const c3 = R.criarEstado();
    check(comprar(c3, 'nao_existe') === false, 'comprar item desconhecido retorna false');
    check(c3.registro.some(m => m.includes('Item desconhecido na loja')),
        'comprar item desconhecido registra o motivo');

    const v1 = R.criarEstado();
    v1.ouro = 0;
    v1.bolsa.loot_heart_scale = 2;
    check(vender(v1, 'loot_heart_scale') === true, 'vender item do catalogo retorna true');
    check(v1.ouro === 100, 'vender credita o preco de venda');
    check(v1.bolsa.loot_heart_scale === 1, 'vender remove uma unidade da bolsa');
    check(v1.registro.some(m => m.includes('Vendeu loot_heart_scale por 100 de ouro')),
        'vender registra o item e o valor');

    const v2 = R.criarEstado();
    v2.ouro = 0;
    check(vender(v2, 'nao_existe') === false, 'vender item fora do catalogo retorna false');
    check(v2.ouro === 0, 'vender item fora do catalogo nao altera o ouro');
}

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
