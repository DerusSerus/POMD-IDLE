// Teste headless dos cenarios canonicos da IA (plano A6).
// Cobre o pipeline real da tatica (AITactic.processarTurno), nao so as classes.
// Fontes canonicas:
// - third_party/PMDC/PMDC/Dungeon/AI/AttackFoesPlan.cs (escolha de skill)
// - third_party/PMDC/PMDC/Dungeon/AI/RetreaterPlan.cs e AvoidPlan.cs (fuga)
// - third_party/PMDC/PMDC/Dungeon/AI/FollowLeaderPlan.cs (seguir lider)
// - third_party/PMDC/PMDC/Dungeon/AI/FindItemPlan.cs (pegar item)
// - third_party/PMDC/PMDC/Dungeon/AI/AIPlan.cs BlockedByTrap (evitar armadilha)
// Uso: node tools/test_ai_cenarios_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
const ok = (condicao, mensagem) => {
    if (condicao) console.log('OK: ' + mensagem);
    else { console.error('FALHOU: ' + mensagem); falhas++; }
};

global.window = globalThis;
window.hud = { enviarMensagemLog() {} };
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};

for (const rel of ['src/world/visao.js', 'src/entities/aiFlags.js', 'src/entities/aiChoices.js', 'src/entities/pokemonai.js']) {
    (0, eval)(fs.readFileSync(path.join(ROOT, rel), 'utf8') + '\n//# sourceURL=' + rel);
}

const V = window.visao;
const SIGHT = V.SIGHT;
const MathRandomOriginal = Math.random;
const comRandom = (valor, fn) => {
    Math.random = () => valor;
    try { return fn(); } finally { Math.random = MathRandomOriginal; }
};

function criarMapa(opcoes = {}) {
    const colunas = opcoes.colunas || 16;
    const linhas = opcoes.linhas || 16;
    const paredes = new Set((opcoes.paredes || []).map(p => p[0] + ',' + p[1]));
    const armadilhas = new Map((opcoes.armadilhas || []).map(a => [a.x + ',' + a.y, a]));
    const personagens = opcoes.personagens || [];
    const atorEm = (x, y, ignorar) => personagens.find(p => p !== ignorar && p.gridX === x && p.gridY === y) || null;
    return {
        colunasGrid: colunas,
        linhasGrid: linhas,
        isChao(x, y) {
            return x >= 0 && y >= 0 && x < colunas && y < linhas && !paredes.has(x + ',' + y);
        },
        obterAtorEm: atorEm,
        verificarChaoCaminhavel(x, y, ignorar, ignorarPersonagens) {
            if (!this.isChao(x, y)) return false;
            if (!ignorarPersonagens && atorEm(x, y, ignorar)) return false;
            return true;
        },
        obterArmadilha(x, y) { return armadilhas.get(x + ',' + y) || null; },
        obterTipoTerreno() { return 'floor'; }
    };
}

function criarAtor(x, y, extra) {
    return Object.assign({
        gridX: x, gridY: y, hpAtual: 10, obterVidaMaxima() { return 10; },
        equipadas: [], equipadoItem: null, volateis: {}, estaMorrendo: false, linha: 2
    }, extra || {});
}

// AI minima: distancia, passos (BFS simples no mapa) e bloqueios.
function criarAI(opcoes = {}) {
    const bloqueados = new Set((opcoes.bloqueados || []).map(p => p[0] + ',' + p[1]));
    return {
        distanciaChebyshev(x1, y1, x2, y2) { return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2)); },
        distanciaEuclidianaSq(x1, y1, x2, y2) { const dx = x1 - x2, dy = y1 - y2; return dx * dx + dy * dy; },
        tileBloqueadoPorArmadilhaRevelada(x, y) {
            return window.PokemonAI.prototype.tileBloqueadoPorArmadilhaRevelada(x, y);
        },
        tileBloqueadoPorRestricaoMobility() { return false; },
        podePisarTileIA(x, y, ator, plan, opts) {
            if (bloqueados.has(x + ',' + y)) return false;
            return window.PokemonAI.prototype.podePisarTileIA.call(this, x, y, ator, plan, opts);
        },
        calcularProximoPasso(ator, alvo) {
            if (!ator || !alvo) return null;
            if (ator.gridX === alvo.gridX && ator.gridY === alvo.gridY) return null;
            const dx = Math.sign(alvo.gridX - ator.gridX);
            const dy = Math.sign(alvo.gridY - ator.gridY);
            return { x: ator.gridX + dx, y: ator.gridY + dy, dx, dy };
        },
        obterPassoVadiagem(ator, plan) {
            return window.PokemonAI.prototype.obterPassoVadiagem.call(this, ator, plan);
        }
    };
}

