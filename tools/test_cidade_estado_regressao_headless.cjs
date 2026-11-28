// Regressoes da ponte de estado apontadas na revisao da integracao da cidade.
// Uso: node tools/test_cidade_estado_regressao_headless.cjs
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

const codigoKecleon = fs.readFileSync(path.join(ROOT, 'src/world/kecleonCidade.js'), 'utf8');
const idsLoja = [...new Set([...codigoKecleon.matchAll(/id:\s*'([a-z0-9_]+)'/g)].map(m => m[1]))];
window.ITENS_PMDO = Object.fromEntries(idsLoja.map(id => [id, { sprite: id }]));
window.PRECOS_ITENS_PMDO = {};
window.ouro = 100000;
window.inventarioJogador = [];
window.player = null;
window.listaAliados = [];

load('src/items/heldSystem.js');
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

function held(id) { return window.HeldSystem.setHeld({}, { id }); }
function jogadorPadrao() {
    window.ouro = 100000;
    window.inventarioJogador = [
        { id: 'food_apple', qtd: 2, sprite: 'apple', origem: 'primeiro' },
        { id: 'food_apple', qtd: 3, sprite: 'apple', origem: 'segundo' },
        { id: 'loot_heart_scale', qtd: 5, sprite: 'scale' }
    ];
    window.player = {
        nome: 'charmander', nivel: 16, equipadoItem: held('loot_heart_scale'),
        learnedSkillIds: [52, 10, 44, 8, 53, 7], equipadas: [53, 52, 8, 44]
    };
    window.listaAliados = [];
}

check(!!window.CidadeEstado && !!window.HeldSystem, 'as APIs da ponte e do HeldSystem carregaram');

if (window.CidadeEstado && window.HeldSystem) {
    // Clique de navegacao chama aplicar sem operacao nenhuma. Nao pode tocar o loadout.
    jogadorPadrao();
    const antes = JSON.stringify({
        equipadas: window.player.equipadas,
        aprendidos: window.player.learnedSkillIds,
        item: window.player.equipadoItem,
        bolsa: window.inventarioJogador
    });
    window.CidadeEstado.aplicar(window.CidadeEstado.criar());
    check(JSON.stringify({
        equipadas: window.player.equipadas,
        aprendidos: window.player.learnedSkillIds,
        item: window.player.equipadoItem,
        bolsa: window.inventarioJogador
    }) === antes, 'um clique sem operacao preserva loadout, item equipado e stacks separados');

    // O tributo equipado vem como objeto normalizado pelo HeldSystem.
    jogadorPadrao();
    window.inventarioJogador = [
        { id: 'xcl_element_fire_dust', qtd: 1, sprite: 'dust' },
        { id: 'loot_heart_scale', qtd: 5, sprite: 'scale' }
    ];
    window.player.equipadoItem = held('xcl_element_fire_silk');
    let estado = window.CidadeEstado.criar();
    check(window.CidadeRegras.regraTrocar(estado, 'xcl_element_fire_gem') === true,
        'o tributo equipado como objeto conta para a troca do Sableye');
    window.CidadeEstado.aplicar(estado);
    check(window.HeldSystem.getHeldId(window.player) === null,
        'a troca consome o tributo equipado no aliado real');
    check(window.inventarioJogador.some(item => item.id === 'xcl_element_fire_gem' && item.qtd === 1),
        'o produto da troca entra na bolsa real');

    // A pedra de evolucao equipada vem como objeto e deve ser consumida.
    window.player = {
        nome: 'eevee', nivel: 30, equipadoItem: held('evo_fire_stone'),
        learnedSkillIds: [52, 10], equipadas: [52, 10, null, null]
    };
    estado = window.CidadeEstado.criar();
    check(window.CidadeRegras.regraEvoluir(estado, 0) === true,
        'evolucao por pedra equipada como objeto e aceita');
    window.CidadeEstado.aplicar(estado);
    check(window.player.nome === 'Flareon', 'o nome evoluido volta ao aliado real');
    check(window.HeldSystem.getHeldId(window.player) === null, 'a pedra equipada e consumida');

    window.player = {
        nome: 'charmander', nivel: 20, equipadoItem: held('evo_harmony_scarf'),
        learnedSkillIds: [52, 10], equipadas: [52, 10, null, null]
    };
    estado = window.CidadeEstado.criar();
    check(window.CidadeRegras.regraEvoluir(estado, 0) === false,
        'evo_harmony_scarf equipado como objeto bloqueia a evolucao');

    // O tutor ensina no primeiro slot livre sem reordenar os demais.
    jogadorPadrao();
    window.player.learnedSkillIds = [53, 52, 10, 44, 8, 7];
    window.player.equipadas = [53, 52, null, null];
    window.inventarioJogador = [{ id: 'loot_heart_scale', qtd: 5, sprite: 'scale' }];
    estado = window.CidadeEstado.criar();
    check(JSON.stringify(estado.time[0].golpes) === JSON.stringify(['flamethrower', 'ember']),
        'os golpes da ponte vem dos slots equipados na ordem real');
    check(window.CidadeRegras.regraEnsinar(estado, 0, 'bite') === true, 'o tutor ensina bite');
    window.CidadeEstado.aplicar(estado);
    check(JSON.stringify(window.player.equipadas) === JSON.stringify([53, 52, 44, null]),
        'o golpe ensinado entra no primeiro slot livre sem reordenar os outros');
    check(window.player.learnedSkillIds.includes(44), 'o golpe ensinado entra em learnedSkillIds');
}

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
