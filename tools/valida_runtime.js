// valida_runtime.js — valida o CÓDIGO REAL de src/world/dungeon.js contra as
// regras canônicas (Regra 4 — AutoTileAdjacent.cs / AutoTileBase.cs /
// ReNoise.cs / MapLayer.cs):
// A. 26 papéis de parede: máscara canônica → papel sobre N mapas gerados
// pelo MapGeneratorPMDO real (residual de parede DEVE ser 0 — todas as
// máscaras mapeadas ou em Centro deliberado; o chão mantém as
// aproximações acordadas de corredor e contabiliza as puladas);
// B. port ReNoise (murmur3 x64 128) bit-a-bit contra os 8 vetores golden
// gerados por tools/ref_renoise.py (seeds como STRING — number perde
// precisão em 64 bits);
// C. SelectTileVariant por bits-grid: determinismo (mesma matriz → mesmos
// índices), distribuição ~50/25/25 e equivalência com o loop canônico
// do AutoTileBase.cs sobre o hash completo por BigInt;
// D. tabela do runtime tem exatamente 26 entradas e bate com a referência.
// Uso: node tools/valida_runtime.js
const fs = require("fs");

const code = fs.readFileSync("F:/POMD IDLE/src/world/dungeon.js", "utf8");

// ---------------------------------------------------------------------------
// Extração de métodos/funções do arquivo real (regex por indentação de 4
// espaços — o corpo dos métodos nunca contém "\n }" antes do fim)
// ---------------------------------------------------------------------------
function extraiMetodo(nome) {
 const m = code.match(new RegExp(" " + nome + "\\(([^)]*)\\) \\{([\\s\\S]*?)\\n \\}"));
 if (!m) throw new Error("método " + nome + " não encontrado no dungeon.js");
 return m[2];
}
function extraiFuncaoTop(nome) {
 const m = code.match(new RegExp("function " + nome + "\\(([^)]*)\\) \\{([\\s\\S]*?)\\n\\}"));
 if (!m) throw new Error("função " + nome + " não encontrada no dungeon.js");
 return m[2];
}

// Bloco murmur3 do runtime (consts RE_* + renoiseGet2D) e fnv1a64
const blocoReNoise = code.match(/const RE_M64[\s\S]*?\nfunction fnv1a64/)[0].replace(/\nfunction fnv1a64$/, "");
const blocoFnv = "function fnv1a64" + code.match(/function fnv1a64[\s\S]*?\n\}/)[0].slice("function fnv1a64".length);
const renoiseGet2D = eval("(function(){ " + blocoReNoise + "\n; return renoiseGet2D; })()");
const fnv1a64 = eval("(function(){ " + blocoReNoise + "\n" + blocoFnv + "\n; return fnv1a64; })()");

// Tabela do runtime + classe com os métodos extraídos (mesmo escopo léxico da
// tabela via IIFE no eval)
const blocoTabela = code.match(/const PAPEL_PAREDE_POR_MASCARA = \{[\s\S]*?\n\};/)[0];
const klass = eval("(function(){ " + blocoTabela + "\n" +
 "return class T {\n" +
 "constructor(m, W, H, bits) { this.matrizTiles = m; this.colunasGrid = W; this.linhasGrid = H; this.bitsVariantes = bits; }\n" +
 "isChao(x, y) {" + extraiMetodo("isChao") + "}\n" +
 "_mascaraParede(x, y) {" + extraiMetodo("_mascaraParede") + "}\n" +
 "obterChaveAutotilingParede(x, y) {" + extraiMetodo("obterChaveAutotilingParede") + "}\n" +
 "obterChaveAutotilingChao(x, y) {" + extraiMetodo("obterChaveAutotilingChao") + "}\n" +
 "_indiceVariante(x, y, n) {" + extraiMetodo("_indiceVariante") + "}\n" +
 "}; })()");

