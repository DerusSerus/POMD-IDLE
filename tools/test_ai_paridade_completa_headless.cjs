// Teste headless de regressao e paridade canonica completa da IA (PMDC/PMDO).
// Cobre: bug TeamPartner para aliados, retirada do melee forcado em turnos.js,
// marcacao de last_targeted_by em Player/Personagem, preThink sem alvo,
// PositionChoice.Approach (0), extraTurns, AbandonRangeOnHit, OrbitLeaderPlan,
// WaitWithLeaderPlan, ScriptPlan, StayInRangePlan, SpamAttackPlan,
// LeadSkillPlan estrito, RestrictedMobilityTypes no ExplorePlan/BFS,
// PlayerSense, BlockedByHazard, isIllusionStealth, canPassChar, KnowsMatchups
// e DistanceOnlyEvent.
// Uso: node tools/test_ai_paridade_completa_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
const ok = (cond, msg) => {
    if (cond) console.log('OK: ' + msg);
    else { console.error('FALHOU: ' + msg); falhas++; }
};

global.window = globalThis;
global.requestAnimationFrame = () => {};
global.setTimeout = () => 0;
global.setInterval = () => 0;
window.hud = { enviarMensagemLog() {}, atualizarHPDisplay() {} };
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

function carregar(rel) {
    (0, eval)(fs.readFileSync(path.join(ROOT, rel), 'utf8') + '\n//# sourceURL=' + rel);
}

for (const rel of [
    'src/world/visao.js',
    'src/combat/abilities.js',
    'src/entities/aiFlags.js',
    'src/entities/aiChoices.js',
    'src/entities/pokemonai.js',
    'src/entities/entidades.js',
    'src/entities/player.js',
    'src/turns/turnos.js'
]) {
    carregar(rel);
}
const TurnManagerClass = window.turnos.constructor;

const V = window.visao;
const SIGHT = V.SIGHT;
const MathRandomOriginal = Math.random;
const comRandom = (v, fn) => {
    Math.random = () => v;
    try { return fn(); } finally { Math.random = MathRandomOriginal; }
};

function criarMapa(opcoes = {}) {
    const colunas = opcoes.colunas || 16;
    const linhas = opcoes.linhas || 16;
    const paredes = new Set((opcoes.paredes || []).map(p => p[0] + ',' + p[1]));
    const terrenos = opcoes.terrenos || {};
    const mobs = opcoes.mobilidade || {};
    const armadilhas = new Map((opcoes.armadilhas || []).map(a => [a.x + ',' + a.y, a]));
    const personagens = opcoes.personagens || [];
    const atorEm = (x, y, ignorar) => personagens.find(p => p !== ignorar && !p.estaMorrendo && p.gridX === x && p.gridY === y) || null;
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
        obterTipoTerreno(x, y) { return terrenos[x + ',' + y] || 'floor'; },
        obterMobilityTile(x, y) { return mobs[x + ',' + y] || 0; }
    };
}

function criarAtor(x, y, extra) {
    return Object.assign({
        nome: 'Mon',
        gridX: x, gridY: y,
        hpAtual: 100, vidaMaxima: 100, obterVidaMaxima() { return 100; },
        equipadas: [], equipadoItem: null, volateis: {}, estaMorrendo: false,
        linha: 0, tipo: 'normal', tipos: ['normal'],
        atualizarDirecaoOlhar() {}, definirDestinoGrid(nx, ny) { this.destinoGrid = { x: nx, y: ny }; }
    }, extra || {});
}

function resetarAmbiente() {
    V.definirVisao({ charSight: SIGHT.CLEAR, charSightRadius: -1, tileSight: SIGHT.CLEAR, tileSightRadius: -1 });
    window.listaAliados = [];
    window.listaInimigos = [];
    window.itensNoChao = [];
    window.heroiHP = 100;
    window.player = null;
    window.escadaGrid = null;
    window.shopSystem = null;
    window.mapStatus = null;
    window.turnos = null;
    window.aiInimigo = null;
    window.statusEngine = null;
    window.skillDataBank = null;
    window.SKILLS_BATTLE_DATA = null;
    window.SKILLS_EFFECTS = null;
    window.dungeon = criarMapa();
    delete window.PMDO_AI_SCRIPTS;
}

