// Teste headless da F3 Task 7: hooks de novo andar e velocidade.
// Uso: node tools/test_iq_hooks_andar_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 24; this.naturalHeight = 32; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {} }),
    addEventListener() {}
};
global.navigator = {};
global.audio = { tocar() {} };
global.requestAnimationFrame = () => {};
window.location = { search: '' };
window.setTimeout = () => 0;
window.setInterval = () => 0;
window.hud = { enviarMensagemLog() {}, atualizarHPDisplay() {} };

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
    'src/combat/skillSchema.js',
    'src/combat/statStages.js',
    'src/entities/entidades.js',
    'src/entities/player.js',
    'src/turns/turnos.js'
].forEach(load);

const hooks = window.iqSkillsHooks;
assert(!!hooks, 'registrador de hooks carregado');

if (hooks) {
    console.log('--- registro dos hooks ---');
    const esperados = {
        acute_sniffer: 'novoAndar',
        deep_breather: 'novoAndar',
        stair_sensor: 'novoAndar',
        map_surveyor: 'novoAndar',
        time_tripper: 'estagio'
    };
    for (const [skill, evento] of Object.entries(esperados)) {
        const registro = hooks.registradas[skill];
        assert(!!registro && registro.evento === evento,
            skill + ' registrado no evento ' + evento);
    }

    function ator(nome, iq) {
        return { nome, iq, gridX: 0, gridY: 0, statStages: {}, skillCharges: {} };
    }
    function ctxNovoAndar() {
        return {
            andar: 3,
            itens: [{ id: 'food_apple', x: 2, y: 4 }],
            escada: { x: 40, y: 30, direcao: 'descer' },
            revelarItens: false,
            revelarEscada: false,
            revelarMapa: false,
            restaurarPP: 0
        };
    }

    console.log('--- chegada ao novo andar ---');
    let c = ctxNovoAndar();
    let azelf = ator('azelf', 1000);
    hooks.aplicar('novoAndar', azelf, c);
    assert(c.revelarItens === true && c.revelarEscada === true && c.revelarMapa === true,
        'azelf revela itens, escada e layout do andar');
    c = ctxNovoAndar();
    hooks.aplicar('novoAndar', ator('pikachu', 0), c);
    assert(c.revelarItens === false && c.revelarEscada === false && c.revelarMapa === false,
        'sem as skills nada e revelado');
    c = ctxNovoAndar();
    hooks.aplicar('novoAndar', ator('arceus', 1000), c);
    assert(c.restaurarPP === 1, 'deep_breather restaura 1 PP por skill');
    c = ctxNovoAndar();
    hooks.aplicar('novoAndar', ator('pikachu', 0), c);
    assert(c.restaurarPP === 0, 'sem deep_breather nao ha recuperacao de PP');

    console.log('--- velocidade de movimento ---');
    const stages = window.statStageEngine;
    const turnos = window.turnos;
    const veloz = ator('dialga', 1000);
    const normal = ator('pikachu', 0);
    assert(stages.obterEstagio(veloz, 'spd') === 1,
        'time_tripper aumenta em 1 o estagio efetivo de velocidade');
    assert(stages.obterEstagio(normal, 'spd') === 0,
        'sem time_tripper o estagio permanece neutro');
    assert(veloz.statStages.spd === undefined,
        'time_tripper nao altera o estagio gravado');
    veloz.movementSpeed = 0;
    normal.movementSpeed = 0;
    assert(turnos.getMovementSpeed(veloz) === 1,
        'a velocidade efetiva sobe com time_tripper');
    assert(turnos.getMovementSpeed(normal) === 0,
        'a velocidade efetiva nao sobe sem time_tripper');

    console.log('--- integracao e cache-busting ---');
    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    assert(html.includes("aplicar('novoAndar'"),
        'mudarAndar dispara o evento novoAndar');
    for (const chave of ['revelarItens', 'revelarEscada', 'revelarMapa', 'restaurarPP']) {
        assert(html.includes('ctxIq.' + chave),
            'mudarAndar aplica o efeito ' + chave);
    }
    assert(html.includes('src/core/iqSkillsHooks.js?v=20261129_iq_f3_practice_swinger_review'),
        'jogo.html atualiza cache-busting de iqSkillsHooks.js');
    assert(html.includes('src/turns/turnos.js?v=20261129_r2_3_1_resultado'),
        'jogo.html atualiza cache-busting de turnos.js');
}
