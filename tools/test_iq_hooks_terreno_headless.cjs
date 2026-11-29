// Teste headless da F3 Task 6: hooks de terreno, armadilha, trajetoria e recrutamento.
// Uso: node tools/test_iq_hooks_terreno_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let aleatorio = 0.1;
Math.random = () => aleatorio;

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
    addEventListener() {}
};
global.navigator = {};
global.audio = { tocar() {} };
global.requestAnimationFrame = () => {};
window.location = { search: '' };
window.setTimeout = () => 0;
window.setInterval = () => 0;
window.hud = {
    enviarMensagemLog: mensagem => logs.push(String(mensagem).replace(/<[^>]+>/g, '')),
    atualizarHPDisplay() {}
};
window.PRECOS_ITENS_PMDO = { berry_oran: 80, food_apple: 50, ammo_stick: 45 };
window.ITENS_PMDO = Object.fromEntries(
    ['berry_oran', 'food_apple', 'ammo_stick', 'seed_reviver', 'food_grimy', 'money']
        .map(id => [id, { sprite: id, nomePt: id }])
);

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
    'src/combat/statStages.js',
    'src/combat/statusEngine.js',
    'src/entities/entidades.js',
    'src/entities/player.js',
    'src/entities/aiFlags.js',
    'src/entities/aiChoices.js',
    'src/entities/pokemonai.js',
    'src/world/trapEngine.js',
    'src/world/dungeon.js',
    'src/world/itensChao.js'
].forEach(load);

const hooks = window.iqSkillsHooks;
assert(!!hooks, 'registrador de hooks carregado');

