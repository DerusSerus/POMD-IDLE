// Teste headless da R2 2.3 F3: NPCs com sprite no mapa da cidade.
// Uso: node tools/test_npcs_cidade_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

let falhas = 0;
function ok(condicao, mensagem) {
    if (!condicao) { console.error('FALHOU: ' + mensagem); falhas++; }
    else console.log('OK: ' + mensagem);
}
function bloco(nome, funcao) {
    try { funcao(); }
    catch (erro) { console.error('FALHOU: ' + nome + ': ' + (erro && erro.message)); falhas++; }
}
function load(rel) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) throw new Error('arquivo ausente ' + rel);
    (0, eval)(fs.readFileSync(arquivo, 'utf8') + '\n//# sourceURL=' + rel);
}
function loadSeExiste(rel) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) return false;
    load(rel);
    return true;
}

global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};
global.requestAnimationFrame = () => 0;
global.setTimeout = () => 0;
global.setInterval = () => 0;
window.animDataLoader = {
    carregar() { return Promise.resolve(null); }
};
window.hud = { enviarMensagemLog() {} };
window.ouro = 0;
window.PRECOS_ITENS_PMDO = {};
window.inventarioJogador = [];
window.listaInimigos = [{ id: 'sentinela_inimigo' }];
window.listaAliados = [{ id: 'sentinela_aliado' }];

load('src/entities/entidades.js');
load('src/data/precosItensPmdo.js');
load('src/data/maxStackItensPmdo.js');
load('src/core/economiaPmdo.js');
load('src/data/itensPmdo.js');
load('src/world/kecleonCidade.js');
load('data/npcs_wiki.js');
loadSeExiste('src/ui/npcsCidade.js');

const esperados = [
    ['kecleon', 'abrirJanelaItens'],
    ['blaziken', 'abrirJanelaTutor'],
    ['sableye', 'abrirJanelaTroca'],
    ['voltorb', 'abrirJanelaAvaliacao']
];

bloco('criacao dos quatro NPCs', () => {
    ok(!!window.npcsCidade && typeof window.npcsCidade.criar === 'function',
        'window.npcsCidade.criar existe');
    if (!window.npcsCidade || typeof window.npcsCidade.criar !== 'function') return;

    const aberturas = [];
    const janelas = {};
    for (const [, nome] of esperados) {
        janelas[nome] = () => aberturas.push(nome);
    }
    const npcs = window.npcsCidade.criar(janelas);
    ok(Array.isArray(npcs) && npcs.length === 4, 'criar devolve quatro entidades');
    if (!Array.isArray(npcs) || npcs.length !== 4) return;

    ok(npcs.map(npc => npc.id).join(',') === esperados.map(e => e[0]).join(','),
        'ids na ordem de NPCsWiki: kecleon,blaziken,sableye,voltorb');

    const spritesOk = npcs.every(npc => typeof npc.sprite === 'string'
        && npc.sprite.startsWith('SpriteCollab/sprite/'));
    ok(spritesOk, 'toda entidade tem sprite de SpriteCollab');
    ok(npcs.every(npc => Number.isFinite(Number(npc.x)) && Number.isFinite(Number(npc.y))),
        'toda entidade tem posicao numerica');
    ok(npcs.every(npc => typeof npc.acao === 'function'), 'toda entidade tem acao function');
    ok(npcs.every(npc => npc._lojistaCidade === true), 'toda entidade e _lojistaCidade');

    ok(window.listaInimigos.length === 1 && window.listaInimigos[0].id === 'sentinela_inimigo',
        'nenhum NPC entra em listaInimigos');
    ok(window.listaAliados.length === 1 && window.listaAliados[0].id === 'sentinela_aliado',
        'nenhum NPC entra em listaAliados');

    for (let i = 0; i < npcs.length; i++) {
        npcs[i].acao();
        ok(aberturas[aberturas.length - 1] === esperados[i][1],
            'acao de ' + esperados[i][0] + ' abre ' + esperados[i][1]);
    }
});

bloco('integracao com o mapa', () => {
    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    ok(/src\/ui\/npcsCidade\.js\?v=/.test(html), 'jogo.html inclui npcsCidade.js com cache-busting');
    const modo = fs.readFileSync(path.join(ROOT, 'src/ui/cidadeModo.js'), 'utf8');
    ok(modo.includes('npcsCidade.criar('), 'cidadeModo usa npcsCidade.criar no mapa');
    ok(!modo.includes('const vendedores'), 'retangulos antigos dos vendedores foram removidos');
});

if (falhas) {
    console.error('FALHOU: ' + falhas + ' verificacao(oes) de NPCs da cidade');
    process.exit(1);
}
console.log('OK: NPCs da cidade verificados');
