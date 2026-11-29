// Teste headless do checkpoint de entrada de andar (SaveSystem).
// Uso: node tools/test_save_headless.cjs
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

const dtoLider = {
    nome: 'Pikachu', nivel: 12, expAtual: 40, hpAtual: 55,
    vidaMaximaBase: 50, vidaMaximaExtra: 5,
    learnedSkillIds: [1, 30], equipadas: [1, 30, null, null],
    skillCharges: { 30: 8 }, skillInstances: { 30: { enabled: true, sealed: false, charges: 8, maxCharges: 10 } }
};
const dtoAliado = {
    nome: 'Bulbasaur', nivel: 9, hpAtual: 33, taticaId: 'stick_together',
    learnedSkillIds: [5], equipadas: [5, null, null, null]
};

function montarMundo() {
    window.player = { nome: dtoLider.nome, toSaveDTO: () => JSON.parse(JSON.stringify(dtoLider)) };
    window.listaAliados = [
        { nome: dtoAliado.nome, hpAtual: dtoAliado.hpAtual, toSaveDTO: () => JSON.parse(JSON.stringify(dtoAliado)) },
        { nome: 'Morto', hpAtual: 0, toSaveDTO: () => ({ nome: 'Morto' }) }
    ];
    window.inventarioJogador = [{ id: 'potion', sprite: 'Potion', qtd: 3 }, { id: 'orb', sprite: 'Orb', qtd: 1 }];
    window.andarAtual = 4;
    window.ouro = 120;
    window._dungeonSelecionadaId = 'test_dungeon';
    window.modoAutomatico = true;
    window._aliadoInicialCriado = true;
    window.mapaDebugSemCriaturas = false;
}

// 1. Gravacao na ancora
montarMundo();
assert(window.saveSystem.salvar('escada') === true, 'salvar() grava checkpoint');
const envelope = JSON.parse(dados.get('pomd_idle_save_v1'));
assert(envelope.saveVersion === 1, 'envelope tem saveVersion 1');
assert(typeof envelope.gameVersion === 'string' && envelope.gameVersion.length > 0, 'envelope tem gameVersion');
assert(typeof envelope.savedAt === 'string' && envelope.savedAt.length > 0, 'envelope tem savedAt');
assert(envelope.motivo === 'escada', 'motivo registrado na ancora');
assert(envelope.data.player.nome === 'Pikachu', 'DTO do lider gravado');
assert(envelope.data.aliados.length === 1 && envelope.data.aliados[0].nome === 'Bulbasaur', 'aliado com HP zero filtrado');
assert(envelope.data.global.andarAtual === 4, 'andar gravado');
assert(envelope.data.global.ouro === 120, 'ouro gravado');
assert(envelope.data.global.dungeonId === 'test_dungeon', 'dungeon gravada');
assert(envelope.data.global.inventario.length === 2, 'inventario gravado');
assert(envelope.data.global.modoAutomatico === true, 'modo automatico gravado');
assert(envelope.data.global._aliadoInicialCriado === true, 'flag de aliado inicial gravada');

// 2. Zera o mundo e restaura
window.player = null;
window.listaAliados = [];
window.inventarioJogador = [];
window.andarAtual = 1;
window.ouro = 0;
window._dungeonSelecionadaId = null;
window.modoAutomatico = false;
window._aliadoInicialCriado = false;

const carregado = window.saveSystem.carregar();
assert(!!carregado, 'carregar() retorna checkpoint valido');
assert(carregado.data.player.nivel === 12, 'nivel do lider restaurado');
assert(carregado.data.player.skillInstances[30].charges === 8, 'PP de skillInstances restaurado');
assert(carregado.data.aliados[0].taticaId === 'stick_together', 'tatica do aliado restaurada');
assert(carregado.data.global.andarAtual === 4, 'andar restaurado');
assert(carregado.data.global.inventario[0].id === 'potion', 'inventario restaurado');

// 3. Resumo para o botao Continuar
const resumo = window.saveSystem.resumo();
assert(resumo && resumo.nome === 'Pikachu' && resumo.andar === 4, 'resumo() do checklist');
assert(resumo.aliados === 1, 'resumo() conta aliados vivos');

