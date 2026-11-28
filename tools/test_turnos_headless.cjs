// Teste headless do coordenador central de turnos (src/turns/turnos.js).
// Uso: node tools/test_turnos_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

global.window = globalThis;
window.hud = { enviarMensagemLog() {}, atualizarHPDisplay() {} };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.requestAnimationFrame = () => {};
// O modulo agenda watchdogs ao ser carregado; no teste a simulacao e sincrona.
global.setTimeout = () => 0;
global.setInterval = () => 0;
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};

const codigo = fs.readFileSync(path.join(ROOT, 'src/turns/turnos.js'), 'utf8');
(0, eval)(codigo + '\n//# sourceURL=src/turns/turnos.js');

const criarAtor = (id, nome, movementSpeed = 0) => ({
    id, nome, gridX: 0, gridY: 0, hpAtual: 20, hp: 20, movementSpeed, turnWait: 0
});

const t = window.turnos;

// Stub estavel de estagio de Velocidade: a tabela da especificacao cobre a
// velocidade base, sem nenhum estagio aplicado. Grupos posteriores podem
// substituir obterEstagio temporariamente para exercitar a via de estagio.
window.statStageEngine = {
    obterEstagio() { return 0; },
    tickVelocidade() {},
    aplicarEstagio() {}
};

assert(!!t, 'o modulo carregou e expos window.turnos');

const Faction = t.constructor.Faction;
const TurnTier = t.constructor.TurnTier;
assert(!!Faction && Faction.PLAYER === 0 && Faction.FRIEND === 1 && Faction.FOE === 2,
    'as facoes canonicas Player, Friend e Foe estao disponiveis');
assert(!!TurnTier && TurnTier.TIER_0 === 0 && TurnTier.TIER_1_4 === 1
    && TurnTier.TIER_1_3 === 2 && TurnTier.TIER_1_2 === 3
    && TurnTier.TIER_2_3 === 4 && TurnTier.TIER_3_4 === 5,
    'os seis tiers canonicos estao disponiveis');

const metodos = [
    'canCharacterMoveOnTier', 'getEligibleTierList', 'getTotalTurnSlots',
    'canActorTakeAnotherTurnThisRound', 'isEligibleToMove', 'consumirTurnoAtor',
    'regenerateTurnMap', 'moveToUsableTurn', '_finalizarRodadaInterna', 'obterResumoTurno',
    'obterTurnoInicial'
];
for (const nome of metodos) {
    assert(typeof t[nome] === 'function', 'TurnManager expoe ' + nome);
}
assert(criarAtor('tmp', 'Temporario', 3).movementSpeed === 3,
    'o helper criarAtor aceita velocidade explicita');
const inicial = t.obterTurnoInicial();
assert(inicial.faction === 0 && inicial.turnTier === 0 && inicial.turnIndex === 0,
    'fresh turn e PLAYER/TIER_0/indice 0');

// 2. Elegibilidade por tier (TurnState.cs:135-152). A tabela usa turnWait = 0
// para todas as velocidades; as duas divergencias aceitas sao verificadas a parte.
const TIERS = [
    TurnTier.TIER_0, TurnTier.TIER_1_4, TurnTier.TIER_1_3,
    TurnTier.TIER_1_2, TurnTier.TIER_2_3, TurnTier.TIER_3_4
];
const tabelaEsperada = {
    '-3': [true, false, false, false, false, false],
    '-2': [true, false, false, false, false, false],
    '-1': [true, false, false, false, false, false],
    '0': [true, false, false, false, false, false],
    '1': [true, false, false, false, false, false],
    '2': [true, false, true, false, true, false],
    '3': [true, true, false, true, false, true]
};
for (let velocidade = -3; velocidade <= 3; velocidade++) {
    const ator = criarAtor('v' + velocidade, 'Velocidade ' + velocidade, velocidade);
    const esperado = tabelaEsperada[String(velocidade)];
    for (let i = 0; i < TIERS.length; i++) {
        assert(t.canCharacterMoveOnTier(ator, TIERS[i]) === esperado[i],
            'velocidade ' + velocidade + ' no tier ' + TIERS[i] + ' segue a tabela canonica');
    }
}
const lentoEspera = criarAtor('lentoEspera', 'Lento com espera', -1);
lentoEspera.turnWait = 2;
// Divergencia aceita pelo dono do jogo: a faixa neutra local e -1..+1.
assert(t.canCharacterMoveOnTier(lentoEspera, TurnTier.TIER_0) === true,
    'divergencia aceita: velocidade -1 com turnWait 2 age no TIER_0');
