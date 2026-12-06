// Teste headless da F3 Task 4: hooks de combate, acerto, critico e estagios.
// Uso: node tools/test_iq_hooks_combate_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let aleatorio = 0.1;
Math.random = () => aleatorio;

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
    'data/skill_stats_auto_data.js',
    'data/skill_learnsets_data.js',
    'data/monsters_gen1_data.js',
    'data/monster_stats_data.js',
    'data/growth_tables_data.js',
    'src/data/speciesData.js',
    'src/combat/SkillData.js',
    'data/gen1_intrinsics_data.js',
    'data/gen1_species_intrinsics.js',
    'data/skills_emitter_fx_data.js',
    'src/combat/combate.js',
    'src/combat/statStages.js',
    'src/combat/skillSchema.js',
    'src/combat/SkillLogic.js',
    'src/combat/abilities.js',
    'src/entities/aiChoices.js'
].forEach(load);

const hooks = window.iqSkillsHooks;
assert(!!hooks, 'registrador de hooks carregado');

if (hooks) {
    console.log('--- registro dos hooks ---');
    const esperados = {
        type_advantage_master: 'calcularCritico',
        sharpshooter: 'calcularCritico',
        critical_dodger: 'calcularCritico',
        erratic_player: 'eficacia',
        concentrator: 'estagio',
        quick_dodger: 'estagio',
        clutch_performer: 'estagio',
        aggressor: 'estagio',
        defender: 'estagio',
        sure_hit_attacker: 'precisao',
        wary_fighter: 'erroAtaque',
        pp_saver: 'custoPP',
        no_charger: 'custoPP',
        multitalent: 'slotSkill',
        exclusive_move_user: 'candidatosAtaque',
        bodyguard: 'redirecionarAlvo'
    };
    for (const [skill, evento] of Object.entries(esperados)) {
        assert(!!hooks.registradas[skill] && hooks.registradas[skill].evento === evento,
            skill + ' registrado no evento ' + evento);
    }

    const ator = (nome, iq, extra = {}) => ({ nome, iq, gridX: 0, gridY: 0, hpAtual: 10, obterVidaMaxima: () => 10, ...extra });

    console.log('--- critico ---');
    const BASE_DANO = {
        nivelAtacante: 10, poderMagia: 40, categoriaAtaque: 1,
        tipoAtaque: 'NORMAL', tipo1Alvo: 'NORMAL', tipo2Alvo: 'NENHUM',
        atkFisicoUsuario: 20, defFisicaAlvo: 10, tiposAtacante: [], idGolpe: 33
    };
    const critico = (patch) => window.combate.calcularDanoFinal({ ...BASE_DANO, ...patch }).critico === true;
    assert(!critico({ atacanteRef: ator('aerodactyl', 0) }), 'sem sharpshooter nao ha critico');
    assert(critico({ atacanteRef: ator('aerodactyl', 260) }), 'sharpshooter usa o incremento de critico do motor');
    assert(critico({ atacanteRef: ator('absol', 105), tipoAtaque: 'FOGO', tipo1Alvo: 'PLANTA' }),
        'type_advantage_master aumenta o critico contra tipo desfavoravel');
    assert(!critico({ alvoRef: ator('altaria', 440), critBoost: 4 }),
        'critical_dodger anula o critico no alvo');

    console.log('--- eficacia (erratic_player) ---');
    const ef = (patch) => window.combate.calcularDanoFinal({ ...BASE_DANO, ...patch }).multiplicador;
    assert(ef({ atacanteRef: ator('absol', 0), tipoAtaque: 'FOGO', tipo1Alvo: 'PLANTA' }) === 1.5,
        'sem erratic_player a eficacia permanece canonica');
    assert(ef({ atacanteRef: ator('absol', 340), tipoAtaque: 'FOGO', tipo1Alvo: 'PLANTA' }) === 2.25,
        'erratic_player intensifica vantagem de tipo');
    assert(ef({ alvoRef: ator('absol', 340), tipoAtaque: 'NORMAL', tipo1Alvo: 'PEDRA' }) === 0.25,
        'erratic_player intensifica desvantagem de tipo tambem quando e o alvo');
    assert(ef({ alvoRef: ator('absol', 0), tipoAtaque: 'NORMAL', tipo1Alvo: 'PEDRA' }) === 0.5,
        'sem erratic_player a desvantagem permanece canonica');

    console.log('--- estagios passivos ---');
    const estagio = (quem, stat) => window.statStageEngine.obterEstagio(quem, stat);
    const agressivo = ator('absol', 220);
    assert(estagio(agressivo, 'atk') === 1 && estagio(agressivo, 'spAtk') === 1
        && estagio(agressivo, 'def') === -1 && estagio(agressivo, 'spDef') === -1,
        'aggressor aplica os quatro estagios do motor');
    const defensivo = ator('aggron', 230);
    assert(estagio(defensivo, 'def') === 1 && estagio(defensivo, 'spDef') === 1
        && estagio(defensivo, 'atk') === -1 && estagio(defensivo, 'spAtk') === -1,
        'defender aplica os estagios inversos');
    const concentrado = ator('aerodactyl', 185);
    assert(estagio(concentrado, 'acc') === 1 && estagio(concentrado, 'eva') === -1,
        'concentrator sobe acerto e reduz evasao');
    const esquivo = ator('altaria', 540);
    assert(estagio(esquivo, 'eva') === 1, 'quick_dodger sobe um nivel de evasao');
    const clutch = ator('aerodactyl', 360, { hpAtual: 1 });
    const semClutch = ator('aerodactyl', 185);
    assert(estagio(clutch, 'eva') - estagio(semClutch, 'eva') === 2,
        'clutch_performer sobe dois niveis de evasao com HP baixo');
    const base = ator('aerodactyl', 0);
    assert(estagio(base, 'eva') === 0 && estagio(base, 'atk') === 0, 'sem skills nao ha estagio passivo');
    window.statStageEngine.aplicarEstagio(base, 'atk', 1, { silencioso: true });
    assert(estagio(base, 'atk') === 1, 'estagio normal continua funcionando');

    console.log('--- precisao ---');
    const ficha = { id: 33, hitRate: 100 };
    const pBasica = window.skillLogicEngine.calcularPrecisaoEfetiva(ator('aggron', 0), base, ficha);
    const pSkill = window.skillLogicEngine.calcularPrecisaoEfetiva(ator('aggron', 500), base, ficha);
    assert(pBasica >= 100 && pSkill >= pBasica, 'precisao com sure_hit_attacker nunca e menor');
    assert(window.skillLogicEngine.calcularPrecisaoEfetiva(ator('aggron', 500), base, { id: -1, hitRate: 100 }) === 101,
        'sure_hit_attacker garante acerto do ataque basico');

    console.log('--- recuo e interceptacao ---');
    let recuou = null;
    const atirador = ator('aggron', 180, { moverPara(x, y) { recuou = [x, y]; return true; } });
    hooks.aplicar('erroAtaque', atirador, { ator: atirador, alvo: { gridX: 3, gridY: 0 } });
    assert(Array.isArray(recuou) && recuou[0] < 0, 'wary_fighter recua um passo apos errar');
    recuou = null;
    hooks.aplicar('erroAtaque', ator('aggron', 0, { moverPara(x, y) { recuou = [x, y]; return true; } }),
        { ator: base, alvo: { gridX: 3, gridY: 0 } });
    assert(recuou === null, 'sem wary_fighter o ator nao recua');

    const amigo = ator('aerodactyl', 0, { gridX: 4, gridY: 4 });
    const guardaFraco = ator('altaria', 65, { gridX: 5, gridY: 4, hpAtual: 1 });
    const contextoGuarda = { alvo: amigo, alvos: [amigo, guardaFraco] };
    hooks.aplicar('redirecionarAlvo', guardaFraco, contextoGuarda);
    assert(contextoGuarda.alvo === guardaFraco, 'bodyguard intercepta o ataque ao aliado');
    guardaFraco.hpAtual = 10;
    const contextoCheio = { alvo: amigo, alvos: [amigo, guardaFraco] };
    hooks.aplicar('redirecionarAlvo', guardaFraco, contextoCheio);
    assert(contextoCheio.alvo === amigo, 'bodyguard nao intercepta com HP cheio');

    console.log('--- PP e carga ---');
    const pp = (atorRef, idSkill, quantidade) => window.skillLogicEngine._cobrarCargas(atorRef, idSkill);
    const econômico = ator('aerodactyl', 55);
    window.skillSchema.garantirSlotSkill(econômico, 33);
    const antes = window.skillSchema.obterSlotSkill(econômico, 33).charges;
    aleatorio = 0.1;
    pp(econômico, 33);
    assert(window.skillSchema.obterSlotSkill(econômico, 33).charges === antes,
        'pp_saver permite usar o golpe sem consumir PP');
    aleatorio = 0.5;
    pp(econômico, 33);
    assert(window.skillSchema.obterSlotSkill(econômico, 33).charges === antes - 1,
        'sem pp_saver o consumo de PP permanece canonico');

    const talentoso = ator('abra', 310);
    const slotBase = window.skillSchema.obterSlotSkill(ator('abra', 0), 33);
    const slotTalento = window.skillSchema.obterSlotSkill(talentoso, 33);
    assert(slotTalento.maxCharges === slotBase.maxCharges + 1,
        'multitalent concede uma carga extra');

    const carregador = ator('absol', 570);
    window.skillSchema.garantirSlotSkill(carregador, 76);
    const cargaAntes = window.skillSchema.obterSlotSkill(carregador, 76).charges;
    aleatorio = 0.5;
    pp(carregador, 76);
    assert(window.skillSchema.obterSlotSkill(carregador, 76).charges === cargaAntes - 2,
        'no_charger consome duas cargas para descarregar no mesmo turno');
    const comum = ator('absol', 0);
    window.skillSchema.garantirSlotSkill(comum, 76);
    const comumAntes = window.skillSchema.obterSlotSkill(comum, 76).charges;
    pp(comum, 76);
    assert(window.skillSchema.obterSlotSkill(comum, 76).charges === comumAntes - 1,
        'sem no_charger a carga e de uma por turno');

    console.log('--- uso exclusivo de golpes ---');
    const IA = window.AIChoiceEngine;
    IA._ficha = (id) => ({ id, charges: 20, hitRate: 100 });
    IA.podeAtingirAgora = () => true;
    IA._bloqueadoPorVolatil = () => false;
    IA.valorMove = (atacante, alvo, ficha) => ficha.id === 0 ? 100 : 50;
    IA._catCode = () => IA.CATEGORIA_PHYSICAL;
    const escolhaBasica = IA.escolher(4, ator('aerodactyl', 0, { equipadas: [33] }), base, {}, false);
    const escolhaExclusiva = IA.escolher(4, ator('aerodactyl', 1, { equipadas: [33] }), base, {}, false);
    assert(escolhaBasica && escolhaBasica.skillId === 0, 'sem exclusive_move_user a IA pode usar o ataque basico');
    assert(escolhaExclusiva && escolhaExclusiva.skillId !== 0, 'exclusive_move_user remove o ataque basico');

    console.log('--- cache-busting ---');
    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    for (const [arquivo, versao] of [
        ['combate.js', '20261206_intrinsics_p1'],
        ['statStages.js', '20261206_intrinsics_p1'],
        ['skillSchema.js', '20261129_iq_f3_combate'],
        ['SkillLogic.js', '20261206_intrinsics_p1']
    ]) {
        assert(html.includes(arquivo + '?v=' + versao),
            'jogo.html atualiza cache-busting de ' + arquivo);
    }
    assert(html.includes('entidades.js?v=20261206_fog_pmdo_canonico'),
        'jogo.html atualiza cache-busting de entidades.js');
    assert(html.includes('src/core/iqSkillsHooks.js?v=20261129_iq_f3_backlog'),
        'jogo.html atualiza cache-busting de iqSkillsHooks.js');
}