// Teste headless da ponte entre a cidade e o estado real do jogo.
// Uso: node tools/test_cidade_estado_headless.cjs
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

// O estoque do Kecleon so sobrevive quando o id existe no catalogo de itens.
const codigoKecleon = fs.readFileSync(path.join(ROOT, 'src/world/kecleonCidade.js'), 'utf8');
const idsLoja = [...new Set([...codigoKecleon.matchAll(/id:\s*'([a-z0-9_]+)'/g)].map(m => m[1]))];
window.ITENS_PMDO = Object.fromEntries(idsLoja.map(id => [id, { sprite: id }]));
window.PRECOS_ITENS_PMDO = {};

window.ouro = 5000;
window.inventarioJogador = [{ id: 'food_apple', qtd: 2, sprite: 'apple' }];
window.player = {
    nome: 'charmander', nivel: 16, equipadoItem: null,
    learnedSkillIds: [52, 10], equipadas: [52, 10, null, null]
};
window.listaAliados = [];

load('src/world/cidadeRegras.js');
load('data/skills_battle_data_data.js');
load('src/world/kecleonCidade.js');
load('src/world/cidadeEstado.js');

let total = 0;
let falhas = 0;
function check(cond, msg) {
    total++;
    if (cond) console.log('OK: ' + msg);
    else { falhas++; console.error('FALHOU: ' + msg); }
}
if (errosCarregamento.length) console.error('CARREGAMENTO: ' + errosCarregamento.join(' | '));

check(!!window.CidadeEstado && typeof window.CidadeEstado.criar === 'function',
    'a API da ponte de estado carregou');
check(!!window.CidadeEstado && typeof window.CidadeEstado.aplicar === 'function',
    'aplicar existe');
check(!!window.CidadeEstado && typeof window.CidadeEstado.caixasIniciais === 'function',
    'caixasIniciais existe');

if (window.CidadeEstado && typeof window.CidadeEstado.criar === 'function') {
    const e = window.CidadeEstado.criar();
    check(e.ouro === 5000, 'o ouro da cidade vem de window.ouro');
    check(e.bolsa.food_apple === 2, 'a bolsa da cidade vem de window.inventarioJogador');
    check(e.time[0].nome === 'Charmander', 'o nome do aliado e capitalizado para as tabelas');
    check(e.time[0].nivel === 16, 'o nivel do aliado vem de window.player');
    check(e.time[0].golpes.includes('ember') && e.time[0].golpes.includes('scratch'),
        'os golpes do aliado vem de learnedSkillIds convertidos para nome');
    check(e.caixas.length === 2 && e.caixas[0].id === 'box_deluxe',
        'as caixas locais da cidade comecam com duas box_deluxe');
    check(e.catalogo.length === window.kecleonCidade.estoque.length,
        'o catalogo da cidade vem do estoque do Kecleon');
    check(e.catalogo.length > 0 && e.catalogo.every(l => l.preco > 0),
        'toda linha do catalogo tem preco maior que zero');

    e.ouro = 4900;
    e.bolsa.food_apple = 1;
    e.time[0].golpes.push('bite');
    window.CidadeEstado.aplicar(e);
    check(window.ouro === 4900, 'aplicar devolve o ouro ao jogo');
    check(window.inventarioJogador.length === 1 && window.inventarioJogador[0].qtd === 1
        && window.inventarioJogador[0].sprite === 'apple',
        'aplicar preserva sprite e quantidade do item da bolsa');
    check(window.player.learnedSkillIds.includes(44), 'aplicar ensina o golpe bite ao jogador');
    check(window.player.equipadas.includes(44), 'aplicar equipa o golpe bite no primeiro slot livre');

    const e2 = window.CidadeEstado.criar();
    check(e2.time[0]._nomeOriginal === 'charmander', 'o nome original do aliado e preservado');
}

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