// =========================================================================
// 1. Bug critico TeamPartner: aliado (go_after_foes / split_up) mira inimigos
// =========================================================================
resetarAmbiente();
{
    const lider = criarAtor(1, 1, { nome: 'Heroi' });
    const aliadoGo = criarAtor(4, 4, { nome: 'AliadoGo', taticaId: 'go_after_foes', tatica: window.AITactic.GO_AFTER_FOES });
    const aliadoSplit = criarAtor(4, 5, { nome: 'AliadoSplit', taticaId: 'split_up', tatica: window.AITactic.SPLIT_UP });
    const inimigoA = criarAtor(5, 4, { nome: 'InimigoA', taticaId: 'wander_normal', tatica: window.AITactic.WANDER_NORMAL });
    const inimigoB = criarAtor(6, 4, { nome: 'InimigoB', taticaId: 'wander_normal', tatica: window.AITactic.WANDER_NORMAL });
    window.player = lider;
    window.listaAliados = [aliadoGo, aliadoSplit];
    window.listaInimigos = [inimigoA, inimigoB];
    window.dungeon = criarMapa({ personagens: [lider, aliadoGo, aliadoSplit, inimigoA, inimigoB] });
    const ai = new window.PokemonAI(lider);

    const alvosAliadoGo = ai.obterAlvosAceitaveis(aliadoGo);
    const alvosAliadoSplit = ai.obterAlvosAceitaveis(aliadoSplit);
    ok(alvosAliadoGo.includes(inimigoA) && alvosAliadoGo.includes(inimigoB) && !alvosAliadoGo.includes(aliadoSplit),
        'TeamPartner em aliado (go_after_foes) mantem inimigos e nao ataca companheiros');
    ok(alvosAliadoSplit.includes(inimigoA),
        'TeamPartner em aliado (split_up) enxerga inimigos como alvos');

    const alvosInimigoA = ai.obterAlvosAceitaveis(inimigoA);
    ok(!alvosInimigoA.includes(inimigoB) && alvosInimigoA.includes(aliadoGo),
        'TeamPartner em inimigo continua ignorando outro inimigo sem Cannibal');
}

// =========================================================================
// 2. turnos.js nao forca melee quando IA retorna WAIT + last_targeted_by tick
// =========================================================================
resetarAmbiente();
{
    const lider = criarAtor(5, 5, { nome: 'Heroi', receberDano() {} });
    const waitOnly = criarAtor(6, 5, {
        nome: 'WaitOnlyMon', taticaId: 'wait_only', tatica: window.AITactic.WAIT_ONLY, ehInimigo: true
    });
    const meleePadrao = criarAtor(5, 6, {
        nome: 'MeleeMon', taticaId: 'wander_normal', tatica: window.AITactic.WANDER_NORMAL, ehInimigo: true
    });
    window.player = lider;
    window.listaInimigos = [waitOnly, meleePadrao];
    window.dungeon = criarMapa({ personagens: [lider, waitOnly, meleePadrao] });

    const ataquesMelee = [];
    const tm = new TurnManagerClass();
    tm._performNpcMeleeAttack = (ator, alvo) => { ataquesMelee.push({ ator, alvo }); return true; };

    window.aiInimigo = new window.PokemonAI(lider);
    tm._startNpcAction(waitOnly);
    ok(ataquesMelee.length === 0,
        'turnos.js: inimigo wait_only adjacente que retornou WAIT nao ataca a forca');

    // Simula NPC que decidiu atacar basico (ATTACK com skillId null)
    meleePadrao.equipadas = [];
    tm._startNpcAction(meleePadrao);
    ok(ataquesMelee.length === 1 && ataquesMelee[0].ator === meleePadrao,
        'turnos.js: inimigo que decidiu ATTACK basico executa _performNpcMeleeAttack normalmente');

    // Tick fim da rodada incrementa last_targeted_by.contador
    waitOnly.volateis = { last_targeted_by: { contador: 0 } };
    window.statusEngine = { tickFimDaRodada() {} };
    tm._finalizarRodadaInterna();
    ok(waitOnly.volateis.last_targeted_by && waitOnly.volateis.last_targeted_by.contador === 1,
        '_finalizarRodadaInterna incrementa last_targeted_by.contador');
}