// ---------------------------------------------------------------------------
// D. Tabela do runtime: exatamente 26 papéis, batendo com a referência
// (transcrita de forma INDEPENDENTE das fontes canônicas)
// ---------------------------------------------------------------------------
const REF_PAREDE = {
 0xFF: "Centro", 0x6E: "N", 0x9B: "S", 0xCD: "L", 0x37: "O",
 0x26: "NO", 0x4C: "NE", 0x13: "SO", 0x89: "SE",
 0xDF: "QNO", 0xBF: "QNE", 0xEF: "QSO", 0x7F: "QSE",
 0x00: "Pilar", 0x01: "PontaBaixo", 0x02: "PontaEsq", 0x04: "PontaCima", 0x08: "PontaDir",
 0x05: "FinaV", 0x0A: "FinaH",
 0x17: "DobraVSO", 0x27: "DobraVNO", 0x4D: "DobraVNE", 0x8D: "DobraVSE",
 0x2E: "DobraHNO", 0x4E: "DobraHNE"
};
{
 const runtime = eval("(function(){ " + blocoTabela + "; return PAPEL_PAREDE_POR_MASCARA; })()");
 const chaves = Object.keys(runtime);
 if (chaves.length !== 26) throw new Error("tabela do runtime tem " + chaves.length + " entradas (esperado 26)");
 for (const k of Object.keys(REF_PAREDE)) {
 if (runtime[k] !== REF_PAREDE[k]) throw new Error("tabela diverge em 0x" + Number(k).toString(16) + ": " + runtime[k] + " ≠ " + REF_PAREDE[k]);
 }
 console.log("[D] tabela máscara→papel do runtime: 26/26 entradas conferem com a referência");
}

// ---------------------------------------------------------------------------
// B. ReNoise golden (seeds como STRING/BigInt — 8 vetores do ref_renoise.py)
// ---------------------------------------------------------------------------
const VETORES = [
 ["0", 0, 0, "4BBD1BF27DA918D6"],
 ["1", 2, 3, "DFA3CCFCF5126E43"],
 ["42", 32, 7, "E693CB5CB3C71615"],
 ["11891353551447149637", 373873953, 1216129225, "7451DD381C29E40E"],
 ["13241087429290935744", 1555195058, 1011968390, "54678BF7CAB63A1E"],
 ["12197522294141468738", 801306635, 685366202, "ACA89CD00049EAA0"],
 ["10324012417169069873", 702651068, 2077991846, "D00034DDD9AF8D8A"],
 ["14863799381895312671", 704136158, 1141609711, "E3BCCCEAC10A676A"]
];
{
 let ok = 0;
 for (const [s, x, y, hex] of VETORES) {
 const r = renoiseGet2D(BigInt(s), x, y);
 const obt = r.toString(16).toUpperCase().padStart(16, "0");
 if (obt === hex) ok++;
 else console.log(" ReNoise seed=" + s + " (" + x + "," + y + ") → 0x" + obt + " ≠ 0x" + hex);
 }
 console.log("[B] ReNoise do runtime vs vetores golden: " + ok + "/" + VETORES.length);
 if (ok !== VETORES.length) process.exit(1);
}

// ---------------------------------------------------------------------------
// A. 26 papéis de parede sobre N mapas reais (+ chão com as 13 conferíveis)
// ---------------------------------------------------------------------------
// Matemática canônica do AutoTileAdjacent (bit ligado = vizinho do MESMO
// terreno; fora do mapa = mesmo terreno; diagonais só com os 2 cardeais)
function maskDe(m, W, H, x, y) {
 const mesmo = (xx, yy) => (xx < 0 || yy < 0 || xx >= W || yy >= H) ? true : (m[yy][xx] === m[y][x]);
 const B = mesmo(x, y + 1), E = mesmo(x - 1, y), C = mesmo(x, y - 1), D = mesmo(x + 1, y);
 let k = 0;
 if (B) k |= 0x01;
 if (E) k |= 0x02;
 if (C) k |= 0x04;
 if (D) k |= 0x08;
 if (B && E && mesmo(x - 1, y + 1)) k |= 0x10;
 if (E && C && mesmo(x - 1, y - 1)) k |= 0x20;
 if (C && D && mesmo(x + 1, y - 1)) k |= 0x40;
 if (D && B && mesmo(x + 1, y + 1)) k |= 0x80;
 return k;
}
// Papel que o runtime DEVE produzir para cada máscara de PAREDE (26) —
// qualquer outra máscara → "Centro" (default canônico TilexFF). Chão: só as
// 13 máscaras conferíveis; o resto são aproximações acordadas (corredor).
const ESP_CHAO = { 0x9B: "S", 0x6E: "N", 0xCD: "L", 0x37: "O", 0x89: "NO", 0x13: "NE", 0x4C: "SO", 0x26: "SE", 0xFF: "Centro",
 0x9F: "BCima", 0x6F: "BBaixo", 0xCF: "BEsq", 0x3F: "BDir" };

