// Teste headless do TimeLimit canonico da R2 2.2 (F1).
// Uso: node tools/test_time_limit_headless.cjs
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

const bundle = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'zone_spawns.json'), 'utf8').replace(/^\uFEFF/, ''));

global.window = globalThis;
const logs = [];
const tocados = [];
const sfxTocados = [];
const paradasBGM = [];
window.hud = { enviarMensagemLog(texto) { logs.push(String(texto)); } };
window.audioManager = {
    _bgmChave: 'dungeon',
    tocar(chave) { tocados.push(chave); },
    tocarSFX(chave) { sfxTocados.push(chave); },
    tocarBGM(chave) { this._bgmChave = chave; },
    pararBGM(fade) { paradasBGM.push(fade); this._bgmChave = null; }
};
global.Image = class {
    constructor() { this.complete = true; this.naturalWidth = 16; this.naturalHeight = 16; }
    set src(v) { this._src = v; }
    get src() { return this._src; }
};
global.requestAnimationFrame = () => {};
global.setTimeout = () => 0;
global.setInterval = () => 0;
global.document = {
    addEventListener() {},
    getElementById() { return null; },
    createElement() { return { style: {}, getContext() { return {}; } }; },
    head: { appendChild() {} }
};
global.fetch = async () => ({ ok: true, json: async () => bundle });

for (const rel of ['src/data/ZoneLoader.js', 'src/world/timeLimit.js']) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) {
        console.error('FALHOU: arquivo ausente ' + rel);
        falhas++;
        continue;
    }
    try { (0, eval)(fs.readFileSync(arquivo, 'utf8') + '\n//# sourceURL=' + rel); }
    catch (erro) { console.error('FALHOU: ao avaliar ' + rel + ': ' + erro.message); falhas++; }
}

// O carregamento real e assincrono (fetch); no headless injetamos o bundle
// diretamente no loader para exercitar os metodos publicos sobre dados reais.
if (window.zoneLoader) window.zoneLoader.dados = bundle;

// --- 1. Extracao do MapTimeLimitStep ---------------------------------------
bloco('extracao dos limites', () => {
    const zonas = bundle.zonas || [];
    let total = 0;
    for (const zona of zonas) total += (zona.limitesTurnos || []).length;
    ok(total === 46, 'zone_spawns.json contem 46 entradas de limite (obtidas: ' + total + ')');
    const guild = (window.zoneLoader && typeof window.zoneLoader.obterZonaPorId === 'function')
        ? window.zoneLoader.obterZonaPorId('guildmaster_island') : null;
    ok(guild && Array.isArray(guild.limitesTurnos) && guild.limitesTurnos.some(e => Number(e.limite) === 600),
        'guildmaster_island declara limite 600');
});

// --- 2. Limite por andar via ZoneLoader ------------------------------------
let zonaSemLimite = null;
bloco('limiteTurnosAndar', () => {
    if (!window.zoneLoader || typeof window.zoneLoader.limiteTurnosAndar !== 'function') {
        throw new Error('limiteTurnosAndar is not a function');
    }
    const guild = window.zoneLoader.obterZonaPorId('guildmaster_island');
    ok(window.zoneLoader.limiteTurnosAndar(guild, 1) === 600, 'limite do primeiro andar de guildmaster_island e 600');
    zonaSemLimite = (bundle.zonas || []).find(z => !(z.limitesTurnos || []).length) || null;
    ok(zonaSemLimite && window.zoneLoader.limiteTurnosAndar(zonaSemLimite, 1) === null,
        'zona sem MapTimeLimitStep retorna null');
});

