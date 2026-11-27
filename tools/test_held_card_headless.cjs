// Teste headless do quadradinho do item equipado sobre o retrato do card.
// Cobre os cinco casos do Review Focus: vazio, normal, cursed, sem sprite e
// save legado sem HeldSystem.
// Uso: node tools/test_held_card_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

global.window = globalThis;

let total = 0;
let falhas = 0;
function assert(condicao, mensagem) {
    total++;
    if (!condicao) { falhas++; console.error('FALHOU: ' + mensagem); }
    else console.log('OK: ' + mensagem);
}

process.on('exit', function () {
    console.log('held-card: ' + (total - falhas) + '/' + total + ' asserções OK');
    if (falhas) process.exitCode = 1;
});

// ---------- mock minimo de DOM ----------
const elementos = new Map();

function novoElemento(tag) {
    const classes = new Set();
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: '',
        className: '',
        style: {},
        dataset: {},
        hidden: false,
        title: '',
        children: [],
        textContent: '',
        innerText: '',
        atributos: {},
        classList: {
            add(nome) { classes.add(nome); },
            remove(nome) { classes.delete(nome); },
            toggle(nome, ativo) { if (ativo) classes.add(nome); else classes.delete(nome); },
            contem(nome) { return classes.has(nome); },
            naoContem(nome) { return !classes.has(nome); }
        },
        appendChild(filho) { this.children.push(filho); if (filho.id) elementos.set(filho.id, filho); return filho; },
        insertBefore(filho) { this.children.push(filho); if (filho.id) elementos.set(filho.id, filho); return filho; },
        addEventListener() {},
        removeAttribute(nome) { delete this.atributos[nome]; if (nome === 'src') delete this.src; },
        getContext() {
            return {
                canvas: this,
                imageSmoothingEnabled: true,
                fillStyle: '#000',
                globalAlpha: 1,
                save() {}, restore() {}, clearRect() {}, fillRect() {}, drawImage() {},
                fillText() {}, beginPath() {}, arc() {}, fill() {}, closePath() {},
                createLinearGradient() { return { addColorStop() {} }; }
            };
        },
        querySelector(seletor) {
            if (String(seletor).toLowerCase() === 'img') {
                return this.children.find(c => c.tagName === 'IMG') || null;
            }
            return null;
        },
        get _innerHTML() { return this._html || ''; },
        set innerHTML(html) {
            this._html = String(html);
            this.children = [];
            const regex = /<(\w+)[^>]*\bid="([^"]+)"[^>]*>/g;
            let m;
            while ((m = regex.exec(this._html)) !== null) {
                const filho = novoElemento(m[1]);
                filho.id = m[2];
                this.children.push(filho);
                elementos.set(filho.id, filho);
            }
        }
    };
    return el;
}

global.document = {
    head: novoElemento('head'),
    body: novoElemento('body'),
    getElementById(id) { return elementos.get(id) || null; },
    createElement(tag) { return novoElemento(tag); },
    addEventListener() {}
};
window.document = global.document;
window.requestAnimationFrame = () => 0;

const viewport = novoElemento('div');
viewport.id = 'viewport-principal';
elementos.set(viewport.id, viewport);

window.ITENS_PMDO = {
    held_black_belt: { sprite: 'Black_Belt', nomePt: 'Faixa Preta', nomeEn: 'Black Belt' },
    held_assault_vest: { sprite: 'Assault_Vest', nomePt: 'Colete de Assalto', nomeEn: 'Assault Vest' }
};

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}

load('src/items/heldSystem.js');
load('src/ui/PortraitRend.js');

const H = window.HeldSystem;
const pr = window.portraitRend;
const quadro = document.getElementById('held-quadro-lider');
const img = document.getElementById('held-img-lider');

assert(!!quadro && !!img, 'o card do lider tem o quadradinho e a imagem do item');

// vazio: sem entidade, nada deve aparecer
pr._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', null);
assert(quadro.hidden === true, 'sem entidade esconde o quadradinho');

// normal: item catalogado com sprite real e borda padrao
const belts = { equipadoItem: null };
H.setHeld(belts, 'held_black_belt');
pr._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', belts);
assert(quadro.hidden === false, 'com item mostra o quadradinho');
assert(img.src === 'assets/itens/Black_Belt.png', 'sprite resolvido pelo catalogo');
assert(quadro.title.indexOf('Faixa Preta') !== -1, 'tooltip com nome em PT-BR');
assert(quadro.classList.naoContem('preso'), 'item normal sem borda de preso');

// cursed: troca de sprite, borda vermelha e sufixo no tooltip
const vest = { equipadoItem: null };
H.setHeld(vest, { id: 'held_assault_vest', cursed: true });
pr._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', vest);
assert(img.src === 'assets/itens/Assault_Vest.png', 'troca de item atualiza o sprite');
assert(quadro.classList.contem('preso'), 'cursed aplica a classe preso');
assert(quadro.title.indexOf('[PRESO]') !== -1, 'tooltip marca preso');

// sem sprite: id desconhecido nao pode gerar 404
H.setHeld(vest, 'held_item_sem_sprite');
pr._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', vest);
assert(quadro.hidden === true, 'id sem sprite esconde o quadradinho (sem 404)');
assert(img.src === undefined, 'id sem sprite limpa o src anterior');

// legado: string em equipadoItem funciona mesmo sem HeldSystem disponivel
const sistemaOriginal = window.HeldSystem;
window.HeldSystem = null;
const legado = { equipadoItem: 'held_black_belt' };
pr._atualizarQuadroItem('held-quadro-lider', 'held-img-lider', legado);
assert(quadro.hidden === false && img.src === 'assets/itens/Black_Belt.png',
    'save legado com string legada mostra o item');
window.HeldSystem = sistemaOriginal;
