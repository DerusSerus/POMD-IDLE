// test_temas.js — Validação offline dos temas de tileset por andar (Node)
// ============================================================================
// Checa o que o runtime (src/world/dungeon.js) assume dos artefatos gerados
// por tools/gerar_temas.py:
// 1. assets/tiles/temas/temas.js define window.TEMAS_MANIFEST válido
// (versao, total, _legado primeiro, ids únicos e seguros para URL);
// 2. todo tema do manifesto tem PNG 433x612 RGBA 8-bit na pasta temas/
// (geometria espelhada das constantes do dungeon.js) com as 39 células
// base não-vazias (26 papéis de parede: 3x3 + quinas + 13 de parede
// fina/ponta/junção; 13 de chão: 3x3 + bocas), layout estrito do grid
// 5x18 (nenhuma célula fora dos papéis declarados) e variantes V1/V2
// presentes exatamente quando o manifesto "var" declara n>=2;
// 3. _legado.png é pixel-idêntico ao recorte do tileset.png original nas
// 18 células clássicas; quinas/bocas/13 papéis raros == Centro do mesmo
// tipo (o tileset antigo não os possui; o artefato preserva o visual clássico)
// e TODAS as células V1/V2 ficam vazias (o legado não tem "var");
// 4. rotação temaDoAndar(andar) extraída do dungeon.js real;
// 5. GOLDEN: cada célula (base + variantes V1/V2) dos PNGs dos 154 temas
// PMDO é byte-idêntica à composição INDEPENDENTE das fontes canônicas
// (PMDO Data/AutoTile JSONs + pacotes Content/Tile/*.tile), replicando
// o mesmo alpha blending do colar() do gerador; as contagens do
// manifesto "var" batem com o nº de variantes de cada máscara nos JSONs;
// 6. ReNoise do runtime (murmur3 x64 128, port BigInt extraído do
// dungeon.js real) contra os 8 vetores golden do tools/ref_renoise.py
// — a fonte de aleatoriedade das variantes decorativas.
//
// OBS: o total esperado (155 = 1 legado + 154 PMDO) reflete o dataset
// atual do PMDO; ao regenerar com outro número de temas, atualize AQUI.
// Uso: node tools/test_temas.js

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const RAIZ = path.join(__dirname, "..");
const PASTA_TEMAS = path.join(RAIZ, "assets", "tiles", "temas");
const TILESET = path.join(RAIZ, "assets", "tiles", "tileset.png");
// Fontes canônicas (Regra 4) — read-only estrito
const PMDO = "F:\\POMD IDLE\\third_party\\PMDOSetup\\PMDO";
const AUTO = path.join(PMDO, "Data", "AutoTile");
const TILEDIR = path.join(PMDO, "Content", "Tile");

// ---- geometria canônica do dungeon.js (espelho das constantes do runtime) ----
const XB = 9, YB = 163, PITCH = 25, TW = 24, TH = 24;
const SALTO_PAREDE = 75, SALTO_CHAO = 300;
const LARG = XB + 4 * PITCH + SALTO_CHAO + TW; // 433 (colunas 3-4 = quinas/bocas)
const ALT = YB + 17 * PITCH + TH; // 612 (18 fileiras: base + V1 + V2)
const V_SALTO = 6; // fileiras por variante: V1 = row+6 (+150px), V2 = row+12 (+300px)
// Papel → (coluna, linha) do bloco 3x3 — mesmo dict tilesParedes do dungeon.js
const POS = { SE: [0, 0], S: [1, 0], SO: [2, 0], L: [0, 1], Centro: [1, 1], O: [2, 1], NE: [0, 2], N: [1, 2], NO: [2, 2] };
// Quinas de parede / bocas de corredor: colunas 3-4 (mesmo layout do gerador)
const POS_QUINAS = { QSE: [3, 0], QSO: [4, 0], QNE: [3, 1], QNO: [4, 1] };
const POS_BOCAS = { BCima: [3, 0], BDir: [4, 0], BEsq: [3, 1], BBaixo: [4, 1] };
// 13 papéis de parede fina/ponta/junção — fileiras 2-5 do bloco de PAREDE
// (mesmo layout do POS_RARAS do gerador; no bloco de chão ficam vazios)
const POS_RARAS = { FinaH: [3, 2], FinaV: [4, 2], Pilar: [0, 3], PontaBaixo: [1, 3], PontaEsq: [2, 3],
 PontaCima: [3, 3], PontaDir: [4, 3], DobraVSO: [0, 4], DobraVNO: [1, 4],
 DobraVNE: [2, 4], DobraVSE: [3, 4], DobraHNO: [4, 4], DobraHNE: [0, 5] };
