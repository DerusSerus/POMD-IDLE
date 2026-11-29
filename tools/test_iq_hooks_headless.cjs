// Teste headless da F3 Task 1: registrador de hooks e skills sem evento equivalente.
// Uso: node tools/test_iq_hooks_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

load('data/iqExplorers.js');
load('src/core/iqExplorers.js');

const arquivoHook = 'src/core/iqSkillsHooks.js';
if (!fs.existsSync(path.join(ROOT, arquivoHook))) {
    assert(false, arquivoHook + ' existe');
} else {
    load(arquivoHook);
}

const hooks = window.iqSkillsHooks;
assert(!!hooks, 'window.iqSkillsHooks existe');
assert(hooks && typeof hooks.registrar === 'function', 'registrar e uma funcao');
assert(hooks && typeof hooks.aplicar === 'function', 'aplicar e uma funcao');
assert(hooks && hooks.registradas && typeof hooks.registradas === 'object', 'registradas e um mapa');

if (hooks) {
    // Skill sintetica: practice_swinger agora tem hook real, entao o teste
    // generico do registrador nao pode mais reaproveitar esse id.
    window.IQ_EXPLORERS.skills.push({
        id: '__teste_registrador', nome: 'Teste Registrador', iq: 1,
        grupos: ['all'], descricao: 'skill sintetica usada apenas neste teste'
    });
    const chamadas = [];
    const primeira = (ator, ctx) => chamadas.push(['primeira', ator.nome, ctx.valor]);
    hooks.registrar('__teste_registrador', 'testeIQ', primeira);
    assert(!!hooks.registradas.__teste_registrador && hooks.registradas.__teste_registrador.evento === 'testeIQ',
        'registrar guarda o evento da skill');

    hooks.aplicar('testeIQ', { nome: 'Pikachu', iq: 0 }, { valor: 1 });
    assert(chamadas.length === 0, 'skill nao desbloqueada nao dispara hook');

    hooks.aplicar('testeIQ', { nome: 'Pikachu' }, { valor: 1 });
    assert(chamadas.length === 0, 'ator sem iq nao dispara hook');

    hooks.aplicar('testeIQ', { nome: 'Pikachu', iq: 200 }, { valor: 7 });
    assert(chamadas.length === 1 && chamadas[0][0] === 'primeira' && chamadas[0][1] === 'Pikachu' && chamadas[0][2] === 7,
        'skill desbloqueada recebe ator e contexto');

    hooks.registrar('__teste_registrador', 'testeIQ', () => chamadas.push(['segunda']));
    hooks.aplicar('testeIQ', { nome: 'Pikachu', iq: 200 }, { valor: 1 });
    assert(chamadas.length === 2 && chamadas[1][0] === 'primeira', 'registro duplicado e ignorado');

    let lancou = false;
    try { hooks.aplicar('eventoInexistente', { nome: 'Pikachu', iq: 1 }, {}); }
    catch (_) { lancou = true; }
    assert(!lancou, 'evento sem registracao nao lanca erro');

    hooks.registrar('status_checker', 'testeErro', () => { throw new Error('falha de teste'); });
    let propagou = false;
    try { hooks.aplicar('testeErro', { nome: 'Pikachu', iq: 200 }, {}); }
    catch (_) { propagou = true; }
    assert(!propagou, 'erro dentro do hook nao se propaga para o motor');

    const esperados = [
        'escapist', 'item_catcher', 'hit_and_runner', 'collector',
        'extra_striker', 'intimidator', 'quick_striker', 'house_avoider'
    ];
    const pendentes = Array.isArray(hooks.pendentes) ? hooks.pendentes.slice().sort() : [];
    assert(JSON.stringify(pendentes) === JSON.stringify(esperados.slice().sort()),
        'pendentes contem exatamente as oito skills sem evento equivalente');
    assert(esperados.every(id => !hooks.registradas[id]), 'nenhuma skill pendente tem hook registrado');

    const marcadas = (window.IQ_EXPLORERS.skills || []).filter(skill => skill.hookPendente === true);
    assert(marcadas.length === 8, 'oito skills marcadas com hookPendente nos dados');
    assert(esperados.every(id => marcadas.some(skill => skill.id === id)), 'marcacao cobre as oito skills pendentes');

    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    assert(html.includes('src/core/iqSkillsHooks.js?v=20261129_iq_f3_practice_swinger_review'),
        'jogo.html carrega o registrador com cache-busting');

    const roadmap = fs.readFileSync(path.join(ROOT, 'ROADMAP.md'), 'utf8');
    assert(esperados.every(id => roadmap.includes(id)), 'ROADMAP lista as oito skills pendentes');
}
