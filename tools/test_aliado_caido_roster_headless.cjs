// Teste headless: aliado caído não revivido permanece no roster salvo.
// Uso: node tools/test_aliado_caido_roster_headless.cjs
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
load('src/core/saveSystem.js');

function dto(nome, extra = {}) {
    return Object.assign({
        nome, nivel: 5, expAtual: 0, hpAtual: 20,
        vidaMaximaBase: 20, vidaMaximaExtra: 0,
        dead: false, estaMorrendo: false, caidoNaDungeon: false,
        toSaveDTO() { return JSON.parse(JSON.stringify(this)); }
    }, extra);
}

window.player = dto('Pikachu', { hpAtual: 30 });
window.listaAliados = [
    dto('Bulbasaur', { hpAtual: 0, dead: true, estaMorrendo: false, caidoNaDungeon: true }),
    dto('Charmander', { hpAtual: 15, dead: false, estaMorrendo: false, caidoNaDungeon: false }),
    dto('Fantasma', { hpAtual: 0, dead: true, estaMorrendo: false, caidoNaDungeon: false })
];
window.baseAliados = [];
window.inventarioJogador = [];
window.andarAtual = 3;
window.ouro = 10;
window._dungeonSelecionadaId = 'test_dungeon';

assert(window.saveSystem.salvar('derrota') === true, 'salvar() aceita estado com aliado caido');
const env = JSON.parse(dados.get('pomd_idle_save_v1'));
const aliados = env.data.aliados;
assert(aliados.some(a => a.nome === 'Bulbasaur' && a.caidoNaDungeon === true),
    'aliado caido permanece no roster salvo');
assert(aliados.some(a => a.nome === 'Charmander' && a.caidoNaDungeon === false),
    'aliado vivo permanece no roster salvo');
assert(!aliados.some(a => a.nome === 'Fantasma'),
    'aliado morto sem flag caidoNaDungeon continua filtrado');
assert(env.data.player.nome === 'Pikachu', 'lider nao e afetado pelo filtro de caidos');

// 2. Restauracao para proxima dungeon
const caidoDto = { nome:'Bulbasaur', hpAtual:0, dead:true, estaMorrendo:false, caidoNaDungeon:true,
    vidaMaximaBase:20, vidaMaximaExtra:5 };
const restaurados = window.saveSystem.restaurarAliadosCaidosParaNovaDungeon([caidoDto, dto('Charmander', { hpAtual: 15 })]);
assert(restaurados[0].caidoNaDungeon === false, 'flag caidoNaDungeon limpa na proxima dungeon');
assert(restaurados[0].dead === false && restaurados[0].estaMorrendo === false, 'flags de morte limpas na proxima dungeon');
assert(restaurados[0].hpAtual === 25, 'hp restaurado para maximo na proxima dungeon');
assert(restaurados[1].nome === 'Charmander' && restaurados[1].hpAtual === 15, 'aliado vivo nao e alterado');

console.log(process.exitCode ? 'FALHOU' : 'OK');