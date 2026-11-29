// Teste headless do catalogo canonico da loja do Kecleon da cidade.
// Uso: node tools/test_kecleon_cidade_headless.cjs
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
global.setTimeout = () => 0;
global.setInterval = () => 0;

// Precos brutos do motor, divergentes dos precos canonicos aprovados no prototipo.
window.PRECOS_ITENS_PMDO = {
    food_apple: 2, food_apple_big: 3, berry_oran: 4, ammo_stick: 5,
    ammo_cacnea_spike: 6, wand_path: 7, key: 8, machine_storage_box: 9,
    orb_escape: 10, loot_heart_scale: 11
};

// Precos e quantidades literais de prototipo-cidade.html:73-156 (common_shop.lua).
const PRECOS_CANONICOS = {
    food_apple: [50, 1], food_apple_big: [150, 1], food_banana: [500, 1],
    berry_oran: [80, 1], berry_leppa: [80, 1], berry_lum: [120, 1],
    seed_reviver: [500, 1], apricorn_plain: [400, 1],
    berry_jaboca: [100, 1], berry_rowap: [100, 1], seed_warp: [80, 1],
    seed_sleep: [80, 1], seed_blast: [200, 1], seed_blinker: [80, 1],
    seed_vile: [80, 1], seed_ice: [80, 1], seed_decoy: [80, 1],
    seed_last_chance: [150, 1], seed_ban: [150, 1], herb_mental: [120, 1],
    herb_power: [250, 1], herb_white: [80, 1],
    ammo_stick: [45, 9], ammo_cacnea_spike: [90, 9], ammo_corsola_twig: [90, 9],
    ammo_iron_thorn: [90, 9], ammo_silver_spike: [360, 9], ammo_geo_pebble: [45, 9],
    ammo_gravelerock: [90, 9], wand_path: [180, 9], wand_pounce: [180, 9],
    wand_whirlwind: [180, 9], wand_switcher: [180, 9], wand_lure: [180, 9],
    wand_slow: [180, 9], wand_fear: [180, 9], wand_topsy_turvy: [180, 9],
    wand_warp: [180, 9], wand_purge: [180, 9], wand_lob: [180, 9],
    orb_weather: [150, 1], orb_mobile: [250, 1], orb_fill_in: [250, 1],
    orb_all_aim: [150, 1], orb_scanner: [350, 1], orb_cleanse: [150, 1],
    orb_one_shot: [300, 1], orb_endure: [150, 1], orb_pierce: [150, 1],
    orb_all_protect: [250, 1], orb_trap_see: [200, 1], orb_trapbust: [200, 1],
    orb_slumber: [250, 1], orb_totter: [250, 1], orb_petrify: [250, 1],
    orb_freeze: [250, 1], orb_spurn: [250, 1], orb_foe_hold: [250, 1],
    orb_nullify: [250, 1], orb_all_dodge: [150, 1], orb_slow: [250, 1],
    orb_rebound: [150, 1], orb_mirror: [150, 1], orb_foe_seal: [250, 1],
    orb_halving: [250, 1], orb_rollcall: [150, 1], orb_mug: [250, 1],
    key: [4000, 3], machine_storage_box: [1200, 3], orb_revival: [1000, 1],
    orb_escape: [150, 1]
};
window.ITENS_PMDO = Object.fromEntries(
    Object.keys(PRECOS_CANONICOS).map(id => [id, { sprite: id }])
);

function load(file) {
    try {
        const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
        (0, eval)(code + '\n//# sourceURL=' + file);
    } catch (erro) {
        errosCarregamento.push(file + ': ' + erro.message);
    }
}

load('src/data/maxStackItensPmdo.js');
load('src/core/economiaPmdo.js');
load('src/world/kecleonCidade.js');
load('src/world/cidadeRegras.js');

let total = 0;
let falhas = 0;
function check(cond, msg) {
    total++;
    if (cond) console.log('OK: ' + msg);
    else { falhas++; console.error('FALHOU: ' + msg); }
}
if (errosCarregamento.length) console.error('CARREGAMENTO: ' + errosCarregamento.join(' | '));

check(!!window.kecleonCidade, 'a loja do Kecleon carregou');

if (window.kecleonCidade) {
    const loja = window.kecleonCidade;
    const estoque = loja.renovarEstoque(20261128);
    check(estoque.length >= 9 && estoque.length <= 12,
        'o estoque sorteado tem entre 9 e 12 linhas');
    const divergentes = estoque.filter(linha => {
        const canonico = PRECOS_CANONICOS[linha.id];
        return !canonico || linha.preco !== canonico[0] || linha.qtd !== canonico[1];
    });
    check(divergentes.length === 0,
        'toda linha do estoque usa preco e quantidade do catalogo canonico');
    check(estoque.some(l => l.id === 'food_apple' && l.preco === 50)
        || !estoque.some(l => l.id === 'food_apple'),
    'food_apple custa 50 quando sorteado');
    check(estoque.some(l => /^ammo_|^wand_/.test(l.id) && l.qtd === 9)
        || !estoque.some(l => /^ammo_|^wand_/.test(l.id)),
    'municoes e varinhas vem em pilhas de 9 quando sorteadas');
    check(estoque.some(l => (l.id === 'key' || l.id === 'machine_storage_box') && l.qtd === 3)
        || !estoque.some(l => l.id === 'key' || l.id === 'machine_storage_box'),
    'chaves e caixas vem em pilhas de 3 quando sorteadas');

    const indice = estoque.findIndex(l => window.PRECOS_ITENS_PMDO[l.id] !== undefined);
    if (indice >= 0) {
        const linha = estoque[indice];
        window.ouro = 100000;
        window.inventarioJogador = [];
        const resultado = loja.comprar([indice]);
        check(resultado.ok === true && resultado.pago === linha.preco,
            'comprar debita o preco canonico da entrada, nao o preco bruto');
        check(window.ouro === 100000 - linha.preco, 'comprar debita o ouro exato');
        check(window.inventarioJogador.some(item => item.id === linha.id && item.qtd === linha.qtd),
            'comprar entrega a quantidade canonica da entrada');

        // A venda da UI DOM e da cidade passa a usar GetSellValue.
        window.ouro = 0;
        window.inventarioJogador = [{ id: linha.id, qtd: 2, sprite: linha.id }];
        const esperado = window.economiaPmdo.precoVenda(linha.id, 2);
        const venda = loja.vender([0]);
        check(venda.ok === true && venda.ganho === esperado
            && window.ouro === esperado,
        'a venda da UI DOM credita GetSellValue pela quantidade');

        // food_apple nao tem pilha: vende por Price, nao por Price x Amount.
        window.ouro = 0;
        window.inventarioJogador = [{ id: 'food_apple', qtd: 3, sprite: 'apple' }];
        const precoVendaApple = window.PRECOS_ITENS_PMDO.food_apple;
        const vendaCidade = loja.vender([0]);
        check(vendaCidade.ok === true && vendaCidade.ganho === precoVendaApple
            && window.ouro === precoVendaApple,
        'a venda da cidade credita Price para item sem pilha');
    } else {
        check(false, 'pelo menos uma linha do estoque tem preco bruto divergente para provar a compra');
    }
}

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