// 4. Corrompido preservado, nunca apagado
dados.set('pomd_idle_save_v1', '{ JSON quebrado');
assert(window.saveSystem.carregar() === null, 'JSON invalido rejeitado');
assert(dados.get('pomd_idle_save_v1') === '{ JSON quebrado', 'save corrompido original preservado');
const corrompidos = Array.from(dados.keys()).filter(k => k.startsWith('pomd_idle_save_corrupt_'));
assert(corrompidos.length === 1, 'copia do corrompido gravada em chave separada');

// 5. Versao futura rejeitada sem apagar
dados.set('pomd_idle_save_v1', JSON.stringify({ saveVersion: 99, data: envelope.data }));
assert(window.saveSystem.carregar() === null, 'saveVersion futura rejeitada');
assert(!!dados.get('pomd_idle_save_v1'), 'save de versao futura preservado');

// 6. Estrutura invalida rejeitada
dados.set('pomd_idle_save_v1', JSON.stringify({ saveVersion: 1, data: { player: { nome: '' }, aliados: [], global: { andarAtual: 0 } } }));
assert(window.saveSystem.carregar() === null, 'estrutura invalida rejeitada');

// 6b. Migracao e persistencia do contador global de turnos
const antigo = JSON.parse(JSON.stringify(envelope.data));
delete antigo.global.totalTurns;
dados.set('pomd_idle_save_v1', JSON.stringify({ saveVersion: 1, data: antigo }));
const migrado = window.saveSystem.carregar();
assert(migrado && migrado.data.global.totalTurns === 0,
    'checkpoint antigo e migrado com totalTurns zero');
montarMundo();
window.turnos = { totalTurns: 17 };
assert(window.saveSystem.salvar('contador') === true, 'salvar() com totalTurns e aceito');
const comTotal = window.saveSystem.carregar();
assert(comTotal && comTotal.data.global.totalTurns === 17,
    'totalTurns do TurnManager e persistido no checkpoint');
delete window.turnos;

// 6c. Rank/fama persistidos e migrados no checkpoint.
assert(comTotal && comTotal.data.global.rank === 'none', 'rank padrao none no checkpoint');
assert(comTotal && comTotal.data.global.fame === 0, 'fama padrao zero no checkpoint');
assert(comTotal && comTotal.data.global.rankExtra === 0, 'rankExtra padrao zero no checkpoint');
window.rank = 'silver';
window.fame = 101;
window.rankExtra = 2;
assert(window.saveSystem.salvar('rank') === true, 'salvar() com rank/fama e aceito');
const comRank = window.saveSystem.carregar();
assert(comRank && comRank.data.global.rank === 'silver', 'rank persistido no checkpoint');
assert(comRank && comRank.data.global.fame === 101, 'fama persistida no checkpoint');
assert(comRank && comRank.data.global.rankExtra === 2, 'rankExtra persistido no checkpoint');
const semRank = JSON.parse(JSON.stringify(comRank.data));
delete semRank.global.rank;
delete semRank.global.fame;
delete semRank.global.rankExtra;
dados.set('pomd_idle_save_v1', JSON.stringify({ saveVersion: 1, data: semRank }));
const rankMigrado = window.saveSystem.carregar();
assert(rankMigrado && rankMigrado.data.global.rank === 'none', 'rank migrado para none em save antigo');
assert(rankMigrado && rankMigrado.data.global.fame === 0, 'fama migrada para zero em save antigo');
assert(rankMigrado && rankMigrado.data.global.rankExtra === 0, 'rankExtra migrado para zero em save antigo');

// 7. Apagar remove somente a chave do save
dados.clear();
montarMundo();
window.saveSystem.salvar('inicio');
dados.set('pomd_idle_save_corrupt_teste', 'manter');
assert(window.saveSystem.apagar() === true, 'apagar() remove checkpoint');
assert(!dados.has('pomd_idle_save_v1'), 'chave principal removida');
assert(dados.get('pomd_idle_save_corrupt_teste') === 'manter', 'copias corrompidas nao sao apagadas');
assert(window.saveSystem.temSave() === false, 'temSave() false apos apagar');

