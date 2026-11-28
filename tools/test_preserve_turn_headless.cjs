// Teste headless de PreserveTurnEvent e do sinal de nao consumo de turno.
// Uso: node tools/test_preserve_turn_headless.cjs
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
global.setTimeout = () => 0;
global.setInterval = () => 0;
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};

for (const relativo of [
    'src/combat/battleEventDispatcher.js',
    'src/combat/battleEventHandlers.js',
    'src/turns/turnos.js'
]) {
    const codigo = fs.readFileSync(path.join(ROOT, relativo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + relativo);
}

assert(!!window.battleEventDispatcher && !!window.turnos,
    'o dispatcher, os handlers e o coordenador de turnos carregaram');

const ctx = window.battleEventDispatcher.criarContexto({ atacante: {}, alvo: {} });
assert(ctx.preservarTurno === false, 'contexto nasce sem preservacao de turno');
assert(window.battleEventDispatcher.criarContexto({ preservarTurno: true }).preservarTurno === true,
    'o sinal de preservacao pode vir no contexto base');

const fichaCom = (tipo) => ({
    battle: { events: { OnActions: [{ $type: tipo }] } }
});

const r = window.battleEventDispatcher.despacharFase('OnActions', {
    ficha: fichaCom('PMDC.Dungeon.PreserveTurnEvent, PMDC'),
    atacante: {}, alvo: {}
});
assert(r.ctx.preservarTurno === true, 'PreserveTurnEvent marca o contexto');
assert(r.ctx.cancelado === false, 'preservar turno nao implica cancelar a acao');

const rCancel = window.battleEventDispatcher.despacharFase('OnActions', {
    ficha: fichaCom('PMDC.Dungeon.TurnCancel, PMDC'),
    atacante: {}, alvo: {}
});
assert(rCancel.ctx.preservarTurno === true, 'TurnCancel tambem preserva o turno');

const rSoCancelado = window.battleEventDispatcher.despacharFase('OnActions', {
    ficha: fichaCom('PMDC.Dungeon.NoopInexistente, PMDC'),
    atacante: {}, alvo: {}, cancelado: true
});
assert(rSoCancelado.ctx.cancelado === true && rSoCancelado.ctx.preservarTurno === false,
    'ctx.cancelado sozinho nao preserva o turno');

const ator = { nome: 'Preservado', turnUsed: true, turnWait: 1, _turnsActedThisRound: 2 };
window.turnos.consumirTurnoAtor(ator, { action: false });
assert(ator.turnUsed === false && ator.turnWait === 1 && ator._turnsActedThisRound === 2,
    'preservar turno nao conta acao e nao altera espera');

window.player = ator;
window.listaAliados = [];
window.controlarEquipe = false;
window.turnos._bootstrapped = true;
window.turnos.turnState.turnToChar = [ator];
const originalMudarEstado = window.turnos.mudarEstado;
const originalFinish = window.turnos._finishActorTurn;
const originalMonitor = window.turnos._monitorPlayerAction;
window.turnos.mudarEstado = () => {};
let optsCapturados = null;
window.turnos._finishActorTurn = (alvo, opts) => { optsCapturados = opts; };
window.turnos._monitorPlayerAction = () => {};
window.turnos.registrarAcaoJogador(true, { preservarTurno: true });
assert(optsCapturados && optsCapturados.action === false,
    'registrarAcaoJogador repassa a preservacao como acao que nao consome turno');
window.turnos.registrarAcaoJogador(true, {});
assert(optsCapturados && optsCapturados.action === true,
    'sem o sinal, a acao do jogador continua consumindo turno');
window.turnos.mudarEstado = originalMudarEstado;
window.turnos._finishActorTurn = originalFinish;
window.turnos._monitorPlayerAction = originalMonitor;
