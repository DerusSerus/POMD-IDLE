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

    assert(typeof hooks.pendencias === 'function', 'pendencias e uma funcao');
    const preRequisitos = {
        escapist: 'missao de resgate e fuga do alvo',
        item_catcher: 'slot de item segurado',
        hit_and_runner: 'contra-ataque do inimigo',
        collector: 'baú de tesouro ao abater',
        extra_striker: 'evento pos-ataque',
        quick_striker: 'evento pos-ataque',
        intimidator: 'status Cringe',
        house_avoider: 'Monster House na geracao de andares'
    };
    const pendencias = typeof hooks.pendencias === 'function' ? hooks.pendencias() : [];
    assert(Array.isArray(pendencias) && pendencias.length === 8, 'pendencias devolve oito itens');
    assert(Object.keys(preRequisitos).every(id => pendencias.some(p =>
        p.id === id && p.preRequisito === preRequisitos[id])),
        'pendencias traz o pre-requisito exato de cada skill');
    assert(esperados.every(id => marcadas.some(skill =>
        skill.id === id && skill.preRequisito === preRequisitos[id])),
        'oito skills trazem preRequisito nos dados');

    window.IQ_EXPLORERS.skills.push({
        id: '__teste_sem_requisito', nome: 'Teste Sem Requisito', iq: 1,
        grupos: ['all'], descricao: 'pendente sintetica', hookPendente: true
    });
    const comSintetica = typeof hooks.pendencias === 'function' ? hooks.pendencias() : [];
    const sintetica = comSintetica.find(p => p.id === '__teste_sem_requisito');
    assert(!!sintetica && sintetica.preRequisito === '', 'preRequisito ausente vira string vazia');
    window.IQ_EXPLORERS.skills.pop();
    assert(hooks.pendentes.length === 8, 'skill sintetica removida mantem pendentes com oito ids');

    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    assert(html.includes('src/core/iqSkillsHooks.js?v=20261129_iq_f3_backlog'),
        'jogo.html carrega o registrador com cache-busting da fatia');
    assert(html.includes('data/iqExplorers.js?v=20261129_iq_f3_backlog'),
        'jogo.html carrega os dados de IQ com cache-busting da fatia');

    const roadmap = fs.readFileSync(path.join(ROOT, 'ROADMAP.md'), 'utf8');
    assert(esperados.every(id => roadmap.includes(id)), 'ROADMAP lista as oito skills pendentes');

    const linhaIq = roadmap.split('\n').find(l => l.trim().startsWith('| 8 |')) || '';
    assert(linhaIq.includes('Parcial'), 'roadmap marca IQ como parcial');
    const pendenciasRoadmap = pendencias.map(p => p.preRequisito).filter(p => p);
    assert(pendenciasRoadmap.every(p => roadmap.includes(p)),
        'roadmap lista o pre-requisito das oito skills');
    const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
    assert(changelog.includes('R2 IQ F4'), 'CHANGELOG registra o fechamento do backlog');
}

const dadosOriginais = window.IQ_EXPLORERS;
window.IQ_EXPLORERS = null;
assert(hooks && typeof hooks.pendencias === 'function' && Array.isArray(hooks.pendencias()) && hooks.pendencias().length === 0,
    'pendencias sem dados devolve array vazio');
window.IQ_EXPLORERS = dadosOriginais;