// Papel → máscara AutoTileAdjacent (bit ligado = vizinho do MESMO terreno)
const MASK_PAREDE = { N: 0x6E, S: 0x9B, L: 0xCD, O: 0x37, Centro: 0xFF,
 NO: 0x26, NE: 0x4C, SO: 0x13, SE: 0x89,
 QNO: 0xDF, QNE: 0xBF, QSO: 0xEF, QSE: 0x7F,
 Pilar: 0x00, PontaBaixo: 0x01, PontaEsq: 0x02, PontaCima: 0x04, PontaDir: 0x08,
 FinaV: 0x05, FinaH: 0x0A,
 DobraVSO: 0x17, DobraVNO: 0x27, DobraVNE: 0x4D, DobraVSE: 0x8D,
 DobraHNO: 0x2E, DobraHNE: 0x4E };
const MASK_CHAO = { N: 0x6E, S: 0x9B, L: 0xCD, O: 0x37, Centro: 0xFF,
 NO: 0x89, NE: 0x13, SO: 0x4C, SE: 0x26, // cantos espelhados 180°
 BCima: 0x9F, BBaixo: 0x6F, BEsq: 0xCF, BDir: 0x3F };
// Blocos do mini-sheet: parede = 26 papéis (3x3 ∪ quinas ∪ raros); chão = 13
// (3x3 ∪ bocas — idem CHAVES_CHAO do dungeon.js; os 13 raros só existem na parede)
const ROLES_PAREDE = Object.assign({}, POS, POS_QUINAS, POS_RARAS);
const ROLES_CHAO = Object.assign({}, POS, POS_BOCAS);
const TOTAL_ESPERADO = 155; // 1 _legado + 154 temas PMDO

let falhas = 0;
let checagens = 0;
function ok(cond, msg) {
 checagens++;
 if (!cond) { falhas++; console.error(" " + msg); }
}

// ---- PNG: leitor de chunks + decodificador RGBA 8-bit (mirror do gerar_temas.py)
function lerChunks(raw) {
 const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
 if (!raw.slice(0, 8).equals(SIG)) throw new Error("assinatura PNG ausente");
 const chunks = [];
 let pos = 8;
 while (pos + 8 <= raw.length) {
 const ln = raw.readUInt32BE(pos);
 const typ = raw.slice(pos + 4, pos + 8).toString("latin1");
 chunks.push({ typ, data: raw.slice(pos + 8, pos + 8 + ln) });
 pos += 12 + ln;
 if (typ === "IEND") break;
 }
 return chunks;
}

function decodificarPNG(raw) {
 const chunks = lerChunks(raw);
 const ihdr = chunks.find(c => c.typ === "IHDR");
 if (!ihdr) throw new Error("IHDR ausente");
 const w = ihdr.data.readUInt32BE(0), h = ihdr.data.readUInt32BE(4);
 const bd = ihdr.data.readUInt8(8), ct = ihdr.data.readUInt8(9);
 const interlace = ihdr.data.readUInt8(12);
 if (bd !== 8) throw new Error("bit depth " + bd + " não suportado (esperado 8)");
 if (interlace !== 0) throw new Error("PNG entrelaçado não suportado");
 const NCANAIS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ct];
 if (!NCANAIS) throw new Error("color type " + ct + " não suportado");
 const plte = chunks.find(c => c.typ === "PLTE");
 const trns = chunks.find(c => c.typ === "tRNS");
 if (ct === 3 && !plte) throw new Error("PNG paletizado sem PLTE");
 const idat = Buffer.concat(chunks.filter(c => c.typ === "IDAT").map(c => c.data));
 const rawScan = zlib.inflateSync(idat);

 const st = w * NCANAIS;
 const px = Buffer.alloc(w * h * 4);
 let prev = Buffer.alloc(st);
 let p = 0;
 for (let y = 0; y < h; y++) {
 const ft = rawScan[p]; p += 1;
 const line = Buffer.from(rawScan.slice(p, p + st)); p += st;
 if (ft === 1) {
 for (let i = NCANAIS; i < st; i++) line[i] = (line[i] + line[i - NCANAIS]) & 255;
 } else if (ft === 2) {
 for (let i = 0; i < st; i++) line[i] = (line[i] + prev[i]) & 255;
 } else if (ft === 3) {
 for (let i = 0; i < st; i++) {
 const a = i >= NCANAIS ? line[i - NCANAIS] : 0;
 line[i] = (line[i] + ((a + prev[i]) >> 1)) & 255;
 }
 } else if (ft === 4) {
 for (let i = 0; i < st; i++) {
 const a = i >= NCANAIS ? line[i - NCANAIS] : 0;
 const b = prev[i];
 const c = i >= NCANAIS ? prev[i - NCANAIS] : 0;
 const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
 const pr = (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
 line[i] = (line[i] + pr) & 255;
 }
 }
 for (let x = 0; x < w; x++) {
 const i = x * NCANAIS;
 const o = (y * w + x) * 4;
 if (ct === 6) { line.copy(px, o, i, i + 4); }
 else if (ct === 2) { px[o] = line[i]; px[o + 1] = line[i + 1]; px[o + 2] = line[i + 2]; px[o + 3] = 255; }
 else if (ct === 0) { px[o] = px[o + 1] = px[o + 2] = line[i]; px[o + 3] = 255; }
 else if (ct === 4) { px[o] = px[o + 1] = px[o + 2] = line[i]; px[o + 3] = line[i + 1]; }
 else if (ct === 3) {
 const idx = line[i];
 px[o] = plte[idx * 3]; px[o + 1] = plte[idx * 3 + 1]; px[o + 2] = plte[idx * 3 + 2];
 px[o + 3] = (trns && idx < trns.length) ? trns[idx] : 255;
 }
 }
 prev = line;
 }
 return { w, h, bd, ct, px };
}

