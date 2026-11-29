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

load('src/data/precosItensPmdo.js');
load('src/data/maxStackItensPmdo.js');
load('src/core/economiaPmdo.js');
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

const funcoesTutor = ['especieTutor', 'regraEnsinar', 'regraTrocar', 'regraAvaliar', 'regraEvoluir'];
for (const nome of funcoesTutor) {
    check(typeof R && typeof R[nome] === 'function', nome + ' existe');
}
check(!!R && !!R.TUTOR && !!R.TUTOR_POR_ALIADO && !!R.PROMOVE_DE && !!R.TROCAS
    && R.PRECO_AVALIACAO === 150, 'as tabelas do tutor, troca e avaliacao existem');

if (R && funcoesTutor.every(nome => typeof R[nome] === 'function')) {
    check(R.especieTutor('Charmeleon') === 'Charmander', 'a especie base do Charmeleon e Charmander');
    check(R.especieTutor('Bulbasaur') === null, 'uma especie fora da tabela nao tem tutor');

    const t1 = R.criarEstado();
    check(R.regraEnsinar(t1, 0, 'bite') === true, 'ensinar bite ao Charmander retorna true');
    check(t1.bolsa.loot_heart_scale === 7, 'ensinar bite consome tres escalas de coracao');
    check(t1.time[0].golpes.includes('bite'), 'ensinar bite adiciona o golpe ao aliado');
    check(t1.registro.some(m => m.includes('Ensinou bite por 3 escalas de coracao')),
        'ensinar registra o custo e o golpe');

    const antesRepetido = JSON.stringify({ bolsa: t1.bolsa, golpes: t1.time[0].golpes });
    check(R.regraEnsinar(t1, 0, 'bite') === false, 'ensinar golpe repetido retorna false');
    check(JSON.stringify({ bolsa: t1.bolsa, golpes: t1.time[0].golpes }) === antesRepetido,
        'ensinar golpe repetido nao altera bolsa nem golpes');

    const t2 = R.criarEstado();
    t2.bolsa.loot_heart_scale = 0;
    check(R.regraEnsinar(t2, 0, 'counter') === false, 'ensinar sem escalas retorna false');
    check(t2.registro.some(m => m.includes('Sem escalas de coracao')),
        'ensinar sem escalas registra o motivo');

    const tr1 = R.criarEstado();
    check(R.regraTrocar(tr1, 'xcl_element_fire_gem') === true, 'trocar a gema de fogo retorna true');
    check(tr1.bolsa.xcl_element_fire_silk === 0 && tr1.bolsa.xcl_element_fire_dust === 0,
        'trocar consome a seda e o po da bolsa');
    check(tr1.ouro === 0 && tr1.bolsa.xcl_element_fire_gem === 1,
        'trocar cobra 5000 e entrega a gema');

    const tr2 = R.criarEstado();
    tr2.bolsa.xcl_element_fire_silk = 0;
    tr2.time[0].item = 'xcl_element_fire_silk';
    check(R.regraTrocar(tr2, 'xcl_element_fire_gem') === true, 'trocar com tributo equipado retorna true');
    check(tr2.time[0].item === null, 'trocar consome o tributo equipado');
    check(tr2.bolsa.xcl_element_fire_dust === 0 && tr2.bolsa.xcl_element_fire_gem === 1,
        'trocar com tributo equipado entrega a gema');

    const tr3 = R.criarEstado();
    tr3.ouro = 0;
    const antesTroca = JSON.stringify({ bolsa: tr3.bolsa, item: tr3.time[0].item });
    check(R.regraTrocar(tr3, 'xcl_element_fire_gem') === false, 'trocar sem ouro retorna false');
    check(JSON.stringify({ bolsa: tr3.bolsa, item: tr3.time[0].item }) === antesTroca,
        'trocar sem ouro nao consome tributos');

    const av1 = R.criarEstado();
    check(R.regraAvaliar(av1, 0) === true, 'avaliar a primeira caixa retorna true');
    check(av1.ouro === 4850, 'avaliar cobra 150 de ouro');
    check(av1.bolsa.xcl_element_fire_gem === 1 && av1.caixas.length === 2,
        'avaliar entrega o conteudo e remove a caixa');

    const av2 = R.criarEstado();
    av2.ouro = 0;
    const caixasAntes = JSON.stringify(av2.caixas);
    check(R.regraAvaliar(av2, 0) === false, 'avaliar sem ouro retorna false');
    check(JSON.stringify(av2.caixas) === caixasAntes, 'avaliar sem ouro mantem a caixa');

    const ev1 = R.criarEstado();
    check(R.regraEvoluir(ev1, 0) === true, 'evoluir Charmander por nivel retorna true');
    check(ev1.time[0].nome === 'Charmeleon', 'evoluir por nivel muda o nome do aliado');

    const ev2 = R.criarEstado();
    ev2.time[0].item = 'evo_harmony_scarf';
    check(R.regraEvoluir(ev2, 0) === false, 'evo_harmony_scarf bloqueia a evolucao');
    check(ev2.registro.some(m => m.includes('bloqueia a evolucao')),
        'o bloqueio do scarf e registrado');
    check(ev2.time[0].nome === 'Charmander', 'o aliado bloqueado nao evolui');

    const ev3 = R.criarEstado();
    ev3.bolsa.evo_fire_stone = 1;
    check(R.regraEvoluir(ev3, 1) === true, 'evoluir Eevee por item retorna true');
    check(ev3.time[1].nome === 'Flareon' && ev3.bolsa.evo_fire_stone === 0,
        'evoluir por item consome a pedra e muda o nome');
}

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