const mapGenCode = fs.readFileSync("F:/POMD IDLE/src/world/mapGenerator.js", "utf8");
const context = { window: {} };
new Function("window", mapGenCode)(context.window);
const gerador = new context.window.MapGeneratorPMDO();

const MAPAS = 100;
let confP = 0, confC = 0, puladasC = 0, erradas = 0;
const histP = {}; // máscara → papel do runtime (histograma p/ relatório)
const exemplos = {};
for (let i = 0; i < MAPAS; i++) {
 const mapa = gerador.gerar(42, 32, 3, 3);
 const m = mapa.matriz, W = mapa.largura, H = mapa.altura;
 const t = new klass(m, W, H, null);
 for (let y = 0; y < H; y++) {
 for (let x = 0; x < W; x++) {
 const mask = maskDe(m, W, H, x, y);
 if (m[y][x] === 0) {
 // CHÃO: só máscaras do ESP_CHAO são conferíveis (aproximações
 // de corredor 1-largura PERMANECEM acordadas)
 const esperado = ESP_CHAO[mask];
 if (esperado === undefined) { puladasC++; continue; }
 const obtido = t.obterChaveAutotilingChao(x, y);
 if (obtido === esperado) confC++;
 else { erradas++; }
 } else {
 // PAREDE: TODA máscara é conferível (tabela 26 + default Centro)
 const esperado = REF_PAREDE[mask] || "Centro";
 const obtido = t.obterChaveAutotilingParede(x, y);
 histP[obtido] = (histP[obtido] || 0) + 1;
 if (obtido === esperado) confP++;
 else {
 erradas++;
 const k = "parede 0x" + mask.toString(16).toUpperCase();
 if (!exemplos[k]) exemplos[k] = "esperado " + esperado + ", obtido " + obtido + " (1º em " + x + "," + y + ")";
 }
 }
 }
 }
}
console.log("[A] mapas: " + MAPAS + " | parede: " + confP + " células conferidas, 0 puladas (residual ZERO) | chão: " + confC + " conferidas, " + puladasC + " aproximações acordadas | ERRADAS: " + erradas);
const papéisVistos = Object.keys(histP).sort();
console.log(" papéis de parede exercitados (" + papéisVistos.length + "): " + papéisVistos.join(" "));
for (const k in exemplos) console.log(" " + k + ": " + exemplos[k]);
if (erradas) process.exit(1);