const medioLocal = criarAtor('medioLocal', 'Medio local', 1);
assert(t.canCharacterMoveOnTier(medioLocal, TurnTier.TIER_1_2) === false,
    'divergencia aceita: velocidade +1 nao ganha turno extra no TIER_1_2');
const morto = criarAtor('morto', 'Morto', 3);
morto.dead = true;
assert(t.getEligibleTierList(morto).length === 0,
    'ator morto nao e elegivel em nenhum tier');

// O estagio de Velocidade altera a velocidade efetiva (turnos.js:198-205).
// Primeiro com o stub padrao: a assertiva abaixo deve falhar (RED).
const obterEstagioPadrao = window.statStageEngine.obterEstagio;
window.statStageEngine.obterEstagio = () => 0;
const impulsionado = criarAtor('impulsionado', 'Impulsionado', 0);
assert(t.canCharacterMoveOnTier(impulsionado, TurnTier.TIER_1_4) === false,
    'sem estagio, velocidade base 0 nao entra no TIER_1_4');
window.statStageEngine.obterEstagio = () => 3;
assert(t.canCharacterMoveOnTier(impulsionado, TurnTier.TIER_1_4) === true,
    'estagio +3 eleva a velocidade efetiva e habilita o TIER_1_4');
assert(t.getTotalTurnSlots(impulsionado) === 4,
    'estagio +3 concede quatro slots ao ator de velocidade base 0');
window.statStageEngine.obterEstagio = obterEstagioPadrao;

// 3. Slots por velocidade, consumo de turno e espera (turnos.js:239-277).
const slotsEsperados = { '-3': 1, '-2': 1, '-1': 1, '0': 1, '1': 1, '2': 3, '3': 4 };
for (let velocidade = -3; velocidade <= 3; velocidade++) {
    const ator = criarAtor('slot' + velocidade, 'Slots ' + velocidade, velocidade);
    assert(t.getTotalTurnSlots(ator) === slotsEsperados[String(velocidade)],
        'velocidade ' + velocidade + ' tem ' + slotsEsperados[String(velocidade)] + ' slots no round');
}

const rapido = criarAtor('rapido', 'Rapido', 3);
assert(t.getTotalTurnSlots(rapido) === 4,
    'velocidade +3 comeca o round com quatro slots');
for (let i = 0; i < 3; i++) {
    assert(t.canActorTakeAnotherTurnThisRound(rapido) === true,
        'velocidade +3 ainda tem turno antes da acao ' + (i + 1));
    t.consumirTurnoAtor(rapido, { action: true, walked: false });
    assert(rapido._turnsActedThisRound === i + 1,
        'acao ' + (i + 1) + ' incrementa _turnsActedThisRound');
}
assert(t.canCharacterMoveOnTier(rapido, TurnTier.TIER_0) === true,
    'apos agir sem andar, velocidade +3 continua elegivel no TIER_0');
assert(t.getTotalTurnSlots(rapido) === 4,
    'velocidade +3 mantem quatro slots apos a primeira acao');
assert(t.canActorTakeAnotherTurnThisRound(rapido) === true,
    'velocidade +3 ainda tem o quarto slot apos tres acoes');
t.consumirTurnoAtor(rapido, { action: true, walked: false });
assert(t.canActorTakeAnotherTurnThisRound(rapido) === false,
    'velocidade +3 esgota os slots apos quatro acoes');
const lentoCanonico = criarAtor('lentoCanonico', 'Lento canonico', -2);
lentoCanonico.turnWait = 2;
assert(t.canCharacterMoveOnTier(lentoCanonico, TurnTier.TIER_0) === false,
    'velocidade -2 com turnWait 2 perde o TIER_0');

const parado = criarAtor('parado', 'Parado', 0);
t.consumirTurnoAtor(parado, { action: true, walked: false });
assert(parado.turnUsed === true && parado.turnWait === 1,
    'consumir turno sem andar marca turnUsed e define turnWait = 1');

const andando = criarAtor('andando', 'Andando', 2);
t.consumirTurnoAtor(andando, { action: true, walked: true });
assert(andando.turnUsed === true && andando.turnWait === -1,
    'consumir turno andando com velocidade +2 define turnWait = -1');

const gratuito = criarAtor('gratuito', 'Gratuito', 0);
gratuito.turnWait = 5;
t.consumirTurnoAtor(gratuito, { action: false });
assert(gratuito.turnUsed === false && gratuito.turnWait === 5
    && (gratuito._turnsActedThisRound || 0) === 0,
    'acao sem consumo nao altera turnUsed, turnWait nem contador de acoes');