// Extrai a célula 24x24 de um mini-sheet decodificado
// (v = 0 base; 1 = V1 (row+6); 2 = V2 (row+12) — mesma geometria do gerador)
function extraiCelula(dec, col, row, salto, v = 0) {
 const dx = XB + col * PITCH + salto, dy = YB + (row + V_SALTO * v) * PITCH;
 const cel = Buffer.alloc(TW * TH * 4);
 for (let yy = 0; yy < TH; yy++) {
 const ia = ((dy + yy) * dec.w + dx) * 4;
 dec.px.copy(cel, yy * TW * 4, ia, ia + TW * 4);
 }
 return cel;
}

// Célula 24x24 100% transparente?
function celulaVazia(dec, col, row, salto, v = 0) {
 const dx = XB + col * PITCH + salto, dy = YB + (row + V_SALTO * v) * PITCH;
 for (let yy = 0; yy < TH; yy++) {
 const base = ((dy + yy) * dec.w + dx) * 4 + 3;
 for (let xx = 0; xx < TW; xx++) if (dec.px[base + xx * 4] !== 0) return false;
 }
 return true;
}

// Conta bytes divergentes entre duas células 24x24 RGBA
function diferencaCelulas(a, b) {
 let dif = 0;
 for (let i = 0; i < TW * TH * 4; i++) if (a[i] !== b[i]) dif++;
 return dif;
}

// ---- 1) manifesto temas.js ---------------------------------------------------
console.log("=== 1) Manifesto (assets/tiles/temas/temas.js) ===");
const js = fs.readFileSync(path.join(PASTA_TEMAS, "temas.js"), "utf8");
const PREFIXO = "window.TEMAS_MANIFEST = ";
const idxPrefixo = js.indexOf(PREFIXO);
ok(idxPrefixo !== -1, "temas.js define window.TEMAS_MANIFEST");
let man = null;
if (idxPrefixo !== -1) {
 const corpo = js.slice(idxPrefixo + PREFIXO.length).trim();
 ok(corpo.endsWith(";"), "manifesto termina com ';'");
 try {
 man = JSON.parse(corpo.replace(/;\s*$/, ""));
 } catch (e) {
 ok(false, "manifesto não é JSON válido: " + e.message);
 }
}
if (man) {
 ok(typeof man.versao === "string" && man.versao.length > 0, "manifesto tem 'versao' (" + man.versao + ")");
 ok(Array.isArray(man.temas) && Number.isInteger(man.total) && man.total === man.temas.length,
 "total (" + man.total + ") bate com temas.length (" + (man.temas ? man.temas.length : "n/a") + ")");
 ok(man.total === TOTAL_ESPERADO, "total de temas = " + TOTAL_ESPERADO + " (1 legado + 154 PMDO); obtido " + man.total);
 ok(man.temas[0] && man.temas[0].id === "_legado", "primeiro tema do ciclo é _legado (artefato)");
 ok(!man.temas[0].var, "_legado sem 'var' (V1/V2 do legado ficam vazias no sheet)");
 ok(man.temas.slice(1).every(t => t.var && typeof t.var.parede === "object" && typeof t.var.chao === "object"),
 "todos os temas PMDO têm 'var' com dicts parede/chao (podem ser vazios)");
 const ids = man.temas.map(t => t.id);
 ok(new Set(ids).size === ids.length, "ids de tema únicos");
 ok(ids.every(id => /^[A-Za-z0-9_-]+$/.test(id)), "ids são seguros para URL/arquivo");
 ok(man.temas.every(t => typeof t.nome === "string" && t.nome.length > 0), "todos os temas têm nome");
 console.log("manifesto: versao=" + man.versao + " | total=" + man.total + " (_legado + " + (man.total - 1) + " PMDO)");
 console.log("ciclo: indice0=" + man.temas[0].id + " | indice1=" + man.temas[1].id + " | indice2=" + man.temas[2].id + " | ultimo=" + man.temas[man.temas.length - 1].id);
}