// --- 3. Estado inicial, avisos e timeout ------------------------------------
bloco('ciclo do TimeLimit', () => {
    if (!window.timeLimit) throw new Error('window.timeLimit is undefined');
    const TL = window.timeLimit;
    TL.iniciar(600);
    const inicial = TL.estado();
    ok(JSON.stringify(inicial) === JSON.stringify({ limite: 600, restante: 600, avisos: { 300: false, 200: false, 100: false }, expirado: false }),
        'estado inicial do limite 600 e exato');

    window.turnos = { totalTurns: 12345 };
    for (let i = 0; i < 301; i++) TL.tick();
    let e = TL.estado();
    ok(e.restante === 299, 'apos 301 ticks restam 299 turnos');
    ok(e.avisos[300] === true, 'aviso de 300 disparou');
    ok(logs.filter(t => t.indexOf("Something's stirring...") !== -1).length === 1, 'texto do aviso 1 apareceu uma vez');
    ok(window.turnos.totalTurns === 12345, 'totalTurns global nao e alterado pelo contador do limite');

    const contadorAviso1 = logs.filter(t => t.indexOf("Something's stirring...") !== -1).length;
    for (let i = 0; i < 5; i++) TL.tick();
    ok(logs.filter(t => t.indexOf("Something's stirring...") !== -1).length === contadorAviso1,
        'aviso de 300 nao repete em ticks posteriores');
    for (let i = 0; i < 95; i++) TL.tick();
    ok(TL.estado().avisos[200] === true, 'aviso de 200 disparou');
    ok(logs.filter(t => t.indexOf("Something's approaching...") !== -1).length === 1, 'texto do aviso 2 apareceu uma vez');
    for (let i = 0; i < 100; i++) TL.tick();
    ok(TL.estado().avisos[100] === true, 'aviso de 100 disparou');
    ok(logs.filter(t => t.indexOf("It's getting closer!") !== -1).length === 1, 'texto do aviso 3 apareceu uma vez');

    for (let i = 0; i < 100; i++) TL.tick();
    e = TL.estado();
    ok(e.expirado === true, 'limite expirou ao zerar');
    ok(e.restante === 0, 'restante parou em zero');
    ok(window.resultadoSegmento === 'TimedOut', 'resultadoSegmento e TimedOut');
    ok(paradasBGM.length === 1 && paradasBGM[0] === 0, 'pararBGM foi chamado uma vez com fade 0');
    ok(tocados.filter(c => c === 'tempoEsgotado').length === 1, 'tempoEsgotado tocou uma vez');
    ok(logs.filter(t => t.indexOf("It's right nearby! It's gusting hard!") !== -1).length === 1,
        'texto de timeout apareceu uma vez');

    const restanteAntes = e.restante;
    const totalLogs = logs.length;
    for (let i = 0; i < 10; i++) TL.tick();
    ok(TL.estado().restante === restanteAntes && logs.length === totalLogs,
        'ticks apos o timeout nao decrementam nem repetem mensagens');
});

// --- 4. Escolha fanfarra/SE dos avisos --------------------------------------
bloco('audio dos avisos', () => {
    if (!window.timeLimit) throw new Error('window.timeLimit is undefined');
    tocados.length = 0;
    sfxTocados.length = 0;
    window.audioManager._bgmChave = 'dungeon';
    window.timeLimit.iniciar(301);
    window.timeLimit.tick();
    ok(tocados.indexOf('tempoAviso') !== -1, 'aviso com BGM diferente toca fanfarra tempoAviso');
    tocados.length = 0;
    window.audioManager._bgmChave = 'vento';
    window.timeLimit.iniciar(301);
    window.timeLimit.tick();
    ok(sfxTocados.indexOf('DUN_Wind') !== -1, 'aviso com BGM vento toca SE DUN_Wind');
});

// --- 5. Recursos e catalogo de audio ----------------------------------------
bloco('assets e catalogo', () => {
    const copias = [
        'assets/music/Wind.ogg',
        'assets/sound/Battle/DUN_Wind.ogg',
        'assets/sound/Battle/DUN_Wind_2.ogg'
    ];
    for (const rel of copias) ok(fs.existsSync(path.join(ROOT, rel)), 'asset canonico presente: ' + rel);
    const txt = fs.readFileSync(path.join(ROOT, 'src', 'audio', 'audioManager.js'), 'utf8');
    for (const chave of ['tempoAviso', 'tempoEsgotado', 'vento']) {
        ok(txt.indexOf(chave + ':') !== -1, 'catalogo de audio registra ' + chave);
    }
});

if (falhas > 0) {
    console.error('\n' + falhas + ' verificacao(oes) falharam.');
    process.exitCode = 1;
} else {
    console.log('\nTodas as verificacoes passaram.');
}
