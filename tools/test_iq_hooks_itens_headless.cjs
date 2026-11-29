// Teste headless da F3 Task 5: hooks de item, fome, dinheiro e loja.
// Uso: node tools/test_iq_hooks_itens_headless.cjs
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
window.location = { search: '' };
window.setTimeout = () => 0;
window.setInterval = () => 0;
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
    'src/data/maxStackItensPmdo.js',
    'src/core/economiaPmdo.js',
    'src/world/fome.js',
    'src/world/itensChao.js',
    'src/world/shopSystem.js',
    'src/world/kecleonCidade.js'
].forEach(load);

const hooks = window.iqSkillsHooks;
assert(!!hooks, 'registrador de hooks carregado');

// Um ator simples basta: as skills so leem iq, especie e estado basico.
function ator(especie, iq, extras = {}) {
    return Object.assign({
        nome: especie, iq, gridX: 0, gridY: 0, belly: 100,
        obterVidaMaxima() { return 50; }
    }, extras);
}
function aplicar(evento, atorBase, ctx) {
    if (!hooks) return ctx;
    hooks.aplicar(evento, atorBase, ctx);
    return ctx;
}

if (hooks) {
    console.log('--- registro dos hooks ---');
    const esperados = {
        coin_watcher: 'coletarMoeda',
        survivalist: 'consumirBelly',
        energy_saver: 'tickFome',
        nature_gifter: 'efeitoItem',
        haggler: 'precoLoja',
        power_pitcher: 'danoArremesso',
        pierce_hurler: 'trajetoriaArremesso'
    };
    for (const [skill, evento] of Object.entries(esperados)) {
        const registro = hooks.registradas[skill];
        assert(!!registro && registro.evento === evento,
            skill + ' registrado no evento ' + evento);
    }
    assert(hooks.registradas.item_master && hooks.registradas.item_master.evento === 'flagsIA',
        'item_master continua ligado a flag ItemMaster da IA');

    console.log('--- coin_watcher ---');
    const moedaSem = aplicar('coletarMoeda', ator('altaria', 149), { quantidade: 10 });
    const moedaCom = aplicar('coletarMoeda', ator('altaria', 150), { quantidade: 10 });
    assert(moedaSem.quantidade === 10, 'sem coin_watcher a moeda permanece igual');
    assert(moedaCom.quantidade > 10, 'coin_watcher aumenta a moeda encontrada');
    assert(moedaCom.quantidade === 15, 'coin_watcher usa o menor fator de aumento do motor (1.5)');

    console.log('--- survivalist ---');
    const bellySem = aplicar('consumirBelly', ator('abomasnow', 139), { quantidade: 3, id: 'seed_reviver' });
    const bellyCom = aplicar('consumirBelly', ator('abomasnow', 140), { quantidade: 3, id: 'seed_reviver' });
    assert(bellySem.quantidade === 3, 'sem survivalist o ganho de barriga eh canonico');
    assert(bellyCom.quantidade > 3, 'survivalist aumenta o ganho de barriga');
    const sujo = aplicar('consumirBelly', ator('abomasnow', 140), { quantidade: 15, id: 'food_grimy' });
    assert(sujo.resistirGrimy === true, 'survivalist resiste aos efeitos ruins da Comida Suja');

    console.log('--- energy_saver ---');
    const fomeSem = aplicar('tickFome', ator('abomasnow', 249), { quantidade: -8 });
    const fomeCom = aplicar('tickFome', ator('abomasnow', 250), { quantidade: -8 });
    assert(fomeSem.quantidade === -8, 'sem energy_saver a fome segue canonica');
    assert(fomeCom.quantidade === -4, 'energy_saver usa o menor fator de reducao do motor (0.5)');
    const lento = ator('abomasnow', 250, { belly: 100 });
    window.fome.aplicar(lento, window.iqSkillsHooks ? aplicar('tickFome', lento, { quantidade: -8 }).quantidade : -8);
    assert(lento.belly === 96, 'energy_saver reduz a drenagem real da fome na rodada');

    console.log('--- nature_gifter ---');
    const lider = ator('altaria', 900);
    const aliado1 = ator('bulbasaur', 0);
    const aliado2 = ator('squirtle', 0);
    window.player = lider;
    window.listaAliados = [aliado1, aliado2];
    const sozinho = aplicar('efeitoItem', ator('altaria', 899), { id: 'berry_oran', alvo: ator('altaria', 899), alvos: [ator('altaria', 899)] });
    assert(sozinho.alvos.length === 1, 'sem nature_gifter o efeito atinge somente o alvo');
    const presente = aplicar('efeitoItem', lider, { id: 'berry_oran', alvo: lider, alvos: [lider] });
    assert(presente.alvos.length === 3 && presente.alvos.includes(aliado1) && presente.alvos.includes(aliado2),
        'nature_gifter estende o efeito de Semente/Berry a todo o time quando o lider tem a skill');
    const naoLider = aplicar('efeitoItem', aliado1, { id: 'berry_oran', alvo: aliado1, alvos: [aliado1] });
    assert(naoLider.alvos.length === 1, 'nature_gifter so funciona para o lider');

    console.log('--- haggler ---');
    const compraSem = aplicar('precoLoja', ator('barboach', 349), { preco: 100, operacao: 'comprar' });
    const compraCom = aplicar('precoLoja', ator('barboach', 350), { preco: 100, operacao: 'comprar' });
    assert(compraSem.preco === 100, 'sem haggler o preco de compra eh canonico');
    assert(compraCom.preco === 75, 'haggler aplica o desconto de 25% ja usado no motor');
    const vendaCom = aplicar('precoLoja', ator('barboach', 350), { preco: 100, operacao: 'vender' });
    assert(vendaCom.preco === 125, 'haggler aumenta o preco de venda em 25%');

    console.log('--- power_pitcher ---');
    const danoSem = aplicar('danoArremesso', ator('abomasnow', 129), { dano: 50, id: 'ammo_stick' });
    const danoCom = aplicar('danoArremesso', ator('abomasnow', 130), { dano: 50, id: 'ammo_stick' });
    assert(danoSem.dano === 50, 'sem power_pitcher o dano do arremesso eh canonico');
    assert(danoCom.dano === 100, 'power_pitcher dobra o dano do arremesso (fator 2 do motor)');

    console.log('--- pierce_hurler ---');
    const trajSem = aplicar('trajetoriaArremesso', ator('abra', 849), { pararParede: true, pararAtor: true });
    const trajCom = aplicar('trajetoriaArremesso', ator('abra', 850), { pararParede: true, pararAtor: true });
    assert(trajSem.pararParede === true && trajSem.pararAtor === true,
        'sem pierce_hurler o arremesso para na parede e no primeiro ator');
    assert(trajCom.pararParede === false && trajCom.pararAtor === false,
        'pierce_hurler atravessa paredes e atores');

}

console.log('--- integracao com a coleta de moeda ---');
if (window.GerenciadorItensChao) {
    const ger = new window.GerenciadorItensChao();
    window.ouro = 0;
    const liderColeta = ator('altaria', 150, { gridX: 1, gridY: 1 });
    window.player = liderColeta;
    ger.itens = [{ id: 'money', isMoney: true, amount: 10, x: 1, y: 1 }];
    assert(ger.coletarDinheiroNo(1, 1) === true, 'o dinheiro no chao foi coletado');
    assert(window.ouro === 15, 'coin_watcher aumenta o ouro recebido na coleta real');
}