// ---- 2) PNGs por tema: 433x612, 39 base + layout estrito + V1/V2 -------------
console.log("=== 2) Mini-sheets por tema (geometria do dungeon.js: 433x612) ===");
if (man) {
 // Slots de papel do grid 5x18 de um bloco: (col, row+6v) para v=0..2.
 // Fora desses slots o gerador nunca escreve — célula DEVE ser vazia.
 const slotsDe = (roles) => {
 const s = new Set();
 for (const papel in roles) {
 const [col, row] = roles[papel];
 for (let v = 0; v <= 2; v++) s.add(col + "," + (row + V_SALTO * v));
 }
 return s;
 };
 let decodificados = 0, varDeclaradas = 0;
 for (const t of man.temas) {
 const arq = path.join(PASTA_TEMAS, t.id + ".png");
 ok(fs.existsSync(arq), t.id + ".png existe");
 if (!fs.existsSync(arq)) continue;
 let dec = null;
 try {
 dec = decodificarPNG(fs.readFileSync(arq));
 decodificados++;
 } catch (e) {
 ok(false, t.id + ".png não decodifica: " + e.message);
 continue;
 }
 ok(dec.w === LARG && dec.h === ALT && dec.bd === 8 && dec.ct === 6,
 t.id + ".png: " + dec.w + "x" + dec.h + " bd" + dec.bd + " ct" + dec.ct + " (esperado " + LARG + "x" + ALT + " bd8 ct6)");

 // nº de variantes do papel segundo o manifesto (ausente = 1)
 const nVar = (tipo, papel) => (t.var && t.var[tipo] && t.var[tipo][papel]) || 1;

 let baseVazias = 0, foraLayout = 0, varErradas = [];
 for (const [roles, salto, tipo] of [[ROLES_PAREDE, SALTO_PAREDE, "parede"], [ROLES_CHAO, SALTO_CHAO, "chao"]]) {
 const slots = slotsDe(roles);
 for (let row = 0; row < 18; row++) {
 for (let col = 0; col < 5; col++) {
 if (!slots.has(col + "," + row) && !celulaVazia(dec, col, row, salto)) foraLayout++;
 }
 }
 for (const papel in roles) {
 const [col, row] = roles[papel];
 if (celulaVazia(dec, col, row, salto, 0)) baseVazias++;
 const n = nVar(tipo, papel);
 if (n >= 2) varDeclaradas++;
 // slot V1/V2 visível ⟺ manifesto declara mais de v variantes
 for (let v = 1; v <= 2; v++) {
 if (!celulaVazia(dec, col, row, salto, v) !== (n > v)) varErradas.push(tipo + " " + papel + " V" + v);
 }
 }
 }
 ok(baseVazias === 0, t.id + ": 39/39 células base com pixel visível (" + baseVazias + " vazias)");
 ok(foraLayout === 0, t.id + ": layout estrito — células fora dos papéis ficam vazias (" + foraLayout + " sujas)");
 ok(varErradas.length === 0, t.id + ": slots V1/V2 ⟺ manifesto \"var\"" +
 (varErradas.length ? " (" + varErradas.slice(0, 3).join(", ") + (varErradas.length > 3 ? ", …" : "") + ")" : ""));
 }
 console.log("mini-sheets decodificados: " + decodificados + "/" + man.total +
 " | papéis multi-variante no manifesto: " + varDeclaradas);
}

