// Teste headless da geracao de terreno da R2 2.2 (F2).
// Uso: node tools/test_terrenos_headless.cjs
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

const PERMITIDOS = ['floor', 'wall', 'grass', 'water', 'water_poison', 'lava', 'pit', 'floor_cloud'];
const bundleZone = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'zone_spawns.json'), 'utf8').replace(/^\uFEFF/, ''));
let bundleTerreno = null;
const caminhoTerreno = path.join(ROOT, 'data', 'terrenos_zone.json');
if (fs.existsSync(caminhoTerreno)) {
    bundleTerreno = JSON.parse(fs.readFileSync(caminhoTerreno, 'utf8').replace(/^\uFEFF/, ''));
}

global.window = globalThis;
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
global.fetch = async () => ({ ok: true, json: async () => bundleZone });

for (const rel of ['src/data/ZoneLoader.js', 'src/world/terreno.js', 'src/world/mapGenerator.js']) {
    const arquivo = path.join(ROOT, rel);
    if (!fs.existsSync(arquivo)) {
        console.error('FALHOU: arquivo ausente ' + rel);
        falhas++;
        continue;
    }
    try { (0, eval)(fs.readFileSync(arquivo, 'utf8') + '\n//# sourceURL=' + rel); }
    catch (erro) { console.error('FALHOU: ao avaliar ' + rel + ': ' + erro.message); falhas++; }
}
if (window.zoneLoader) window.zoneLoader.dados = bundleZone;

// --- 1. Bundle de terreno gerado a partir dos dados canonicos --------------
bloco('bundle de terrenos', () => {
    if (!bundleTerreno) throw new Error('terrenos_zone.json ausente');
    const entradas = bundleTerreno.zonas || bundleTerreno.terrenos || [];
    const tipos = new Set();
    for (const zona of entradas) for (const piso of (zona.terrenos || [])) for (const e of (piso.tipos || [])) tipos.add(String(e));
    ok(tipos.has('grass'), 'algum piso declara grass');
    ok(tipos.has('water'), 'algum piso declara water');
    ok(tipos.has('lava'), 'algum piso declara lava');
    const fora = [...tipos].filter(t => !PERMITIDOS.includes(t));
    ok(fora.length === 0, 'nenhum tipo fora dos oito permitidos (encontrados: ' + fora.join(',') + ')');
});

// --- 2. Terrenos por andar via ZoneLoader ----------------------------------
let zonaComTerreno = null;
bloco('terrenosDoAndar', () => {
    if (!window.zoneLoader || typeof window.zoneLoader.terrenosDoAndar !== 'function') {
        throw new Error('terrenosDoAndar is not a function');
    }
    const entradas = bundleTerreno.zonas || bundleTerreno.terrenos || [];
    const declarada = entradas.find(e => (e.terrenos || []).some(p => (p.tipos || []).length));
    const pisoDeclarado = declarada.terrenos.find(p => (p.tipos || []).length);
    // Injeta o bundle de terrenos no loader (o carregamento real e assincrono).
    const porZona = {};
    for (const z of entradas) porZona[z.id] = z.terrenos || [];
    window.zoneLoader.terrenosPorAndar = { bruto: bundleTerreno, porZona };
    zonaComTerreno = window.zoneLoader.obterZonaPorId(declarada.id);
    const tipos = window.zoneLoader.terrenosDoAndar(zonaComTerreno, (pisoDeclarado.piso < 0 ? 0 : pisoDeclarado.piso) + 1);
    ok(Array.isArray(tipos) && tipos.indexOf(pisoDeclarado.tipos[0]) !== -1,
        'terrenosDoAndar devolve o tipo declarado no piso');
    const sem = (bundleZone.zonas || []).find(z => !porZona[z.id] || !porZona[z.id].length);
    ok(sem && window.zoneLoader.terrenosDoAndar(sem, 1) === null,
        'zona sem declaracao de terreno retorna null');
});

// --- 3. Camada de terreno ----------------------------------------------------
bloco('camada de terreno', () => {
    if (!window.terreno) throw new Error('window.terreno is undefined');
    const grama = window.terreno.gerarCamada(['grass'], 4, 3);
    ok(grama.length === 3 && grama.every(linha => linha.length === 4 && linha.every(c => c === 'grass')),
        'gerarCamada com grass produz 3x4 celulas de grama');
    const vazio = window.terreno.gerarCamada(null, 4, 3);
    ok(vazio.length === 3 && vazio.every(linha => linha.every(c => c === 'floor')),
        'gerarCamada sem tipos produz chao');
    ok(window.terreno.tipoEm(2, 1) === 'floor', 'tipoEm devolve o tipo da camada atual');
    ok(window.terreno.tipoEm(-1, 0) === null, 'tipoEm fora dos limites devolve null');
});

// --- 4. Integracao no gerador de mapa ---------------------------------------
bloco('mapGenerator com terrenos', () => {
    if (!window.MapGeneratorPMDO) throw new Error('window.MapGeneratorPMDO is undefined');
    const gerador = new window.MapGeneratorPMDO();
    const chao = gerador.TIPO_CHAO;
    const parede = gerador.TIPO_PAREDE;
    const mapa = gerador.gerar({ largura: 42, altura: 32, terrenos: ['lava'] });
    ok(chao === 0 && parede === 1, 'TIPO_CHAO e TIPO_PAREDE permanecem 0 e 1');
    ok(mapa.matriz.length === 32 && mapa.matriz[0].length === 42, 'matriz binaria do mapa permanece 32x42');
    ok(mapa.matriz.every(linha => [...linha].every(v => v === 0 || v === 1)),
        'matriz binaria nao recebe tipos de terreno');
    ok(mapa.camadaTerreno && mapa.camadaTerreno.every(linha => linha.every(c => c === 'lava')),
        'camadaTerreno do mapa contem lava');
});

if (falhas > 0) {
    console.error('\n' + falhas + ' verificacao(oes) falharam.');
    process.exitCode = 1;
} else {
    console.log('\nTodas as verificacoes passaram.');
}