function visaoPadrao() {
    V.definirVisao({ charSight: SIGHT.CLEAR, charSightRadius: -1, tileSight: SIGHT.CLEAR, tileSightRadius: -1 });
}

function limparCenario() {
    visaoPadrao();
    window.listaAliados = [];
    window.listaInimigos = [];
    window.itensNoChao = [];
    window.player = null;
    window.escadaGrid = null;
    window.dungeon = criarMapa();
}

// =========================================================================
// 1. Skill choice: tatica GO_AFTER_FOES usa o nucleo canonico (SmartAttack)
// =========================================================================
limparCenario();
{
    // Fichas: 10 ofensiva forte range 1; 11 ofensiva fraca range 3; 12 status.
    const fichas = {
        10: { id: 10, nome: 'Forte', basePower: 100, range: 1, hitRate: 100, category: { code: 1 }, targetAlignments: 4, element: 'fire' },
        11: { id: 11, nome: 'Fraca', basePower: 10, range: 3, hitRate: 100, category: { code: 1 }, targetAlignments: 4, element: 'fire' },
        12: { id: 12, nome: 'Status', basePower: 0, range: 3, hitRate: 100, category: { code: 3 }, targetAlignments: 4, element: 'normal' }
    };
    window.skillDataBank = { obterFichaTecnica(id) { return fichas[Number(id)] || null; } };
    window.SKILLS_EFFECTS = { '12': [{ k: 'status', status: 'leer', chance: 100 }] };

    const foe = criarAtor(6, 5, { hpAtual: 100, obterVidaMaxima() { return 100; } });
    const ator = criarAtor(5, 5, {
        hpAtual: 100, obterVidaMaxima() { return 100; }, equipadas: [10, 11, 12],
        taticaId: 'go_after_foes', ehInimigo: true
    });
    window.listaInimigos = [ator];
    window.player = foe;
    const ai = criarAI();
    const acao = comRandom(0.1, () => window.AITactic.GO_AFTER_FOES.processarTurno(ator, foe, ai, { lider: foe }));
    ok(acao && acao.tipo === 'ATTACK' && Number(acao.skillId) === 10,
        'Skill choice: GO_AFTER_FOES ataca com a melhor ofensiva quando o alvo esta no alcance');
    ok(acao && acao.alvo === foe,
        'Skill choice: a acao de ataque aponta para o alvo visto');
}

// =========================================================================
// 2. Fuga: RETREATER recua com HP baixo e nao recua com HP cheio
// =========================================================================
limparCenario();
{
    const foe = criarAtor(6, 5, { hpAtual: 100, obterVidaMaxima() { return 100; } });
    const ator = criarAtor(5, 5, {
        hpAtual: 10, obterVidaMaxima() { return 100; }, taticaId: 'retreater', ehInimigo: true
    });
    window.listaInimigos = [ator];
    window.player = foe;
    const ai = criarAI();
    const fuga = window.AITactic.RETREATER.processarTurno(ator, foe, ai, { lider: foe });
    const distAntes = ai.distanciaChebyshev(ator.gridX, ator.gridY, foe.gridX, foe.gridY);
    ok(fuga && fuga.tipo === 'MOVE',
        'Fuga: RETREATER se move com HP abaixo de MaxHP / Factor');
    const distDepois = fuga && fuga.tipo === 'MOVE'
        ? ai.distanciaChebyshev(fuga.x, fuga.y, foe.gridX, foe.gridY) : 0;
    ok(fuga && fuga.tipo === 'MOVE' && distDepois >= distAntes,
        'Fuga: a direcao escolhida nao aproxima do inimigo');

    const saudavel = criarAtor(5, 5, {
        hpAtual: 100, obterVidaMaxima() { return 100; }, taticaId: 'retreater', ehInimigo: true
    });
    const semFuga = window.AITactic.RETREATER.processarTurno(saudavel, foe, ai, { lider: foe });
    ok(!semFuga || semFuga.tipo !== 'MOVE' || ai.distanciaChebyshev(semFuga.x, semFuga.y, foe.gridX, foe.gridY) > 1,
        'Fuga: com HP cheio o RETREATER nao recua por HP');
}

