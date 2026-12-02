// Teste headless do quadro de missoes do lobby.
// Uso: node tools/test_quadro_missoes_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
global.window = globalThis;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(valor) { this._src = valor; }
    get src() { return this._src; }
};

function elemento(tag) {
    return {
        tagName: String(tag).toUpperCase(),
        children: [],
        style: {},
        className: '',
        textContent: '',
        innerHTML: '',
        _ouvintes: {},
        appendChild(filho) { this.children.push(filho); return filho; },
        addEventListener(tipo, callback) { this._ouvintes[tipo] = callback; },
        click() { if (this._ouvintes.click) this._ouvintes.click({}); }
    };
}
const elementos = {};
for (const id of ['quadro-missoes', 'quadro-missoes-cards', 'quadro-missoes-titulo',
    'quadro-missoes-fechar']) {
    elementos[id] = elemento('div');
}
global.document = {
    addEventListener() {},
    getElementById: id => elementos[id] || null,
    createElement: tag => elemento(tag)
};

const ouvintesWindow = {};
window.addEventListener = (tipo, callback, captura) => {
    (ouvintesWindow[tipo] = ouvintesWindow[tipo] || []).push({ callback, captura });
};
window.removeEventListener = () => {};
const teclar = (chave, evento = {}) => {
    for (const ouvinte of ouvintesWindow.keydown || []) {
        ouvinte.callback({ key: chave, preventDefault() {}, stopPropagation() {}, ...evento });
    }
};

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}
load('src/ui/quadroMissoes.js');

let total = 0;
let falhas = 0;
function check(condicao, mensagem) {
    total++;
    if (condicao) console.log('[OK] ' + mensagem);
    else { console.error('[FALHA] ' + mensagem); falhas++; }
}

function estiloBalao() {
    const html = fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8');
    const encontrado = html.match(/<div id="quadro-missoes" style="([^"]*)"/);
    return encontrado ? encontrado[1] : '';
}
const textoRecursivo = el => [el.textContent || '',
    ...(el.children || []).map(textoRecursivo)].join(' ');
check(estiloBalao().includes('width:560px'), 'o balao do Board fica mais largo');
check(estiloBalao().includes('left:40px') && estiloBalao().includes('top:40px'),
    'o balao fica centralizado no lobby');
check(estiloBalao().includes('box-sizing:border-box')
    && estiloBalao().includes('padding:12px'),
    'o balao usa largura total com padding interno');
check(estiloBalao().includes('text-align:center'), 'o balao centraliza titulo e botao');

const cards = [
    { id: 'zona_a:bulbasaur:1', especie: 'bulbasaur', nome: 'Bulbasaur', zonaNome: 'Zona A',
        dex: '0001', nivelPMDO: 15, andarInicio: 1, andarFim: 3 },
    { id: 'zona_b:charmander:2', especie: 'charmander', nome: 'Charmander', zonaNome: 'Labyrinth of the Lost',
        dex: '0004', nivelPMDO: 28, andarInicio: 2, andarFim: 4 },
    { id: 'zona_c:squirtle:3', especie: 'squirtle', nome: 'Squirtle', zonaNome: 'Zona C',
        dex: '0007', nivelPMDO: 43, andarInicio: 3, andarFim: 5 },
    { id: 'zona_d:pikachu:4', especie: 'pikachu', nome: 'Pikachu', zonaNome: 'Zona D',
        dex: '0025', nivelPMDO: 61, andarInicio: 4, andarFim: 6 }
];
let ativaId = null;
let resgatada = false;
const aceitos = [];
window.missoes = {
    estado: () => ({ cards, ativaId, resgatada }),
    aceitar(id) {
        if (ativaId) return false;
        ativaId = id;
        aceitos.push(id);
        return true;
    },
    dificuldade: () => 2,
    recompensa: () => ({ poke: 200, oran: 1, leppa: 1, fama: 20 })
};
window.animDataLoader = {
    obterCaminho: nome => 'SpriteCollab/sprite/'
        + String(cards.find(c => c.especie === nome).dex).padStart(4, '0')
};

check(typeof window.quadroMissoes === 'object' && !!window.quadroMissoes,
    'o modulo do quadro existe');
if (!window.quadroMissoes) {
    console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
    process.exitCode = 1;
    return;
}

