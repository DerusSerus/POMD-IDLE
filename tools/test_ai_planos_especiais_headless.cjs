// Teste headless da fidelidade interna dos planos de IA (plano A4).
// Fontes canonicas:
// - third_party/PMDC/PMDC/Dungeon/AI/RetreaterPlan.cs
// - third_party/PMDC/PMDC/Dungeon/AI/ThiefPlan.cs
// - third_party/PMDC/PMDC/Dungeon/AI/AvoidPlan.cs
// - third_party/PMDC/PMDC/Dungeon/AI/PreparePlan.cs (PreparePlan/PreBuff/LeadSkill)
// - third_party/PMDC/PMDC/Dungeon/AI/CultDancePlan.cs
// - third_party/PMDC/PMDC/Dungeon/AI/StalkerPlan.cs
// Uso: node tools/test_ai_planos_especiais_headless.cjs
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

for (const rel of ['src/world/visao.js', 'src/entities/aiFlags.js', 'src/entities/pokemonai.js']) {
    (0, eval)(fs.readFileSync(path.join(ROOT, rel), 'utf8') + '\n//# sourceURL=' + rel);
}

const V = window.visao;
const SIGHT = V.SIGHT;
const MathRandomOriginal = Math.random;
const setRandomZero = () => { Math.random = () => 0; };
const restaurarRandom = () => { Math.random = MathRandomOriginal; };

function criarMapa(opcoes = {}) {
    const colunas = opcoes.colunas || 16;
    const linhas = opcoes.linhas || 16;
    const paredes = new Set((opcoes.paredes || []).map(p => p[0] + ',' + p[1]));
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
        obterArmadilha() { return null; },
        obterTipoTerreno() { return 'floor'; }
    };
}

function criarAtor(x, y, extra) {
    return Object.assign({
        gridX: x, gridY: y, hpAtual: 10, obterVidaMaxima() { return 10; },
        equipadas: [], equipadoItem: null, volateis: {}, estaMorrendo: false
    }, extra || {});
}
const criarFoe = (x, y, extra) => criarAtor(x, y, Object.assign({ ehInimigo: true }, extra || {}));

function criarAI(bloqueados = []) {
    const chamadas = [];
    const bloqueio = new Set(bloqueados.map(p => p[0] + ',' + p[1]));
    return {
        chamadas,
        distanciaChebyshev(x1, y1, x2, y2) { return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2)); },
        podePisarTileIA(x, y, ator, plano, opts) {
            chamadas.push({ x, y, opts: opts || null });
            return !bloqueio.has(x + ',' + y);
        },
        calcularProximoPasso() { return null; }
    };
}

function criarAIChoiceEngine(opcoes = {}) {
    const padroes = [];
    const fichas = opcoes.fichas || {};
    return {
        padroes,
        CATEGORIA_STATUS: 3,
        escolher(pattern) {
            padroes.push(Number(pattern));
            const escolha = typeof opcoes.escolher === 'function' ? opcoes.escolher(pattern) : null;
            return escolha || null;
        },
        _ficha(id) { return fichas[Number(id)] || null; },
        _bloqueadoPorVolatil() { return false; },
        podeAtingirAgora() { return true; },
        _catCode(ficha) { return ficha && Number(ficha.category) || 0; }
    };
}

function visaoPadrao() {
    V.definirVisao({ charSight: SIGHT.CLEAR, charSightRadius: -1, tileSight: SIGHT.CLEAR, tileSightRadius: -1 });
}

// As classes internas ainda nao estao no window; usa a instancia canonica da
// tatica como fallback para o teste RED (a implementacao as exporta).
function obterPlano(nomeClasse, taticaId, indice, config) {
    if (typeof window[nomeClasse] === 'function') return new window[nomeClasse](config);
    return window.AITactic[taticaId].planos[indice];
}

