// Teste headless da fase do jogador com a equipe inteira (Task 1).
// Uso: node tools/test_fase_jogador_equipe_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

global.window = globalThis;
window.hud = { enviarMensagemLog() {} };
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

const criarAtor = (id, nome) => ({
    id, nome, gridX: 0, gridY: 0, hpAtual: 20, hp: 20, movementSpeed: 0
});
const lider = criarAtor('lider', 'Lider');
const a1 = criarAtor('a1', 'Aliado 1');
const a2 = criarAtor('a2', 'Aliado 2');
const a3 = criarAtor('a3', 'Aliado 3');
const inimigo = criarAtor('foe', 'Inimigo');

window.player = lider;
window.listaAliados = [a1, a2, a3];
window.listaInimigos = [inimigo];
window.engineControles = { indiceAlvoMira: null };
window.jogoIniciado = true;
window.controlarEquipe = false;

const t = window.turnos;
assert(!!t && '_equipeNaRodada' in t && '_ultimoAtorControlado' in t,
    'construtor inicializa o snapshot e o ultimo ator controlado');

// 1. A opcao e lida apenas no inicio da rodada.
window.controlarEquipe = false;
t.resetRound();
assert(t.usandoEquipe() === false, 'snapshot desligado no inicio');
// Com a opcao desligada o comportamento atual permanece: restart nao mexe na mira.
lider.segurandoMira = true;
window.alvoMiraAtual = inimigo;
window.engineControles.indiceAlvoMira = 1;
t.resetRound();
assert(lider.segurandoMira === true && window.alvoMiraAtual === inimigo
    && window.engineControles.indiceAlvoMira === 1,
'desligado: restart da rodada nao desarma a mira nem limpa o alvo travado');
lider.segurandoMira = false;
window.alvoMiraAtual = null;
window.engineControles.indiceAlvoMira = null;
window.controlarEquipe = true;
assert(t.usandoEquipe() === false, 'alternar no meio da rodada nao muda a fila');
t.turnState.currentOrder.turnIndex = 1;
assert(window.obterAtorControlado() === lider, 'desligado: ator controlado e o lider');

// 2. Na rodada seguinte o snapshot ligado passa a valer.
t.resetRound();
assert(t.usandoEquipe() === true, 'snapshot ligado na proxima rodada');
// A Task 2 e quem estende a faccao PLAYER; aqui a fila e montada explicitamente
// para isolar o accessor desta tarefa.
t.turnState.turnToChar = [lider, a1, a2, a3];
t.turnState.currentOrder.turnIndex = 2;
assert(window.obterAtorControlado() === a2, 'ligado: ator controlado e o membro da vez');
t.turnState.currentOrder.turnIndex = 1;
assert(window.obterAtorControlado() === a1, 'ligado: ator controlado acompanha o turno atual');
t.turnState.turnToChar = [lider];
assert(window.obterAtorControlado() === lider, 'ligado: sem membro da vez valida, volta ao lider');

// 3. Trocar de ator desarma a mira de todos os membros.
lider.segurandoMira = true;
a1.segurandoMira = true;
window.alvoMiraAtual = inimigo;
window.engineControles.indiceAlvoMira = 2;
t.resetRound();
assert(lider.segurandoMira === false && a1.segurandoMira === false
    && window.alvoMiraAtual === null && window.engineControles.indiceAlvoMira === null,
'restart da rodada desarma a mira e limpa o alvo travado');

// 4. Integracao com jogo.html: camera e estado da opcao.
const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
assert(/const atorCamera = window\.obterAtorControlado\(\)/.test(html)
  && /atorCamera\.pixelX/.test(html) && /atorCamera\.pixelY/.test(html),
  'camera usa o ator controlado nos dois eixos');
assert((html.match(/window\.controlarEquipe = false;/g) || []).length >= 2,
  'opcao e declarada desligada e resetada ao sair da dungeon');

if (process.exitCode) console.error('*** TESTE DA TASK 1 FALHOU ***');
else console.log('*** TESTE DA TASK 1 PASSOU ***');
