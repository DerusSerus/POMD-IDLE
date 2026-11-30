// Teste headless da inicializacao das missoes apos o carregamento das zonas.
// Uso: node tools/test_missoes_carregamento_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const armazenamento = new Map();
global.window = globalThis;
global.localStorage = {
    getItem: chave => armazenamento.has(chave) ? armazenamento.get(chave) : null,
    setItem: (chave, valor) => armazenamento.set(chave, String(valor)),
    removeItem: chave => armazenamento.delete(chave)
};
window.localStorage = global.localStorage;
global.document = { addEventListener() {}, getElementById: () => null };
global.navigator = {};
function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}
load('src/core/saveSystem.js');
load('src/core/missoes.js');

let total = 0;
let falhas = 0;
function check(condicao, mensagem) {
    total++;
    if (condicao) console.log('[OK] ' + mensagem);
    else { console.error('[FALHA] ' + mensagem); falhas++; }
}

const dto = nome => ({
    nome, nivel: 5, hpAtual: 30, vidaMaxima: 30, vidaMaximaBase: 30, vidaMaximaExtra: 0,
    learnedSkillIds: [], equipadas: [], equipadoItem: null, expAtual: 0, iq: 0,
    toSaveDTO() { return { ...this }; }
});
window.player = dto('pikachu');
window.listaAliados = [];
window.baseAliados = [];

const entrada = (especie, nome, dex) => ({
    especie, nome, dex, chave: especie, gen: 1,
    nivelMin: 5, nivelMax: 5, alcanceMin: 0, alcanceMax: 11,
    rate: 10, tatica: 'wander_normal', specifiedSkills: [], intrinsic: null,
    spawnFeatures: [], movesOffStartAt: [], itemSpawn: null
});
const zonas = [
    { id: 'cave_of_whispers', nome: 'Caverna', nivelPMDO: 12, equipe: [entrada('oddish', 'Oddish', '0043')] },
    { id: 'secret_garden', nome: 'Jardim', nivelPMDO: 18, equipe: [entrada('geodude', 'Geodude', '0074')] },
    { id: 'eon_island', nome: 'Ilha', nivelPMDO: 24, equipe: [entrada('abra', 'Abra', '0063')] },
    { id: 'labyrinth_of_the_lost', nome: 'Labirinto', nivelPMDO: 30, equipe: [entrada('psyduck', 'Psyduck', '0054')] }
];
let carregou = false;
window.zoneLoader = {
    dados: null,
    async carregar() {
        await Promise.resolve();
        this.dados = { zonas };
        carregou = true;
        return this.dados;
    },
    jornada() { return this.dados ? this.dados.zonas : []; },
    sortearEspecie(zona) { return this.dados && zona ? zona.equipe[0] : null; },
    maxAndarDaZona() { return 12; }
};

let semente = 0;
Math.random = () => { semente = (semente + 0.17) % 1; return semente; };

const envelope = (missoes) => ({
    saveVersion: 1, gameVersion: '20261124_save_v1', savedAt: new Date().toISOString(),
    motivo: 'teste',
    data: {
        player: dto('pikachu'), aliados: [], baseAliados: [],
        global: {
            andarAtual: 1, ouro: 0, dungeonId: null, inventario: [], armazenamento: [],
            modoAutomatico: false, _aliadoInicialCriado: true,
            mapaDebugSemCriaturas: false, totalTurns: 0, missoes
        }
    }
});
const cartaoFallback = (especie, nome, dex) => ({
    id: 'jornada:' + especie + ':1', zonaId: 'jornada', zonaNome: 'Jornada',
    especie, nome, dex, nivelPMDO: 5, maxAndar: 1, andarInicio: 1, andarFim: 1,
    concluido: false
});
const cardsFallback = [
    cartaoFallback('bulbasaur', 'Bulbasaur', '0001'),
    cartaoFallback('charmander', 'Charmander', '0004'),
    cartaoFallback('squirtle', 'Squirtle', '0007'),
    cartaoFallback('pikachu', 'Pikachu', '0025')
];
const estadoFallback = (ativaId) => ({
    cards: cardsFallback.map(c => ({ ...c })),
    ativaId: ativaId || null, resgatada: false, alvoResgatado: null, dungeonsDesdeReset: 0
});
const salvarEstado = (missoes) => localStorage.setItem(
    'pomd_idle_save_v1', JSON.stringify(envelope(missoes)));

(async () => {
    localStorage.removeItem('pomd_idle_save_v1');
    const m = new window.Missoes();
    const estado = await m.inicializar();
    check(carregou === true,
        'inicializar aguarda o carregamento assincrono do ZoneLoader');
    check(estado.cards.length === 4 && estado.cards.every(c =>
        c.zonaId !== 'jornada' && zonas.some(z => z.id === c.zonaId)),
        'os cards usam zonas reais, sem cair no fallback Jornada');
    check(new Set(estado.cards.map(c => c.especie)).size === 4
        && estado.cards.every(c => c.dex !== '0001' || c.zonaId !== 'jornada'),
        'as quatro especies vem do pool das zonas carregadas');

    salvarEstado(estadoFallback(null));
    const m2 = new window.Missoes();
    const reparado = await m2.inicializar();
    check(reparado.cards.length === 4 && reparado.cards.every(c =>
        c.zonaId !== 'jornada' && String(c.id).indexOf('jornada:') !== 0),
        'o save com cards fallback e reparado com cards sorteados');
    const salvo = window.saveSystem.carregar();
    check(!!salvo && !!salvo.data.global.missoes
        && salvo.data.global.missoes.cards.every(c => c.zonaId !== 'jornada'),
        'o save e regravado com os cards reparados');

    salvarEstado(estadoFallback('jornada:pikachu:1'));
    const m3 = new window.Missoes();
    const comAtiva = await m3.inicializar();
    const ativa = comAtiva.cards.find(c => c.id === comAtiva.ativaId);
    check(!!ativa && ativa.especie === 'pikachu' && ativa.zonaId !== 'jornada'
        && comAtiva.resgatada === false,
        'a missao ativa do fallback preserva o alvo e ganha uma dungeon real');
    check(!!ativa && ativa.dex === '0025' && ativa.nivelPMDO === 5,
        'a missao ativa preserva dex e nivel para nao alterar a recompensa');

    console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
    if (falhas) process.exitCode = 1;
})();
