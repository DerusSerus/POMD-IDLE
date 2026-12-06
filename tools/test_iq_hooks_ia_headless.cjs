// Teste headless da F3 Task 3: hooks de IA e selecao de alvo.
// Uso: node tools/test_iq_hooks_ia_headless.cjs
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
window.hud = { enviarMensagemLog() {} };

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
    'src/entities/aiFlags.js',
    'src/entities/aiChoices.js',
    'src/data/itensClassificacaoPmdo.js',
    'src/entities/aiItens.js',
    'src/entities/pokemonai.js'
].forEach(load);

const hooks = window.iqSkillsHooks;
assert(!!hooks, 'registrador de hooks carregado');

if (hooks) {
    const esperados = {
        dedicated_traveler: 'valorAcao',
        efficiency_expert: 'pontuarAlvo',
        weak_type_picker: 'pontuarAlvo',
        exp_go_getter: 'pontuarAlvo',
        item_master: 'flagsIA'
    };
    for (const [skill, evento] of Object.entries(esperados)) {
        assert(!!hooks.registradas[skill] && hooks.registradas[skill].evento === evento,
            skill + ' registrado no evento ' + evento);
    }

    const ai = new window.PokemonAI();
    const alvoFraco = { nome: 'Alvo A', gridX: 5, gridY: 0, hpAtual: 5, obterVidaMaxima: () => 10, expYield: 40, fraco: true, estaMorrendo: false };
    const alvoProximo = { nome: 'Alvo B', gridX: 1, gridY: 0, hpAtual: 9, obterVidaMaxima: () => 10, expYield: 10, fraco: false, estaMorrendo: false };
    const alvos = [alvoFraco, alvoProximo];
    ai.obterAlvosAceitaveis = () => alvos;
    window.AIChoiceEngine.escolher = () => ({ skillId: 0, valor: 100 });
    window.AIChoiceEngine._ficha = () => ({ id: 0, element: 'fire' });
    window.AIChoiceEngine.efetividade = (ficha, alvo) => alvo.fraco ? 2 : 0.5;
    window.player = { gridX: 99, gridY: 99, estaMorrendo: false };

    function atorIA(nome, iq) {
        const ator = { nome, iq, gridX: 0, gridY: 0, equipadas: [0], estaMorrendo: false, flags: 0 };
        window.listaAliados = [ator];
        return ator;
    }

    let ator = atorIA('Pikachu', 0);
    assert(ai.escolherAlvoFoe(ator) === alvoProximo, 'sem skills a IA mantem o alvo mais proximo');

    ator = atorIA('Squirtle', 10);
    assert(ai.escolherAlvoFoe(ator) === alvoFraco, 'efficiency_expert prioriza o alvo com menos HP');

    ator = atorIA('Bulbasaur', 125);
    assert(ai.escolherAlvoFoe(ator) === alvoFraco, 'weak_type_picker prioriza o alvo com desvantagem de tipo');

    ator = atorIA('Charmander', 200);
    assert(ai.escolherAlvoFoe(ator) === alvoFraco, 'exp_go_getter prioriza o alvo que da mais EXP');

    // dedicated_traveler reduz o valor das acoes ofensivas pelo fator 2 ja usado no motor.
    assert(window.AIChoiceEngine.aplicarIqAoValor(atorIA('Pikachu', 0), 100) === 100,
        'sem dedicated_traveler o valor da acao nao muda');
    assert(window.AIChoiceEngine.aplicarIqAoValor(atorIA('Pikachu', 1), 100) === 50,
        'dedicated_traveler reduz o valor da acao');

    // item_master liga a flag canonica ItemMaster ja existente no motor.
    let usou = 0;
    window.itensChaoManager = { usarItemEquipado: () => { usou++; return true; } };
    ai._inimigoNaLinha = () => ({ alvo: window.player, dx: 1, dy: 0 });
    ator = atorIA('Pikachu', 0);
    ator.equipadoItem = 'ammo_stick';
    assert(ai._tentarUsarItemTatico(ator, window.player, null) === null,
        'sem item_master a IA nao usa o item equipado por iniciativa');
    ator = atorIA('Pikachu', 1);
    ator.equipadoItem = 'ammo_stick';
    const acaoItem = ai._tentarUsarItemTatico(ator, window.player, null);
    assert(acaoItem && acaoItem.tipo === 'ITEM' && usou === 1,
        'item_master habilita o uso do item equipado pela flag canonica');

    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    assert(html.includes('src/entities/aiChoices.js?v=20261206_ia_canonica'),
        'jogo.html atualiza cache-busting de aiChoices.js');
    assert(html.includes('src/entities/pokemonai.js?v=20261206_terrenos_p1'),
        'jogo.html atualiza cache-busting de pokemonai.js');
}