// =========================================================================
// 3. Seguir lider: STICK_TOGETHER se aproxima e espera ao chegar
// =========================================================================
limparCenario();
{
    const lider = criarAtor(8, 5, { hpAtual: 100, obterVidaMaxima() { return 100; } });
    const aliado = criarAtor(5, 5, { taticaId: 'stick_together' });
    window.player = lider;
    window.listaAliados = [aliado];
    window.dungeon = criarMapa({ personagens: [lider, aliado] });
    const ai = criarAI();
    const seguir = window.AITactic.STICK_TOGETHER.processarTurno(aliado, lider, ai, { lider });
    ok(seguir && seguir.tipo === 'MOVE' && seguir.x === 6 && seguir.y === 5,
        'Seguir lider: STICK_TOGETHER anda em direcao ao lider');

    aliado.gridX = 7;
    window.dungeon = criarMapa({ personagens: [lider, aliado] });
    const chegou = window.AITactic.STICK_TOGETHER.processarTurno(aliado, lider, ai, { lider });
    ok(chegou && chegou.tipo === 'WAIT',
        'Seguir lider: ao alcancar o tile do lider a IA espera, sem pisar nele');
}

// =========================================================================
// 4. Pegar item: ITEM_FINDER caminha, coleta e respeita DontWantItem
// =========================================================================
limparCenario();
{
    const ator = criarAtor(5, 5, { taticaId: 'item_finder', ehInimigo: true });
    window.listaInimigos = [ator];
    window.itensNoChao = [{ id: 'berry_oran', x: 6, y: 5 }];
    window.dungeon = criarMapa({ personagens: [ator] });
    const ai = criarAI();
    const ir = window.AITactic.ITEM_FINDER.processarTurno(ator, null, ai, {});
    ok(ir && ir.tipo === 'MOVE' && ir.x === 6 && ir.y === 5,
        'Pegar item: ITEM_FINDER caminha ate o item do chao');

    const coletado = [];
    window.itensChaoManager = {
        removerDoChao(item) { coletado.push(item); const i = window.itensNoChao.indexOf(item); if (i >= 0) window.itensNoChao.splice(i, 1); return true; }
    };
    ator.gridX = 6;
    window.dungeon = criarMapa({ personagens: [ator] });
    const pegar = window.AITactic.ITEM_FINDER.processarTurno(ator, null, ai, {});
    ok(pegar && pegar.tipo === 'WAIT' && ator.equipadoItem === 'berry_oran',
        'Pegar item: ao pisar no tile a IA coleta e equipa o item');
    ok(coletado.length === 1 && window.itensNoChao.length === 0,
        'Pegar item: o item some do chao depois da coleta');
    delete window.itensChaoManager;

    const equipado = criarAtor(5, 5, { taticaId: 'item_finder', ehInimigo: true, equipadoItem: 'seed_plain' });
    window.listaInimigos = [equipado];
    window.itensNoChao = [{ id: 'berry_oran', x: 6, y: 5 }];
    window.dungeon = criarMapa({ personagens: [equipado] });
    const findPlan = window.AITactic.ITEM_FINDER.planos[1];
    const naoPega = findPlan.executar(equipado, null, ai);
    ok(naoPega === null,
        'Pegar item: DontWantItem impede mirar o item com o slot Held ocupado (NPC)');

    // Dinheiro: ITEM_FINDER usa includeMoney=false e deve ignorar moedas.
    const moeda = criarAtor(5, 5, { taticaId: 'item_finder', ehInimigo: true });
    window.listaInimigos = [moeda];
    window.itensNoChao = [{ id: 'money', isMoney: true, amount: 10, x: 6, y: 5 }];
    window.dungeon = criarMapa({ personagens: [moeda] });
    const ignoraMoeda = findPlan.executar(moeda, null, ai);
    ok(ignoraMoeda === null,
        'Pegar item: includeMoney=false ignora dinheiro do chao');

    // includeMoney=true (stick_together) mira o dinheiro.
    const moedaEquipe = criarAtor(5, 5, { taticaId: 'stick_together' });
    window.itensNoChao = [{ id: 'money', isMoney: true, amount: 10, x: 6, y: 5 }];
    window.dungeon = criarMapa({ personagens: [moedaEquipe] });
    const findEquipe = window.AITactic.STICK_TOGETHER.planos[2];
    const pegaMoeda = findEquipe.executar(moedaEquipe, null, ai);
    ok(pegaMoeda && pegaMoeda.tipo === 'MOVE' && pegaMoeda.x === 6,
        'Pegar item: includeMoney=true mira dinheiro do chao');

    // Item de loja (Price > 0) nao e coletado pelo FindItemPlan canonico.
    const comprador = criarAtor(5, 5, { taticaId: 'item_finder', ehInimigo: true });
    window.listaInimigos = [comprador];
    window.itensNoChao = [{ id: 'berry_oran', price: 50, x: 6, y: 5 }];
    window.dungeon = criarMapa({ personagens: [comprador] });
    const ignoraPreco = findPlan.executar(comprador, null, ai);
    ok(ignoraPreco === null,
        'Pegar item: item com Price > 0 nao e coletado');
}

