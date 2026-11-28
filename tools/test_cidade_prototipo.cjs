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
let textosDesenhados = [];
let imagensDesenhadas = [];
let manipuladorClique = null;
const ctxFalso = {
    imageSmoothingEnabled: true,
    fillStyle: '', font: '',
    fillRect() {}, beginPath() {}, arc() {}, fill() {},
    fillText(texto) { textosDesenhados.push(String(texto)); },
    drawImage(imagem, x, y, w, h) { imagensDesenhadas.push({ src: imagem.src, x, y, w, h }); }
};
const canvasFalso = {
    width: 640, height: 480,
    getContext() { return ctxFalso; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 640, height: 480 }; },
    addEventListener(nome, funcao) { if (nome === 'pointerdown') manipuladorClique = funcao; }
};
global.document = {
    addEventListener() {},
    getElementById() { return canvasFalso; },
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
    const blocos = [...html.matchAll(/<script(?: id="logica-cidade")?>([\s\S]*?)<\/script>/g)]
        .map(m => m[1]);
    if (blocos.length === 2) {
        (0, eval)(blocos[1] + '\n//# sourceURL=tela-cidade');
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
        const c = window.__cidade.criarEstado(20261128);
        const ouroAntes = c.ouro;
        assert(window.__cidade.regraComprarItem(c, 'seed_reviver') === true,
            'comprar item do catalogo canonico e permitido');
        assert(c.ouro === ouroAntes - 500 && c.bolsa.seed_reviver === 1
            && c.catalogo.length === 9,
            'compra debita o preco da linha e remove a linha');
        assert(window.__cidade.regraComprarItem(c, 'food_banana') === true
            && c.bolsa.food_banana === 1 && c.catalogo.length === 8,
            'cada compra remove apenas uma linha');
        const m = window.__cidade.criarEstado(20261128);
        assert(window.__cidade.regraComprarItem(m, 2) === true
            && m.bolsa.ammo_stick === 9 && m.ouro === 5000 - 45,
            'entrega nove unidades e cobra o preco da linha');
        assert(window.__cidade.regraComprarItem(m, 'seed_ice') === true
            && m.bolsa.seed_ice === 1,
            'entrega uma unidade para Amount zero');
        const antesCompra = JSON.stringify({ ouro: m.ouro, bolsa: m.bolsa, catalogo: m.catalogo });
        assert(window.__cidade.regraComprarItem(m, 'evo_fire_stone') === false,
            'item fora do catalogo nao pode ser comprado');
        assert(JSON.stringify({ ouro: m.ouro, bolsa: m.bolsa, catalogo: m.catalogo }) === antesCompra,
            'compra recusada nao altera ouro, bolsa ou catalogo');
        const pv = window.__cidade.criarEstado(12345);
        assert(window.__cidade.regraComprarItem(pv, 'berry_oran') === true
            && pv.bolsa.berry_oran === 2 && pv.ouro === 5000 - 80,
            'compra da berry_oran canonica debita 80');
        assert(window.__cidade.regraVenderItem(pv, 'berry_oran') === true
            && pv.bolsa.berry_oran === 1 && pv.ouro === 5000 - 80 + 50,
            'venda da berry_oran credita o preco da tabela de venda');
        assert(window.__cidade.regraVenderItem(pv, 'wand_lure') === false,
            'item comprado fora da tabela de venda nao e vendavel');

        assert(window.__cidade.CATEGORIAS_LOJA
            && window.__cidade.CATEGORIAS_LOJA.essenciais.length === 9
            && window.__cidade.CATEGORIAS_LOJA.especiais.length === 5,
            'as tabelas canonicas sao exportadas');
        assert(typeof window.__cidade.gerarCatalogo === 'function'
            && typeof window.__cidade.sementeDoDia === 'function',
            'o gerador canonico de catalogo existe');
        const catRef = window.__cidade.gerarCatalogo(20261128);
        assert(catRef.length === 10, 'a semente 20261128 gera dez linhas');
        assert(JSON.stringify(catRef) === JSON.stringify(window.__cidade.gerarCatalogo(20261128)),
            'mesma semente gera o mesmo catalogo');
        assert(JSON.stringify(catRef) !== JSON.stringify(window.__cidade.gerarCatalogo(12345)),
            'sementes diferentes geram catalogos diferentes');
        assert(catRef[0].id === 'seed_reviver' && catRef[0].preco === 500
            && catRef[0].quantidade === 0 && catRef[0].categoria === 'essenciais',
            'a primeira linha da referencia vem de ESSENTIALS');
        assert(catRef.filter(l => l.categoria === 'essenciais').length === 2
            && catRef.filter(l => l.categoria === 'municoes').length === 2
            && catRef.filter(l => l.categoria === 'utilitarios').length === 3
            && catRef.filter(l => l.categoria === 'orbes').length === 1
            && catRef.filter(l => l.categoria === 'especiais').length === 2,
            'as contagens por categoria seguem EndDayCycle');
        assert(catRef[8].id === 'orb_escape' && catRef[9].id === 'orb_escape',
            'duplicatas viram linhas separadas');
        const catSete = window.__cidade.gerarCatalogo(7);
        assert(catSete.some(l => l.id === 'key' && l.quantidade === 3 && l.preco === 4000),
            'especiais preservam Amount e Price do PMDO');
        assert(String(window.__cidade.sementeDoDia()).length === 8,
            'a semente padrao e a data local em oito digitos');
        assert(JSON.stringify(window.__cidade.criarEstado(20261128).catalogo) === JSON.stringify(catRef),
            'criarEstado com semente fixa usa o catalogo gerado');
        assert(window.__cidade.PRECO_VENDA
            && Object.keys(window.__cidade.PRECO_VENDA).length === 12,
            'a tabela de venda cobre os doze itens com preco canonico');
        assert(window.__cidade.PRECO_VENDA.loot_heart_scale === 100
            && window.__cidade.PRECO_VENDA.xcl_element_fire_silk === 800
            && window.__cidade.PRECO_VENDA.xcl_element_water_gem === 1600,
            'os precos de venda vem do dado do PMDO');
        const v = window.__cidade.criarEstado();
        const ouroV = v.ouro;
        assert(window.__cidade.regraVenderItem(v, 'loot_heart_scale') === true, 'vende escala');
        assert(v.ouro === ouroV + 100 && v.bolsa.loot_heart_scale === 9,
            'vender escala credita 100 e debita uma unidade');
        assert(window.__cidade.regraVenderItem(v, 'xcl_element_fire_dust') === true, 'vende material');
        assert(v.ouro === ouroV + 900 && v.bolsa.xcl_element_fire_dust === 0,
            'vender material credita 800 e debita uma unidade');
        const antesRecusa = JSON.stringify({ ouro: v.ouro, bolsa: v.bolsa, time: v.time, caixas: v.caixas });
        assert(window.__cidade.regraVenderItem(v, 'xcl_element_fire_gem') === false, 'sem quantidade');
        assert(window.__cidade.regraVenderItem(v, 'box_deluxe') === false,
            'item sem preco nao pode ser vendido');
        assert(JSON.stringify({ ouro: v.ouro, bolsa: v.bolsa, time: v.time, caixas: v.caixas }) === antesRecusa,
            'recusa na venda nao altera ouro, bolsa, time ou caixas');
        const semOuro = window.__cidade.criarEstado(20261128);
        semOuro.ouro = 5;
        const bolsaAntes = JSON.stringify(semOuro.bolsa);
        const catalogoAntes = JSON.stringify(semOuro.catalogo);
        assert(window.__cidade.regraComprarItem(semOuro, 'seed_reviver') === false,
            'compra sem ouro e recusada');
        assert(JSON.stringify(semOuro.bolsa) === bolsaAntes
            && JSON.stringify(semOuro.catalogo) === catalogoAntes && semOuro.ouro === 5,
            'compra sem ouro nao altera estado');
        assert(window.__cidade.regraVenderItem(c, 'food_apple_huge') === false,
            'venda sem item e recusada');
        assert(c.registro.some(m => /item/.test(m) || /ouro/.test(m)),
            'negativas registram o motivo');
        const fora = window.__cidade.criarEstado();
        fora.bolsa.item_inexistente = 1;
        const ouroFora = fora.ouro;
        assert(window.__cidade.regraVenderItem(fora, 'item_inexistente') === false,
            'venda com item fora do catalogo e recusada');
        assert(fora.ouro === ouroFora && Number.isFinite(fora.ouro),
            'venda fora do catalogo nao corrompe o ouro');
    }

    const retrato = e => JSON.stringify({
        ouro: e.ouro, bolsa: e.bolsa, time: e.time, caixas: e.caixas
    });

    const e0 = window.__cidade.criarEstado();
    assert(e0.bolsa.loot_heart_scale === 10, 'o estado comeca com dez escalas de coracao');
    assert(Array.isArray(e0.caixas) && e0.caixas.length === 3, 'ha tres caixas para avaliar');
    assert(Array.isArray(e0.time[0].golpes) && e0.time[0].golpes.length === 2,
        'o time traz os golpes atuais');
    assert(e0.time.every(a => a.esquecidos === undefined),
        'o time nao traz golpes esquecidos');
    assert(window.__cidade.BOOSTS === undefined && window.__cidade.TMS === undefined,
        'sucos e TM generico sairam da API');
    assert(typeof window.__cidade.regraMisturarSuco !== 'function'
        && typeof window.__cidade.regraComprarTm !== 'function',
        'as regras antigas de suco e TM sairam da API');

    assert(typeof window.__cidade.regraRelembrar === 'undefined',
        'a API nao expoe regraRelembrar');
    assert(typeof window.__cidade.regraEsquecer === 'undefined',
        'a API nao expoe regraEsquecer');
    const limpo = window.__cidade.criarEstado();
    assert(limpo.time.every(a => a.esquecidos === undefined),
        'o estado nao guarda golpes esquecidos');
    const tutorPorAliado = window.__cidade.TUTOR_POR_ALIADO;
    assert(window.__cidade.TUTOR.bite === 3 && window.__cidade.TUTOR.metal_claw === 2
        && window.__cidade.TUTOR.crunch === 4 && window.__cidade.TUTOR.detect === 5,
        'os custos da amostra seguem common_tutor.lua');
    assert(tutorPorAliado !== undefined
        && tutorPorAliado.Charmander.length === 4
        && tutorPorAliado.Eevee.length === 4
        && tutorPorAliado.Rattata.length === 4,
        'cada aliado tem quatro golpes tutoraveis');
    assert(tutorPorAliado !== undefined
        && !tutorPorAliado.Charmander.includes('swift')
        && !tutorPorAliado.Eevee.includes('bite'),
        'a amostra e filtrada pela learnset da especie');
    const foraLearnset = window.__cidade.criarEstado();
    const antesFora = retrato(foraLearnset);
    assert(window.__cidade.regraEnsinar(foraLearnset, 1, 'bite') === false,
        'golpe fora da learnset da especie e recusado');
    assert(retrato(foraLearnset) === antesFora,
        'golpe fora da learnset nao altera ouro, bolsa, time ou caixas');
    if (typeof window.__cidade.regraEnsinar !== 'function') {
        assert(false, 'o tutor do blaziken expoe regraEnsinar');
    } else {
        const t = window.__cidade.criarEstado();
        assert(window.__cidade.regraEnsinar(t, 1, 'detect') === true, 'ensinar detect consome cinco escalas');
        assert(t.bolsa.loot_heart_scale === 5 && t.time[1].golpes.includes('detect'),
            'o custo do tutor e pago em escalas de coracao');
        t.bolsa.loot_heart_scale = 0;
        const antesSemEscalas = retrato(t);
        assert(window.__cidade.regraEnsinar(t, 0, 'metal_claw') === false, 'ensinar sem escalas e recusado');
        assert(retrato(t) === antesSemEscalas, 'ensinar sem escalas nao altera ouro, bolsa, time ou caixas');
        assert(window.__cidade.regraEnsinar(t, 0, 'golpe_inventado') === false, 'golpe fora do tutor e recusado');
        assert(retrato(t) === antesSemEscalas, 'golpe fora do tutor nao altera ouro, bolsa, time ou caixas');

        const jaSabe = window.__cidade.criarEstado();
        jaSabe.time[0].golpes.push('bite');
        const antesJaSabe = retrato(jaSabe);
        assert(window.__cidade.regraEnsinar(jaSabe, 0, 'bite') === false,
            'ensinar golpe ja conhecido e recusado');
        assert(retrato(jaSabe) === antesJaSabe, 'ensinar golpe conhecido nao altera o estado');
        const cheio = window.__cidade.criarEstado();
        cheio.time[0].golpes = ['ember', 'scratch', 'bite', 'swift'];
        const antesCheio = retrato(cheio);
        assert(window.__cidade.regraEnsinar(cheio, 0, 'metal_claw') === false,
            'ensinar com quatro golpes e recusado');
        assert(retrato(cheio) === antesCheio, 'ensinar sem espaco nao altera o estado');

        const seq = window.__cidade.criarEstado();
        assert(window.__cidade.regraEnsinar(seq, 0, 'bite') === true,
            'ensinar bite e permitido');
        assert(seq.time[0].golpes.filter(g => g === 'bite').length === 1,
            'o golpe aprendido nao aparece duplicado');
        assert(seq.ouro === 5000, 'ensinar nao cobra ouro');

        const semLancar = fn => {
            try { return fn(); } catch (erro) { return 'LANCOU: ' + erro.name; }
        };
        const evoluido = window.__cidade.criarEstado();
        assert(window.__cidade.regraEvoluir(evoluido, 0) === true,
            'o lider evolui para Charmeleon');
        assert(evoluido.time[0].nome === 'Charmeleon', 'a especie mudou para Charmeleon');
        assert(semLancar(() => window.__cidade.regraEnsinar(evoluido, 0, 'bite')) === true,
            'o tutor ensina ao aliado evoluido pela pre-evolucao');
        assert(evoluido.time[0].golpes.includes('bite'),
            'o golpe da pre-evolucao entra na lista do evoluido');
        const antesEvoluido = retrato(evoluido);
        assert(semLancar(() => window.__cidade.regraEnsinar(evoluido, 0, 'wish')) === false,
            'golpe de outra especie e recusado no aliado evoluido');
        assert(retrato(evoluido) === antesEvoluido,
            'recusa no aliado evoluido nao altera ouro, bolsa, time ou caixas');

        assert(window.__cidade.especieTutor('constructor') === null,
            'nome que colide com Object.prototype nao e confundido com especie');
        const colidente = window.__cidade.criarEstado();
        colidente.time[0].nome = 'constructor';
        const antesColidente = retrato(colidente);
        assert(semLancar(() => window.__cidade.regraEnsinar(colidente, 0, 'bite')) === false,
            'regra recusa golpe sem lancar para nome colidente');
        assert(retrato(colidente) === antesColidente,
            'recusa por nome colidente nao altera ouro, bolsa, time ou caixas');
    }

    if (typeof window.__cidade.regraTrocar !== 'function') {
        assert(false, 'a troca de tesouro do sableye esta exposta');
    } else {
        const s = window.__cidade.criarEstado();
        assert(window.__cidade.regraTrocar(s, 'xcl_element_fire_gem') === true,
            'troca de fogo entrega a gema');
        assert(s.bolsa.xcl_element_fire_silk === 0 && s.bolsa.xcl_element_fire_dust === 0
            && s.bolsa.xcl_element_fire_gem === 1 && s.ouro === 0,
            'a troca consome seda e po e cobra 5000 pela gema de raridade 2');
        const falha = window.__cidade.criarEstado();
        assert(window.__cidade.regraTrocar(falha, 'xcl_element_fire_globe') === false,
            'globe sem a gema exigida e recusado');
        assert(falha.ouro === 5000 && falha.bolsa.xcl_element_fire_silk === 1,
            'troca recusada nao consome tributo nem ouro');
        const semOuro = window.__cidade.criarEstado();
        semOuro.ouro = 4999;
        const antesTroca = retrato(semOuro);
        assert(window.__cidade.regraTrocar(semOuro, 'xcl_element_fire_gem') === false,
            'troca com receita completa e ouro insuficiente e recusada');
        assert(retrato(semOuro) === antesTroca,
            'troca recusada nao consome tributo nem ouro');
        const equip = window.__cidade.criarEstado();
        equip.bolsa.xcl_element_water_silk = 0;
        equip.time[0].item = 'xcl_element_water_silk';
        assert(window.__cidade.regraTrocar(equip, 'xcl_element_water_gem') === true,
            'tributo equipado satisfaz a troca');
        assert(equip.time[0].item === null, 'o tributo equipado e consumido');
    }

    if (typeof window.__cidade.regraAvaliar !== 'function') {
        assert(false, 'a avaliacao de caixas do voltorb esta exposta');
    } else {
        const v = window.__cidade.criarEstado();
        assert(window.__cidade.regraAvaliar(v, 0) === true, 'avaliar uma caixa e permitido');
        assert(v.ouro === 4850 && v.bolsa.xcl_element_fire_gem === 1 && v.caixas.length === 2,
            'a avaliacao cobra 150, entrega o conteudo e remove a caixa');
        const antesCaixa = retrato(v);
        assert(window.__cidade.regraAvaliar(v, 99) === false, 'indice de caixa invalido e recusado');
        assert(retrato(v) === antesCaixa,
            'indice invalido nao altera ouro, bolsa, time ou caixas');
        const eq = window.__cidade.criarEstado();
        assert(window.__cidade.regraAvaliar(eq, 2) === true, 'caixa equipada pode ser avaliada');
        assert(eq.time[1].item === null && eq.bolsa.xcl_element_fire_globe === 1,
            'a caixa equipada e substituida pelo conteudo');
        const pobre = window.__cidade.criarEstado();
        pobre.ouro = 149;
        assert(window.__cidade.regraAvaliar(pobre, 0) === false, 'avaliar sem ouro e recusado');
        assert(pobre.caixas.length === 3 && pobre.ouro === 149,
            'avaliacao recusada nao consome caixa nem ouro');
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
        const eq = window.__cidade.criarEstado();
        eq.bolsa.evo_fire_stone = 0;
        eq.time[1].item = 'evo_fire_stone';
        assert(window.__cidade.regraEvoluir(eq, 1) === true,
            'item equipado satisfaz a evolucao fora de dungeon');
        assert(eq.time[1].nome === 'Flareon' && eq.time[1].item === null,
            'evolucao consome o item equipado primeiro');
        assert(eq.bolsa.evo_fire_stone === 0, 'item equipado nao debita a bolsa');
    }
}

