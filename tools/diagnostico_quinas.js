// diagnostico_quinas.js — Histograma de máscaras canônicas do AutoTileAdjacent
// ============================================================================
// Replica EXATAMENTE a matemática do RogueEssence (AutoTileAdjacent.textureMainBlock
// + AutoTileBase.IsBlocked + MapLayer.CalculateAutotiles) sobre mapas gerados pelo
// MapGeneratorPMDO local, e cruza com os papéis que o runtime (dungeon.js) cobre
// hoje — revelando quais máscaras o jogo renderiza diferente do PMDO.
//
// Regra canônica: bit LIGADO = vizinho do MESMO terreno (fora do mapa = mesmo
// terreno); bits diagonais (quads) só contam quando os 2 cardeais que os ladeiam
// são do mesmo terreno E a diagonal em si também é.
//   0x01=Baixo 0x02=Esq 0x04=Cima 0x08=Dir | 0x10=SO 0x20=NO 0x40=NE 0x80=SE
//
// Residual aceito (simplificações acordadas — caem em papel existente/Centro):
//   parede: ZERO desde 20261110_mascaras_raras_variantes — 26 papéis cobrem
//   todas as máscaras que ocorrem; máscaras fora da tabela (junções com borda
//   0x3F/0x0E/0xCF etc.) caem no Centro, que é o default canônico TilexFF do
//   AutoTileAdjacent.GetTileVariants (idêntico ao jogo);
//   chão: corredores de 1 célula de largura (0x05/0x0A) → Centro, e cantos de
//   chão com quad vazio (0x09/0x06/0x03/0x0C) → cantos clássicos (NO/NE/SE/SO).
// Uso: node tools/diagnostico_quinas.js [nMapas]

const fs = require("fs");
const path = require("path");

const mapGenCode = fs.readFileSync(path.join(__dirname, "..", "src", "world", "mapGenerator.js"), "utf8");
const context = { window: {} };
new Function("window", mapGenCode)(context.window);
const gerador = new context.window.MapGeneratorPMDO();

// Papéis que o runtime COBRE hoje (papel → máscara canônica). Desde a versão
// 20261110_mascaras_raras_variantes a parede tem 26 papéis (100% canônico):
// 13 clássicos + 4 quinas + pilar/pontas/finas/dobras de parede de 1 SQM.
// Chão: 13 papéis (3x3 espelhado + bocas; aproximações de corredor permanecem).
const COBERTURA_PAREDE = { 0x6E: "N", 0x9B: "S", 0xCD: "L", 0x37: "O", 0x26: "NO", 0x4C: "NE", 0x13: "SO", 0x89: "SE", 0xFF: "Centro",
                           0x7F: "QSE", 0xBF: "QNE", 0xDF: "QNO", 0xEF: "QSO",
                           0x00: "Pilar", 0x01: "PontaBaixo", 0x02: "PontaEsq", 0x04: "PontaCima", 0x08: "PontaDir",
                           0x05: "FinaV", 0x0A: "FinaH",
                           0x17: "DobraVSO", 0x27: "DobraVNO", 0x4D: "DobraVNE", 0x8D: "DobraVSE",
                           0x2E: "DobraHNO", 0x4E: "DobraHNE" };
const COBERTURA_CHAO = { 0x9B: "S", 0x6E: "N", 0xCD: "L", 0x37: "O", 0x89: "NO", 0x13: "NE", 0x4C: "SO", 0x26: "SE", 0xFF: "Centro",
                          0x9F: "BCima", 0x6F: "BBaixo", 0xCF: "BEsq", 0x3F: "BDir" };

function maskDe(m, W, H, x, y) {
    const mesmo = (xx, yy) => (xx < 0 || yy < 0 || xx >= W || yy >= H) ? true : (m[yy][xx] === m[y][x]);
    const B = mesmo(x, y + 1), E = mesmo(x - 1, y), C = mesmo(x, y - 1), D = mesmo(x + 1, y);
    let k = 0;
    if (B) k |= 0x01;
    if (E) k |= 0x02;
    if (C) k |= 0x04;
    if (D) k |= 0x08;
    if (B && E && mesmo(x - 1, y + 1)) k |= 0x10; // quad SO
    if (E && C && mesmo(x - 1, y - 1)) k |= 0x20; // quad NO
    if (C && D && mesmo(x + 1, y - 1)) k |= 0x40; // quad NE
    if (D && B && mesmo(x + 1, y + 1)) k |= 0x80; // quad SE
    return k;
}

const MAPAS = parseInt(process.argv[2] || "300", 10);
const hist = { parede: {}, chao: {} };
for (let i = 0; i < MAPAS; i++) {
    const mapa = gerador.gerar(42, 32, 3, 3);
    const m = mapa.matriz, W = mapa.largura, H = mapa.altura;
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const k = maskDe(m, W, H, x, y);
            const alvo = (m[y][x] === 0) ? hist.chao : hist.parede;
            alvo[k] = (alvo[k] || 0) + 1;
        }
    }
}

function relatorio(rotulo, dados, cobertura, defaultCanonico) {
    const entradas = Object.entries(dados).sort((a, b) => b[1] - a[1]);
    const total = entradas.reduce((s, e) => s + e[1], 0);
    console.log("\n=== " + rotulo + " (" + total + " células em " + MAPAS + " mapas) ===");
    let semPapel = 0;
    for (const [k, n] of entradas) {
        const mask = +k;
        const hex = "0x" + mask.toString(16).toUpperCase().padStart(2, "0");
        const pct = (100 * n / total).toFixed(2).padStart(5);
        const papel = cobertura[mask];
        let marca;
        if (papel) marca = "papel atual: " + papel;
        else if (defaultCanonico) marca = "→ Centro (default canônico TilexFF — idêntico ao jogo)";
        else { marca = "≈ aproximação acordada (papel existente/Centro)"; semPapel += n; }
        console.log("  " + hex + ": " + String(n).padStart(7) + " (" + pct + "%)  " + marca);
    }
    if (defaultCanonico) console.log("  → células fora da tabela: TODAS no default canônico TilexFF (residual ZERO)");
    else console.log("  → células renderizadas fora do papel correto: " + semPapel + " (" + (100 * semPapel / total).toFixed(2) + "%)");
}

relatorio("PAREDE (mesmo terreno = parede)", hist.parede, COBERTURA_PAREDE, true);
relatorio("CHÃO (mesmo terreno = chão)", hist.chao, COBERTURA_CHAO, false);