// ---- 3) _legado.png pixel-idêntico ao recorte do tileset.png -----------------
console.log("=== 3) _legado.png vs tileset.png (visual clássico preservado) ===");
let leg = null, base = null;
try {
 leg = decodificarPNG(fs.readFileSync(path.join(PASTA_TEMAS, "_legado.png")));
} catch (e) { ok(false, "_legado.png não decodifica: " + e.message); }
try {
 base = decodificarPNG(fs.readFileSync(TILESET));
} catch (e) { ok(false, "tileset.png não decodifica: " + e.message); }
if (leg && base) {
 // 18 células clássicas byte-a-byte idênticas ao tileset.png original
 let dif = 0;
 for (const papel in POS) {
 const col = POS[papel][0], row = POS[papel][1];
 for (const salto of [SALTO_PAREDE, SALTO_CHAO]) {
 const dx = XB + col * PITCH + salto;
 const dy = YB + row * PITCH;
 for (let yy = 0; yy < TH; yy++) {
 for (let xx = 0; xx < TW; xx++) {
 const ia = ((dy + yy) * leg.w + dx + xx) * 4;
 const ib = ((dy + yy) * base.w + dx + xx) * 4;
 if (leg.px[ia] !== base.px[ib] || leg.px[ia + 1] !== base.px[ib + 1] ||
 leg.px[ia + 2] !== base.px[ib + 2] || leg.px[ia + 3] !== base.px[ib + 3]) dif++;
 }
 }
 }
 }
 ok(dif === 0, "_legado.png idêntico ao tileset.png nas 18 células clássicas (" + dif + " pixels divergentes)");
 if (dif === 0) console.log("18/18 células clássicas byte-a-byte idênticas ao tileset.png original");

 // Quinas de parede == Centro(parede) e bocas de chão == Centro(chão):
 // o tileset clássico não possui esses tiles — o gerador copia o Centro
 // (o artefato mantém rocha maciça nas quinas e piso liso nas bocas).
 const centroP = extraiCelula(leg, POS.Centro[0], POS.Centro[1], SALTO_PAREDE);
 const centroC = extraiCelula(leg, POS.Centro[0], POS.Centro[1], SALTO_CHAO);
 let difQB = 0, quais = [];
 for (const papel in POS_QUINAS) {
 const d = diferencaCelulas(extraiCelula(leg, POS_QUINAS[papel][0], POS_QUINAS[papel][1], SALTO_PAREDE), centroP);
 if (d > 0) { difQB += d; quais.push(papel + "(parede)"); }
 }
 for (const papel in POS_BOCAS) {
 const d = diferencaCelulas(extraiCelula(leg, POS_BOCAS[papel][0], POS_BOCAS[papel][1], SALTO_CHAO), centroC);
 if (d > 0) { difQB += d; quais.push(papel + "(chão)"); }
 }
 // Os 13 papéis de parede fina/ponta/junção também não existem no tileset
 // clássico — o gerador copia o Centro de parede (parede fina vira rocha
 // maciça no artefato legado, como sempre foi).
 for (const papel in POS_RARAS) {
 const d = diferencaCelulas(extraiCelula(leg, POS_RARAS[papel][0], POS_RARAS[papel][1], SALTO_PAREDE), centroP);
 if (d > 0) { difQB += d; quais.push(papel + "(parede fina)"); }
 }
 ok(difQB === 0, "_legado.png: quinas/bocas/13 papéis raros == Centro do mesmo tipo (" + difQB + " px divergentes" +
 (quais.length ? "; divergiram: " + quais.join(", ") : "") + ")");
 if (difQB === 0) console.log("21/21 células novas do legado == Centro (artefato inalterado: quinas, bocas e paredes finas)");

 // V1/V2 do legado: TODAS vazias (manifesto sem "var" para _legado)
 let vaz = 0;
 for (const [roles, salto] of [[ROLES_PAREDE, SALTO_PAREDE], [ROLES_CHAO, SALTO_CHAO]]) {
 for (const papel in roles) {
 for (let v = 1; v <= 2; v++) {
 if (celulaVazia(leg, roles[papel][0], roles[papel][1], salto, v)) vaz++;
 }
 }
 }
 const totalSlots = (Object.keys(ROLES_PAREDE).length + Object.keys(ROLES_CHAO).length) * 2;
 ok(vaz === totalSlots, "_legado.png: todas as células V1/V2 vazias (" + vaz + "/" + totalSlots + ")");
}

