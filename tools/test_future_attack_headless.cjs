// Teste headless da fila de FutureAttackEvent (src/combat/futureAttacks.js).
// Uso: node tools/test_future_attack_headless.cjs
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

const codigo = fs.readFileSync(path.join(ROOT, 'src/combat/futureAttacks.js'), 'utf8');
(0, eval)(codigo + '\n//# sourceURL=src/combat/futureAttacks.js');

assert(!!window.futureAttacks, 'o modulo de ataques futuros carregou');
assert(typeof window.futureAttacks.agendar === 'function'
    && typeof window.futureAttacks.processarInicioDeTurno === 'function'
    && typeof window.futureAttacks.listarPendentes === 'function',
    'a API de ataques futuros esta completa');

const atacante = { nome: 'Atacante' };
const alvo = { nome: 'Alvo', hpAtual: 40, _setHP(v) { this.hpAtual = v; } };
window.turnos = { numeroRodada: 5 };
const entrada = window.futureAttacks.agendar({ atacante, alvo, dano: 12, skillId: 248 }, {});
assert(entrada && entrada.rodadaExecucao === 6 && entrada.dano === 12,
    'o agendamento congela dano e registra a rodada seguinte');
window.futureAttacks.processarInicioDeTurno(alvo);
assert(alvo.hpAtual === 28, 'o ataque futuro causa o dano congelado no inicio do turno');
window.futureAttacks.processarInicioDeTurno(alvo);
assert(alvo.hpAtual === 28, 'o ataque futuro nao executa duas vezes');

const morto = { nome: 'Morto', hpAtual: 8, dead: true, _setHP(v) { this.hpAtual = v; } };
window.futureAttacks.agendar({ atacante, alvo: morto, dano: 20, skillId: 248 }, {});
window.futureAttacks.processarInicioDeTurno(morto);
assert(morto.hpAtual === 8, 'alvo morto nao recebe o ataque futuro');

const semAlvo = window.futureAttacks.agendar({ atacante, dano: 5 }, {});
assert(semAlvo === null, 'agendamento sem alvo e ignorado');

window.futureAttacks.limpar();
assert(window.futureAttacks.listarPendentes().length === 0, 'limpar remove a fila');
