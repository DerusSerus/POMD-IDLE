// Teste headless da cena e das janelas da cidade integrada ao canvas do jogo.
// Uso: node tools/test_cidade_modo_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const errosCarregamento = [];
global.window = globalThis;
global.location = { search: '' };
global.IMAGEM_GROUND_QUEBRADA = false;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 40; this.naturalHeight = 40; }
    set src(v) {
        this._src = v;
        if (/luminous_spring\.png$/.test(v)) {
            const tam = global.IMAGEM_GROUND_QUEBRADA ? 0 : 600;
            this.naturalWidth = tam;
            this.naturalHeight = tam;
        }
    }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, classList: { toggle() {} }, appendChild() {}, set innerText(v) {}, get innerText() { return ''; } }),
    addEventListener: () => {}
};
global.navigator = {};
global.hud = { enviarMensagemLog() {}, atualizarHPDisplay() {} };
global.audio = { tocar() {}, play() {} };
global.requestAnimationFrame = () => 0;
global.setTimeout = () => 0;
global.setInterval = () => 0;

function load(file) {
    try {
        const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
        (0, eval)(code + '\n//# sourceURL=' + file);
    } catch (erro) {
        errosCarregamento.push(file + ': ' + erro.message);
    }
}

const codigoKecleon = fs.readFileSync(path.join(ROOT, 'src/world/kecleonCidade.js'), 'utf8');
const idsLoja = [...new Set([...codigoKecleon.matchAll(/id:\s*'([a-z0-9_]+)'/g)].map(m => m[1]))];
const idsCidade = ['box_deluxe', 'evo_fire_stone', 'evo_harmony_scarf', 'xcl_element_fire_silk'];
window.ITENS_PMDO = Object.fromEntries([...new Set([...idsLoja, ...idsCidade])]
    .map(id => [id, { sprite: id, nomePt: 'Nome ' + id }]));
window.PRECOS_ITENS_PMDO = {};
window.ouro = 5000;
window.inventarioJogador = [];
window.player = {
    nome: 'charmander', nivel: 16, equipadoItem: null,
    learnedSkillIds: [52, 10], equipadas: [52, 10, null, null]
};
window.listaAliados = [];

load('src/data/maxStackItensPmdo.js');
load('src/core/economiaPmdo.js');
load('src/world/cidadeRegras.js');
load('data/evolucoes_pmdo.js');
load('data/skills_battle_data_data.js');
load('src/world/kecleonCidade.js');
load('src/world/cidadeEstado.js');
load('data/npcs_wiki.js');
load('src/ui/npcsCidade.js');
load('src/ui/cidadeModo.js');

let total = 0;
let falhas = 0;
function check(cond, msg) {
    total++;
    if (cond) console.log('OK: ' + msg);
    else { falhas++; console.error('FALHOU: ' + msg); }
}
if (errosCarregamento.length) console.error('CARREGAMENTO: ' + errosCarregamento.join(' | '));

check(!!window.CidadeModo && typeof window.CidadeModo.criar === 'function',
    'a API da cena da cidade carregou');