// ---- 4) rotação temaDoAndar() extraída do dungeon.js real --------------------
console.log("=== 4) Rotação de temas por andar (temaDoAndar do dungeon.js) ===");
const codigoDungeon = fs.readFileSync(path.join(RAIZ, "src", "world", "dungeon.js"), "utf8");
// Extrai o corpo contando chaves: a regex antiga parava no primeiro "\n " e
// truncava o método quando ele ganhou o bloco aninhado da zona ativa.
function extrairCorpoMetodo(codigo, assinatura) {
 const inicio = codigo.indexOf(assinatura);
 if (inicio < 0) return null;
 const abre = codigo.indexOf("{", inicio + assinatura.length - 1);
 if (abre < 0) return null;
 let profundidade = 0;
 for (let i = abre; i < codigo.length; i++) {
  if (codigo[i] === "{") profundidade++;
  else if (codigo[i] === "}") {
   profundidade--;
   if (profundidade === 0) return codigo.slice(abre + 1, i);
  }
 }
 return null;
}
const corpoMetodo = extrairCorpoMetodo(codigoDungeon, "temaDoAndar(andar)");
ok(corpoMetodo !== null, "método temaDoAndar(andar) encontrado no dungeon.js");
if (corpoMetodo && man) {
 // O runtime consulta window.zoneLoader; no headless nao ha zona carregada,
 // então o método deve seguir o fallback legado de rotação por andar.
 if (typeof global.window === "undefined") global.window = {};
 // Roda o corpo REAL do método com um this falso (mesma aritmética do runtime)
 const corpo = corpoMetodo.replace(/this\./g, "ctx.");
 const fn = new Function("ctx", "andar", corpo);
 const ctx = { manifestoTemas: man };
 const tema = (andar) => fn(ctx, andar).id;
 // _legado e o placeholder antigo; o runtime troca o B1F pelo tema canonico.
 const temaInicial = "western_cave_1";
 ok(tema(1) === temaInicial, "B1F → " + temaInicial + " (obtido " + tema(1) + ")");
 ok(tema(2) === man.temas[1].id, "B2F → " + man.temas[1].id);
 ok(tema(3) === man.temas[2].id, "B3F → " + man.temas[2].id);
 ok(tema(man.total) === man.temas[man.total - 1].id, "B" + man.total + "F → último tema do ciclo");
 ok(tema(man.total + 1) === temaInicial, "B" + (man.total + 1) + "F → wrap de volta ao " + temaInicial);
 ok(tema(man.total + 2) === man.temas[1].id, "wrap+1 segue o ciclo (B" + (man.total + 2) + "F → " + man.temas[1].id + ")");
 console.log("rotação: B1F→" + temaInicial + " | B2F→" + man.temas[1].id + " | B" + man.total + "F→" + man.temas[man.total - 1].id + " | B" + (man.total + 1) + "F→" + temaInicial + " (wrap)");
}