// --- 1. RetreaterPlan -----------------------------------------------------
visaoPadrao();
window.dungeon = criarMapa();
window.listaAliados = [];
{
    const plano = new window.RetreaterPlan({ factor: 3 });
    const foe = criarFoe(6, 5);
    window.player = criarAtor(0, 0);
    window.listaInimigos = [foe];
    const ator = criarAtor(5, 5, { hpAtual: 50, obterVidaMaxima() { return 100; } });
    ok(plano.executar(ator, foe, criarAI()) === null,
        'Retreater nao recua com HP * Factor >= MaxHP');

    ator.hpAtual = 10;
    const semAlvo = plano.executar(ator, null, criarAI());
    ok(semAlvo && semAlvo.tipo === 'MOVE',
        'Retreater foge quando ha inimigo visto mesmo sem alvo escolhido');

    ator.equipadas = [100];
    window.skillSchema = { skillUsavelPorAtacante() { return { ok: true }; } };
    const teleporte = plano.executar(ator, foe, criarAI());
    ok(teleporte && teleporte.tipo === 'ATTACK' && Number(teleporte.skillId) === 100,
        'Retreater usa teleport (id 100) antes de fugir a pe');
    window.skillSchema = undefined;

    // Parede entre (5,5) e (7,5): o unico inimigo deixa de ser visto.
    V.definirVisao({ charSight: SIGHT.DARK, charSightRadius: -1, tileSight: SIGHT.CLEAR, tileSightRadius: -1 });
    window.dungeon = criarMapa({ paredes: [[6, 5]] });
    const escondido = criarFoe(7, 5);
    window.player = escondido;
    window.listaInimigos = [];
    const semVisao = criarAtor(5, 5, { hpAtual: 10, obterVidaMaxima() { return 100; } });
    ok(plano.executar(semVisao, escondido, criarAI()) === null,
        'Retreater nao recua sem inimigo visto (GetSeenCharacters vazio)');
}

// --- 2. ThiefPlan: origItem + fuga pelo AvoidPlan -------------------------
visaoPadrao();
window.dungeon = criarMapa();
window.listaAliados = [];
window.listaInimigos = [];
{
    const plano = new window.ThiefPlan();
    const lider = criarAtor(8, 5);
    window.player = lider;
    const ladrao = criarFoe(5, 5, { equipadoItem: 'item_original' });

    // Inicializacao canonica (ThiefPlan.Initialize) captura o item original.
    if (typeof plano.initialize === 'function') plano.initialize(ladrao);
    ladrao.equipadoItem = 'item_roubado';
    const fuga = plano.executar(ladrao, lider, criarAI());
    ok(fuga && fuga.tipo === 'MOVE' && fuga.x < 5,
        'Thief foge com item diferente do original capturado no Initialize');

    const outro = criarFoe(5, 5, { equipadoItem: 'item_original' });
    if (typeof plano.initialize === 'function') plano.initialize(outro);
    ok(plano.executar(outro, lider, criarAI()) === null,
        'Thief nao foge enquanto segura o item original');

    const semItem = criarFoe(5, 5, { equipadoItem: '' });
    if (typeof plano.initialize === 'function') plano.initialize(semItem);
    ok(plano.executar(semItem, lider, criarAI()) === null,
        'Thief sem item equipado nao foge (o canônico so foge com item roubado)');
}

// --- 3. PreBuffPlan: FirstMoveStatus + StatusAttack -----------------------
visaoPadrao();
window.dungeon = criarMapa();
window.listaInimigos = [];
{
    const fichaStatus = { id: 45, category: 3, targetAlignments: 5, charges: 10, range: 1 };
    const fichas = { 45: fichaStatus };
    const alvo = criarFoe(6, 5);
    window.skillSchema = { skillUsavelPorAtacante() { return { ok: true }; } };
    const plano = obterPlano('PreBuffPlan', 'WANDER_SMART', 0, { firstMoveStatus: 'last_used_move_slot' });

    const jaUsou = criarAtor(5, 5, { equipadas: [45], _ultimoSlotUsado: 0 });
    window.AIChoiceEngine = criarAIChoiceEngine({ fichas });
    ok(plano.executar(jaUsou, alvo, criarAI()) === null,
        'PreBuff nao age depois que o status FirstMoveStatus foi aplicado');

    const comStatus = criarAtor(5, 5, { equipadas: [45], volateis: { last_used_move_slot: {} } });
    ok(plano.executar(comStatus, alvo, criarAI()) === null,
        'PreBuff consulta o status FirstMoveStatus em volateis');

    const novo = criarAtor(5, 5, { equipadas: [45] });
    const engine = criarAIChoiceEngine({
        fichas,
        escolher(pattern) {
            return Number(pattern) === 3 ? { skillId: 45, valor: 1 } : null;
        }
    });
    window.AIChoiceEngine = engine;
    const acao = plano.executar(novo, alvo, criarAI());
    ok(acao && acao.tipo === 'ATTACK' && Number(acao.skillId) === 45,
        'PreBuff usa a skill de status quando ainda nao agiu');
    ok(engine.padroes[0] === 3,
        'PreBuff tenta AttackChoice.StatusAttack (3)');

    const semAlvo = plano.executar(criarAtor(5, 5, { equipadas: [45] }), null, criarAI());
    ok(semAlvo === null,
        'PreBuff sem alvo visivel nao se auto-buffa');
    window.AIChoiceEngine = undefined;
    window.skillSchema = undefined;
}