if (window.CidadeModo && typeof window.CidadeModo.criar === 'function') {
    let textos = [];
    let textosPosicionados = [];
    let imagens = [];
    let bordas = [];
    let retangulos = [];
    let chamadasBorda = [];
    let arcos = [];
    const ctx = {
        imageSmoothingEnabled: true,
        fillStyle: '', font: '', strokeStyle: '', lineWidth: 0, globalAlpha: 1,
        fillRect(x, y, w, h) { retangulos.push({ x, y, w, h, cor: ctx.fillStyle, alpha: ctx.globalAlpha }); },
        beginPath() {}, arc(x, y, r) { arcos.push({ x, y, r }); }, fill() {},
        fillText(texto, x, y) {
            textos.push(String(texto));
            textosPosicionados.push({ texto: String(texto), x, y });
        },
        strokeRect(x, y, w, h) {
            bordas.push({ tipo: 'stroke', x, y, w, h, cor: ctx.strokeStyle, largura: ctx.lineWidth });
        },
        drawImage(imagem) {
            const args = Array.prototype.slice.call(arguments, 1);
            imagens.push({
                src: imagem.src, argc: arguments.length, args,
                x: args[0], y: args[1], w: args[2], h: args[3], alpha: ctx.globalAlpha
            });
        }
    };
    const canvas = {
        width: 640, height: 480,
        getContext() { return ctx; },
        getBoundingClientRect() { return { left: 0, top: 0, width: 640, height: 480 }; },
        addEventListener() {}
    };
    const cidade = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: window.CidadeEstado.criar()
    });

    const temTexto = trecho => textos.some(t => t.includes(trecho));
    const limpar = () => {
        textos = []; textosPosicionados = []; imagens = []; bordas = []; retangulos = []; chamadasBorda = []; arcos = []; cidade.desenhar();
    };

    check(cidade.modo === 'cidade', 'a cena comeca no modo cidade');
    limpar();
    check(temTexto('CIDADE'), 'o titulo CIDADE e desenhado');
    check(temTexto('LOJA DO KECLEON - ITENS'), 'a faixa do Kecleon e desenhada');
    check(temTexto('TUTOR DO BLAZIKEN'), 'a faixa do Blaziken e desenhada');
    check(temTexto('TROCA DE TESOURO DO SABLEYE'), 'a faixa do Sableye e desenhada');
    check(temTexto('AVALIACAO DO VOLTORB'), 'a faixa do Voltorb e desenhada');
    check(temTexto('AREA LUMINOSA'), 'a Area Luminosa e desenhada');
    check(temTexto('VOLTAR AO LOBBY'), 'o botao de voltar ao lobby e desenhado');

    const esperados = [
        { src: 'SpriteCollab/portrait/0352/Normal.png', x: 36, y: 128 },
        { src: 'SpriteCollab/portrait/0257/Normal.png', x: 348, y: 128 },
        { src: 'SpriteCollab/portrait/0302/Normal.png', x: 36, y: 208 },
        { src: 'SpriteCollab/portrait/0100/Normal.png', x: 348, y: 208 }
    ];
    for (const esperado of esperados) {
        check(imagens.some(img => img.src === esperado.src && img.x === esperado.x
            && img.y === esperado.y && img.w === 40 && img.h === 40),
        'a portrait ' + esperado.src + ' e desenhada em 40x40 na posicao correta');
    }

    check(cidade.clicar(400, 140) === true, 'o clique no tutor encontra uma regiao');
    limpar();
    check(cidade.janela === 'tutor', 'a janela do tutor abriu');
    check(temTexto('> Charmander'), 'o tutor mostra o aliado selecionado');
    check(temTexto('ember, scratch'), 'o tutor mostra os golpes atuais do aliado');
    cidade.clicar(94, 140);
    limpar();
    check(temTexto('> Charmander'), 'com a janela aberta, a cidade nao troca de janela');

    cidade.clicar(320, 360);
    limpar();
    check(cidade.janela === null, 'SAIR fecha a janela');
    cidade.clicar(94, 220);
    limpar();
    check(cidade.janela === 'troca', 'o clique na faixa do Sableye abre a troca');
    check(temTexto('Tributos na bolsa') && temTexto('TROCAR'), 'a janela da troca mostra os tributos');
    cidade.clicar(320, 360);
    cidade.clicar(400, 220);
    limpar();
    check(cidade.janela === 'avaliacao', 'o clique na faixa do Voltorb abre a avaliacao');
    check(temTexto('Custa 150 de ouro') && temTexto('AVALIAR'), 'a janela da avaliacao mostra o custo');

    cidade.clicar(320, 360);
    cidade.clicar(94, 140);
    cidade.clicar(320, 360);
    cidade.clicar(320, 310);
    limpar();
    check(cidade.modo === 'area', 'a Area Luminosa troca o modo para area');
    check(temTexto('VOLTAR A CIDADE'), 'a area mostra o botao de voltar');
    check(!temTexto('EVOLUCAO'), 'a area nao mostra mais o rotulo central EVOLUCAO');
    check(arcos.length === 0, 'a area nao desenha mais o circulo central');
    cidade.clicar(528, 440);
    limpar();
    check(cidade.modo === 'cidade', 'VOLTAR A CIDADE retorna ao modo cidade');

    cidade.clicar(88, 440);
    check(cidade.pediuVoltarAoLobby === true, 'VOLTAR AO LOBBY sinaliza o retorno');

    // Nomes legiveis dos itens nas janelas da cidade.
    window.inventarioJogador = [{ id: 'food_apple', qtd: 2 }];
    window.listaAliados = [{ nome: 'eevee', nivel: 20, equipadoItem: null,
        learnedSkillIds: [], equipadas: [] }];
    const estadoNomes = window.CidadeEstado.criar();
    estadoNomes.catalogo = [{ id: 'food_apple', quantidade: 1, preco: 50, categoria: 'loja' }];
    const cidadeNomes = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: estadoNomes
    });
    const limparNomes = () => {
        textos = []; textosPosicionados = []; imagens = []; bordas = []; retangulos = []; chamadasBorda = []; cidadeNomes.desenhar();
    };
    const semIdCrudo = id => !textos.some(t => t.startsWith(id + ' x'));

    cidadeNomes.clicar(94, 140);
    limparNomes();
    check(temTexto('Nome food_apple'), 'a aba BUY mostra o nome legivel do item');
    check(semIdCrudo('food_apple'), 'a aba BUY nao mostra o ID cru do item');

    cidadeNomes.clicar(330, 152);
    limparNomes();
    check(temTexto('Nome food_apple'), 'a aba SELL mostra o nome legivel do item');
    check(semIdCrudo('food_apple'), 'a aba SELL nao mostra o ID cru do item');

    cidadeNomes.clicar(320, 360);
    cidadeNomes.clicar(94, 220);
    limparNomes();
    check(temTexto('Nome xcl_element_fire_silk'), 'a troca mostra o nome legivel do requisito');
    check(!textos.some(t => t.startsWith('xcl_element_fire_silk +')),
        'a troca nao mostra o ID cru do requisito');

    cidadeNomes.clicar(320, 360);
    cidadeNomes.clicar(400, 220);
    limparNomes();
    check(temTexto('Nome box_deluxe'), 'a avaliacao mostra o nome legivel da caixa');
    check(!textos.some(t => t === 'box_deluxe'), 'a avaliacao nao mostra o ID cru da caixa');

    cidadeNomes.clicar(320, 360);
    cidadeNomes.clicar(320, 310);
    cidadeNomes.clicar(100, 220);
    limparNomes();
    check(temTexto('Nome evo_fire_stone'),
        'a Area Luminosa mostra o nome legivel do item de evolucao');
    check(temTexto('Nome evo_harmony_scarf'),
        'a Area Luminosa mostra o nome legivel da excecao');

    // Borda identica a da bolsa e dos moves.
    delete window.menuBolsa;
    delete window.menuHabilidades;
    delete window.menuBau;
    const cidadeBorda = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: window.CidadeEstado.criar()
    });
    const limparBorda = () => {
        textos = []; textosPosicionados = []; imagens = []; bordas = []; retangulos = []; chamadasBorda = []; cidadeBorda.desenhar();
    };
    const faixas = [
        [24, 112, 280, 72], [336, 112, 280, 72],
        [24, 192, 280, 72], [336, 192, 280, 72]
    ];
    limparBorda();
    for (const [x, y, w, h] of faixas) {
        check(bordas.some(b => b.tipo === 'stroke' && b.x === x + 1 && b.y === y + 1
            && b.w === w - 2 && b.h === h - 2), 'a faixa (' + x + ',' + y + ') recebe a borda');
    }
    check(bordas.every(b => b.cor === '#2fa84f' && b.largura === 2),
        'a borda de fallback usa a cor e a espessura da bolsa');

    cidadeBorda.clicar(94, 140);
    limparBorda();
    check(bordas.some(b => b.tipo === 'stroke' && b.x === 113 && b.y === 73
        && b.w === 414 && b.h === 334), 'a janela da loja recebe a borda');

    const imagemBorda = { src: 'MenuBorder.png', complete: true, naturalWidth: 24, naturalHeight: 24 };
    window.menuBolsa = {
        bordaEstilo: 2, bordaFlash: 1, tamanhoTileUI: 8,
        img: { borda: imagemBorda },
        desenhar9Patch(ctx9, img, x, y, w, h, ox, oy) {
            chamadasBorda.push({ ctx: ctx9, img, x, y, w, h, ox, oy });
        }
    };
    limparBorda();
    for (const [x, y, w, h] of faixas) {
        check(chamadasBorda.some(c => c.x === x && c.y === y && c.w === w && c.h === h
            && c.ox === 48 && c.oy === 24 && c.img === imagemBorda && c.ctx === ctx),
        'a faixa (' + x + ',' + y + ') usa o 9-patch da bolsa');
    }
    check(chamadasBorda.some(c => c.x === 112 && c.y === 72 && c.w === 416 && c.h === 336
        && c.ox === 48 && c.oy === 24), 'a janela usa o 9-patch da bolsa');
    check(bordas.length === 0, 'com o 9-patch disponivel nao ha borda de fallback');
    delete window.menuBolsa;

    const imagemQuebrada = { src: 'MenuBorder.png', complete: true, naturalWidth: 0 };
    window.menuBolsa = {
        bordaEstilo: 2, bordaFlash: 1, tamanhoTileUI: 8,
        img: { borda: imagemQuebrada },
        desenhar9Patch(ctx9, img, x, y, w, h, ox, oy) {
            chamadasBorda.push({ ctx: ctx9, img, x, y, w, h, ox, oy });
        }
    };
    limparBorda();
    check(chamadasBorda.length === 0, 'imagem quebrada nao chama o 9-patch');
    check(bordas.some(b => b.tipo === 'stroke' && b.cor === '#2fa84f' && b.largura === 2),
        'imagem quebrada cai no fallback verde da bolsa');
    delete window.menuBolsa;

    // Os botoes de voltar usam a mesma borda verde da bolsa.
    const cidadeBotoes = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: window.CidadeEstado.criar()
    });
    const limparBotoes = () => {
        textos = []; textosPosicionados = []; imagens = []; bordas = []; retangulos = []; chamadasBorda = [];
        cidadeBotoes.desenhar();
    };
    limparBotoes();
    check(bordas.some(b => b.tipo === 'stroke' && b.x === 25 && b.y === 425
        && b.w === 126 && b.h === 30), 'o botao VOLTAR AO LOBBY recebe a borda da bolsa');
    cidadeBotoes.clicar(320, 310);
    limparBotoes();
    check(bordas.some(b => b.tipo === 'stroke' && b.x === 441 && b.y === 425
        && b.w === 174 && b.h === 30), 'o botao VOLTAR A CIDADE recebe a borda da bolsa');

    window.menuBolsa = {
        bordaEstilo: 0, bordaFlash: 0, tamanhoTileUI: 8,
        img: { borda: imagemBorda },
        desenhar9Patch(ctx9, img, x, y, w, h, ox, oy) {
            chamadasBorda.push({ ctx: ctx9, img, x, y, w, h, ox, oy });
        }
    };
    limparBotoes();
    check(chamadasBorda.some(c => c.x === 440 && c.y === 424 && c.w === 176 && c.h === 32),
        'o botao VOLTAR A CIDADE usa o 9-patch da bolsa');
    cidadeBotoes.clicar(440, 424);
    limparBotoes();
    check(chamadasBorda.some(c => c.x === 24 && c.y === 424 && c.w === 128 && c.h === 32),
        'o botao VOLTAR AO LOBBY usa o 9-patch da bolsa');
    delete window.menuBolsa;

    // Caminho canonico de nomes: helper real e idioma.
    const menuBolsaAnterior = window.menuBolsa;
    const itensAnteriores = window.ITENS_PMDO;
    load('src/data/itensPmdo.js');
    load('src/ui/menuBolsa.js');
    const estadoIdioma = window.CidadeEstado.criar();
    estadoIdioma.catalogo = [{ id: 'seed_reviver', quantidade: 1, preco: 500, categoria: 'loja' }];
    estadoIdioma.registro = ['Comprou seed_reviver por 500 de ouro'];
    const cidadeIdioma = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: estadoIdioma
    });
    const limparIdioma = () => {
        textos = []; textosPosicionados = []; imagens = []; bordas = []; retangulos = []; chamadasBorda = []; cidadeIdioma.desenhar();
    };
    window.idiomaItens = 'pt';
    cidadeIdioma.clicar(94, 140);
    limparIdioma();
    check(temTexto('Semente Reviver x1 500'), 'a loja usa o nome canonico em portugues');
    check(temTexto('Comprou Semente Reviver por 500 de ouro'),
        'o registro usa o nome canonico em portugues');
    window.idiomaItens = 'en';
    limparIdioma();
    check(temTexto('Reviver Seed x1 500'), 'a loja usa o nome canonico em ingles');
    check(temTexto('Comprou Reviver Seed por 500 de ouro'),
        'o registro usa o nome canonico em ingles');
    window.idiomaItens = 'pt';
    window.ITENS_PMDO = itensAnteriores;
    if (menuBolsaAnterior) window.menuBolsa = menuBolsaAnterior;
    else delete window.menuBolsa;

    // Rodada das melhorias pedidas: tutor, fundo, selecao e areas de clique.
    window.inventarioJogador = [{ id: 'loot_heart_scale', qtd: 10 }];
    window.listaAliados = [
        { nome: 'eevee', nivel: 20, equipadoItem: null, learnedSkillIds: [], equipadas: [] },
        { nome: 'rattata', nivel: 5, equipadoItem: null, learnedSkillIds: [], equipadas: [] }
    ];
    const estadoNovo = window.CidadeEstado.criar();
    const cidadeNova = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: estadoNovo
    });
    const limparNovo = () => {
        textos = []; textosPosicionados = []; imagens = []; bordas = []; retangulos = []; chamadasBorda = [];
        cidadeNova.desenhar();
    };

    delete window.menuBolsa;
    limparNovo();
    check(bordas.some(b => b.tipo === 'stroke' && b.x === 217 && b.y === 289
        && b.w === 206 && b.h === 50), 'o botao AREA LUMINOSA recebe a borda');

    cidadeNova.clicar(400, 140);
    limparNovo();
    check(temTexto('Escamas Coracao: 10'), 'o tutor mostra quantas Escamas Coracao o jogador tem');
    cidadeNova.clicar(338, 150);
    limparNovo();
    check(temTexto('Escamas Coracao: 8'), 'o saldo do tutor cai apos ensinar um golpe');
    cidadeNova.clicar(320, 360);

    cidadeNova.clicar(320, 310);
    limparNovo();
    check(imagens.some(img => img.src === 'assets/grounds/luminous_spring.png'
        && img.argc === 9 && Math.abs(img.x) < 0.01
        && Math.abs(img.y - 138.75) < 0.01
        && Math.abs(img.w - 600) < 0.01
        && Math.abs(img.h - 322.5) < 0.01
        && img.args[4] === 0 && img.args[5] === 64
        && img.args[6] === 640 && img.args[7] === 344),
    'a Area Luminosa desenha o ground Luminous Spring com recorte proporcional');
    check(retangulos.some(r => r.x === 0 && r.y === 64 && r.w === 640 && r.h === 344
        && r.cor === '#07101d' && Math.abs(r.alpha - 0.28) < 0.001),
    'o ground recebe um veu escuro translucido');

    global.IMAGEM_GROUND_QUEBRADA = true;
    const cidadeFallback = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: window.CidadeEstado.criar()
    });
    imagens = [];
    cidadeFallback.clicar(320, 310);
    check(imagens.some(img => img.src === 'assets/ui/pmdo/MenuBG.png'),
        'ground quebrado cai no fundo MenuBG do PMDO');
    global.IMAGEM_GROUND_QUEBRADA = false;
    check(textosPosicionados.some(t => t.x >= 424 && t.texto.includes('Charmeleon')),
        'a direita mostra o requisito do aliado selecionado');
    cidadeNova.clicar(100, 220);
    limparNovo();
    check(textosPosicionados.some(t => t.x >= 424 && t.texto.includes('Flareon')),
        'a direita troca o requisito quando outro aliado e selecionado');

    // Retratos nos cards da Area Luminosa, pelo mesmo dex canonico do gerenciador de aliados.
    window.animDataLoader = {
        obterCaminho(nome) {
            const dex = { charmander: '0004', eevee: '0133', rattata: '0019' }
                [String(nome || '').toLowerCase()];
            return dex ? 'SpriteCollab/sprite/' + dex : '';
        }
    };
    const cidadeRetratos = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: window.CidadeEstado.criar()
    });
    const limparRetratos = () => {
        textos = []; textosPosicionados = []; imagens = []; bordas = []; retangulos = []; chamadasBorda = [];
        cidadeRetratos.desenhar();
    };
    cidadeRetratos.clicar(320, 310);
    limparRetratos();
    check(imagens.some(img => img.src === 'SpriteCollab/portrait/0133/Normal.png'),
        'o card do Eevee desenha o retrato canonico na Area Luminosa');
    check(imagens.some(img => img.src === 'SpriteCollab/portrait/0019/Normal.png'),
        'o card do Rattata desenha o retrato canonico na Area Luminosa');
    check(imagens.filter(img => /^SpriteCollab\/portrait\/\d{4}\/Normal\.png$/.test(img.src)
        && img.x === 28 && img.w === 28 && img.h === 28).length === 3,
    'os tres cards desenham retrato de 28x28 na mesma posicao');
    delete window.animDataLoader;
    limparRetratos();
    check(!imagens.some(img => /^SpriteCollab\/portrait\//.test(img.src)),
        'sem resolvedor de dex, nenhum retrato e desenhado');
    check(textosPosicionados.some(t => t.texto === 'E' && t.y >= 120 && t.y < 200),
        'sem retrato, o card mostra a inicial do Pokemon como fallback');

    // O card nao repete mais onde fica o requisito e o botao so fica verde
    // quando a regra de evolucao pode ser atendida.
    window.inventarioJogador = [{ id: 'loot_heart_scale', qtd: 10 }];
    const cidadeBotoesEvoluir = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: window.CidadeEstado.criar()
    });
    const limparBotoesEvoluir = () => {
        textos = []; textosPosicionados = []; imagens = []; bordas = []; retangulos = [];
        chamadasBorda = []; cidadeBotoesEvoluir.desenhar();
    };
    const corBotao = y => (retangulos.find(r => r.x === 148 && r.y === y
        && r.w === 60 && r.h === 30) || {}).cor;
    cidadeBotoesEvoluir.clicar(320, 310);
    limparBotoesEvoluir();
    check(!textos.some(t => /requisito a direita|clique para ver o requisito/i.test(t)),
        'os cards nao mostram mais o lembrete do requisito a direita');
    check(corBotao(134) === '#187b18',
        'o botao do Charmander com o nivel atingido continua verde');
    check(corBotao(194) === '#6b6b6b',
        'o botao do Eevee sem a pedra de fogo fica cinza');
    check(corBotao(254) === '#6b6b6b',
        'o botao do Rattata com nivel insuficiente fica cinza');

    window.inventarioJogador = [
        { id: 'loot_heart_scale', qtd: 10 }, { id: 'evo_fire_stone', qtd: 1 }
    ];
    const cidadeComPedra = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: window.CidadeEstado.criar()
    });
    cidadeComPedra.clicar(320, 310);
    textos = []; textosPosicionados = []; imagens = []; bordas = []; retangulos = [];
    chamadasBorda = []; cidadeComPedra.desenhar();
    check(corBotao(194) === '#187b18',
        'o botao do Eevee volta a ficar verde quando a pedra esta na bolsa');

    check(cidadeNova.regioes.some(r => r.x === 440 && r.y === 424 && r.w === 176 && r.h === 32),
        'a regiao do botao VOLTAR A CIDADE e exatamente o retangulo pintado');
    for (const [x, y] of [[441, 425], [615, 425], [441, 455], [615, 455]]) {
        cidadeNova.clicar(320, 310);
        check(cidadeNova.clicar(x, y) === true && cidadeNova.modo === 'cidade',
            'o ponto (' + x + ',' + y + ') do botao VOLTAR A CIDADE responde');
    }

    // Indice selecionado obsoleto nao pode quebrar o tutor se o time encolher.
    const estadoEncolhido = window.CidadeEstado.criar();
    const cidadeEncolhida = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: estadoEncolhido
    });
    cidadeEncolhida.clicar(400, 140);
    cidadeEncolhida.clicar(150, 270);
    estadoEncolhido.time = [estadoEncolhido.time[0]];
    let erroDesenho = null;
    try {
        textos = []; textosPosicionados = []; cidadeEncolhida.desenhar();
    } catch (erro) {
        erroDesenho = erro;
    }
    check(erroDesenho === null, 'o tutor nao quebra quando o time encolhe');
    check(temTexto('> Charmander'), 'o tutor volta ao primeiro aliado apos o time encolher');

    // A area de clique nao pode passar um pixel do retangulo pintado.
    cidadeNova.clicar(320, 310);
    check(cidadeNova.clicar(616, 456) === false
        && cidadeNova.modo === 'area',
    'o pixel alem da borda do botao VOLTAR A CIDADE nao clica');
    cidadeNova.clicar(320, 310);
    check(cidadeNova.clicar(615, 455) === true
        && cidadeNova.modo === 'cidade',
    'o ultimo pixel pintado do botao VOLTAR A CIDADE clica');

    // Ate os dez pokemon permitidos pelo jogo devem caber na coluna da esquerda.
    const dez = [];
    for (let i = 0; i < 10; i++) {
        dez.push({ nome: 'aliado' + i, nivel: 5, equipadoItem: null,
            learnedSkillIds: [], equipadas: [] });
    }
    window.player = dez[0];
    window.listaAliados = dez.slice(1, 4);
    window.baseAliados = dez.slice(4);
    const estadoDez = window.CidadeEstado.criar();
    const cidadeDez = window.CidadeModo.criar({
        ctx, canvas, regras: window.CidadeRegras, estado: estadoDez
    });
    const limparDez = () => {
        textos = []; textosPosicionados = []; imagens = []; bordas = []; retangulos = []; chamadasBorda = [];
        cidadeDez.desenhar();
    };
    cidadeDez.clicar(320, 310);
    limparDez();
    for (let i = 0; i < 10; i++) {
        check(textos.includes('> Aliado' + i + '  N5') || textos.includes('Aliado' + i + '  N5'),
            'o aliado ' + i + ' aparece na coluna da esquerda');
    }
    const linhas = cidadeDez.regioes.filter(r => r.x === 24 && r.w === 192 && r.y >= 120);
    check(linhas.length === 10 && linhas[9].y + linhas[9].h <= 400,
        'as dez linhas cabem acima do botao VOLTAR A CIDADE');
    cidadeDez.clicar(100, linhas[9].y + 3);
    limparDez();
    check(textosPosicionados.some(t => t.x >= 424 && t.texto.includes('ALIADO9')),
        'clicar no ultimo aliado mostra o requisito dele na direita');
}

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