if (carregou && window.__cidade && typeof manipuladorClique === 'function') {
    function clicar(x, y) {
        textosDesenhados = [];
        imagensDesenhadas = [];
        manipuladorClique({ clientX: x, clientY: y });
    }
    function contem(trecho) { return textosDesenhados.some(t => t.includes(trecho)); }

    assert(contem('CASA DA EQUIPE'), 'tela inicial mostra o lobby');
    clicar(320, 250);
    assert(contem('KECLEON') && contem('AREA LUMINOSA'),
        'tela da cidade mostra faixas e entrada da area');
    assert(contem('KECLEON') && contem('BLAZIKEN') && contem('SABLEYE') && contem('VOLTORB'),
        'a cidade mostra os quatro atendentes');
    assert(!contem('SUCOS'), 'a Juice Shop nao aparece');
    const portrait = (caminho) => imagensDesenhadas.find(img => img.src === caminho);
    assert(!!portrait('SpriteCollab/portrait/0352/Normal.png')
        && portrait('SpriteCollab/portrait/0352/Normal.png').x === 36
        && portrait('SpriteCollab/portrait/0352/Normal.png').y === 128
        && portrait('SpriteCollab/portrait/0352/Normal.png').w === 40
        && portrait('SpriteCollab/portrait/0352/Normal.png').h === 40,
        'desenha a portrait do Kecleon na primeira faixa');
    assert(!!portrait('SpriteCollab/portrait/0257/Normal.png')
        && portrait('SpriteCollab/portrait/0257/Normal.png').x === 348
        && portrait('SpriteCollab/portrait/0257/Normal.png').y === 128
        && portrait('SpriteCollab/portrait/0257/Normal.png').w === 40
        && portrait('SpriteCollab/portrait/0257/Normal.png').h === 40,
        'desenha a portrait do Blaziken na segunda faixa');
    assert(!!portrait('SpriteCollab/portrait/0302/Normal.png')
        && portrait('SpriteCollab/portrait/0302/Normal.png').x === 36
        && portrait('SpriteCollab/portrait/0302/Normal.png').y === 208
        && portrait('SpriteCollab/portrait/0302/Normal.png').w === 40
        && portrait('SpriteCollab/portrait/0302/Normal.png').h === 40,
        'desenha a portrait do Sableye na terceira faixa');
    assert(!!portrait('SpriteCollab/portrait/0100/Normal.png')
        && portrait('SpriteCollab/portrait/0100/Normal.png').x === 348
        && portrait('SpriteCollab/portrait/0100/Normal.png').y === 208
        && portrait('SpriteCollab/portrait/0100/Normal.png').w === 40
        && portrait('SpriteCollab/portrait/0100/Normal.png').h === 40,
        'desenha a portrait do Voltorb na quarta faixa');
    assert(contem('LOJA DO KECLEON - ITENS'), 'mostra o nome da loja do Kecleon ao lado da portrait');
    assert(contem('TUTOR DO BLAZIKEN'), 'mostra o nome da loja do Blaziken ao lado da portrait');
    assert(contem('TROCA DE TESOURO DO SABLEYE'), 'mostra o nome da loja do Sableye ao lado da portrait');
    assert(contem('AVALIACAO DO VOLTORB'), 'mostra o nome da loja do Voltorb ao lado da portrait');
    clicar(400, 140);
    assert(contem('> Charmander') && contem('ember, scratch'),
        'a faixa do Blaziken abre a janela do tutor');
    clicar(320, 360);
    clicar(94, 220);
    assert(contem('Tributos na bolsa') && contem('TROCAR'),
        'a faixa do Sableye abre a janela de troca');
    clicar(320, 360);
    clicar(400, 220);
    assert(contem('Custa 150 de ouro') && contem('AVALIAR'),
        'a faixa do Voltorb abre a janela de avaliacao');
    clicar(320, 360);
    clicar(94, 140);
    assert(contem('BUY') && contem('SELL'), 'janela de itens abre sobre a cidade');
    assert(contem('BUY') && contem('SELL') && contem('COMPRAR') && !contem('VENDER'),
        'a janela abre na aba buy');
    assert(!contem('loot_heart_scale') && !contem('xcl_element_fire_silk'),
        'a buy nao mostra itens fora do catalogo do kecleon');
    const catDia = window.__cidade.criarEstado().catalogo;
    const linhaDia = catDia[0];
    assert(contem(linhaDia.id) && contem('COMPRAR'),
        'a buy mostra o primeiro item do catalogo gerado');
    assert(catDia.filter(l => textosDesenhados.some(t => t.startsWith(l.id + ' '))).length >= 9,
        'a buy desenha pelo menos nove linhas do catalogo');
    const ouroTela = 5000 - linhaDia.preco;
    clicar(304, 174);
    assert(contem('Ouro: ' + ouroTela) && contem('Comprou ' + linhaDia.id),
        'comprar na tela usa o preco da linha');
    clicar(330, 152);
    assert(contem('VENDER') && !contem('COMPRAR'), 'o botao sell troca a lista');
    assert(contem('loot_heart_scale x10 100') && contem('xcl_element_fire_silk x1 800'),
        'a sell mostra itens da bolsa com preco ao lado');
    assert(!contem('box_deluxe') && !contem('xcl_element_fire_gem x0'),
        'a sell omite itens sem preco e sem quantidade');
    clicar(304, 258);
    assert(contem('Ouro: ' + (ouroTela + 100)) && contem('loot_heart_scale x9 100'),
        'venda na tela atualiza ouro e quantidade');
    clicar(262, 152);
    assert(contem('COMPRAR') && !contem('VENDER'), 'o botao buy volta para a lista de compra');
    clicar(320, 310);
    assert(contem('LOJA DO KECLEON - ITENS') && !contem('REQUISITOS'),
        'clique na moldura da janela nao atravessa para a area');
    clicar(320, 360);
    assert(!contem('BUY') && !contem('SELL'), 'botao sair fecha a janela');
    clicar(94, 150);
    assert(contem('COMPRAR') && !contem('VENDER'), 'reabrir a janela volta para a buy');
    assert(catDia.slice(1).some(l => textosDesenhados.some(t => t.startsWith(l.id + ' ')))
        && !textosDesenhados.some(t => t.startsWith(linhaDia.id + ' ')),
        'reabrir nao troca a lista');
    clicar(320, 360);
    clicar(400, 140);
    assert(contem('> Charmander') && contem('ember, scratch'), 'a janela do tutor abre');
    assert(contem('> Charmander') && contem('ember, scratch'), 'o lider ja vem selecionado');
    assert(!contem('RELEMBRAR') && !contem('ESQUECER'),
        'a janela do tutor nao mostra relembrar nem esquecer');
    assert(contem('METAL CLAW 2') && contem('BITE 3') && contem('COUNTER 4')
        && contem('CRUNCH 4'), 'a direita mostra a amostra de Charmander');
    assert(!contem('SWIFT 5'), 'swift nao aparece para Charmander');
    clicar(500, 100);
    assert(contem('TUTOR DO BLAZIKEN') && !contem('REQUISITOS'),
        'clique na moldura do tutor nao atravessa para a area');
    clicar(200, 218);
    assert(contem('TUTOR DO BLAZIKEN') && contem('> Eevee') && contem('tackle, tail_whip'),
        'clicar no card de Eevee troca a selecao sem fechar a janela');
    assert(contem('COVET 2') && contem('CHARM 3') && contem('WISH 4')
        && contem('DETECT 5'), 'a direita mostra a amostra de Eevee');
    assert(!contem('METAL CLAW 2'), 'golpes de Charmander nao aparecem para Eevee');
    clicar(200, 270);
    assert(contem('> Rattata') && contem('tackle') && contem('FURY SWIPES 2')
        && contem('ME FIRST 2') && !contem('WISH 4'),
        'clicar no card de Rattata atualiza a coluna direita');
    clicar(400, 160);
    assert(contem('tackle, fury_swipes'),
        'o clique num golpe ensina ao aliado selecionado');
    assert(contem('TUTOR DO BLAZIKEN'), 'a janela permanece aberta apos ensinar');
    clicar(200, 166);
    clicar(400, 200);
    assert(contem('> Charmander') && contem('ember, scratch, bite'),
        'o card do lider volta a selecao e o golpe e ensinado');
    clicar(320, 360);
    clicar(94, 220);
    assert(contem('Tributos na bolsa') && contem('TROCAR'), 'a janela da troca abre');
    clicar(320, 360);
    clicar(400, 220);
    assert(contem('Custa 150 de ouro') && contem('AVALIAR'), 'a janela da avaliacao abre');
    assert(!contem('xcl_element_fire_gem'),
        'a janela nao revela o conteudo da caixa antes da avaliacao');
    clicar(320, 360);
    assert(!contem('AVALIAR') && !contem('BUY'), 'botao sair fecha a janela');
    clicar(320, 310);
    assert(contem('ALIADOS') && contem('REQUISITOS'), 'area luminosa abre sem janela');
    clicar(178, 148);
    assert(contem('evoluiu para Charmeleon'), 'evolucao aparece no registro da tela');
    clicar(500, 440);
    assert(contem('CIDADE'), 'volta da area para a cidade');
    clicar(400, 140);
    assert(contem('> Charmeleon') && contem('METAL CLAW 2') && contem('BITE 3'),
        'o aliado evoluido mostra a amostra da pre-evolucao');
    clicar(320, 360);
    clicar(88, 440);
    assert(contem('CASA DA EQUIPE'), 'o botao da cidade volta ao lobby');
} else {
    assert(false, 'a camada de tela carregou com stub de canvas');
}