// --- 4. LeadSkillPlan: slot 0 + CantInteract ------------------------------
visaoPadrao();
window.dungeon = criarMapa();
window.listaInimigos = [];
{
    const fichas = {
        33: { id: 33, category: 1, targetAlignments: 4, charges: 10, range: 1 },
        45: { id: 45, category: 3, targetAlignments: 5, charges: 10, range: 1 }
    };
    const alvo = criarFoe(6, 5);
    window.AIChoiceEngine = criarAIChoiceEngine({ fichas });
    const plano = obterPlano('LeadSkillPlan', 'LEAD_BOSS', 0, { firstMoveStatus: 'last_used_move_slot' });
    window.skillSchema = {
        skillUsavelPorAtacante(ator, id) { return { ok: Number(id) === 33 || Number(id) === 45 }; }
    };

    const novo = criarAtor(5, 5, { equipadas: [33, 45] });
    const acao = plano.executar(novo, alvo, criarAI());
    ok(acao && acao.tipo === 'ATTACK' && Number(acao.skillId) === 33,
        'LeadSkill usa o slot 0, sem exigir que seja status');

    const jaUsou = criarAtor(5, 5, { equipadas: [33, 45], _ultimoSlotUsado: 0 });
    ok(plano.executar(jaUsou, alvo, criarAI()) === null,
        'LeadSkill para depois do status FirstMoveStatus');

    const soAtaque = criarAtor(5, 5, { equipadas: [33, 45], volateis: { thrash: {} } });
    ok(plano.executar(soAtaque, alvo, criarAI()) === null,
        'LeadSkill respeita CantInteract (AttackOnlyEvent)');

    window.skillSchema = {
        skillUsavelPorAtacante(ator, id) { return { ok: Number(id) === 45 }; }
    };
    const slot0Inutil = criarAtor(5, 5, { equipadas: [33, 45] });
    ok(plano.executar(slot0Inutil, alvo, criarAI()) === null,
        'LeadSkill nao troca de slot quando o slot 0 esta inutilizavel');
    window.AIChoiceEngine = undefined;
    window.skillSchema = undefined;
}

// --- 5. CultDancePlan: visao do item + goBeserk ---------------------------
{
    const plano = obterPlano('CultDancePlan', 'MOON_DANCE', 0, { itemIndex: 'evo_moon_stone', statusIndex: 'last_targeted_by' });
    window.dungeon = criarMapa();
    window.player = criarAtor(0, 0);
    window.listaAliados = [];
    const cultista = criarFoe(10, 10);
    window.listaInimigos = [cultista];
    window.itensNoChao = [{ id: 'evo_moon_stone', x: 1, y: 1 }];
    V.definirVisao({ charSight: SIGHT.CLEAR, charSightRadius: -1, tileSight: SIGHT.DARK, tileSightRadius: 2 });
    ok(plano.executar(cultista, null, criarAI()) === null,
        'CultDance nao danca item fora do alcance de visao de tile');

    V.definirVisao({ charSight: SIGHT.CLEAR, charSightRadius: -1, tileSight: SIGHT.CLEAR, tileSightRadius: -1 });
    window.itensNoChao = [{ id: 'evo_moon_stone', x: 5, y: 3 }];
    const perto = criarFoe(5, 5);
    window.listaInimigos = [perto];
    setRandomZero();
    const danca = plano.executar(perto, null, criarAI());
    restaurarRandom();
    ok(danca && danca.tipo === 'MOVE' && danca.x === 5 && danca.y === 4,
        'CultDance anda na direcao aproximada do item sem pisar nele');

    const aliado = criarFoe(5, 7, { volateis: { last_targeted_by: {} } });
    window.listaInimigos = [perto, aliado];
    ok(plano.executar(perto, null, criarAI()) === null,
        'CultDance para quando um aliado do proprio time recebeu last_targeted_by');
}