// =========================================================================
// 3. Player.receberDano e Personagem.receberDano registram last_targeted_by
// =========================================================================
resetarAmbiente();
{
    const atacante = criarAtor(6, 5, { nome: 'Atacante' });
    const p = new window.Player(5, 5, 'pikachu', {});
    p.receberDano(10, 'normal', atacante);
    ok(p.foiAlvejado === true && p._foiFeridoNesteTurno === true
        && p.volateis && p.volateis.last_targeted_by && p.volateis.last_targeted_by.contador === 0,
        'Player.receberDano marca foiAlvejado, _foiFeridoNesteTurno e last_targeted_by');

    const mob = new window.Personagem(6, 5, 'rattata', () => ({}));
    mob.hpAtual = 80; mob.vidaMaxima = 80;
    mob.receberDano(5, 'normal', atacante);
    ok(mob.foiAlvejado === true && mob._foiFeridoNesteTurno === true
        && mob.volateis && mob.volateis.last_targeted_by && mob.volateis.last_targeted_by.contador === 0,
        'Personagem.receberDano marca foiAlvejado, _foiFeridoNesteTurno e last_targeted_by');
}

// =========================================================================
// 4. AttackFoesPlan: preThink sem alvo, Approach (0), extraTurns, AbandonRangeOnHit
// =========================================================================
resetarAmbiente();
{
    const fichas = {
        20: { id: 20, nome: 'Tackle', basePower: 40, range: 1, hitRate: 100, category: { code: 1 }, targetAlignments: 4, element: 'normal' },
        21: { id: 21, nome: 'Ember', basePower: 40, range: 3, hitRate: 100, category: { code: 2 }, targetAlignments: 4, element: 'fire' }
    };
    window.skillDataBank = { obterFichaTecnica(id) { return fichas[Number(id)] || null; } };

    const foe = criarAtor(8, 5, { nome: 'Heroi' });
    const mob = criarAtor(5, 5, { nome: 'Mob', equipadas: [20, 21], taticaId: 'wander_dumb' });
    window.player = foe;
    window.listaInimigos = [mob];
    window.dungeon = criarMapa({ personagens: [foe, mob] });
    const ai = new window.PokemonAI(foe);

    const padrõesVistos = [];
    const origPasso = ai.calcularProximoPasso.bind(ai);
    ai.calcularProximoPasso = (a, alvo, pattern, plan, opts) => {
        padrõesVistos.push({ pattern, respectPeers: opts && opts.respectPeers });
        return origPasso(a, alvo, pattern, plan, opts);
    };

    // WANDER_DUMB tem attackRange: 4, positionPattern: 0 (Approach); alvo = null com preThink = true
    mob.equipadas = []; // forca caminhar ate o foe
    const planDumb = new window.AttackFoesPlan({
        attackPattern: 1, positionPattern: 0, attackRange: 4, statusRange: 4, selfStatusRange: 3, abandonRangeOnHit: true
    });
    const acaoPreThink = planDumb.executar(mob, null, ai, { preThink: true });
    ok(acaoPreThink && acaoPreThink.tipo === 'MOVE'
        && padrõesVistos.some(p => p.pattern === 0 && p.respectPeers === false),
        'AttackFoesPlan em preThink resolve alvo quando null, preserva positionPattern=0 e usa respectPeers=false');

    // AbandonRangeOnHit: attackRange=1, alvo a dist=3, skill range=3 (id 21)
    mob.equipadas = [21];
    mob.foiAlvejado = false;
    const planRange1 = new window.AttackFoesPlan({ attackPattern: 4, positionPattern: 1, attackRange: 1, abandonRangeOnHit: true });
    const antesHit = comRandom(0.1, () => planRange1.executar(mob, foe, ai, {}));
    ok(antesHit && antesHit.tipo === 'MOVE',
        'AttackFoesPlan com attackRange=1 e alvo fora do alcance (dist 3) nao ataca antes de ser alvejado');

    mob.foiAlvejado = true;
    const depoisHit = comRandom(0.1, () => planRange1.executar(mob, foe, ai, {}));
    ok(depoisHit && depoisHit.tipo === 'ATTACK' && Number(depoisHit.skillId) === 21,
        'AbandonRangeOnHit: apos ser alvejado, AttackFoesPlan abandona attackRange e dispara Ember de dist 3');

    // extraTurns: 2 slots -> extraTurns=1 -> ataca; 3 slots -> extraTurns=2 -> reposiciona
    mob.gridX = 7; mob.gridY = 5; // dist 1
    window.turnos = { getTotalTurnSlots() { return 2; } };
    const slot2 = comRandom(0.1, () => planRange1.executar(mob, foe, ai, {}));
    ok(slot2 && slot2.tipo === 'ATTACK',
        'AttackFoesPlan com 2 slots (extraTurns=1) ataca normalmente');
    window.turnos = { getTotalTurnSlots() { return 3; } };
    const slot3 = comRandom(0.1, () => planRange1.executar(mob, foe, ai, {}));
    ok(slot3 && slot3.tipo === 'MOVE',
        'AttackFoesPlan com 3 slots (extraTurns=2) reposiciona em vez de atacar');
}