if (hooks) {
    console.log('--- registro dos hooks ---');
    const esperados = {
        trap_avoider: 'evitarArmadilha',
        trap_buster: 'pisarArmadilha',
        trap_seer: 'pisarArmadilha',
        lava_evader: 'terrenoPassagem',
        all_terrain_hiker: 'terrenoPassagem',
        absolute_mover: 'terrenoPassagem',
        course_checker: 'trajetoriaAtaque',
        gap_prober: 'trajetoriaAtaque',
        fast_friend: 'taxaRecrutamento',
        brick_tough: 'vidaMaxima',
        exp_elite: 'expAbate',
        cheerleader: 'abateInimigo',
        nontraitor: 'alvoTraicao'
    };
    for (const [skill, evento] of Object.entries(esperados)) {
        const registro = hooks.registradas[skill];
        assert(!!registro && registro.evento === evento,
            skill + ' registrado no evento ' + evento);
    }

    function ator(nome, iq, extras = {}) {
        return Object.assign({ nome, iq, gridX: 0, gridY: 0, statusAtual: null }, extras);
    }
    function ctx(evento, nome, iq, contexto, extras) {
        hooks.aplicar(evento, ator(nome, iq, extras), contexto);
        return contexto;
    }

    console.log('--- armadilhas ---');
    let c = ctx('evitarArmadilha', 'pikachu', 990, { permitido: true, armadilha: { revelada: true } });
    assert(c.permitido === false, 'trap_avoider recusa pisar em armadilha visivel');
    c = ctx('evitarArmadilha', 'pikachu', 990, { permitido: true, armadilha: { revelada: false } });
    assert(c.permitido === true, 'trap_avoider nao bloqueia armadilha oculta');
    c = ctx('evitarArmadilha', 'bulbasaur', 990, { permitido: true, armadilha: { revelada: true } });
    assert(c.permitido === true, 'sem trap_avoider o passo nao e bloqueado');

    c = ctx('pisarArmadilha', 'pikachu', 990, { ignorar: false, remover: false, revelar: false, armadilha: { revelada: false } });
    assert(c.ignorar === true && c.revelar === true, 'trap_seer revela e nao ativa armadilha oculta');
    c = ctx('pisarArmadilha', 'pikachu', 990, { ignorar: false, remover: false, revelar: false, armadilha: { revelada: true } });
    assert(c.ignorar === false, 'trap_seer nao ignora armadilha ja visivel');
    aleatorio = 0.1;
    c = ctx('pisarArmadilha', 'bulbasaur', 990, { ignorar: false, remover: false, revelar: false, armadilha: { revelada: false } });
    assert(c.remover === true, 'trap_buster remove a armadilha quando a chance passa');
    aleatorio = 0.9;
    c = ctx('pisarArmadilha', 'bulbasaur', 990, { ignorar: false, remover: false, revelar: false, armadilha: { revelada: false } });
    assert(c.remover === false, 'trap_buster falha na chance restante');
    aleatorio = 0.1;

    console.log('--- terreno ---');
    c = ctx('terrenoPassagem', 'pikachu', 990, { tipo: 'lava', podePassar: true });
    assert(c.podePassar === false, 'lava_evader recusa lava');
    c = ctx('terrenoPassagem', 'pikachu', 0, { tipo: 'lava', podePassar: true });
    assert(c.podePassar === true, 'sem lava_evader a lava nao e bloqueada');
    c = ctx('terrenoPassagem', 'bulbasaur', 990, { tipo: 'lava', podePassar: true });
    assert(c.podePassar === true, 'all_terrain_hiker prevalece e atravessa lava');
    c = ctx('terrenoPassagem', 'bulbasaur', 990, { tipo: 'water', podePassar: false });
    assert(c.podePassar === true, 'all_terrain_hiker atravessa agua');
    c = ctx('terrenoPassagem', 'bulbasaur', 990, { tipo: 'wall', podePassar: false });
    assert(c.podePassar === false, 'all_terrain_hiker nao atravessa paredes');
    c = ctx('terrenoPassagem', 'palkia', 990, { tipo: 'wall', podePassar: false });
    assert(c.podePassar === true, 'absolute_mover abre passagem em paredes');
    c = ctx('terrenoPassagem', 'palkia', 990, { tipo: 'unbreakable', podePassar: false });
    assert(c.podePassar === false, 'absolute_mover nao atravessa a borda do mapa');

    console.log('--- trajetoria de ataque e arremesso ---');
    c = ctx('trajetoriaAtaque', 'pikachu', 990, { obstaculo: { tipo: 'parede' }, ignorarAliados: false, bloquear: false });
    assert(c.bloquear === true, 'course_checker bloqueia o ataque com obstaculo');
    c = ctx('trajetoriaAtaque', 'pikachu', 990, { obstaculo: null, ignorarAliados: false, bloquear: false });
    assert(c.bloquear === false, 'course_checker nao bloqueia sem obstaculo');
    c = ctx('trajetoriaAtaque', 'pikachu', 990, { obstaculo: { tipo: 'aliado' }, ignorarAliados: false, bloquear: false });
    assert(c.ignorarAliados === true && c.bloquear === false,
        'gap_prober atravessa aliados e nao bloqueia o arremesso');

    console.log('--- recrutamento, HP, experiencia e torcida ---');
    c = ctx('taxaRecrutamento', 'chikorita', 990, { taxa: 10 });
    assert(c.taxa === 15, 'fast_friend aumenta a taxa de recrutamento');
    c = ctx('taxaRecrutamento', 'pikachu', 990, { taxa: 10 });
    assert(c.taxa === 10, 'sem fast_friend a taxa nao muda');
    c = ctx('vidaMaxima', 'charmander', 990, { extra: 0 });
    assert(c.extra === 4, 'brick_tough concede HP_extra ja usado no motor');
    c = ctx('vidaMaxima', 'pikachu', 990, { extra: 0 });
    assert(c.extra === 0, 'sem brick_tough nao ha HP extra');
    c = ctx('expAbate', 'bulbasaur', 990, { quantidade: 10 });
    assert(c.quantidade === 15, 'exp_elite aumenta a EXP do abate');
    c = ctx('expAbate', 'pikachu', 990, { quantidade: 10 });
    assert(c.quantidade === 10, 'sem exp_elite a EXP nao muda');
    c = ctx('abateInimigo', 'squirtle', 990, { atacante: null, aliados: [ator('a', 0), ator('b', 0)], buffs: [] });
    assert(c.buffs.length === 4 && c.buffs.every(b => b.delta === 1),
        'cheerleader da +1 em ataque e ataque especial dos aliados');
    c = ctx('abateInimigo', 'pikachu', 990, { atacante: null, aliados: [ator('a', 0)], buffs: [] });
    assert(c.buffs.length === 0, 'sem cheerleader nao ha buff');
    c = ctx('alvoTraicao', 'pikachu', 990, { alinhamentos: 6, bloquearAliados: false }, { statusAtual: 'confuse' });
    assert(c.bloquearAliados === true, 'nontraitor impede ataque a aliados quando confuso');
    c = ctx('alvoTraicao', 'pikachu', 990, { alinhamentos: 6, bloquearAliados: false });
    assert(c.bloquearAliados === false, 'nontraitor nao atua sem status de erro');

    console.log('--- integracao nos pontos do motor ---');
    const xml = { Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] } };
    function jogador(nome, iq, extras = {}) {
        const p = new window.Player(0, 0, nome, xml);
        p.iq = iq;
        Object.assign(p, extras);
        return p;
    }

    const brick = jogador('charmander', 990, { vidaMaximaBase: 45, vidaMaximaExtra: 0 });
    assert(brick.obterVidaMaxima() === 49, 'obterVidaMaxima inclui o bonus de brick_tough');
    const normal = jogador('pikachu', 990, { vidaMaximaBase: 45, vidaMaximaExtra: 0 });
    assert(normal.obterVidaMaxima() === 45, 'obterVidaMaxima nao inventa HP sem brick_tough');

    const confuso = jogador('pikachu', 990, { statusAtual: 'confuse' });
    assert(window.statusEngine.aplicarTraicao(confuso, 6) === 4,
        'aplicarTraicao respeita nontraitor');
    confuso.statusAtual = null;
    assert(window.statusEngine.aplicarTraicao(confuso, 6) === 6,
        'aplicarTraicao mantem a traicao sem nontraitor ativo');

    const d = window.dungeon;
    d.colunasGrid = 5;
    d.linhasGrid = 5;
    d.matrizTiles = Array.from({ length: 5 }, () => Array(5).fill(0));
    d.matrizTiles[1][1] = 1;
    window.terreno = { tipoEm: () => 'floor', estadosEm: () => [], blockTypeEm: () => 0 };
    const mover = jogador('pikachu', 990);
    const semSkill = jogador('pikachu', 0);
    const escavador = jogador('palkia', 990);
    window.player = mover;
    window.listaAliados = [];
    window.listaInimigos = [];
    assert(d.verificarChaoCaminhavel(0, 1) === true, 'tile livre continua navegavel');
    assert(d.verificarChaoCaminhavel(1, 1) === false, 'parede bloqueia quem nao tem absolute_mover');
    window.player = escavador;
    assert(d.verificarChaoCaminhavel(1, 1) === true, 'absolute_mover atravessa parede no motor');
    window.player = mover;

    d.matrizTiles[1][1] = 0;
    d.terrenoTipo = (x, y) => (x === 2 && y === 1 ? 'lava' : 'floor');
    assert(d.verificarChaoCaminhavel(2, 1) === false,
        'o motor bloqueia lava com lava_evader');
    window.player = semSkill;
    assert(d.verificarChaoCaminhavel(2, 1) === true,
        'o motor atravessa lava sem lava_evader');
    window.player = mover;

    const armadilhas = Object.create(null);
    d.obterArmadilha = (x, y) => armadilhas[x + ',' + y] || null;
    d.removerArmadilha = (x, y) => { delete armadilhas[x + ',' + y]; return true; };
    const te = window.trapEngine;
    te._som = () => {};
    te._emitirVfx = () => {};
    let efeitos = 0;
    te._aplicarEfeito = () => { efeitos++; };
    te.sincronizarLista = () => {};
    const vidente = jogador('pikachu', 990);
    armadilhas['2,0'] = { id: 'trap_poison', x: 2, y: 0, revealed: false, owner: 'none' };
    assert(te.pisar(vidente, 2, 0) === null && efeitos === 0
        && armadilhas['2,0'].revelada === true,
        'trap_seer revela a armadilha sem ativar o efeito no motor');
    const destrutor = jogador('bulbasaur', 990);
    armadilhas['3,0'] = { id: 'trap_poison', x: 3, y: 0, revealed: false, owner: 'none' };
    aleatorio = 0.1;
    assert(te.pisar(destrutor, 3, 0) === null && efeitos === 0 && !armadilhas['3,0'],
        'trap_buster remove a armadilha antes do efeito');
    aleatorio = 0.1;

    const codigoArremesso = fs.readFileSync(path.join(ROOT, 'src/world/itensChao.js'), 'utf8');
    assert(codigoArremesso.includes("aplicar('trajetoriaAtaque'"),
        'itensChao.js consulta trajetoriaAtaque no arremesso');
    const codigoIA = fs.readFileSync(path.join(ROOT, 'src/entities/pokemonai.js'), 'utf8');
    assert(codigoIA.includes("aplicar('terrenoPassagem'"),
        'pokemonai.js consulta terrenoPassagem nas decisoes de passo');

    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    assert(html.includes('src/core/iqSkillsHooks.js?v=20261129_iq_f3_practice_swinger_review'),
        'jogo.html atualiza cache-busting de iqSkillsHooks.js');
    assert(html.includes('src/world/dungeon.js?v=20261129_iq_f3_terreno'),
        'jogo.html atualiza cache-busting de dungeon.js');
    assert(html.includes('src/world/trapEngine.js?v=20261129_iq_f3_terreno'),
        'jogo.html atualiza cache-busting de trapEngine.js');
    assert(html.includes('src/entities/pokemonai.js?v=20261129_iq_f3_terreno'),
        'jogo.html atualiza cache-busting de pokemonai.js');
    assert(html.includes('src/entities/entidades.js?v=20261129_iq_f3_terreno'),
        'jogo.html atualiza cache-busting de entidades.js');
    assert(html.includes('src/combat/statusEngine.js?v=20261129_iq_f3_terreno'),
        'jogo.html atualiza cache-busting de statusEngine.js');
}
