// Teste headless da F2: consumo de Gummi concede pontos de IQ ao ator controlado.
// Uso: node tools/test_iq_gummi_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const logs = [];
global.window = globalThis;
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
global.audio = { tocar: () => {} };
global.hud = {
    enviarMensagemLog: mensagem => logs.push(String(mensagem).replace(/<[^>]+>/g, '')),
    atualizarHPDisplay: () => {}
};
window.localStorage = {
    getItem: () => null, setItem: () => {}, removeItem: () => {}
};

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

[
    'src/data/itensPmdo.js',
    'data/iqExplorers.js',
    'src/core/iqExplorers.js',
    'data/skill_stats_auto_data.js',
    'data/skill_statuses_data.js',
    'data/skill_learnsets_data.js',
    'data/monsters_gen1_data.js',
    'data/monster_stats_data.js',
    'data/growth_tables_data.js',
    'src/data/speciesData.js',
    'src/combat/SkillData.js',
    'src/combat/combate.js',
    'src/combat/statusEngine.js',
    'src/entities/entidades.js',
    'src/entities/player.js',
    'src/world/itensChao.js'
].forEach(load);

const xml = { Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] } };

function preparar(tipos) {
    const ator = new window.Player(10, 10, 'Charmander', xml);
    ator.iq = 0;
    if (Array.isArray(tipos)) ator.tiposElementais = tipos;
    window.player = ator;
    window.obterAtorControlado = () => ator;
    window.heroiHP = Math.max(1, Number(ator.hpAtual) || 20);
    logs.length = 0;
    return ator;
}

function comer(id) {
    window.inventarioJogador = [{ id, sprite: 'Gummi_Red', qtd: 1 }];
    return window.itensChaoManager.usarItemDoInventario(id);
}

let ator = preparar(['FOGO']);
assert(comer('gummi_red') === true, 'Gummi Vermelho e consumido');
assert(ator.iq === 5, 'Gummi do mesmo tipo concede 5 pontos');
assert(logs.some(mensagem => /Goma Vermelha/.test(mensagem) && /\+5/.test(mensagem)), 'log registra o nome do Gummi e os pontos ganhos');
assert(!logs.some(mensagem => /ainda não implementado/.test(mensagem)), 'mensagem de IQ nao implementada foi removida');
assert(window.inventarioJogador.length === 0, 'Gummi sai da bolsa');

ator = preparar(['PLANTA']);
comer('gummi_red');
assert(ator.iq === 4, 'Gummi super efetivo concede 4 pontos');

ator = preparar(['ÁGUA']);
comer('gummi_red');
assert(ator.iq === 2, 'Gummi fraco concede 2 pontos');

ator = preparar(['NORMAL']);
comer('gummi_red');
assert(ator.iq === 3, 'Gummi neutro concede 3 pontos');

ator = preparar(['FOGO']);
comer('gummi_wonder');
assert(ator.iq === 15, 'Gummi Maravilha concede 15 pontos fixos');

ator = preparar();
ator.tiposElementais = null;
comer('gummi_red');
assert(ator.iq === 3, 'ator sem tipos conhecidos usa NORMAL sem lancar erro');

ator = preparar(['FOGO']);
comer('gummi_foul');
assert(ator.iq === 0, 'Gummi Podre nao concede IQ');

ator = preparar(['FOGO']);
const outro = new window.Player(1, 1, 'Pikachu', xml);
outro.iq = 0;
window.player = outro;
window.obterAtorControlado = () => ator;
comer('gummi_red');
assert(ator.iq === 5 && outro.iq === 0, 'o ganho vai para o ator controlado, nao para o lider fixo');
