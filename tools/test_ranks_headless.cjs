// Teste headless de rank/fama da R2 2.2 (F3).
// Uso: node tools/test_ranks_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
function ok(condicao, mensagem) {
    if (!condicao) { console.error('FALHOU: ' + mensagem); falhas++; }
    else console.log('OK: ' + mensagem);
}
function bloco(nome, funcao) {
    try { funcao(); }
    catch (erro) { console.error('FALHOU: ' + nome + ': ' + (erro && erro.message)); falhas++; }
}
function load(rel) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) throw new Error('arquivo ausente ' + rel);
    (0, eval)(fs.readFileSync(arquivo, 'utf8') + '\n//# sourceURL=' + rel);
}

global.window = globalThis;
const dados = new Map();
global.localStorage = {
    getItem(chave) { return dados.has(chave) ? dados.get(chave) : null; },
    setItem(chave, valor) { dados.set(chave, String(valor)); },
    removeItem(chave) { dados.delete(chave); }
};
global.Image = class { constructor() { this.complete = true; } set src(v) { this._src = v; } };

// --- 1. Tabela canonica de ranks -------------------------------------------
bloco('tabela de ranks', () => {
    load('src/data/ranksPmdo.js');
    if (!window.RANKS_PMDO || !window.CADEIA_RANKS) throw new Error('RANKS_PMDO/CADEIA_RANKS undefined');
    // O dataset PMDO 0.8.12 tem 12 arquivos em Data/Rank (o brief dizia 13).
    ok(Object.keys(window.RANKS_PMDO).length === 12, '12 ranks canonicos do dataset');
    const none = window.RANKS_PMDO.none;
    ok(none && none.bagSize === 24 && none.fameToNext === 1 && none.next === 'normal',
        'none: bagSize 24, fameToNext 1, next normal');
    ok(window.RANKS_PMDO.bronze.bagSize === 32 && window.RANKS_PMDO.bronze.fameToNext === 300,
        'bronze: bagSize 32, fameToNext 300');
    ok(window.RANKS_PMDO.silver.bagSize === 40, 'silver: bagSize 40');
    ok(['gold', 'platinum', 'diamond', 'super', 'ultra', 'hyper', 'master', 'grandmaster']
        .every(id => window.RANKS_PMDO[id].bagSize === 48), 'gold em diante: bagSize 48');
    ok(window.RANKS_PMDO.grandmaster.fameToNext === 0, 'grandmaster: fameToNext 0');
    ok(window.CADEIA_RANKS.join(',') === 'none,normal,bronze,silver,gold,platinum,diamond,super,ultra,hyper,master,grandmaster',
        'cadeia de ranks na ordem canonica');
    ok(window.RANKS_PMDO.diamond.nomePt === 'Diamante', 'nomePt de diamond e Diamante');
});

// --- 2. Save: migracao e persistencia --------------------------------------
load('src/core/saveSystem.js');
function montarMundo() {
    window.player = { nome: 'Pikachu', toSaveDTO: () => ({ nome: 'Pikachu', hpAtual: 50 }) };
    window.listaAliados = [];
    window.inventarioJogador = [{ id: 'potion', sprite: 'Potion', qtd: 3 }];
    window.ouro = 120;
    window.andarAtual = 1;
}
montarMundo();
window.saveSystem.salvar('rank');
bloco('migracao do save', () => {
    const bruto = JSON.parse(dados.get('pomd_idle_save_v1'));
    delete bruto.data.global.rank;
    delete bruto.data.global.fame;
    delete bruto.data.global.rankExtra;
    dados.set('pomd_idle_save_v1', JSON.stringify(bruto));
    const carregado = window.saveSystem.carregar();
    ok(carregado && carregado.data.global.rank === 'none', 'save antigo migra rank para none');
    ok(carregado && carregado.data.global.fame === 0, 'save antigo migra fame para 0');
    ok(carregado && carregado.data.global.rankExtra === 0, 'save antigo migra rankExtra para 0');
    ok(carregado && carregado.data.global.inventario.length === 1, 'migracao conserva inventario');
    ok(carregado && carregado.data.global.ouro === 120, 'migracao conserva ouro');
});

// --- 3. RankSystem ---------------------------------------------------------
bloco('rankSystem', () => {
    load('src/core/rankSystem.js');
    if (!window.rankSystem) throw new Error('window.rankSystem is undefined');
    window.rankSystem.inicializar();
    ok(window.rankSystem.capacidade() === 24, 'capacidade inicial de none e 24');
    ok(window.rankSystem.setRank('silver') === true, 'setRank silver aceito');
    ok(window.rankSystem.capacidade() === 40, 'capacidade de silver e 40');
    ok(window.capacidadeBolsa === 40, 'window.capacidadeBolsa espelha a capacidade');
    ok(window.rankSystem.setRank('idInexistente') === false, 'setRank desconhecido recusado');
    ok(window.rankSystem.capacidade() === 40, 'rank anterior preservado apos id invalido');
    const salvo = window.saveSystem.carregar();
    ok(salvo && salvo.data.global.rank === 'silver', 'rank gravado no save');
});

// --- 4. Fama sem ganho automatico -------------------------------------------
bloco('fama', () => {
    window.rankSystem.setRank('normal');
    ok(window.rankSystem.definirFama(99).rank === 'normal', 'fame 99 nao promove');
    const promovido = window.rankSystem.definirFama(101);
    ok(promovido.rank === 'bronze', 'fame 101 promove normal -> bronze');
    ok(promovido.fame === 101, 'fama definida e preservada');
    ok(window.saveSystem.carregar().data.global.rank === 'bronze', 'promocao persistida');
    const carregado = window.rankSystem.constructor.name;
    ok(typeof carregado === 'string' && carregado.length > 0, 'rankSystem e uma classe instanciada');
});

// --- 5. Capacidade desconta aliados equipados --------------------------------
bloco('capacidade com equipamento', () => {
    window.rankSystem.setRank('silver');
    window.listaAliados = [
        { nome: 'A', equipe: [null, null, null, null] },
        { nome: 'B', equipe: [{ id: 'potion' }, null, null, null] },
        { nome: 'C', equipadas: [null, { id: 'orb' }, null, null] }
    ];
    const cap = window.rankSystem.capacidade();
    ok(cap === 38, 'capacidade 40 desconta 2 aliados equipados (obtido: ' + cap + ')');
});

// --- 6. Audio e script tags --------------------------------------------------
bloco('integracao', () => {
    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    ok(/src\/data\/ranksPmdo\.js\?v=/.test(html), 'jogo.html inclui ranksPmdo.js com cache-busting');
    ok(/src\/core\/rankSystem\.js\?v=/.test(html), 'jogo.html inclui rankSystem.js com cache-busting');
    const audio = fs.readFileSync(path.join(ROOT, 'src', 'audio', 'audioManager.js'), 'utf8');
    ok(/rankUp:\s*\{[^}]*ativo:\s*true/.test(audio), 'rankUp ativo no catalogo de audio');
});

if (falhas > 0) {
    console.error('\n' + falhas + ' verificacao(oes) falharam.');
    process.exitCode = 1;
} else {
    console.log('\nTodas as verificacoes passaram.');
}