// =========================================================================
// 5. Evitar armadilha: TrapAvoider bloqueia armadilha nao revelada
// =========================================================================
limparCenario();
{
    const paredes = [[4, 4], [5, 4], [6, 4], [4, 5], [4, 6], [5, 6], [6, 6]];
    const armadilhas = [{ x: 6, y: 5, revelada: false }];
    const comTrap = criarAtor(5, 5, { taticaId: 'stick_together' });
    window.dungeon = criarMapa({ paredes, armadilhas, personagens: [comTrap] });
    const ai = criarAI();
    const esquiva = comRandom(0, () => window.AITactic.STICK_TOGETHER.processarTurno(comTrap, null, ai, {}));
    ok(esquiva && esquiva.tipo === 'WAIT',
        'Evitar armadilha: TrapAvoider nao pisa na unica saida com armadilha nao revelada');

    const semTrap = criarAtor(5, 5, { taticaId: 'spam_attack' });
    window.dungeon = criarMapa({ paredes, armadilhas, personagens: [semTrap] });
    const pisa = comRandom(0, () => window.AITactic.SPAM_ATTACK.processarTurno(semTrap, null, ai, {}));
    ok(pisa && pisa.tipo === 'MOVE' && pisa.x === 6 && pisa.y === 5,
        'Evitar armadilha: sem TrapAvoider a IA pisa na armadilha como no canonico');
}

// =========================================================================
// 6. Turnos extras: com mais de um turno na rodada, reposiciona (Avoid)
//    em vez de atacar (AttackFoesPlan.cs 83-106).
// =========================================================================
limparCenario();
{
    const escolhas = [];
    window.AIChoiceEngine = {
        escolher(pattern) { escolhas.push(Number(pattern)); return { skillId: 10 }; },
        hasOffensivePotential() { return true; },
        choiceEhStatusSemDano() { return false; },
        podeAtingirAgora() { return true; }
    };
    const foe = criarAtor(6, 5, { hpAtual: 100, obterVidaMaxima() { return 100; } });
    const ator = criarAtor(5, 5, {
        hpAtual: 100, obterVidaMaxima() { return 100; }, equipadas: [10], taticaId: 'go_after_foes'
    });
    window.player = foe;
    const padroes = [];
    const ai = criarAI();
    ai.calcularProximoPasso = (a, alvo, pattern) => {
        padroes.push(Number(pattern));
        const dx = Math.sign(alvo.gridX - a.gridX);
        const dy = Math.sign(alvo.gridY - a.gridY);
        return { x: a.gridX + dx, y: a.gridY + dy, dx, dy };
    };

    // 3 slots e nenhum turno gasto -> extraTurns = 2.
    window.turnos = { getTotalTurnSlots() { return 3; } };
    const acaoExtra = window.AITactic.GO_AFTER_FOES.planos[0]
        .executar(ator, foe, ai, {});
    ok(escolhas.length === 0,
        'Turnos extras: com extraTurns > 1 a IA nao gasta o turno atacando');
    ok(acaoExtra && acaoExtra.tipo === 'MOVE' && padroes.includes(2),
        'Turnos extras: reposiciona com PositionChoice.Avoid (2)');

    // 1 slot -> sem turno extra, ataca normalmente.
    escolhas.length = 0;
    padroes.length = 0;
    window.turnos = { getTotalTurnSlots() { return 1; } };
    const acaoNormal = window.AITactic.GO_AFTER_FOES.planos[0]
        .executar(ator, foe, ai, {});
    ok(escolhas.length > 0 && acaoNormal && acaoNormal.tipo === 'ATTACK',
        'Turnos extras: sem turno sobrando a IA ataca normalmente');

    // DumbAttack zera extraTurns (AttackFoesPlan.cs 84-85).
    escolhas.length = 0;
    window.turnos = { getTotalTurnSlots() { return 3; } };
    const acaoDumb = window.AITactic.WANDER_DUMB.planos[0].executar(ator, foe, ai, {});
    ok(escolhas.length > 0 && acaoDumb && acaoDumb.tipo === 'ATTACK',
        'Turnos extras: DumbAttack ignora a regra de reposicionamento');

    window.AIChoiceEngine = undefined;
    delete window.turnos;
}

console.log(falhas === 0 ? '\nCenarios da IA OK (skill choice, fuga, lider, item, armadilha e turnos extras).'
    : '\n' + falhas + ' verificacao(oes) falharam.');
process.exit(falhas === 0 ? 0 : 1);