// ---------------------------------------------------------------------------
// C. SelectTileVariant por bits-grid: determinismo, distribuição 50/25/25 e
// equivalência com o loop canônico (AutoTileBase.cs) sobre o hash completo
// ---------------------------------------------------------------------------
// Loop canônico INDEPENDENTE (transcrito do AutoTileBase.cs):
// index=0; for ii in 0..count-2: if (noise%2==0) {index++; noise>>=1;} else break;
function selectTileVariantCanonico(noise, count) {
 let index = 0;
 for (let ii = 0; ii < count - 1; ii++) {
 if (noise % 2n === 0n) { index++; noise >>= 1n; }
 else break;
 }
 return index;
}
// Espelho do trecho de gerarNovoMapa: seed FNV-1a da matriz + bits-grid ±20
function bitsGridDe(matriz, W, H) {
 const seed = fnv1a64(matriz, W, H);
 const stride = W + 40;
 const bits = new Uint8Array(stride * (H + 40));
 for (let y = -20; y < H + 20; y++) {
 for (let x = -20; x < W + 20; x++) {
 const h = renoiseGet2D(seed, x, y);
 bits[(y + 20) * stride + (x + 20)] = Number(h & 1n) | (Number((h >> 1n) & 1n) << 1);
 }
 }
 return { seed, bits };
}
{
 const mapa = gerador.gerar(42, 32, 3, 3);
 const m = mapa.matriz, W = mapa.largura, H = mapa.altura;
 const g1 = bitsGridDe(m, W, H);
 const g2 = bitsGridDe(m, W, H);
 // C.1 determinismo: mesma matriz → mesma seed e mesmos bits
 let iguais = g1.seed === g2.seed;
 for (let i = 0; i < g1.bits.length && iguais; i++) if (g1.bits[i] !== g2.bits[i]) iguais = false;
 // matriz diferente → seed diferente (andar regenerado muda as variantes)
 const mapa2 = gerador.gerar(42, 32, 3, 3);
 const g3 = bitsGridDe(mapa2.matriz, mapa2.largura, mapa2.altura);
 console.log("[C.1] determinismo: mesma matriz → bits idênticos (" + (iguais ? "OK" : "FALHOU") + ") | matriz distinta → seed distinta (" + (g1.seed !== g3.seed ? "OK" : "FALHOU") + ")");
 if (!iguais || g1.seed === g3.seed) process.exit(1);

 const t = new klass(m, W, H, g1.bits);
 // C.2 equivalência com o canônico sobre o hash completo (todas as células,
 // n=1..3) — os 2 bits pré-computados devem bastar
 let diverg = 0;
 for (let y = 0; y < H && diverg < 5; y++) {
 for (let x = 0; x < W && diverg < 5; x++) {
 for (let n = 1; n <= 3; n++) {
 const esperado = selectTileVariantCanonico(renoiseGet2D(g1.seed, x, y), n);
 if (t._indiceVariante(x, y, n) !== esperado) {
 diverg++;
 console.log(" _indiceVariante(" + x + "," + y + ",n=" + n + ")=" + t._indiceVariante(x, y, n) + " ≠ canônico " + esperado);
 }
 }
 }
 }
 console.log("[C.2] _indiceVariante vs SelectTileVariant canônico (hash completo, n=1..3, " + (W * H) + " células): " + (diverg ? diverg + " DIVERGÊNCIAS" : "idênticos"));
 if (diverg) process.exit(1);

 // C.3 distribuição sobre o grid inteiro com n=3 (±45-55% / 20-30% / 20-30%)
 let c0 = 0, c1 = 0, c2 = 0;
 for (let y = -20; y < H + 20; y++) {
 for (let x = -20; x < W + 20; x++) {
 const v = t._indiceVariante(x, y, 3);
 if (v === 0) c0++; else if (v === 1) c1++; else c2++;
 }
 }
 const total = c0 + c1 + c2;
 const p = v => Math.round(1000 * v / total) / 10;
 console.log("[C.3] distribuição n=3 (" + total + " células): " + p(c0) + "% / " + p(c1) + "% / " + p(c2) + "% (esperado ~50/25/25)");
 if (Math.abs(p(c0) - 50) > 5 || Math.abs(p(c1) - 25) > 5 || Math.abs(p(c2) - 25) > 5) process.exit(1);

 // C.4 n=2 → 50/50
 let d0 = 0, d1 = 0;
 for (let y = -20; y < H + 20; y++) {
 for (let x = -20; x < W + 20; x++) {
 if (t._indiceVariante(x, y, 2) === 0) d0++; else d1++;
 }
 }
 const dt = d0 + d1;
 console.log("[C.4] distribuição n=2: " + Math.round(1000 * d0 / dt) / 10 + "% / " + Math.round(1000 * d1 / dt) / 10 + "% (esperado ~50/50)");
 if (Math.abs(d0 / dt - 0.5) > 0.05) process.exit(1);
}

console.log("valida_runtime.js: TODAS as seções passaram ");