t.turnState.currentOrder.turnTier = TurnTier.TIER_0;
const bloqueado = criarAtor('bloqueado', 'Bloqueado', 0);
bloqueado.turnUsed = true;
assert(t.isEligibleToMove(bloqueado) === false,
    'ator que ja agiu nao esta elegivel no tier atual');
const livre = criarAtor('livre', 'Livre', 0);
assert(t.isEligibleToMove(livre) === true,
    'ator com turnUsed falso esta elegivel no TIER_0');

// 4. Avanco de faccao/tier e regeneracao da fila (DSceneZone.cs:887-985).
const lider = criarAtor('lider', 'Lider', 0);
const aliado = criarAtor('aliado', 'Aliado', 0);
window.player = lider;
window.listaAliados = [aliado];
window.listaInimigos = [];
window.engineControles = { indiceAlvoMira: null };
window.jogoIniciado = true;
window.controlarEquipe = false;
t._equipeNaRodada = false;

const avancar = (faction, tier) => {
    t.turnState.currentOrder = { faction, turnTier: tier, turnIndex: 0 };
    const resultado = t._advanceOrderPastCurrentFactionTier();
    return { resultado, order: { ...t.turnState.currentOrder } };
};
let passo = avancar(Faction.PLAYER, TurnTier.TIER_0);
assert(passo.order.faction === Faction.FRIEND && passo.order.turnTier === TurnTier.TIER_0
    && passo.resultado === 'faction',
    'PLAYER avanca para FRIEND no mesmo tier');
passo = avancar(Faction.FRIEND, TurnTier.TIER_0);
assert(passo.order.faction === Faction.FOE && passo.resultado === 'faction',
    'FRIEND avanca para FOE no mesmo tier');
passo = avancar(Faction.FOE, TurnTier.TIER_0);
assert(passo.order.faction === Faction.PLAYER
    && passo.order.turnTier === TurnTier.TIER_1_4 && passo.resultado === 'tier',
    'FOE no TIER_0 reinicia a faccao PLAYER no TIER_1_4');
passo = avancar(Faction.FOE, TurnTier.TIER_3_4);
assert(passo.resultado === 'round_end' && passo.order.faction === Faction.FOE
    && passo.order.turnTier === TurnTier.TIER_3_4,
    'FOE no ultimo tier encerra a rodada sem mudar a ordem');
t._equipeNaRodada = true;
passo = avancar(Faction.PLAYER, TurnTier.TIER_0);
assert(passo.order.faction === Faction.FOE && passo.resultado === 'faction',
    'com equipe, PLAYER avanca direto para FOE');
t._equipeNaRodada = false;

const mortoFila = criarAtor('mortoFila', 'Morto da fila', 0);
mortoFila.dead = true;
const usado = criarAtor('usadoFila', 'Ja agiu', 0);
usado.turnUsed = true;
const pronto = criarAtor('prontoFila', 'Pronto', 0);
const lento = criarAtor('lentoFila', 'Lento com espera', -2);
lento.turnWait = 2;
window.listaInimigos = [mortoFila, usado, pronto, lento];
t.turnState.currentOrder = { faction: Faction.FOE, turnTier: TurnTier.TIER_0, turnIndex: 0 };
t.regenerateTurnMap();
assert(t.turnState.turnToChar.length === 1 && t.turnState.turnToChar[0] === pronto,
    'a fila so contem o ator vivo, nao usado e elegivel');

const primeiro = criarAtor('primeiroFila', 'Primeiro', 0);
primeiro._ordemSpawnTurno = 1;
const segundo = criarAtor('segundoFila', 'Segundo', 0);
segundo._ordemSpawnTurno = 2;
window.listaInimigos = [segundo, primeiro];
t.turnState.currentOrder = { faction: Faction.FOE, turnTier: TurnTier.TIER_0, turnIndex: 0 };
t.regenerateTurnMap();
t.regenerateTurnMap();
assert(t.turnState.turnToChar[0] === primeiro && t.turnState.turnToChar[1] === segundo,
    'a fila mantem a ordem estavel por _ordemSpawnTurno');

// 5. Ciclo e fim de rodada com dependencias substituidas por stubs.
window.statusEngine = {
    tickFimDaRodada(ator) { ator._ticksFimRodada = (ator._ticksFimRodada || 0) + 1; }
};
window.mapStatus = {
    tickAlvo(ator) { ator._ticksMapStatus = (ator._ticksMapStatus || 0) + 1; }
};
window.regen = { aplicarRegeneracaoRodada() {} };
window.shopSystem = { tickFimRodada() {} };
window.respawnInimigos = { verificarReposicao() {} };
window.heroiHP = 20;

