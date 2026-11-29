// Teste headless do ciclo de furia (thrash/outrage/petal_dance) - Task 4 da 2.1.
// Uso: node tools/test_status_furia_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// ---------- Stubs de navegador (mesmos de test_status_headless.cjs) ----------
const logs = [];
global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 100; this.naturalHeight = 32; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {} }),
    addEventListener: () => {}
};
global.navigator = {};
global.hud = {
    enviarMensagemLog: (m) => logs.push(String(m).replace(/<[^>]+>/g, '')),
    atualizarHPDisplay: () => {}
};
global.audio = { tocar: () => {} };
global.levelUpAberto = false;

function load(file) {
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    (0, eval)(code + '\n//# sourceURL=' + file);
}

load('data/skill_stats_auto_data.js');
load('data/skill_statuses_data.js');
load('data/skill_learnsets_data.js');
load('data/monsters_gen1_data.js');
load('data/monster_stats_data.js');
load('data/growth_tables_data.js');
load('src/data/speciesData.js');
load('src/combat/SkillData.js');
load('src/combat/combate.js');
load('src/combat/statusEngine.js');
load('src/combat/SkillLogic.js');
load('src/entities/entidades.js');
load('src/entities/player.js');
load('src/world/itensChao.js');

const assert = (cond, msg) => {
    if (!cond) { console.error('FALHOU: ' + msg); process.exitCode = 1; }
    else console.log('OK: ' + msg);
};

const xmlConfig = {
    Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] },
    Hurt: { width: 24, height: 32, frames: 2, durations: [6, 6] },
    Attack: { width: 24, height: 32, frames: 2, durations: [6, 6], hitFrame: 1 }
};
const mkP = () => new global.Player(0, 0, 'Squirtle', xmlConfig);
// Chamada tolerante: se o metodo ainda nao existir, a asserao falha com FALHOU
// em vez de abortar o arquivo por TypeError.
const acaoForcada = (alvo) => (typeof window.statusEngine.acaoForcada === 'function'
    ? window.statusEngine.acaoForcada(alvo) : null);

// ---------- 1. Definicoes canonicas dos tres volateis ----------
for (const [status, id] of [['thrash', 37], ['outrage', 200], ['petal_dance', 80]]) {
    const def = window.STATUS_PMDO[status];
    assert(!!def && def.counter === 3 && def.volatil === true && def.forcaGolpe === id,
        status + ' tem contador 3, e volatil e forca o golpe ' + id);
    assert(!!def && def.viraAoFim === 'confuse' && def.imobiliza === true && def.soAtaque === true,
        status + ' termina em confuse, imobiliza e permite so ataque');
}

// ---------- 2. Ciclo completo dos tres turnos ----------
for (const [status, id] of [['thrash', 37], ['outrage', 200], ['petal_dance', 80]]) {
    const ator = mkP();
    ator.equipadas = [id];
    const aplicou = window.statusEngine.aplicarStatus(ator, status);
    assert(aplicou.ok === true && !!ator.volateis[status] && ator.volateis[status].counter === 3,
        status + ' aplica o volatil com contador 3');
    assert(acaoForcada(ator) === id,
        status + ' forca a acao no turno');
    assert(window.statusEngine.naoPodeAndar(ator) === true,
        status + ' imobiliza o ator');
    const fichaStatus = window.skillDataBank && window.skillDataBank.obterFichaTecnica
        ? window.skillDataBank.obterFichaTecnica(45) : null;
    if (fichaStatus && Number(fichaStatus.category) === 3) {
        assert(window.statusEngine.podeUsarSkill(ator, 45).pode === false,
            status + ' bloqueia golpe de status (AttackOnlyEvent)');
    }
    for (let i = 0; i < 3; i++) window.statusEngine.tickFimDaRodada(ator);
    assert(acaoForcada(ator) === null,
        status + ' termina apos tres turnos');
    assert(ator.statusAtual === 'confuse', status + ' termina em confuse');
    assert(ator.statusCount === 10, 'confuse nasce com o contador canonico 10');
    assert(ator._confusionNasceuNesteTick !== true,
        'confuse nao perde o turno no tick em que nasceu');
}

// ---------- 3. Reaplicar durante o ciclo nao reinicia o contador ----------
const atorRepetido = mkP();
atorRepetido.equipadas = [37];
window.statusEngine.aplicarStatus(atorRepetido, 'thrash');
const contadorVolatil = (alvo) => (alvo.volateis && alvo.volateis.thrash)
    ? alvo.volateis.thrash.counter : null;
const contadorInicial = contadorVolatil(atorRepetido);
const repetido = window.statusEngine.aplicarStatus(atorRepetido, 'thrash');
assert(repetido.ok === false && repetido.motivo === 'mesmo'
    && contadorVolatil(atorRepetido) === contadorInicial,
'reaplicar thrash respeita SameStatusCheck e nao reinicia o contador');

// ---------- 4. Sem o golpe no moveset a acao forcada nao trava o ator ----------
const atorSemGolpe = mkP();
atorSemGolpe.equipadas = [1];
window.statusEngine.aplicarStatus(atorSemGolpe, 'thrash');
assert(acaoForcada(atorSemGolpe) === null,
'sem thrash no moveset a acao forcada retorna null');
