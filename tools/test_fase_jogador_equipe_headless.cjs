// Teste headless da fase do jogador com a equipe inteira (Tasks 1 e 2).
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

// 5. Fila de quatro turnos e inibicao da IA de aliados (Task 2).
window.controlarEquipe = true;
let chamadasIAAliado = 0;
window.aiInimigo = { processarIAAliado: () => { chamadasIAAliado++; } };
t.processNext = () => {};
t._monitorPlayerMove = () => {};
t._monitorPlayerAction = () => {};
t.resetRound();
a2.estaMorrendo = true;
t.resetRound();
assert(t.turnState.turnToChar.map(a => a.id).join(',') === 'lider,a1,a3', 'morto e pulado');
a2.estaMorrendo = false;
t.resetRound();
assert(t.getFactionOfActor(a1) === t.constructor.Faction.PLAYER, 'aliado controlado e PLAYER');
assert(t._collectActorsByFaction(1).length === 0, 'FRIEND fica vazio');
a1.taticaId = 'WANDER_NORMAL';
// A fila e regenerada DEPOIS da mudanca da tatica: a ordem nao pode depender de tatica.
t.regenerateTurnMap();
assert(t.turnState.turnToChar.map(a => a.id).join(',') === 'lider,a1,a2,a3', 'tatica alterada nao reordena a fila');
// Instrumento executavel: se a tatica processar turno com ator PLAYER, o contador acusa.
let processamentosTatica = 0;
window.AITactic = {
    obter: () => ({ processarTurno: () => { processamentosTatica++; return null; } })
};
t._organizarMovimentoIA(0);
assert(processamentosTatica === 0, 'tatica nao processa turno com ator PLAYER');
const vistos = [];
const filas = [];
for (let i = 0; i < 4; i++) {
    t._waitingActor = null;
    vistos.push(t.moveToUsableTurn().id);
    filas.push(t.turnState.turnToChar.map(a => a.id).join(','));
    t.registrarAcaoJogador(false, { walked: false, action: true, wait: true });
}
assert(vistos.join(',') === 'lider,a1,a2,a3', 'ordem fixa dos quatro turnos');
assert(filas.join('|') === 'lider,a1,a2,a3|a1,a2,a3|a2,a3|a3', 'tatica alterada nao reordena os turnos restantes');
t._waitingActor = null;
assert(t.moveToUsableTurn() === inimigo, 'inimigo so entra depois do quarto turno');
// Um aliado fora da equipe continua FRIEND: mesmo assim nao pode acionar IA com a opcao ligada.
const convidado = criarAtor('convidado', 'Convidado');
convidado.ehAliado = true;
t._startNpcAction(convidado, { immediate: false });
assert(chamadasIAAliado === 0, 'IA de aliado inibida, inclusive com tatica alterada');
// Controle positivo: o mesmo instrumento processa turno com o ator FOE da vez,
// provando que o zero acima vem do guard de PLAYER e nao de tatica ausente.
t._organizarMovimentoIA(0);
assert(processamentosTatica === 1, 'instrumento da tatica processa turno com ator NPC');

// 6. Mira tatica ancorada no ator da vez (Task 3).
window.controlarEquipe = true;
window.heroiHP = 45;
lider.gridX = 1; lider.gridY = 1;
a1.gridX = 5; a1.gridY = 7; a1.linha = 2; // Leste
a1.solicitarVirada = () => {};
inimigo.gridX = 6; inimigo.gridY = 7;
inimigo.pixelX = 6 * 24; inimigo.pixelY = 7 * 24;
inimigo.hpAtual = 20; inimigo.vidaMaximaBase = 45;
window.dungeon = { isChao: () => true, obterSalaEm: () => null };

const codigoControles = fs.readFileSync(path.join(ROOT, 'src/input/controles.js'), 'utf8');
(0, eval)(codigoControles + '\n//# sourceURL=src/input/controles.js');
const codigoHud = fs.readFileSync(path.join(ROOT, 'src/ui/hud.js'), 'utf8');
(0, eval)(codigoHud + '\nwindow.HUDManager = HUDManager;\n//# sourceURL=src/ui/hud.js');
const HUDManager = window.HUDManager;