// --- 6. AvoidPlan: filtro de rank e respectPeers --------------------------
visaoPadrao();
window.listaInimigos = [];
{
    const lider = criarAtor(5, 0);
    const ator = criarAtor(5, 5);
    const inferior = criarAtor(10, 5);
    window.player = lider;
    window.dungeon = criarMapa({ personagens: [lider, ator, inferior] });
    const plano = new window.AvoidAlliesPlan();
    setRandomZero();
    window.listaAliados = [ator, inferior];
    const comInferior = plano.executar(ator, null, criarAI());
    window.listaAliados = [ator];
    const semInferior = plano.executar(ator, null, criarAI());
    restaurarRandom();
    ok(comInferior && semInferior && comInferior.x === semInferior.x && comInferior.y === semInferior.y,
        'AvoidAllies filtra ranks inferiores: so ranks superiores influenciam a fuga');
}
{
    const lider = criarAtor(9, 5);
    const ator = criarAtor(5, 5);
    const foe = criarFoe(2, 5);
    window.player = lider;
    window.listaAliados = [];
    window.listaInimigos = [foe];
    window.dungeon = criarMapa({ personagens: [lider, ator, foe] });
    const plano = new window.AvoidFoesPlan();
    const ai = criarAI();
    plano.executar(ator, null, ai, { lider, preThink: true });
    const optsPre = ai.chamadas.map(c => c.opts).filter(Boolean);
    ok(optsPre.length > 0 && optsPre.every(o => o.respectPeers === false),
        'AvoidPlan usa respectPeers=false no preThink');

    ai.chamadas.length = 0;
    plano.executar(ator, null, ai, { lider, preThink: false });
    const optsReal = ai.chamadas.map(c => c.opts).filter(Boolean);
    ok(optsReal.length > 0 && optsReal.every(o => o.respectPeers === true),
        'AvoidPlan respeita pares na acao real');
}

// --- 7. PreparePlan: fallback StandardAttack ------------------------------
{
    visaoPadrao();
    window.dungeon = criarMapa();
    window.listaInimigos = [];
    const ator = criarAtor(5, 5, { equipadas: [33] });
    const alvo = criarFoe(6, 5);
    const engine = criarAIChoiceEngine({
        escolher(pattern) { return Number(pattern) === 0 ? { skillId: 33, valor: 1 } : null; }
    });
    window.AIChoiceEngine = engine;
    const plano = new window.PreparePlan({ attackPattern: 2 });
    const acao = plano.executar(ator, alvo, criarAI());
    ok(acao && acao.tipo === 'ATTACK' && Number(acao.skillId) === 33,
        'PreparePlan cai para StandardAttack (0) quando o padrao nao tem escolha');
    ok(engine.padroes.includes(0),
        'PreparePlan consulta o AttackChoice.StandardAttack no fallback');

    const visaoBkp = window.visao;
    window.visao = { podeVer() { return false; }, reiniciar() {}, definirVisao() {} };
    ok(plano.executar(ator, alvo, criarAI()) === null,
        'PreparePlan sem alvo visivel retorna null (nao trava a tatica)');
    window.visao = visaoBkp;
    window.AIChoiceEngine = undefined;
}

// --- 8. StalkerPlan: respectPeers no tryDir -------------------------------
{
    visaoPadrao();
    window.dungeon = criarMapa();
    window.listaAliados = [];
    const perseguidor = criarFoe(5, 5, { foiAlvejado: true });
    window.listaInimigos = [perseguidor];
    window.player = criarAtor(8, 5);
    const plano = obterPlano('StalkerPlan', 'STALKER', 1, { statusIndex: 'last_targeted_by', darkRange: 10 });
    const ai = criarAI();
    plano.executar(perseguidor, null, ai, { preThink: true });
    const optsPre = ai.chamadas.map(c => c.opts).filter(Boolean);
    ok(optsPre.length > 0 && optsPre.every(o => o.respectPeers === false),
        'Stalker nao respeita pares no preThink');

    ai.chamadas.length = 0;
    plano.executar(perseguidor, null, ai, { preThink: false });
    const optsReal = ai.chamadas.map(c => c.opts).filter(Boolean);
    ok(optsReal.length > 0 && optsReal.every(o => o.respectPeers === true),
        'Stalker respeita pares na acao real');
}

console.log(falhas === 0
    ? 'Planos especiais da IA OK.'
    : falhas + ' falha(s) nos planos especiais da IA.');
process.exitCode = falhas ? 1 : 0;
