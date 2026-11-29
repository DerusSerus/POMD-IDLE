// Teste headless da F3 Task 2: hooks de status, cura e regeneracao.
// Uso: node tools/test_iq_hooks_status_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const logs = [];
global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 24; this.naturalHeight = 32; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {} }),
    addEventListener: () => {}
};
global.navigator = {};
global.audio = { tocar: () => {} };
global.hud = {
    enviarMensagemLog: mensagem => logs.push(String(mensagem).replace(/<[^>]+>/g, '')),
    atualizarHPDisplay: () => {}
};

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

[
    'data/iqExplorers.js',
    'src/core/iqExplorers.js',
    'src/core/iqSkillsHooks.js',
    'data/skill_stats_auto_data.js',
    'data/skill_statuses_data.js',
    'data/skill_learnsets_data.js',
    'data/monsters_gen1_data.js',
    'data/monster_stats_data.js',
    'data/growth_tables_data.js',
    'src/data/speciesData.js',
    'src/combat/SkillData.js',
    'src/combat/combate.js',
    'src/combat/statusEngine.js',
    'src/combat/regen.js',
    'src/entities/entidades.js',
    'src/entities/player.js'
].forEach(load);

const xml = { Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] } };
function ator(nome, iq) {
    const p = new window.Player(0, 0, nome, xml);
    p.iq = iq;
    return p;
}

const hooks = window.iqSkillsHooks;
assert(!!hooks, 'registrador de hooks carregado');

if (hooks) {
    const esperados = {
        status_checker: 'antesStatus',
        nonsleeper: 'antesStatus',
        self_curer: 'tickStatus',
        counter_basher: 'inicioTurno',
        counter_hitter: 'inicioTurno',
        wise_healer: 'ajustarCura',
        quick_healer: 'regenNatural'
    };
    for (const [skill, evento] of Object.entries(esperados)) {
        assert(!!hooks.registradas[skill] && hooks.registradas[skill].evento === evento,
            skill + ' registrado no evento ' + evento);
    }

    // nonsleeper reaproveita o bloqueio de sono que o motor ja aplica a sleepless.
    let alvo = ator('Charmander', 160);
    let resultado = window.statusEngine.aplicarStatus(alvo, 'sleep');
    assert(resultado.ok === false && resultado.motivo === 'nonsleeper' && alvo.statusAtual !== 'sleep',
        'nonsleeper bloqueia sleep usando o bloqueio existente');
    resultado = window.statusEngine.aplicarStatus(ator('Charmander', 0), 'sleep');
    assert(resultado.ok === true, 'sem nonsleeper o sleep continua sendo aplicado');

    // status_checker usa o SameStatusCheck existente e devolve motivo proprio.
    alvo = ator('Pikachu', 25);
    window.statusEngine.aplicarStatus(alvo, 'poison');
    resultado = window.statusEngine.aplicarStatus(alvo, 'poison');
    assert(resultado.ok === false && resultado.motivo === 'status_checker',
        'status_checker reforca a checagem de status repetido');

    // self_curer delega ao removerStatus existente no tick de fim de rodada.
    alvo = ator('Pikachu', 70);
    window.statusEngine.aplicarStatus(alvo, 'poison');
    window.statusEngine.tickFimDaRodada(alvo);
    assert(alvo.statusAtual === null, 'self_curer remove o status no tick');
    alvo = ator('Pikachu', 0);
    window.statusEngine.aplicarStatus(alvo, 'poison');
    window.statusEngine.tickFimDaRodada(alvo);
    assert(alvo.statusAtual === 'poison', 'sem self_curer o status permanece');

    // counter_basher/counter_hitter aplicam statuses de contra-ataque ja existentes.
    alvo = ator('Charmander', 280);
    window.statusEngine.tickInicioDeTurno(alvo);
    assert(!!(alvo.volateis && alvo.volateis.counter), 'counter_basher aplica o status counter existente');
    alvo = ator('Pikachu', 330);
    window.statusEngine.tickInicioDeTurno(alvo);
    assert(!!(alvo.volateis && alvo.volateis.mini_counter), 'counter_hitter aplica o status mini_counter existente');
    alvo = ator('Pikachu', 0);
    window.statusEngine.tickInicioDeTurno(alvo);
    assert(!alvo.volateis || (!alvo.volateis.counter && !alvo.volateis.mini_counter),
        'sem as skills nenhum contra-ataque e aplicado');

    // wise_healer reaproveita o fator 2 de cura ja usado pela penalidade de veneno.
    assert(window.statusEngine.ajustarCura(ator('Squirtle', 0), 10) === 10,
        'sem wise_healer a cura permanece inalterada');
    assert(window.statusEngine.ajustarCura(ator('Squirtle', 175), 10) === 20,
        'wise_healer dobra a cura pelo fator existente no motor');

    // quick_healer dobra a regeneracao natural de 1/16 ja existente.
    window.turnos = { estaEmCombate: () => false };
    alvo = ator('Squirtle', 290);
    window.player = alvo;
    window.heroiHP = 4;
    window.listaInimigos = [];
    window.listaAliados = [];
    const cura = window.regen.aplicarRegeneracao(alvo);
    assert(cura === 2, 'quick_healer dobra a regeneracao natural');
    alvo = ator('Squirtle', 0);
    window.player = alvo;
    window.heroiHP = 4;
    assert(window.regen.aplicarRegeneracao(alvo) === 1, 'sem quick_healer a regeneracao continua 1/16');

    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    assert(html.includes('src/combat/statusEngine.js?v=20261129_iq_f3_terreno'),
        'jogo.html atualiza cache-busting de statusEngine.js');
    assert(html.includes('src/combat/regen.js?v=20261129_iq_f3_status'),
        'jogo.html atualiza cache-busting de regen.js');
}
