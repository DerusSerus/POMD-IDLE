// Teste headless da continuidade do plano de IA (src/entities/pokemonai.js).
// Espelha AI.cs GetNextMove/AttemptPlan: varre todos os planos; o ativo entra
// sem SwitchedIn; so a falta de acao limpa currentPlan.
// Uso: node tools/test_plano_ia_continuo_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

global.window = globalThis;
window.hud = { enviarMensagemLog() {} };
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

const codigo = fs.readFileSync(path.join(ROOT, 'src/entities/pokemonai.js'), 'utf8');
(0, eval)(codigo + '\n//# sourceURL=src/entities/pokemonai.js');

assert(typeof window.AITactic === 'function', 'AITactic carregou');

let chamadasA = 0;
let trocasA = 0;
let anteriorA;
let responderA = false;
class PlanoA {
    switchedIn(anterior) { trocasA += 1; anteriorA = anterior; }
    executar() { chamadasA += 1; return responderA ? { tipo: 'MOVE' } : null; }
}
class PlanoB {
    constructor() { this.chamadas = 0; this.trocas = 0; this.entrouDe = undefined; }
    executar() { this.chamadas += 1; return { tipo: 'WAIT' }; }
    switchedIn(anterior) { this.trocas += 1; this.entrouDe = anterior; }
}
const planoA = new PlanoA();
const planoB = new PlanoB();
const tatica = new window.AITactic('teste', 'Teste', [planoA, planoB]);
const ator = {};

const primeira = tatica.processarTurno(ator, null, null, null);
assert(primeira && primeira.tipo === 'WAIT', 'a tatica devolve a acao do plano que respondeu');
assert(chamadasA === 1 && planoB.chamadas === 1, 'no primeiro turno os planos sao avaliados em ordem');
assert(ator._planoIAAtual === planoB, 'o plano que respondeu fica registrado no ator');
assert(planoB.trocas === 1 && planoB.entrouDe === null, 'o primeiro plano ativo entra sem plano anterior');

const segunda = tatica.processarTurno(ator, null, null, null);
assert(segunda && segunda.tipo === 'WAIT' && planoB.chamadas === 2, 'o plano ativo e reexecutado no turno seguinte');
assert(chamadasA === 2, 'o plano anterior continua sendo avaliado a cada turno, como no canonico');
assert(planoB.trocas === 1, 'o plano ativo nao recebe SwitchedIn de novo');

responderA = true;
const terceira = tatica.processarTurno(ator, null, null, null);
assert(terceira && terceira.tipo === 'MOVE', 'o plano anterior reassume quando volta a responder');
assert(trocasA === 3 && anteriorA === planoB, 'o plano que reassume recebe o plano anterior via switchedIn');
assert(ator._planoIAAtual === planoA, 'o plano ativo passa a ser o que reassumiu');

const planoNulo = { executar() { return null; } };
const taticaNula = new window.AITactic('nulo', 'Nulo', [planoNulo]);
const atorSemAcao = { _planoIAAtual: planoB };
taticaNula.processarTurno(atorSemAcao, null, null, null);
assert(atorSemAcao._planoIAAtual === null, 'sem acao o plano ativo e limpo');