const heroiRodada = criarAtor('heroiRodada', 'Heroi da rodada', 0);
const inimigoRodada = criarAtor('inimigoRodada', 'Inimigo da rodada', 0);
const mortoTick = criarAtor('mortoTick', 'Inimigo morto', 0);
mortoTick.dead = true;
mortoTick.estaMorrendo = false;
window.player = heroiRodada;
window.listaAliados = [];
window.listaInimigos = [inimigoRodada, mortoTick];
window.controlarEquipe = false;
t._equipeNaRodada = false;
t.numeroRodada = 1;
t.turnState.currentOrder = { faction: Faction.PLAYER, turnTier: TurnTier.TIER_0, turnIndex: 0 };
t.turnState.turnToChar = [];
t._turnMapKey = null;

// Bootstrap e reset controlados: moveToUsableTurn nao deve reconfigurar o grupo.
t._bootstrapped = true;
t.resetRound();
assert(t._bootstrapped === true,
    'bootstrap explicitado antes do ciclo');
assert(t.turnState.turnToChar.length === 1 && t.turnState.turnToChar[0] === heroiRodada,
    'o reset controlado montou a fila so com o heroi');
const atorAtual = t.moveToUsableTurn(64);
assert(atorAtual === heroiRodada,
    'moveToUsableTurn devolve o heroi quando ele e o unico elegivel');
assert(t.turnState.currentOrder.faction === Faction.PLAYER
    && t.turnState.currentOrder.turnTier === TurnTier.TIER_0,
    'o ciclo permanece no PLAYER/TIER_0 apos selecionar o ator');

const tickVelocidadeOriginal = window.statStageEngine.tickVelocidade;
window.statStageEngine.tickVelocidade = (ator) => { ator._turnWaitNoTick = ator.turnWait; };
heroiRodada.turnWait = 1;
const totalTurnsAntes = t.totalTurns;
const acionouAuto = t._finalizarRodadaInterna();
window.statStageEngine.tickVelocidade = tickVelocidadeOriginal;
assert(acionouAuto === false,
    'sem charge pendente, o fim de rodada nao dispara acao automatica');
// DSceneZone.cs:1057 usa Dead; o filtro local tambem passa a considerar dead.
assert(heroiRodada._ticksFimRodada === 1 && inimigoRodada._ticksFimRodada === 1
    && mortoTick._ticksFimRodada === undefined,
    'atores vivos recebem um tick de fim de rodada; quem esta morto, nenhum');
assert(heroiRodada._ticksMapStatus === 1 && inimigoRodada._ticksMapStatus === 1
    && mortoTick._ticksMapStatus === undefined,
    'atores vivos recebem um tick de map status; quem esta morto, nenhum');
assert(mortoTick._ticksFimRodada === undefined,
    'ator com dead nao recebe tick de fim de rodada');
assert(heroiRodada._turnWaitNoTick === 1,
    'tick de fim de rodada ve o turnWait anterior ao reset');
assert(typeof t._resetOrderForMapTurnEnd === 'function',
    'TurnManager expoe _resetOrderForMapTurnEnd');
assert(t.numeroRodada === 2,
    'o contador de rodada avanca de 1 para 2');
assert(t.totalTurns === totalTurnsAntes + 1,
    'o total de turnos persistido avanca junto com a rodada');
assert(t.turnState.currentOrder.faction === Faction.PLAYER
    && t.turnState.currentOrder.turnTier === TurnTier.TIER_0,
    'a ordem volta para PLAYER/TIER_0 apos o fim da rodada');
assert(heroiRodada.turnUsed === false && heroiRodada._turnsActedThisRound === 0
    && inimigoRodada.turnUsed === false && inimigoRodada._turnsActedThisRound === 0,
    'turnUsed e o contador de acoes sao zerados para os atores vivos');
assert(t._roundPhase === 'idle', 'a fase da rodada volta para idle');
// obterResumoTurno chama getMovementSpeed, que pode inicializar propriedades
// de turno via ensureTurnProps; por isso e lido depois das assercoes de estado.
const resumo = t.obterResumoTurno();
assert(resumo.rodada === 2 && resumo.order.turnTier === TurnTier.TIER_0
    && resumo.order.faction === Faction.PLAYER,
    'obterResumoTurno reflete a nova rodada e a ordem reiniciada');
assert(resumo.estado === 'AGUARDANDO_PLAYER' && resumo.roundPhase === 'idle',
    'obterResumoTurno reflete o estado e a fase apos o fim da rodada');