const ctrl = new window.GerenciadorControles();
window.engineControles = ctrl;

t.resetRound();
t._ultimoAtorControlado = lider;
t.turnState.currentOrder.turnIndex = 1; // a1 em (5,7), linha 2 (Leste)
a1.segurandoMira = true;
window.alvoMiraAtual = inimigo;
window.engineControles.indiceAlvoMira = 0;
t._syncStateWithCurrentActor(a1);
assert(a1.segurandoMira === false && lider.segurandoMira === false, 'troca de ator desarma a mira');
assert(window.alvoMiraAtual === null && window.engineControles.indiceAlvoMira === null, 'alvo e indice limpos');
ctrl.capturarTeclado({ key: 'Shift', repeat: false, preventDefault() {} });
assert(a1.segurandoMira === true && lider.segurandoMira === false, 'Shift arma a mira do ator da vez');
assert(window.alvoMiraAtual === inimigo, 'reticulo travado no inimigo alinhado com o ator');
const desenhos = [];
const ctx = { canvas: { width: 640, height: 480 }, save() {}, restore() {},
  beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
  fillRect(x, y) { desenhos.push([x, y]); }, strokeRect() {}, fillText() {},
  measureText() { return { width: 10 }; } };
HUDManager.prototype.desenharMiraNoChao.call({}, ctx);
assert(desenhos.some(([x, y]) => x === 5 * 24 + 0.5 && y === 7 * 24 + 0.5), 'grade comeca no ator');
assert(desenhos.some(([x, y]) => x === 6 * 24 + 1 && y === 7 * 24 + 1), 'feixe segue a linha do ator');
let fillsBarras = 0;
const ctxBarras = { canvas: { width: 640, height: 480 }, save() {}, restore() {},
  beginPath() {}, rect() {}, roundRect() {}, fill() { fillsBarras++; } };
HUDManager.prototype.desenharBarrasVidaInimigos.call({}, ctxBarras);
assert(fillsBarras > 0, 'barras de vida usam a visao do ator, nao a do lider');

const codigoEntidades = fs.readFileSync(path.join(ROOT, 'src/entities/entidades.js'), 'utf8');
const codigoPlayer = fs.readFileSync(path.join(ROOT, 'src/entities/player.js'), 'utf8');
assert(/this\.linha = 0;\s*\n\s*this\.segurandoMira = false;/.test(codigoEntidades),
    'segurandoMira nasce na classe base das entidades');
assert(!/this\.segurandoMira = false;/.test(codigoPlayer),
    'player nao duplica o campo herdado da base');

// 7. Ataque e roda de skills no ator da vez (Task 4).
window.controlarEquipe = true;
window.heroiHP = 45;
const chamadasAtaque = [];
const visao = [];
window.alvoNaVisaoDoOlhar = (ator) => { visao.push(ator); return inimigo; };
window.skillLogicEngine = { calcularEExecutarAtaque: (...args) => { chamadasAtaque.push(args); return true; } };
window.skillDataBank = { obterFichaTecnica: () => ({ element: 'normal', basePower: 10, category: 1, charges: 10 }) };
window.combate = { calcularDanoFinal: () => ({ multiplicador: 1 }) };
a3.gridX = 0; a3.gridY = 0;
a3.pixelX = a3.gridX * 24; a3.pixelY = a3.gridY * 24;
a3.equipadas = [11, 12, 13, 14];
a3.obterSkillDoSlot = () => 77;

t.resetRound();
t.turnState.currentOrder.turnIndex = 3;
t.estadoAtual = 'AGUARDANDO_PLAYER';
ctrl.executarAtaqueBasicoDirecional(0);
assert(chamadasAtaque[0] && chamadasAtaque[0][1] === a3, 'calcularEExecutarAtaque recebe o ator controlado');
assert(visao[0] === a3, 'alvoNaVisaoDoOlhar recebe o ator controlado');
assert(window.pacoteLuta.atacanteRef === a3, 'pacote de luta usa o ator controlado');

t.estadoAtual = 'AGUARDANDO_PLAYER';
t.turnState.currentOrder.turnIndex = 3;
ctrl.capturarTeclado({ key: 'w', altKey: true, preventDefault() {} });
assert(chamadasAtaque.some(args => args[0] === 77), 'Alt+W usa a skill do slot do ator');