// =========================================================================
// 5. Novos planos e correcoes: OrbitLeader, WaitWithLeader, Script, StayInRange, SpamAttack, LeadSkill, Explore
// =========================================================================
resetarAmbiente();
{
    const lider = criarAtor(5, 5, { nome: 'Lider' });
    const aliado = criarAtor(10, 5, { nome: 'Aliado' });
    window.player = lider;
    window.listaAliados = [aliado];
    window.dungeon = criarMapa({ personagens: [lider, aliado] });
    const ai = new window.PokemonAI(lider);

    const orbit = new window.OrbitLeaderPlan();
    const acaoOrbitFora = orbit.executar(aliado, null, ai, { lider });
    ok(acaoOrbitFora === null,
        'OrbitLeaderPlan retorna null quando dist > 3 (delega para FollowLeaderPlan)');
    aliado.gridX = 6; // dist 1 <= 3
    const acaoOrbitDentro = comRandom(0.5, () => orbit.executar(aliado, null, ai, { lider }));
    ok(acaoOrbitDentro && (acaoOrbitDentro.tipo === 'MOVE' || acaoOrbitDentro.tipo === 'WAIT'),
        'OrbitLeaderPlan orbita dentro do raio 3 quando dist <= 3');

    aliado.gridX = 6;
    const waitLeader = new window.WaitWithLeaderPlan();
    const acaoWait = waitLeader.executar(aliado, null, ai, {});
    ok(acaoWait && acaoWait.tipo === 'WAIT',
        'WaitWithLeaderPlan espera quando rank superior esta visivel');
    aliado.gridX = 15;
    ok(waitLeader.executar(aliado, null, ai, {}) === null,
        'WaitWithLeaderPlan retorna null quando rank superior esta fora de visao');

    // ScriptPlan
    window.PMDO_AI_SCRIPTS = {
        Init: { init_teste(ator, tbl, args) { tbl.passos = args.inicio; } },
        Switch: { switch_teste(prev, tbl, args) { tbl.trocou = args.flag; } },
        Think: {
            think_teste(ator, preThink, rng, tbl, args) {
                return tbl.trocou && tbl.passos === 7 ? { tipo: 'WAIT', origem: args.tag } : null;
            }
        }
    };
    const sp = new window.ScriptPlan({
        initializeScript: 'init_teste', initializeArgTable: { inicio: 7 },
        switchedInScript: 'switch_teste', switchedInArgTable: { flag: true },
        thinkScript: 'think_teste', thinkArgTable: { tag: 'lua' }
    });
    const spClone = sp.createNew();
    const taticaScript = new window.AITactic('custom_script', 'Custom', [spClone], 0);
    const monScript = criarAtor(5, 5, { nome: 'ScriptMon', tatica: taticaScript });
    const resScript = taticaScript.processarTurno(monScript, null, ai, {});
    ok(resScript && resScript.tipo === 'WAIT' && resScript.origem === 'lua',
        'ScriptPlan executa Init, SwitchedIn e Think compartilhando luaTable');

    // StayInRangePlan
    const stay = new window.StayInRangePlan({ maxRange: 4 });
    const monStay = criarAtor(5, 5, { nome: 'PatrolMon' });
    stay.initialize(monStay);
    const dentro = comRandom(0, () => stay.executar(monStay, null, ai, {}));
    ok(dentro !== null, 'StayInRangePlan age dentro de MAX_RANGE');
    monStay.gridX = 11; // dist 6 > 4
    const fora = stay.executar(monStay, null, ai, {});
    ok(fora === null, 'StayInRangePlan retorna null quando fora de MAX_RANGE (4)');

    // SpamAttackPlan sem alvo
    const spam = new window.SpamAttackPlan();
    const monSpam = criarAtor(5, 5, { equipadas: [30], skillCharges: { 30: 5 } });
    const acaoSpam = spam.executar(monSpam, null, ai);
    ok(acaoSpam && acaoSpam.tipo === 'ATTACK' && acaoSpam.skillId === 30,
        'SpamAttackPlan dispara primeira skill usavel mesmo sem alvo');

    // LeadSkillPlan slot 0 nulo nao pula para slot 1
    const lead = new window.LeadSkillPlan({ firstMoveStatus: 'last_used_move_slot' });
    const monLead = criarAtor(5, 5, { equipadas: [null, 30] });
    ok(lead.executar(monLead, lider, ai) === null,
        'LeadSkillPlan exige estritamente o slot 0 e nao pula para slot 1');

    // ExplorePlan com RestrictedMobilityTypes: 14 nao pisa agua (2), lava (4) nem abismo (8)
    const mapaMob = criarMapa({
        mobilidade: {
            '6,5': 2, '4,5': 4, '5,4': 8, '5,6': 0,
            '6,6': 2, '4,6': 2, '6,4': 2, '4,4': 2
        }
    });
    window.dungeon = mapaMob;
    const monSuper = criarAtor(5, 5, { nome: 'Escapista', taticaId: 'super_flee_stairs', tatica: window.AITactic.SUPER_FLEE_STAIRS });
    const exploreSuper = window.AITactic.SUPER_FLEE_STAIRS.planos[1];
    const passoMob = comRandom(0.9, () => exploreSuper.executar(monSuper, null, ai, {}));
    ok(passoMob && passoMob.tipo === 'MOVE' && passoMob.x === 5 && passoMob.y === 6,
        'ExplorePlan (super_flee_stairs) repassa RestrictedMobilityTypes: 14 e evita agua/lava/abismo');
}

