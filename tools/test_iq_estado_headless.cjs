// Teste headless da F2: campo iq no estado, no DTO e na migracao de saves antigos.
// Uso: node tools/test_iq_estado_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;
const dados = new Map();
global.localStorage = {
    getItem(chave) { return dados.has(chave) ? dados.get(chave) : null; },
    setItem(chave, valor) { dados.set(chave, String(valor)); },
    removeItem(chave) { dados.delete(chave); }
};

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

// 1. Save antigo, sem o campo iq, continua valido e ganha o default na migracao.
load('src/core/saveSystem.js');
window.player = {
    nome: 'Pikachu',
    toSaveDTO() { return { nome: 'Pikachu', nivel: 5, hpAtual: 20 }; }
};
window.listaAliados = [{
    nome: 'Bulbasaur', hpAtual: 15,
    toSaveDTO() { return { nome: 'Bulbasaur', nivel: 4, hpAtual: 15 }; }
}];
window.inventarioJogador = [];
window.andarAtual = 1;
window.ouro = 0;
window._dungeonSelecionadaId = 'test_dungeon';
window.modoAutomatico = false;
window._aliadoInicialCriado = true;
window.mapaDebugSemCriaturas = false;
assert(window.saveSystem.salvar('save_antigo') === true, 'save antigo e gravado');
const envelopeAntigo = JSON.parse(dados.get('pomd_idle_save_v1'));
assert(!Object.prototype.hasOwnProperty.call(envelopeAntigo.data.player, 'iq'), 'envelope antigo nao continha iq');
const carregado = window.saveSystem.carregar();
assert(!!carregado, 'save antigo e carregado sem erro');
assert(carregado.data.player.iq === 0, 'migracao aplica iq 0 ao lider');
assert(carregado.data.aliados[0].iq === 0, 'migracao aplica iq 0 aos aliados');

// 2. Entidades reais: construtor, ida e volta no DTO, valores invalidos.
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 24; this.naturalHeight = 32; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {} }),
    addEventListener: () => {}
};
global.navigator = {};
global.audio = { tocar: () => {} };
global.hud = { enviarMensagemLog: () => {}, atualizarHPDisplay: () => {} };
[
    'data/skill_stats_auto_data.js',
    'data/skill_statuses_data.js',
    'data/skill_learnsets_data.js',
    'data/monsters_gen1_data.js',
    'data/monster_stats_data.js',
    'data/growth_tables_data.js',
    'src/data/speciesData.js',
    'src/combat/SkillData.js',
    'src/entities/entidades.js',
    'src/entities/player.js'
].forEach(load);

const xml = { Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] } };
const personagem = new window.Personagem(0, 0, 'Pikachu');
assert(personagem.iq === 0, 'Personagem nasce com iq 0');
const lider = new window.Player(0, 0, 'Pikachu', xml);
assert(lider.iq === 0, 'Player nasce com iq 0');
assert(personagem.toSaveDTO().iq === 0, 'toSaveDTO grava iq 0 por padrao');
personagem.iq = 37;
assert(personagem.toSaveDTO().iq === 37, 'toSaveDTO grava o iq atual');
personagem.aplicarSaveDTO({ iq: 42, nome: 'Pikachu' });
assert(personagem.iq === 42, 'aplicarSaveDTO restaura iq');
personagem.aplicarSaveDTO({ nome: 'Pikachu' });
assert(personagem.iq === 0, 'aplicarSaveDTO sem iq aplica 0 em save antigo');
personagem.aplicarSaveDTO({ iq: -5, nome: 'Pikachu' });
assert(personagem.iq === 0, 'aplicarSaveDTO nao aceita iq negativo');
personagem.aplicarSaveDTO({ iq: 12.9, nome: 'Pikachu' });
assert(personagem.iq === 12, 'aplicarSaveDTO trunca iq para inteiro');