window.MenuBolsa = class {
    constructor() { this.img = {}; this.bordaEstilo = 0; this.bordaFlash = 0; }
    imagensProntas() { return false; }
    desenhar9Patch() {}
    desenharJanelaFallback() {}
};
const codigoSkillWheel = fs.readFileSync(path.join(ROOT, 'src/ui/skillWheel.js'), 'utf8');
(0, eval)(codigoSkillWheel + '\nwindow.SkillWheelUI = SkillWheelUI;\n//# sourceURL=src/ui/skillWheel.js');
const skillWheel = window.skillWheel = new SkillWheelUI();
skillWheel.mostrar();
const slotsDesenhados = [];
skillWheel.imagensProntas = () => false;
skillWheel._desenharSlot = (ctx, x, y, tecla, id) => slotsDesenhados.push(id);
t.turnState.currentOrder.turnIndex = 3;
skillWheel.desenhar({ canvas: { width: 640, height: 480 }, save() {}, restore() {} });
assert(slotsDesenhados.join(',') === '11,12,14,13', 'roda mostra as skills do ator na ordem W,A,D,S');

// 8. Itens da bolsa e do chao no ator da vez (Task 5).
window.controlarEquipe = true;
const codigoItens = fs.readFileSync(path.join(ROOT, 'src/world/itensChao.js'), 'utf8');
(0, eval)(codigoItens + '\n//# sourceURL=src/world/itensChao.js');
const manager = window.itensChaoManager;

// Os atores de teste recebem as helpers que EntidadeBase fornece no jogo.
for (const ator of [lider, a1, a2, a3]) {
    ator.equipadas = Array.isArray(ator.equipadas) ? ator.equipadas : [];
    ator.skillCharges = ator.skillCharges || {};
    ator.obterVidaMaxima = () => 45;
    ator._hpAtualDe = (ent) => {
        if (ent === window.player && typeof window.heroiHP === 'number') {
            ent.hpAtual = Math.max(0, Number(window.heroiHP) || 0);
            return ent.hpAtual;
        }
        return Math.max(0, Number(ent.hpAtual) || 0);
    };
    ator._setHP = (ent, valor) => {
        const v = Math.max(0, Math.min(ent.obterVidaMaxima(), Math.trunc(Number(valor) || 0)));
        ent.hpAtual = v;
        ent.hp = v;
        if (ent === window.player) window.heroiHP = v;
        window.hud?.atualizarHPDisplay?.();
    };
}

window.skillSchema = {
    obterSlotSkill(ator, id) {
        return {
            charges: (ator.skillCharges && typeof ator.skillCharges[id] === 'number') ? ator.skillCharges[id] : 0,
            maxCharges: 10
        };
    },
    definirSlotSkill(ator, id, dados) {
        if (!ator.skillCharges || typeof ator.skillCharges !== 'object') ator.skillCharges = {};
        ator.skillCharges[id] = dados.charges;
        return true;
    }
};
window.statusEngine = { removerStatus: (ator) => { ator.statusAtual = null; } };
const ppDe = (ator, id) => window.skillSchema.obterSlotSkill(ator, id).charges;

t.resetRound();
t.turnState.currentOrder.turnIndex = 1;
assert(window.obterAtorControlado() === a1, 'Task 5: o ator da vez e o aliado 1');
a1.hpAtual = 10;
a1.statusAtual = 'poison';
a1.equipadas = [21];
lider.equipadas = [21];
a1.skillCharges[21] = 0;
lider.skillCharges[21] = 0;
window.heroiHP = 45;
lider.statusAtual = 'burn';
const orbes = [];
manager.usarOrb = (id, ator) => { orbes.push(ator); return true; };
manager.removerDoChao = () => {};
window.inventarioJogador = [
    { id: 'berry_oran', qtd: 1 },
    { id: 'berry_leppa', qtd: 1 },
    { id: 'berry_pecha', qtd: 1 },
    { id: 'orb_escape', qtd: 1 }
];

