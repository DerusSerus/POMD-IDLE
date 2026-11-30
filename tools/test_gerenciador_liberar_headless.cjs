// Teste headless do botao LIBERAR do gerenciador de aliados.
// Uso: node tools/test_gerenciador_liberar_headless.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const armazenamento = new Map();
global.window = globalThis;
global.localStorage = {
    getItem: chave => armazenamento.has(chave) ? armazenamento.get(chave) : null,
    setItem: (chave, valor) => armazenamento.set(chave, String(valor)),
    removeItem: chave => armazenamento.delete(chave)
};
window.localStorage = global.localStorage;
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(valor) { this._src = valor; }
    get src() { return this._src; }
};
global.document = {
    getElementById: () => null,
    createElement: () => ({ style: {}, appendChild() {}, set innerText(v) {}, get innerText() { return ''; } }),
    addEventListener: () => {}
};
global.navigator = {};

function load(arquivo) {
    const codigo = fs.readFileSync(path.join(ROOT, arquivo), 'utf8');
    (0, eval)(codigo + '\n//# sourceURL=' + arquivo);
}
load('src/core/saveSystem.js');
load('src/ui/gerenciadorAliados.js');

let total = 0;
let falhas = 0;
function check(condicao, mensagem) {
    total++;
    if (condicao) console.log('[OK] ' + mensagem);
    else { console.error('[FALHA] ' + mensagem); falhas++; }
}

const dto = (nome, nivel) => ({
    nome, nivel, hpAtual: 30, vidaMaxima: 30, vidaMaximaBase: 30, vidaMaximaExtra: 0,
    learnedSkillIds: [], equipadas: [], equipadoItem: null, expAtual: 0
});
const envelope = {
    saveVersion: 1, gameVersion: '20261124_save_v1', savedAt: new Date().toISOString(),
    motivo: 'teste',
    data: {
        player: dto('pikachu', 12),
        aliados: [dto('bulbasaur', 16), dto('charmander', 16)],
        baseAliados: [dto('rattata', 5), dto('eevee', 8)],
        global: {
            andarAtual: 9, ouro: 120, dungeonId: 'teste', inventario: [], armazenamento: [],
            modoAutomatico: false, _aliadoInicialCriado: true,
            mapaDebugSemCriaturas: false, totalTurns: 10
        }
    }
};
localStorage.setItem('pomd_idle_save_v1', JSON.stringify(envelope));

window.player = dto('pikachu', 12);
window.listaAliados = envelope.data.aliados.map(a => ({ ...a, toSaveDTO() { return { ...this }; } }));
window.baseAliados = envelope.data.baseAliados.map(a => ({ ...a, toSaveDTO() { return { ...this }; } }));

const ctxFalso = {
    imageSmoothingEnabled: true,
    fillStyle: '', strokeStyle: '', font: '', lineWidth: 1, textAlign: '', textBaseline: '',
    save() {}, restore() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    arc() {}, fill() {}, stroke() {}, strokeRect() {}, fillRect() {},
    measureText: texto => ({ width: String(texto).length * 4 }),
    fillText() {}, drawImage() {}
};
const canvas = {
    width: 640, height: 480, style: {},
    getContext: () => ctxFalso,
    addEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 480 })
};
const g = new window.GerenciadorAliados(canvas);
g.abrir();
const clique = (x, y) => g.tratarClique({
    clientX: x, clientY: y, preventDefault() {}
});
const nomes = () => g.entradas.map(e => e.nome);
const nomesVivosTime = () => window.listaAliados.map(a => a.nome);
const nomesVivosBase = () => window.baseAliados.map(a => a.nome);
const lerSave = () => JSON.parse(localStorage.getItem('pomd_idle_save_v1')).data;

check(nomes().join(',') === 'pikachu,bulbasaur,charmander,rattata,eevee',
    'o gerenciador abre com lider, time e base do checkpoint');

clique(260, 74);
clique(564, 401);
check(g.dialogo && g.dialogo.tipo === 'liberar', 'o botao LIBERAR abre a confirmacao');
clique(251, 307);

const salvo = lerSave();
check(!salvo.aliados.some(a => a.nome === 'bulbasaur')
    && !salvo.baseAliados.some(a => a.nome === 'bulbasaur'),
    'o checkpoint nao guarda o Pokemon no time nem na base');
check(!nomesVivosTime().includes('bulbasaur') && !nomesVivosBase().includes('bulbasaur'),
    'a memoria viva nao guarda o Pokemon no time nem na base');
const slotsTime = g.entradas.filter(e => e.time).map(e => e.nome);
check(nomes().length === 4 && !nomes().includes('bulbasaur')
    && slotsTime.join(',') === 'charmander',
    'o gerenciador perde o card e libera o slot do time');
check(g.aviso.includes('removido') && !g.aviso.includes('base'),
    'o aviso fala em remocao definitiva');
check(g.sel >= 0 && g.sel < g.entradas.length,
    'a selecao continua valida depois da remocao');
check(!g.dialogo, 'a confirmacao e fechada apos remover');

const vivo = (nome, nivel) => ({ ...dto(nome, nivel), toSaveDTO() { return { ...this }; } });
const prepararRepetidos = () => {
    window.player = vivo('pikachu', 12);
    window.listaAliados = [vivo('bulbasaur', 16)];
    window.baseAliados = [vivo('bulbasaur', 5)];
    window.saveSystem.salvarOrganizacao(window.player, window.listaAliados, window.baseAliados);
    const ger = new window.GerenciadorAliados(canvas);
    ger.abrir();
    return ger;
};

let ger = prepararRepetidos();
let indiceBase = ger.entradas.findIndex(e => e.origem === 'base' && e.nome === 'bulbasaur');
ger._confirmarLiberar(indiceBase);
check(window.baseAliados.length === 0 && window.listaAliados.length === 1,
    'liberar o da base remove so a base, preservando o Bulbasaur do time');
check(lerSave().baseAliados.length === 0 && lerSave().aliados.length === 1,
    'o checkpoint mantem o Bulbasaur do time apos liberar o da base');

ger = prepararRepetidos();
let indiceTime = ger.entradas.findIndex(e => e.origem === 'time' && e.nome === 'bulbasaur');
ger._confirmarLiberar(indiceTime);
check(window.listaAliados.length === 0 && window.baseAliados.length === 1,
    'liberar o do time remove so o time, preservando o Bulbasaur da base');
check(lerSave().aliados.length === 0 && lerSave().baseAliados.length === 1,
    'o checkpoint mantem o Bulbasaur da base apos liberar o do time');

console.log('TOTAL ' + total + ' OK ' + (total - falhas) + ' FALHOU ' + falhas);
if (falhas) process.exitCode = 1;