const q = window.quadroMissoes;
q.inicializar();
check(elementos['quadro-missoes-fechar']._ouvintes.click
    && typeof elementos['quadro-missoes-fechar']._ouvintes.click === 'function',
    'inicializar liga o botao FECHAR');

q.abrir();
check(elementos['quadro-missoes'].style.display !== 'none', 'abrir mostra o quadro');
check(elementos['quadro-missoes-cards'].children.length === 4,
    'o quadro mostra os quatro cards');
const primeiro = elementos['quadro-missoes-cards'].children[0];
const img = primeiro.children.find(c => c.tagName === 'IMG');
check(!!img && img.src === 'SpriteCollab/portrait/0001/Normal.png',
    'o card usa o retrato canonico do dex');
const textos = textoRecursivo(primeiro);
check(textos.includes('BULBASAUR'), 'o card mostra o nome da especie');
check(textos.includes('ZONA A') && !textos.includes('B1F') && !textos.includes('B3F'),
    'o card mostra so o nome da dungeon, sem faixa de andares');
check([0, 1, 2, 3].every(i => {
    const css = elementos['quadro-missoes-cards'].children[i].style.cssText || '';
    return css.includes('flex:1 1 0') && css.includes('height:260px')
        && css.includes('display:flex') && css.includes('flex-direction:column')
        && css.includes('box-sizing:border-box') && css.includes('overflow-wrap:anywhere');
}), 'os quatro cards tem a mesma largura, altura e quebra de texto');
const segundo = elementos['quadro-missoes-cards'].children[1];
const destinoLongo = segundo.children.find(c => textoRecursivo(c).includes('LABYRINTH'));
check(!!destinoLongo
    && (destinoLongo.style.cssText || '').includes('white-space:nowrap')
    && (destinoLongo.style.cssText || '').includes('text-overflow:ellipsis'),
    'o nome longo da dungeon fica em uma linha com reticencias');
check((primeiro.style.cssText || '').includes('overflow:hidden')
    && (primeiro.children.find(c => c.tagName === 'IMG').style.cssText || '')
        .includes('flex:0 0 96px'),
    'o card e o retrato impedem que o conteudo vaze');
const cssBotao = primeiro.children.find(c => c.tagName === 'BUTTON').style.cssText || '';
check(cssBotao.includes('margin-top:auto') && cssBotao.includes('width:100%')
    && cssBotao.includes('height:24px'),
    'o botao fica fixo na base do card');
check(cssBotao.includes('padding:0 4px') && cssBotao.includes('line-height:16px'),
    'o botao nao aumenta de altura por causa do padding global');
const dungeon = primeiro.children.find(c => c.style.cssText
    && c.style.cssText.includes('color:#ffe6a8'));
const textoDungeon = dungeon ? textoRecursivo(dungeon) : '';
check(!!dungeon && textoDungeon.includes('ZONA A')
    && !textoDungeon.includes('B1F'),
    'a dungeon aparece em amarelo, sem faixa de andares');
const pagamento = primeiro.children.find(c => textoRecursivo(c).includes('FAMA'));
const moeda = pagamento && pagamento.children[0]
    && pagamento.children[0].children.find(c => c.tagName === 'IMG');
check(!!moeda && moeda.src === 'assets/ui/font_glyphs/Icon_Dinheiro.png',
    'a recompensa usa o glifo de dinheiro');
const textoPagamento = pagamento ? textoRecursivo(pagamento) : '';
const linhas = pagamento ? pagamento.children : [];
check(linhas.length === 4 && linhas.every(l => l.tagName === 'DIV'
    && (l.style.cssText || '').includes('max-width:100%')
    && (l.style.cssText || '').includes('box-sizing:border-box')
    && (l.style.cssText || '').includes('overflow:hidden')),
    'as quatro recompensas ficam em linhas separadas e contidas');
check(!textoPagamento.includes('|') && !textoPagamento.includes('POKE')
    && (linhas[0] ? textoRecursivo(linhas[0]) : '').includes('200')
    && (linhas[1] ? textoRecursivo(linhas[1]) : '').includes('1 ORAN')
    && (linhas[2] ? textoRecursivo(linhas[2]) : '').includes('1 LEPA')
    && (linhas[3] ? textoRecursivo(linhas[3]) : '').includes('20 FAMA'),
    'cada recompensa mostra nome e quantidade sem separadores');
