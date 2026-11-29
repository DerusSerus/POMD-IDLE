// Teste headless dos retratos dos cards laterais no lobby com checkpoint.
// Regressao: com save, window.player/listaAliados sao DTOs sem folhas de sprite;
// as entidades da cena do lobby tem as folhas prontas e devem ser usadas.
// Uso: node tools/test_retrato_lobby_save_headless.cjs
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
    console.log('retrato-lobby-save: ' + (total - falhas) + '/' + total + ' asserções OK');
    if (falhas) process.exitCode = 1;
});

// ---------- mock minimo de DOM com registro de drawImage ----------
const elementos = new Map();
const chamadasDrawImage = [];

function novoElemento(tag) {
    const classes = new Set();
    const el = {
        tagName: String(tag || 'div').toUpperCase(),
        id: '', className: '', style: {}, dataset: {}, hidden: false, title: '',
        children: [], textContent: '', innerText: '', width: 44, height: 52,
        classList: {
            add(nome) { classes.add(nome); },
            remove(nome) { classes.delete(nome); },
            toggle(nome, ativo) { if (ativo) classes.add(nome); else classes.delete(nome); },
            contem(nome) { return classes.has(nome); }
        },
        appendChild(filho) { this.children.push(filho); if (filho.id) elementos.set(filho.id, filho); return filho; },
        insertBefore(filho) { this.children.push(filho); if (filho.id) elementos.set(filho.id, filho); return filho; },
        addEventListener() {},
        removeAttribute() {},
        getContext() {
            if (!this._ctx) {
                this._ctx = {
                    canvas: this, imageSmoothingEnabled: true,
                    clearRect() {}, fillRect() {}, strokeRect() {},
                    createLinearGradient() { return { addColorStop() {} }; },
                    drawImage(...args) { chamadasDrawImage.push({ canvasId: this.canvas.id, sheet: args[0] }); }
                };
            }
            return this._ctx;
        },
        querySelector() { return null; },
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

const viewport = novoElemento('div');
viewport.id = 'viewport-principal';
elementos.set(viewport.id, viewport);

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}
load('src/ui/PortraitRend.js');

const rend = window.portraitRend;
function sheet(nome) { return { complete: true, naturalWidth: 96, naturalHeight: 320, src: 'Idle-Anim.png-' + nome }; }
function entidade(nome, folha) {
    return {
        nome, nivel: 5, hpAtual: 10, vidaMaximaBase: 20, expAtual: 1, expProximoNivel: 10,
        animationSheets: folha ? { Idle: folha } : null
    };
}
function desenhar() { chamadasDrawImage.length = 0; rend.atualizarMiniaturaLider(true, window._fallback); }

// Cenario reproduzido: DTOs sem folhas na memoria e entidades do lobby com folhas.
window._fallback = {
    lider: entidade('Mewtwo', sheet('lider')),
    aliados: [entidade('Spearow', sheet('a1')), entidade('Cyndaquil', sheet('a2')), entidade('Venonat', sheet('a3'))]
};
window.player = entidade('Mewtwo', null);
window.listaAliados = [entidade('Spearow', null), entidade('Cyndaquil', null), entidade('Venonat', null)];
window.jogoIniciado = false;

desenhar();
assert(chamadasDrawImage.some(c => c.canvasId === 'miniCanvasAvatar' && c.sheet === window._fallback.lider.animationSheets.Idle),
    'lider sem folha na memoria usa a folha da cena do lobby');
for (let i = 1; i <= 3; i++) {
    const folha = window._fallback.aliados[i - 1].animationSheets.Idle;
    assert(chamadasDrawImage.some(c => c.canvasId === 'miniCanvasAvatar-aliado-' + i && c.sheet === folha),
        'aliado ' + i + ' sem folha na memoria usa a folha da cena do lobby');
}

// Dentro da dungeon as entidades reais continuam sendo a fonte.
const folhaJogo = sheet('jogo');
window.jogoIniciado = true;
window.player = entidade('Mewtwo', folhaJogo);
window.listaAliados = [entidade('Spearow', folhaJogo)];
window._fallback = null;
desenhar();
assert(chamadasDrawImage.some(c => c.canvasId === 'miniCanvasAvatar' && c.sheet === folhaJogo),
    'em jogo o lider com folha continua usando a entidade real');

// Sem fallback e sem folha, nao lanca e nao desenha sprite inexistente.
window.jogoIniciado = false;
window.player = entidade('Mewtwo', null);
window.listaAliados = [];
window._fallback = null;
let lancou = false;
try { desenhar(); } catch (_) { lancou = true; }
assert(!lancou, 'sem entidade com folha a atualizacao nao lanca');
assert(!chamadasDrawImage.some(c => c.canvasId === 'miniCanvasAvatar'), 'sem folha nao desenha sprite no lider');
