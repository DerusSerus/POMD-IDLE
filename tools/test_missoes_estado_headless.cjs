// Teste headless do estado, sorteio e recompensa das missoes de resgate.
// Uso: node tools/test_missoes_estado_headless.cjs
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
let semente = 0;
Math.random = () => { semente = (semente + 0.13) % 1; return semente; };
const envelope = {
    saveVersion: 1, gameVersion: '20261124_save_v1', savedAt: new Date().toISOString(),
    motivo: 'teste',
    data: {
        player: dto('pikachu'),
        aliados: [],
        baseAliados: [],
        global: {
            andarAtual: 1, ouro: 0, dungeonId: null, inventario: [], armazenamento: [],
            modoAutomatico: false, _aliadoInicialCriado: true,
            mapaDebugSemCriaturas: false, totalTurns: 0
        }
    }
};
localStorage.setItem('pomd_idle_save_v1', JSON.stringify(envelope));
window.player = dto('pikachu');
window.listaAliados = [];
window.baseAliados = [];

const entrada = (especie, nome, dex, nivelPMDO) => ({
    especie, nome, dex, chave: especie, gen: 1,
    nivelMin: nivelPMDO, nivelMax: nivelPMDO, alcanceMin: 0, alcanceMax: 10,
    rate: 10, tatica: 'wander_normal', specifiedSkills: [], intrinsic: null,
    spawnFeatures: [], movesOffStartAt: [], itemSpawn: null
});
const zonas = [
    { id: 'zona_a', nome: 'Zona A', nivelPMDO: 15, equipe: [entrada('bulbasaur', 'Bulbasaur', 1, 5)] },
    { id: 'zona_b', nome: 'Zona B', nivelPMDO: 28, equipe: [entrada('charmander', 'Charmander', 4, 8)] },
    { id: 'zona_c', nome: 'Zona C', nivelPMDO: 43, equipe: [entrada('squirtle', 'Squirtle', 7, 12)] },
    { id: 'zona_d', nome: 'Zona D', nivelPMDO: 61, equipe: [entrada('pikachu', 'Pikachu', 25, 16)] }
];
window.zoneLoader = {
    jornada: () => zonas,
    sortearEspecie: zona => (zona && zona.equipe && zona.equipe[0]) || null,
    maxAndarDaZona: () => 12
};

check(typeof window.missoes === 'object' && !!window.missoes,
    'o modulo de missoes existe');
if (!window.missoes) {
    console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
    process.exitCode = 1;
    return;
}

const m = window.missoes;
m.inicializar();
const estado = () => m.estado();
check(estado().cards.length === 4, 'a inicializacao gera quatro cards');
check(estado().cards.every(c => c.maxAndar >= 1 && c.andarInicio === 1
    && c.andarFim === c.maxAndar),
    'o card cobre a dungeon inteira, do primeiro ao ultimo andar');
check(estado().ativaId === null && estado().dungeonsDesdeReset === 0
    && estado().resgatada === false, 'o estado comeca sem missao ativa e com contador zero');

check(m.registrarResgate({ nome: 'ninguem' }) === false && estado().resgatada === false,
    'registrarResgate sem missao ativa nao marca resgate');

const card = estado().cards[0];
check(m.aceitar(card.id) === true && estado().ativaId === card.id,
    'aceitar marca o card como ativo');
const outro = estado().cards[1];
check(m.aceitar(outro.id) === false && estado().ativaId === card.id,
    'nao troca a missao ativa');

check(m.registrarResgate({ nome: card.nome }) === true && estado().resgatada === true,
    'registrarResgate com missao ativa marca o resgate');
check(m.dificuldade(card) === 2, 'a dificuldade usa o nivelPMDO arredondado por dez');
check(JSON.stringify(m.recompensa(card))
    === JSON.stringify({ poke: 200, oran: 1, leppa: 1, fama: 20 }),
    'a recompensa escala ouro e fama com o tier');

for (const motivo of ['concluida', 'fugir', 'escapou', 'derrota']) {
    const ativo = estado().cards[0];
    if (!estado().ativaId) m.aceitar(ativo.id);
    m.registrarResgate({ nome: ativo.nome });
    const antes = estado().dungeonsDesdeReset;
    const idAntes = estado().ativaId;
    const resultado = m.registrarFimDungeon(motivo);
    const cardAtivo = estado().cards.find(c => c.id === idAntes);
    check(resultado.concluida === false && resultado.dungeon === true
        && resultado.motivo === motivo && resultado.recompensa === undefined
        && estado().dungeonsDesdeReset === antes + 1 && estado().ativaId === idAntes
        && estado().resgatada === true && cardAtivo && cardAtivo.concluido !== true,
        'o motivo ' + motivo + ' conta a dungeon e mantem o resgate pendente no Board');
}

estado().ativaId = null;
estado().resgatada = false;
const semResgate = estado().cards[2];
m.aceitar(semResgate.id);
const antesSem = estado().dungeonsDesdeReset;
const sem = m.registrarFimDungeon('concluida');
check(sem.concluida === false && sem.dungeon === true && !sem.recompensa
    && estado().dungeonsDesdeReset === antesSem + 1,
    'sem resgate nao entrega, mas a dungeon entra na contagem');
const desconhecido = m.registrarFimDungeon('outro');
check(desconhecido.concluida === false && desconhecido.dungeon === false
    && estado().dungeonsDesdeReset === antesSem + 1,
    'motivo desconhecido nao conta dungeon nem entrega');

estado().ativaId = null;
estado().resgatada = false;
const idEntregue = estado().cards[0].id;
m.aceitar(idEntregue);
m.registrarResgate({ nome: estado().cards[0].nome });
const entrega = m.concluirNoBoard();
check(!!entrega && entrega.cardId === idEntregue
    && estado().cards[0].concluido === true && estado().ativaId === null,
    'concluirNoBoard marca o card entregue e libera a missao');
check(m.aceitar(estado().cards[1].id) === true && estado().ativaId === estado().cards[1].id,
    'outra missao pode ser aceita na hora');
estado().ativaId = null;
estado().resgatada = false;

estado().dungeonsDesdeReset = 8;
m.aceitar(estado().cards[0].id);
m.resetSeNecessario();
check(estado().dungeonsDesdeReset === 8,
    'o reset nao dispara com missao ativa pendente');
estado().ativaId = null;
estado().resgatada = false;
m.resetSeNecessario();
check(estado().dungeonsDesdeReset === 0 && estado().cards.length === 4
    && estado().cards.every(c => c.concluido !== true),
    'o reset troca os cards entregues e zera o contador sem missao pendente');

window.saveSystem.salvar('missoes');
const salvo = window.saveSystem.carregar();
check(salvo.data.global.missoes && salvo.data.global.missoes.cards.length === 4,
    'o checkpoint guarda o estado das missoes');
const m2 = new window.Missoes();
m2.carregarDoSave(salvo.data.global.missoes);
check(m2.estado().cards[0].id === estado().cards[0].id
    && m2.estado().cards[0].maxAndar === estado().cards[0].maxAndar
    && m2.estado().cards[0].andarFim === m2.estado().cards[0].maxAndar,
    'o estado carregado preserva os cards sorteados e o ultimo andar');
delete salvo.data.global.missoes;
m2.carregarDoSave(null);
check(m2.estado().cards.length === 4 && m2.estado().ativaId === null,
    'saves antigos sem missoes sao normalizados');

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