// ---- 5) GOLDEN: células dos PNGs vs fontes canônicas do PMDO -----------------
console.log("=== 5) Golden: PNGs vs PMDO (JSONs AutoTile + pacotes .tile) ===");
if (!fs.existsSync(AUTO)) {
 ok(false, "dataset do PMDO não encontrado: " + AUTO + " (golden test exige a fonte canônica)");
} else if (man) {
 // JSON canônico (utf-8-sig — strip do BOM) → { máscara → variantes }
 function lerAutotile(arq) {
 const txt = fs.readFileSync(arq, "utf8").replace(/^\uFEFF/, "");
 const tiles = JSON.parse(txt).Object.Tiles;
 const masks = {};
 for (const k in tiles) {
 if (k.startsWith("Tilex")) {
 const m = parseInt(k.slice(5), 16);
 if (!Number.isNaN(m)) masks[m] = tiles[k];
 }
 }
 return masks;
 }

 // Pacote .tile (formato ImportHelper.SaveTileSheet):
 // [int32 TileSize=24][int32 N][N×(int32 X, int32 Y, int64 PosAbs)] e, em
 // cada PosAbs, [int64 tamanho][stream PNG] — little-endian.
 const cachePacotes = {};
 function pacote(sheet) {
 if (Object.prototype.hasOwnProperty.call(cachePacotes, sheet)) return cachePacotes[sheet];
 const arq = path.join(TILEDIR, sheet + ".tile");
 if (!fs.existsSync(arq)) { cachePacotes[sheet] = null; return null; }
 const buf = fs.readFileSync(arq);
 const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
 const n = dv.getInt32(4, true);
 const guia = new Map();
 let off = 8;
 for (let i = 0; i < n; i++) {
 const x = dv.getInt32(off, true), y = dv.getInt32(off + 4, true);
 guia.set(x + "," + y, Number(dv.getBigInt64(off + 8, true)));
 off += 16;
 }
 const cachePNG = new Map();
 cachePacotes[sheet] = {
 pngEm(x, y) {
 const key = x + "," + y;
 if (!guia.has(key)) return null;
 if (cachePNG.has(key)) return cachePNG.get(key);
 const pos = guia.get(key);
 const tam = Number(dv.getBigInt64(pos, true));
 const png = Buffer.from(buf.buffer, buf.byteOffset + pos + 8, tam);
 const dec = decodificarPNG(png);
 if (dec.w !== TW || dec.h !== TH) {
 throw new Error(sheet + ".tile(" + x + "," + y + "): " + dec.w + "x" + dec.h + " (esperado 24x24)");
 }
 cachePNG.set(key, dec);
 return dec;
 }
 };
 return cachePacotes[sheet];
 }

 // Máscara → LISTA de variantes; cada variante = [(sheet, x, y), ...] das
 // camadas. Fallback canônico do GetTileVariants: máscara ausente usa a
 // lista TilexFF INTEIRA (inclusive a contagem de variantes). Espelha o
 // resolver_variacoes do gerador: variantes sem camadas são descartadas.
 function resolverVariantes(masks, mask) {
 for (const m of [mask, 0xFF]) {
 if (masks[m] && masks[m].length) {
 const variacoes = [];
 for (const varr of masks[m]) {
 const camadas = [];
 for (const layer of varr) {
 const fr = layer.Frames[0];
 camadas.push([fr.Sheet, fr.TexLoc.X, fr.TexLoc.Y]);
 }
 if (camadas.length) variacoes.push(camadas);
 }
 if (variacoes.length) return [variacoes, m !== mask];
 }
 }
 return [null, true];
 }

 // Alpha blending idêntico ao colar() do gerador:
 // oa = sa + floor(da*(255-sa)/255); val = floor((sc*sa + floor(dc*da*(255-sa)/255))/oa)
 function comporCelula(camadas) {
 const folha = Buffer.alloc(TW * TH * 4);
 for (const [sheet, tx, ty] of camadas) {
 const pac = pacote(sheet);
 const rgba = pac ? pac.pngEm(tx, ty) : null;
 if (!rgba) return null; // TexLoc indisponível
 for (let yy = 0; yy < TH; yy++) {
 for (let xx = 0; xx < TW; xx++) {
 const si = (yy * TW + xx) * 4;
 const di = si;
 const sa = rgba.px[si + 3];
 if (sa === 0) continue;
 if (sa === 255) {
 folha[di] = rgba.px[si];
 folha[di + 1] = rgba.px[si + 1];
 folha[di + 2] = rgba.px[si + 2];
 folha[di + 3] = 255;
 } else {
 const da = folha[di + 3];
 const oa = sa + Math.floor(da * (255 - sa) / 255);
 if (oa === 0) continue;
 for (let c = 0; c < 3; c++) {
 const sc = rgba.px[si + c], dc = folha[di + c];
 folha[di + c] = Math.floor((sc * sa + Math.floor(dc * da * (255 - sa) / 255)) / oa);
 }
 folha[di + 3] = oa;
 }
 }
 }
 }
 return folha;
 }

 let temasGold = 0, celulasGold = 0, fallbacks = 0, manifestOk = 0;
 for (const t of man.temas) {
 if (t.id === "_legado") continue; // tema legado validado na seção 3
 let dec = null, w_masks = null, f_masks = null;
 try {
 dec = decodificarPNG(fs.readFileSync(path.join(PASTA_TEMAS, t.id + ".png")));
 w_masks = lerAutotile(path.join(AUTO, t.id + "_wall.json"));
 f_masks = lerAutotile(path.join(AUTO, t.id + "_floor.json"));
 } catch (e) {
 ok(false, t.id + ": fonte canônica/PNG não lê: " + e.message);
 continue;
 }
 // Mesmos jobs do compor_tema: 3x3 ×2 + quinas (parede) + bocas (chão)
 // + 13 papéis raros (parede — o bug da parede de 1 SQM)
 const jobs = [
 [POS, w_masks, MASK_PAREDE, SALTO_PAREDE, "parede"],
 [POS, f_masks, MASK_CHAO, SALTO_CHAO, "chao"],
 [POS_QUINAS, w_masks, MASK_PAREDE, SALTO_PAREDE, "parede"],
 [POS_BOCAS, f_masks, MASK_CHAO, SALTO_CHAO, "chao"],
 [POS_RARAS, w_masks, MASK_PAREDE, SALTO_PAREDE, "parede"],
 ];
 let difTotal = 0, primeira = "", indisponivel = "", varErrada = "";
 for (const [posicoes, masks, tabela, salto, tipo] of jobs) {
 for (const papel in posicoes) {
 const [variacoes, usouFallback] = resolverVariantes(masks, tabela[papel]);
 if (usouFallback) fallbacks++;
 // Máscara irrecuperável → o gerador aborta o tema (não ocorre
 // no dataset atual: 0 avisos no relatório da geração)
 if (!variacoes) { if (!indisponivel) indisponivel = tipo + " " + papel + " (máscara irrecuperável)"; continue; }
 if (variacoes.length > 3 && !varErrada) {
 varErrada = tipo + " " + papel + ": " + variacoes.length + " variantes (>3) — sheet só tem V1/V2";
 }
 // dataset canônico: máx 3 variantes por máscara (espelha o
 // truncamento + aviso do gerador)
 const n = Math.min(variacoes.length, 3);
 // Contagem do manifesto "var" == nº de variantes da máscara
 // no JSON (só papéis com n>=2 entram; fallback usa a contagem
 // da lista TilexFF — regra canônica do GetTileVariants)
 const declarado = (t.var && t.var[tipo] && t.var[tipo][papel]) || 0;
 if (declarado !== (n >= 2 ? n : 0) && !varErrada) {
 varErrada = tipo + " " + papel + ": manifesto \"var\"=" + (declarado || "—") + " ≠ JSON " + n;
 }
 for (let vi = 0; vi < n; vi++) {
 const esperado = comporCelula(variacoes[vi]);
 if (!esperado) { if (!indisponivel) indisponivel = tipo + " " + papel + " v" + vi + " (TexLoc indisponível)"; continue; }
 const [col, row] = posicoes[papel];
 const d = diferencaCelulas(extraiCelula(dec, col, row, salto, vi), esperado);
 celulasGold++;
 if (d > 0) { difTotal += d; if (!primeira) primeira = tipo + " " + papel + " v" + vi; }
 }
 }
 }
 ok(difTotal === 0 && !indisponivel && !varErrada,
 t.id + ": 39 papéis (26 parede + 13 chão) × variantes byte-idênticos às fontes canônicas" +
 (difTotal ? " (" + difTotal + " px divergentes, 1ª em " + primeira + ")" : "") +
 (indisponivel ? " (" + indisponivel + ")" : "") +
 (varErrada ? " (manifesto var: " + varErrada + ")" : ""));
 if (!indisponivel && !varErrada) manifestOk++;
 temasGold++;
 }
 console.log("golden: " + temasGold + "/" + (man.total - 1) + " temas | " + celulasGold +
 " células comparadas byte-a-byte (base + variantes V1/V2) | contagens \"var\" conferidas: " +
 manifestOk + "/" + (man.total - 1) + " | fallbacks TilexFF: " + fallbacks);
}

