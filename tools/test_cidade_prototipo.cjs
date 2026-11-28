// Teste headless do prototipo da cidade (prototipo-cidade.html).
// Uso: node tools/test_cidade_prototipo.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const HTML = path.join(ROOT, 'prototipo-cidade.html');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

global.window = globalThis;
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    querySelector() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; }
};
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.requestAnimationFrame = () => {};
global.setTimeout = () => 0;
global.setInterval = () => 0;

let carregou = false;
try {
    const html = fs.readFileSync(HTML, 'utf8');
    const trecho = html.match(/<script id="logica-cidade">([\s\S]*?)<\/script>/);
    if (trecho) {
        (0, eval)(trecho[1] + '\n//# sourceURL=prototipo-cidade.html');
        carregou = true;
    }
} catch (erro) {
    console.error('FALHOU ao carregar o HTML: ' + erro.message);
}

assert(carregou && !!window.__cidade && typeof window.__cidade.criarEstado === 'function',
    'a API da cidade carregou');

if (window.__cidade) {
    const e = window.__cidade.criarEstado();
    assert(e.cena === 'lobby' && e.ouro === 5000, 'o jogo comeca no lobby com 5000 de ouro');
    assert(window.__cidade.alternarCena(e, 'cidade') === 'cidade', 'entrar na cidade muda a cena');
    assert(window.__cidade.alternarCena(e, 'area') === 'area', 'entrar na area luminosa muda a cena');
    const antes = JSON.stringify({ ouro: e.ouro, bolsa: e.bolsa, time: e.time });
    window.__cidade.alternarCena(e, 'cidade');
    assert(JSON.stringify({ ouro: e.ouro, bolsa: e.bolsa, time: e.time }) === antes,
        'voltar da area preserva estado');

    if (typeof window.__cidade.regraComprarItem !== 'function'
        || typeof window.__cidade.regraVenderItem !== 'function') {
        assert(false, 'comprar pedra de fogo e permitido');
    } else {
        const c = window.__cidade.criarEstado();
        const ouroAntes = c.ouro;
        assert(window.__cidade.regraComprarItem(c, 'evo_fire_stone') === true,
            'comprar pedra de fogo e permitido');
        assert(c.ouro === ouroAntes - 1000 && c.bolsa.evo_fire_stone === 1,
            'compra debita 1000 e acrescenta a pedra');
        assert(window.__cidade.regraVenderItem(c, 'evo_fire_stone') === true,
            'vender pedra de fogo e permitido');
        assert(c.bolsa.evo_fire_stone === 0 && c.ouro === ouroAntes,
            'venda credita Price * Amount e remove o item');
        c.ouro = 5;
        const bolsaAntes = JSON.stringify(c.bolsa);
        assert(window.__cidade.regraComprarItem(c, 'berry_oran') === false,
            'compra sem ouro e recusada');
        assert(JSON.stringify(c.bolsa) === bolsaAntes && c.ouro === 5,
            'compra sem ouro nao altera estado');
        assert(window.__cidade.regraVenderItem(c, 'food_apple_huge') === false,
            'venda sem item e recusada');
        assert(c.registro.some(m => /item/.test(m) || /ouro/.test(m)),
            'negativas registram o motivo');
    }

    if (typeof window.__cidade.regraMisturarSuco !== 'function') {
        assert(false, 'maca gera 100 EXP');
    } else {
        const s = window.__cidade.criarEstado();
        assert(window.__cidade.regraMisturarSuco(s, 'food_apple') === 100, 'maca gera 100 EXP');
        assert(window.__cidade.regraMisturarSuco(s, 'food_apple_big') === 300, 'maca grande gera 300 EXP');
        assert(s.bolsa.food_apple === 1 && s.bolsa.food_apple_big === 0,
            'a mistura consome os itens usados');
        const antes = JSON.stringify(s.bolsa);
        assert(window.__cidade.regraMisturarSuco(s, 'berry_oran') === 0, 'item fora da tabela e recusado');
        assert(JSON.stringify(s.bolsa) === antes, 'item recusado nao e consumido');
        assert(window.__cidade.regraMisturarSuco(s, 'food_apple') === 100, 'ultima maca gera 100 EXP');
        assert(window.__cidade.regraMisturarSuco(s, 'food_apple') === 0, 'sem item na bolsa nao gera boost');
    }

    if (typeof window.__cidade.regraComprarTm !== 'function') {
        assert(false, 'comprar TM Swift e permitido');
    } else {
        const t = window.__cidade.criarEstado();
        const ouroInicial = t.ouro;
        assert(window.__cidade.regraComprarTm(t, 'swift') === true, 'comprar TM Swift e permitido');
        assert(t.ouro === ouroInicial - 5 && t.tms.swift === 1, 'TM Swift custa 5 e entra na lista');
        assert(window.__cidade.regraComprarTm(t, 'metal_claw') === true, 'comprar TM Metal Claw e permitido');
        assert(t.ouro === ouroInicial - 7 && t.tms.metal_claw === 1, 'TM Metal Claw custa 2');
        t.ouro = 0;
        assert(window.__cidade.regraComprarTm(t, 'bite') === false, 'compra de TM sem ouro e recusada');
        assert(!t.tms.bite && t.ouro === 0, 'compra de TM sem ouro nao altera estado');
    }

    if (typeof window.__cidade.regraEvoluir !== 'function') {
        assert(false, 'Charmander nivel 16 evolui');
    } else {
        const v = window.__cidade.criarEstado();
        assert(window.__cidade.regraEvoluir(v, 0) === true, 'Charmander nivel 16 evolui');
        assert(v.time[0].nome === 'Charmeleon', 'a especie mudou para Charmeleon');
        v.bolsa.evo_fire_stone = 1;
        assert(window.__cidade.regraEvoluir(v, 1) === true, 'Eevee evolui com pedra de fogo');
        assert(v.time[1].nome === 'Flareon' && v.bolsa.evo_fire_stone === 0,
            'a pedra e consumida na evolucao');
        assert(window.__cidade.regraEvoluir(v, 2) === false, 'Rattata nivel 10 nao evolui');
        assert(v.time[2].nome === 'Rattata', 'requisito faltante nao muda o aliado');
        v.time[0] = {
            nome: 'Eevee', nivel: 20,
            req: { tipo: 'item', item: 'evo_fire_stone', destino: 'Flareon' },
            item: 'evo_harmony_scarf'
        };
        v.bolsa.evo_fire_stone = 1;
        assert(window.__cidade.regraEvoluir(v, 0) === false, 'scarf bloqueia a evolucao');
        assert(v.bolsa.evo_fire_stone === 1, 'scarf bloqueado nao consome o item');
        assert(window.__cidade.alternarCena(v, 'cidade') === 'cidade', 'a area devolve para a cidade');
    }
}