check(linhas.slice(0, 3).every(l => {
    const icone = l.children.find(c => c.tagName === 'IMG');
    return !!icone && (icone.style.cssText || '').includes('image-rendering:pixelated');
}), 'moeda, Oran e Lepa mostram o icone pixelado');
check((linhas[1] && linhas[1].children || []).some(c => c.tagName === 'IMG'
    && c.src === 'assets/itens/Oran_Berry.png')
    && (linhas[2] && linhas[2].children || []).some(c => c.tagName === 'IMG'
    && c.src === 'assets/itens/Leppa_Berry.png'),
    'os icones dos itens usam os sprites do projeto');

q.aceitar(0);
check(aceitos.length === 1 && aceitos[0] === cards[0].id,
    'ACEITAR chama missoes.aceitar com o id do card');
check(elementos['quadro-missoes'].style.display === 'none',
    'o quadro fecha quando a missao e aceita');

q.abrir();
q.aceitar(1);
check(aceitos.length === 1 && aceitos[0] === cards[0].id,
    'um segundo aceitar nao troca a missao ativa');
q.fechar();
check(elementos['quadro-missoes'].style.display === 'none', 'fechar esconde o quadro');

let concluidasNoBoard = 0;
window.concluirMissaoNoBoard = () => { concluidasNoBoard++; return { concluida: true }; };
const aceitosAntes = aceitos.length;
ativaId = cards[0].id;
resgatada = true;
q.abrir();
let cartaoAtivo = elementos['quadro-missoes-cards'].children[0];
let botaoAtivo = cartaoAtivo.children.find(c => c.tagName === 'BUTTON');
check(!!botaoAtivo && botaoAtivo.textContent === 'CONCLUIR',
    'o card ativo resgatado mostra o botao CONCLUIR');
botaoAtivo.click();
check(concluidasNoBoard === 1,
    'CONCLUIR chama concluirMissaoNoBoard uma vez');
check(aceitos.length === aceitosAntes,
    'CONCLUIR nao chama missoes.aceitar');

resgatada = false;
q.abrir();
cartaoAtivo = elementos['quadro-missoes-cards'].children[0];
botaoAtivo = cartaoAtivo.children.find(c => c.tagName === 'BUTTON');
check(!!botaoAtivo && botaoAtivo.textContent === 'ATIVA',
    'sem resgate o card ativo mantem o botao de missao ativa');

cards[0].concluido = true;
q.abrir();
const cartaoConcluido = elementos['quadro-missoes-cards'].children[0];
check(cartaoConcluido.className.includes('concluido'),
    'o card entregue recebe a classe visual de concluido');
const dungeonConcluida = cartaoConcluido.children.find(c =>
    textoRecursivo(c).includes('ZONA A'));
check(!!dungeonConcluida && !(dungeonConcluida.style.cssText || '').includes('#ffe6a8'),
    'a dungeon do card entregue nao fica amarela');
check(!cartaoConcluido.children.some(c => c.tagName === 'BUTTON'),
    'o card entregue nao mostra botao de aceitar');
const cssConcluido = cartaoConcluido.style.cssText || '';
check(cssConcluido.includes('height:260px')
    && !cartaoConcluido.children.some(c => c.tagName === 'BUTTON'),
    'o card concluido mantem a altura sem botao');
q.fechar();
check(fs.readFileSync(path.join(ROOT, 'jogo.html'), 'utf8')
    .includes('src/ui/quadroMissoes.js?v=20261202_padrao_ui'),
    'o cache-busting do quadro foi atualizado');

q.abrir();
let preventDefault = 0;
let stopPropagation = 0;
teclar('Escape', {
    preventDefault: () => preventDefault++,
    stopPropagation: () => stopPropagation++
});
check(elementos['quadro-missoes'].style.display === 'none',
    'ESC fecha o balao do Board');
check(preventDefault === 1 && stopPropagation === 1,
    'ESC consome o evento e nao abre o menu de pausa');
teclar('Escape', {
    preventDefault: () => preventDefault++,
    stopPropagation: () => stopPropagation++
});
check(preventDefault === 1 && stopPropagation === 1,
    'ESC com o balao fechado nao interfere em outros menus');

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