// ---- 6) ReNoise do runtime vs vetores golden do ref_renoise.py ---------------
console.log("=== 6) ReNoise do dungeon.js (murmur3 x64 128) vs vetores golden ===");
{
 const mRe = codigoDungeon.match(/const RE_M64[\s\S]*?\nfunction fnv1a64/);
 ok(mRe !== null, "bloco ReNoise (RE_M64 … renoiseGet2D) encontrado no dungeon.js");
 if (mRe) {
 const bloco = mRe[0].replace(/\nfunction fnv1a64$/, "");
 let renoiseGet2D = null;
 try {
 // O bloco termina em comentário de linha: o \n antes do return é
 // essencial (senão o return vira parte do comentário)
 renoiseGet2D = eval("(function(){ " + bloco + "\n; return renoiseGet2D; })()");
 } catch (e) {
 ok(false, "eval do bloco ReNoise do dungeon.js falhou: " + e.message);
 }
 ok(typeof renoiseGet2D === "function", "renoiseGet2D extraída do dungeon.js e executável");
 if (typeof renoiseGet2D === "function") {
 // 8 vetores golden do tools/ref_renoise.py (BigInt literal — seed
 // de 64 bits não cabe em number sem perder precisão)
 const VETORES = [
 [0n, 0, 0, "4BBD1BF27DA918D6"],
 [1n, 2, 3, "DFA3CCFCF5126E43"],
 [42n, 32, 7, "E693CB5CB3C71615"],
 [11891353551447149637n, 373873953, 1216129225, "7451DD381C29E40E"],
 [13241087429290935744n, 1555195058, 1011968390, "54678BF7CAB63A1E"],
 [12197522294141468738n, 801306635, 685366202, "ACA89CD00049EAA0"],
 [10324012417169069873n, 702651068, 2077991846, "D00034DDD9AF8D8A"],
 [14863799381895312671n, 704136158, 1141609711, "E3BCCCEAC10A676A"],
 ];
 const falhos = [];
 for (const [seed, x, y, hex] of VETORES) {
 const obt = renoiseGet2D(seed, x, y).toString(16).toUpperCase().padStart(16, "0");
 if (obt !== hex) falhos.push("seed=" + seed + " (" + x + "," + y + ") → 0x" + obt + " ≠ 0x" + hex);
 }
 ok(falhos.length === 0, "ReNoise: " + (VETORES.length - falhos.length) + "/" + VETORES.length +
 " vetores golden" + (falhos.length ? "; " + falhos.join(" | ") : ""));
 console.log("ReNoise do dungeon.js: " + (VETORES.length - falhos.length) + "/" + VETORES.length +
 " vetores golden batem (idêntico ao tools/ref_renoise.py)");
 }
 }
}

// ---- resumo -----------------------------------------------------------------
console.log("\n=== test_temas.js: " + checagens + " checagens | " + (falhas ? falhas + " FALHA(S)" : "TUDO OK") + " ===");
process.exit(falhas ? 1 : 0);