const antesLider = window.heroiHP;
assert(manager.usarItemDoInventario('berry_oran') === true, 'Oran aplica no ator');
assert(a1.hpAtual > 10 && window.heroiHP === antesLider, 'cura nao toca o HP do lider');
assert(manager.usarItemDoInventario('berry_leppa') === true, 'Leppa aplica no ator');
assert(ppDe(a1, 21) > 0 && ppDe(lider, 21) === 0, 'PP restaurado e do ator');
assert(manager.usarItemDoInventario('berry_pecha') === true, 'Pecha aplica no ator');
assert(a1.statusAtual === null && lider.statusAtual === 'burn', 'status do lider intacto');
assert(manager.usarItemDoInventario('orb_escape') === true, 'orbe aplica no ator');
assert(orbes[0] === a1, 'alvo do orbe e o ator da vez');
a1.hpAtual = 10;
assert(manager.consumirItemDoChao({ id: 'berry_oran' }) === true, 'item do chao cura o ator');
assert(a1.hpAtual > 10 && window.heroiHP === antesLider, 'item do chao nao toca o lider');
window.controlarEquipe = false;
t.resetRound();
a1.hpAtual = 10;
window.heroiHP = 20;
assert(manager.usarItemDoInventario('berry_oran') === true, 'desligado: Oran volta ao lider');
assert(window.heroiHP > 20 && a1.hpAtual === 10, 'desligado: aliado intacto');

// 9. Arremesso pelo menu GROUND usa o ator da vez (correcao do revisor).
const codigoMenuGround = fs.readFileSync(path.join(ROOT, 'src/ui/menuGround.js'), 'utf8');
(0, eval)(codigoMenuGround + '\n//# sourceURL=src/ui/menuGround.js');
const ground = window.menuGround;
const lancamentos = [];
manager.podeLancarInventario = () => true;
manager.usarItemArremessado = (ator, id, opcoes) => { lancamentos.push({ ator, id, opcoes }); return true; };
manager.removerDoChao = () => {};
const prepararArremesso = () => {
    ground.aberto = true;
    ground.contexto = 'item_cheio';
    ground.opcoes = [{ acao: 'lancar' }];
    ground.cursor = 0;
    ground._itemDoContexto = { id: 'ammo_stick', nome: 'Graveto', x: 1, y: 1 };
};

window.controlarEquipe = true;
t.resetRound();
t.turnState.currentOrder.turnIndex = 1;
prepararArremesso();
assert(ground.confirmar() === true, 'menu GROUND confirma o arremesso com a opcao ligada');
assert(lancamentos[0] && lancamentos[0].ator === a1, 'arremesso do chao usa o ator da vez');
assert(lancamentos[0] && lancamentos[0].opcoes.naoConsumirInventario === true, 'arremesso do chao preserva a opcao');

window.controlarEquipe = false;
t.resetRound();
prepararArremesso();
assert(ground.confirmar() === true, 'menu GROUND confirma o arremesso com a opcao desligada');
assert(lancamentos[1] && lancamentos[1].ator === lider, 'desligado: arremesso do chao volta ao lider');

// 10. Arremesso pela bolsa usa o ator da vez (correcao do revisor, round 2).
window.controlarEquipe = true;
t.resetRound();
t.turnState.currentOrder.turnIndex = 1;
assert(window.obterAtorControlado() === a1, 'Task 5 round 2: ator da vez e o aliado 1');
lancamentos.length = 0;
assert(manager.lancarItemDoInventario('ammo_stick') === true, 'bolsa confirma o arremesso com a opcao ligada');
assert(lancamentos[0] && lancamentos[0].ator === a1, 'arremesso da bolsa usa o ator da vez');

window.controlarEquipe = false;
t.resetRound();
lancamentos.length = 0;
assert(manager.lancarItemDoInventario('ammo_stick') === true, 'bolsa confirma o arremesso com a opcao desligada');
assert(lancamentos[0] && lancamentos[0].ator === lider, 'desligado: arremesso da bolsa volta ao lider');

if (process.exitCode) console.error('*** TESTE DAS TASKS 1 A 5 FALHOU ***');
else console.log('*** TESTE DAS TASKS 1 A 5 PASSOU ***');