// 8. DTOs reais: PP, slots, status e window.heroiHP sobrevivem a carga.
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
const liderReal = new window.Player(0, 0, 'Pikachu', xml);
liderReal.nivel = 12;
liderReal.learnedSkillIds = [1, 30, 999];
liderReal.equipadas = [30, 1, null, null];
liderReal.skillInstances[30] = { enabled: true, sealed: false, charges: 3, maxCharges: 10 };
liderReal.skillCharges[30] = 3;
liderReal.statusAtual = 'paralyze';
liderReal.hpAtual = 17;
window.heroiHP = 17;
const dtoReal = liderReal.toSaveDTO();
assert(dtoReal.skillInstances[30].charges === 3, 'DTO real preserva PP de skillInstances');
assert(dtoReal.learnedSkillIds.includes(999), 'DTO real preserva ID de skill desconhecido');

const liderCopia = new window.Player(5, 5, 'Bulbasaur', xml);
liderCopia.aplicarSaveDTO(dtoReal);
assert(liderCopia.nivel === 12, 'aplicarSaveDTO restaura nivel');
assert(liderCopia.learnedSkillIds.includes(999), 'learnset nao e recalculado na carga');
assert(liderCopia.equipadas[0] === 30 && liderCopia.equipadas[2] === null, 'slots de skill restaurados');
assert(liderCopia.skillInstances[30].charges === 3, 'PP restaurado de skillInstances');
assert(liderCopia.skillCharges[30] === 3, 'skillCharges espelhado');
assert(liderCopia.statusAtual === 'paralyze', 'status restaurado');
assert(window.heroiHP === liderCopia.hpAtual && window.heroiHP === 17, 'window.heroiHP sincronizado');

const dtoAliadoReal = {
    ...dtoAliado,
    hpAtual: 12,
    taticaId: 'stick_together',
    ehAliado: true,
    aliado: true
};
const aliadoCopia = new window.InimigoSelvagem(0, 0, dtoAliado.nome, () => xml,
    dtoAliadoReal.taticaId, dtoAliadoReal.nivel, null, 'overgrow', null, null);
aliadoCopia.aplicarSaveDTO(dtoAliadoReal);
assert(aliadoCopia.nome === 'Bulbasaur' && aliadoCopia.nivel === 9, 'aliado recriado por InimigoSelvagem + DTO');
assert(aliadoCopia.taticaId === 'stick_together', 'tatica do aliado restaurada');
assert(aliadoCopia.ehAliado === true && aliadoCopia.ehInimigo === false, 'aliado marcado como aliado');
assert(aliadoCopia.hpAtual === 12, 'HP do aliado restaurado');

// 9. Cache do lider escolhido: gravado na selecao, lido antes da tela de lider.
dados.clear();
assert(window.saveSystem.salvarLiderSelecionado('Charmander') === true, 'salvarLiderSelecionado() grava cache');
assert(window.saveSystem.carregarLiderSelecionado()?.nome === 'Charmander', 'carregarLiderSelecionado() le o cache');
assert(window.saveSystem.temSave() === false, 'cache do lider nao cria checkpoint de andar');
const resumoCache = window.saveSystem.resumo();
assert(resumoCache && resumoCache.nome === 'Charmander' && resumoCache.andar === 1, 'resumo() usa o lider do cache');
assert(window.saveSystem.salvarLiderSelecionado('') === false, 'nome vazio nao e gravado');
dados.set('pomd_idle_lider_v1', '{ quebrado');
assert(window.saveSystem.carregarLiderSelecionado() === null, 'cache corrompido e ignorado');
dados.set('pomd_idle_lider_v1', JSON.stringify({ nome: 'Squirtle' }));
dados.set('pomd_idle_save_v1', JSON.stringify({ saveVersion: 1, data: envelope.data }));
assert(window.saveSystem.apagar() === true, 'apagar() remove checkpoint e cache');
assert(!dados.has('pomd_idle_lider_v1'), 'chave do lider removida');
assert(!dados.has('pomd_idle_save_v1'), 'chave do checkpoint removida');

console.log('Fim do teste headless do SaveSystem.');
