// Teste headless: regenerar zone_spawns nao pode apagar campos enriquecidos.
// Roda o gerador real com a saida redirecionada para um arquivo temporario.
// Uso: node tools/test_gerar_zone_spawns_preserva_headless.cjs
const fs = require('fs');
const os = require('os');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const assert = (condicao, mensagem) => {
    if (!condicao) { console.error('FALHOU: ' + mensagem); process.exitCode = 1; }
    else console.log('OK: ' + mensagem);
};

const real = path.join(ROOT, 'data/zone_spawns.json');
const anterior = JSON.parse(fs.readFileSync(real, 'utf8').replace(/^\uFEFF/, ''));
const diretorio = path.join(os.tmpdir(), 'opencode');
fs.mkdirSync(diretorio, { recursive: true });
const saidaTeste = path.join(diretorio, 'zone_spawns_merge_test.json');
fs.writeFileSync(saidaTeste, JSON.stringify(anterior));

let codigo = fs.readFileSync(path.join(ROOT, 'scripts/gerar_zone_spawns.cjs'), 'utf8');
const codigoOriginal = codigo;
codigo = codigo.replace(/const SAIDA = [^;]+;/, 'const SAIDA = ' + JSON.stringify(saidaTeste) + ';');
assert(codigo !== codigoOriginal, 'o teste redirecionou a saida do gerador');

const consoleSilencioso = { log() {}, warn() {}, error() {} };
new Function('require', '__dirname', '__filename', 'module', 'exports', 'process', 'console', codigo)(
    require,
    path.join(ROOT, 'scripts'),
    path.join(ROOT, 'scripts/gerar_zone_spawns.cjs'),
    { exports: {} },
    {},
    process,
    consoleSilencioso
);

const gerado = JSON.parse(fs.readFileSync(saidaTeste, 'utf8'));

assert(JSON.stringify(gerado.geracoesAtivas) === JSON.stringify([1, 2, 3]),
    'geracoesAtivas [1,2,3] sobrevive a regeneracao');

const zonasAntigas = new Map(anterior.zonas.map(z => [z.id, z]));
let entradasComparadas = 0;
let entradasComCamposExtras = 0;
let perdas = 0;
for (const zona of gerado.zonas) {
    const antiga = zonasAntigas.get(zona.id);
    if (!antiga || !Array.isArray(zona.equipe)) continue;
    for (let i = 0; i < zona.equipe.length; i++) {
        const nova = zona.equipe[i];
        const velha = antiga.equipe && antiga.equipe[i];
        if (!velha || velha.chave !== nova.chave) continue;
        entradasComparadas += 1;
        const extras = ['specifiedSkills', 'intrinsic', 'spawnFeatures', 'movesOffStartAt', 'itemSpawn'];
        if (extras.some(k => Object.prototype.hasOwnProperty.call(velha, k))) entradasComCamposExtras += 1;
        for (const chave of Object.keys(velha)) {
            if (!(chave in nova)) perdas += 1;
        }
    }
}
assert(entradasComparadas > 100, 'comparou entradas de spawn reais (' + entradasComparadas + ')');
assert(entradasComCamposExtras > 100, 'o fixture tinha entradas enriquecidas (' + entradasComCamposExtras + ')');
assert(perdas === 0, 'nenhum campo enriquecido foi perdido (perdas: ' + perdas + ')');

const tundra = gerado.zonas.find(z => z.id === 'barren_tundra');
assert(!!tundra && tundra.climasIniciais.some(c => (c.ids || []).includes('snow')),
    'climasIniciais canonico continua no gerado');
