// Teste headless da extensao F3: practice_swinger e registrador multi-evento.
// Uso: node tools/test_iq_hooks_practice_swinger_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    addEventListener() {}, getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};
global.requestAnimationFrame = () => {};
global.navigator = {};
window.hud = { enviarMensagemLog() {} };
window.audio = { tocar() {} };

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
    'src/combat/statStages.js'
].forEach(load);

const hooks = window.iqSkillsHooks;
assert(!!hooks, 'registrador de hooks carregado');

if (hooks) {
    const ator = (nome, iq, extra = {}) => ({
        nome, iq, gridX: 0, gridY: 0, hpAtual: 10,
        obterVidaMaxima: () => 10, ...extra
    });
    const deltasPara = (alvo, stat) => {
        const ctx = { stat, deltas: [] };
        hooks.aplicar('estagio', alvo, ctx);
        return ctx.deltas;
    };

    console.log('--- registro multi-evento ---');
    const evento = hooks.registradas.practice_swinger && hooks.registradas.practice_swinger.evento;
    assert(Array.isArray(evento) && ['erroAtaque', 'inicioTurno', 'estagio'].every(e => evento.includes(e)),
        'registro multi-evento');
    assert(hooks.registradas.wary_fighter && hooks.registradas.wary_fighter.evento === 'erroAtaque',
        'registro de evento unico continua string');
    const eventos = hooks.registradas.practice_swinger && hooks.registradas.practice_swinger.eventos;
    assert(Array.isArray(eventos) && ['erroAtaque', 'inicioTurno', 'estagio'].every(e => eventos.includes(e)),
        'registro guarda a lista normalizada de eventos');

    console.log('--- ativacao pelo erro ---');
    const semSkill = ator('aerodactyl', 0);
    hooks.aplicar('erroAtaque', semSkill, { alvo: {} });
    assert(semSkill._iqPracticeSwingerTurnos === undefined, 'sem skill nao ativa o contador');

    const abaixoDoLimiar = ator('aerodactyl', 194);
    hooks.aplicar('erroAtaque', abaixoDoLimiar, { alvo: {} });
    assert(abaixoDoLimiar._iqPracticeSwingerTurnos === undefined &&
        deltasPara(abaixoDoLimiar, 'atk').length === 0,
        'IQ 194 (um abaixo do limiar) nao ativa o contador nem o delta');

    const ativo = ator('aerodactyl', 195);
    const vizinhas = ['def', 'spDef', 'spd', 'acc', 'eva'];
    const deltasAntes = {};
    for (const stat of vizinhas) deltasAntes[stat] = deltasPara(ativo, stat);
    hooks.aplicar('erroAtaque', ativo, { alvo: {} });
    assert(ativo._iqPracticeSwingerTurnos === 2, 'erro ativa o contador em dois turnos');

    console.log('--- deltas de estagio ---');
    const deltasDepois = {};
    for (const stat of vizinhas) deltasDepois[stat] = deltasPara(ativo, stat);
    assert(vizinhas.every(stat => JSON.stringify(deltasAntes[stat]) === JSON.stringify(deltasDepois[stat])),
        'o buff nao altera def, spDef, spd, acc nem eva');

    const deltasAtk = deltasPara(ativo, 'atk');
    assert(deltasAtk.length === 1 && deltasAtk[0].stat === 'atk' && deltasAtk[0].delta === 1,
        'o buff incide em atk');

    const deltasSpAtk = deltasPara(ativo, 'spAtk');
    assert(deltasSpAtk.length === 1 && deltasSpAtk[0].stat === 'spAtk' && deltasSpAtk[0].delta === 1,
        'o buff incide em spAtk');

    console.log('--- expiracao por turno ---');
    hooks.aplicar('inicioTurno', ativo, {});
    const aposUm = deltasPara(ativo, 'atk');
    assert(ativo._iqPracticeSwingerTurnos === 1 && aposUm.length === 1 && aposUm[0].delta === 1,
        'o buff vale no turno seguinte');

    hooks.aplicar('inicioTurno', ativo, {});
    const aposDois = deltasPara(ativo, 'atk');
    assert(ativo._iqPracticeSwingerTurnos === 0 && aposDois.length === 0,
        'o buff expira no segundo inicio de turno');

    hooks.aplicar('erroAtaque', ativo, { alvo: {} });
    const reativado = deltasPara(ativo, 'atk');
    assert(ativo._iqPracticeSwingerTurnos === 2 && reativado.length === 1 && reativado[0].delta === 1,
        'novo erro reativa o buff');

    console.log('--- integracao com o motor de estagios ---');
    const integrado = ator('aerodactyl', 195);
    hooks.aplicar('erroAtaque', integrado, { alvo: {} });
    const efetivo = window.statStageEngine.obterEstagio(integrado, 'atk');
    const gravado = Number((integrado.statStages || {}).atk || 0);
    assert(efetivo === 1 && gravado === 0, 'obterEstagio soma o delta sem gravar na base');

    console.log('--- coexistencia com wary_fighter ---');
    let movimento = null;
    const guarda = ator('palkia', 400, {
        gridX: 5,
        gridY: 5,
        moverPara(x, y, opcoes) { movimento = { x, y, opcoes }; }
    });
    hooks.aplicar('erroAtaque', guarda, { alvo: { gridX: 4, gridY: 5 } });
    assert(movimento && movimento.x === 6 && movimento.y === 5 &&
        movimento.opcoes && movimento.opcoes.forcar === true && movimento.opcoes.semOnWalk === true &&
        guarda._iqPracticeSwingerTurnos === 2,
        'erro com wary_fighter continua recuando');
}
