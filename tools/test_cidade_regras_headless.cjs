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

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