// =========================================================================
// 6. PlayerSense, BlockedByHazard, isIllusionStealth, canPassChar, KnowsMatchups, DistanceOnly
// =========================================================================
resetarAmbiente();
{
    const ator = criarAtor(5, 5, {
        nome: 'Ally', especieId: 'pikachu', taticaId: 'stick_together', tatica: window.AITactic.STICK_TOGETHER
    });
    const lider = criarAtor(1, 1, { nome: 'Heroi' });
    window.player = lider;
    window.listaAliados = [ator];

    const sleepMult = criarAtor(6, 5, { nome: 'Sleep2', statusAtual: 'sleep', volateis: { sleep: { contador: 2 } } });
    const sleepOne = criarAtor(6, 6, { nome: 'Sleep1', statusAtual: 'sleep', volateis: { sleep: { contador: 1 } } });
    const tit = criarAtor(5, 6, { nome: 'Tit', taticaId: 'tit_for_tat' });
    const moon = criarAtor(7, 5, { nome: 'Moon', taticaId: 'moon_dance' });
    const waitAtk = criarAtor(7, 6, { nome: 'WaitAtk', taticaId: 'wait_attack' });
    const ilusao = criarAtor(5, 7, { nome: 'Zorua', statusAtual: 'illusion', especieIlusao: 'pikachu' });

    window.listaInimigos = [sleepMult, sleepOne, tit, moon, waitAtk, ilusao];
    window.dungeon = criarMapa({ personagens: [lider, ator, sleepMult, sleepOne, tit, moon, waitAtk, ilusao] });
    const ai = new window.PokemonAI(lider);

    const alvos = ai.obterAlvosAceitaveis(ator);
    ok(!alvos.includes(sleepMult) && alvos.includes(sleepOne),
        'PlayerSense ignora sleep/freeze com contador > 1, mas permite contador === 1');
    ok(!alvos.includes(tit) && !alvos.includes(moon) && !alvos.includes(waitAtk),
        'PlayerSense ignora tit_for_tat, moon_dance e wait_attack sem last_targeted_by');
    // Ator tem TeamPartner (stick_together=413); inimigo normal sem TeamPartner (wander_normal=100) sofre IllusionStealth!
    const foeNormal = criarAtor(4, 7, { nome: 'EnemyPikachu', especieId: 'pikachu', taticaId: 'wander_normal', tatica: window.AITactic.WANDER_NORMAL });
    const heroiIlusao = criarAtor(5, 7, { nome: 'HeroiZorua', statusAtual: 'illusion', especieIlusao: 'pikachu' });
    window.player = heroiIlusao;
    window.listaAliados = [];
    window.listaInimigos = [foeNormal];
    const alvosIlusao = ai.obterAlvosAceitaveis(foeNormal);
    ok(!alvosIlusao.includes(heroiIlusao),
        'isIllusionStealth faz inimigo sem TeamPartner ignorar alvo disfarçado na mesma especie');

    // BlockedByHazard: aliado com PlayerSense (stick_together=413 inclui 256) evita tile adjacente a inimigo wait_attack sem last_targeted_by
    const sensor = criarAtor(4, 4, { nome: 'Sensor', taticaId: 'stick_together', tatica: window.AITactic.STICK_TOGETHER });
    const emboscada = criarAtor(6, 5, { nome: 'Silcoon', taticaId: 'wait_attack' });
    window.player = lider;
    window.listaAliados = [sensor];
    window.listaInimigos = [emboscada];
    window.dungeon = criarMapa({ personagens: [lider, sensor, emboscada] });
    ok(ai.podePisarTileIA(5, 5, sensor, sensor.tatica.planos[3]) === false,
        'BlockedByHazard impede entrada em tile adjacente a oponente wait_attack sem last_targeted_by');

    // canPassChar: lider passa aliado, aliado 0 bloqueia aliado 1, yieldToTeam bloqueia equipe
    const ally0 = criarAtor(2, 2, { nome: 'A0' });
    const ally1 = criarAtor(2, 3, { nome: 'A1' });
    window.listaAliados = [ally0, ally1];
    ok(ai.canPassChar(lider, ally0, false) === true && ai.canPassChar(ally0, lider, false) === false,
        'canPassChar: lider passa por aliado e aliado nao passa por lider');
    ok(ai.canPassChar(ally1, ally0, false) === false && ai.canPassChar(ally0, ally1, false) === true,
        'canPassChar: rank menor cede passagem para rank maior na equipe');
    ok(ai.canPassChar(ally0, ally1, true) === false,
        'canPassChar com yieldToTeam=true bloqueia passagem por membro da equipe');

    // DistanceOnlyEvent (fake_out = id 252 na linha) e KnowsMatchups (Water Absorb / Wonder Guard / mod_speed)
    const fichasChoice = {
        252: { id: 252, nome: 'Fake Out', basePower: 40, range: 2, hitRate: 100, category: { code: 1 }, targetAlignments: 4, element: 'normal', distanceOnlyMaxRange: 1 },
        55: { id: 55, nome: 'Water Gun', basePower: 40, range: 3, hitRate: 100, category: { code: 2 }, targetAlignments: 4, element: 'water' },
        53: { id: 53, nome: 'Flamethrower', basePower: 90, range: 3, hitRate: 100, category: { code: 2 }, targetAlignments: 4, element: 'fire' },
        33: { id: 33, nome: 'Tackle', basePower: 40, range: 1, hitRate: 100, category: { code: 1 }, targetAlignments: 4, element: 'normal' },
        97: { id: 97, nome: 'Agility', basePower: 0, range: 0, hitRate: 100, category: { code: 3 }, targetAlignments: 1, element: 'psychic' }
    };
    window.skillDataBank = { obterFichaTecnica(id) { return fichasChoice[Number(id)] || null; } };
    window.SKILLS_EFFECTS = { '97': [{ k: 'stat', target: 'self', stat: 'speed', delta: 2 }] };

    window.combate = {
        TABELA_EFETIVIDADE: {
            FIRE: { BUG: 2, GHOST: 1 },
            WATER: { BUG: 1, GHOST: 1 },
            NORMAL: { BUG: 1, GHOST: 0 }
        }
    };
    const atacante = criarAtor(5, 5, { nome: 'Atk', equipadas: [252, 55, 53, 33, 97], flags: window.AIFlags.KnowsMatchups });
    const alvoAbsorb = criarAtor(5, 7, { nome: 'Shedinja', tipos: ['bug', 'ghost'], tiposElementais: ['BUG', 'GHOST'], intrinsic: 'wonder_guard' });
    window.dungeon = criarMapa({ personagens: [atacante, alvoAbsorb] });

    const pesoFakeDist2 = window.AIChoiceEngine.valorMove(
        atacante, alvoAbsorb, fichasChoice[252], { attackRange: 0, statusRange: 0, selfStatusRange: 0 }, false, 252, { flags: window.AIFlags.KnowsMatchups }
    );
    ok(pesoFakeDist2 === 0,
        'DistanceOnlyEvent zera Fake Out quando o alvo esta a distancia > 1');

    const pesoWaterWonder = window.AIChoiceEngine.valorMove(
        atacante, alvoAbsorb, fichasChoice[55], { attackRange: 0, statusRange: 0, selfStatusRange: 0 }, false, 55, { flags: window.AIFlags.KnowsMatchups }
    );
    const pesoFireWonder = window.AIChoiceEngine.valorMove(
        atacante, alvoAbsorb, fichasChoice[53], { attackRange: 0, statusRange: 0, selfStatusRange: 0 }, false, 53, { flags: window.AIFlags.KnowsMatchups }
    );
    ok(pesoWaterWonder === 0 && pesoFireWonder > 0,
        'KnowsMatchups zera golpes bloqueados por Wonder Guard e preserva superefetivos (Fire)');

    // mod_speed [-3, 3]: sem KnowsMatchups limita em -1, com KnowsMatchups vai ate -3
    const pesoSpeedSemKM = window.AIChoiceEngine.calcularStatusStackWorth('mod_speed', -1, -1, 0);
    const pesoSpeedComKM = window.AIChoiceEngine.calcularStatusStackWorth('mod_speed', -1, -1, window.AIFlags.KnowsMatchups);
    const pesoSpeedTeto = window.AIChoiceEngine.calcularStatusStackWorth('mod_speed', 1, 3, window.AIFlags.KnowsMatchups);
    ok(pesoSpeedSemKM === 0 && pesoSpeedComKM > 0 && pesoSpeedTeto === 0,
        'calcularStatusStackWorth respeita mod_speed [-3, 3] com/sem KnowsMatchups');
}

console.log(falhas === 0
    ? '\nParidade canonica completa da IA OK.'
    : '\n' + falhas + ' verificacao(oes) falharam.');
process.exit(falhas === 0 ? 0 : 1);
