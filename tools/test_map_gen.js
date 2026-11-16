const fs = require("fs");
const path = require("path");

// Carrega o código do gerador de mapa em ambiente Node
const mapGenCode = fs.readFileSync(path.join(__dirname, "../src/world/mapGenerator.js"), "utf8");
// Simula o contexto global
const context = { window: {} };
const fn = new Function("window", mapGenCode);
fn(context.window);

const MapGeneratorPMDO = context.window.MapGeneratorPMDO;
const gerador = new MapGeneratorPMDO();

console.log("=== TESTANDO GERAÇÃO PROCEDURAL PMDO (GridFloorGen) ===");
for (let tentativa = 1; tentativa <= 3; tentativa++) {
 const mapa = gerador.gerar(42, 32, 3, 3);
 console.log(`\n--- Teste #${tentativa} ---`);
 console.log(`Dimensões: ${mapa.largura}x${mapa.altura}`);
 console.log(`Quantidade de salas geradas: ${mapa.salas.length}`);
 console.log(`Spawn do líder: [${mapa.spawnLider.x}, ${mapa.spawnLider.y}]`);
 console.log(`Spawns de inimigos nas outras salas: ${mapa.spawnsInimigos.length}`);

 // Valida se o spawn do líder é chão
 const ehChao = mapa.matriz[mapa.spawnLider.y][mapa.spawnLider.x] === 0;
 console.log(`Spawn do líder é piso caminhável? ${ehChao ? "SIM (OK)" : "NÃO (FALHA)"}`);
 if (!ehChao) throw new Error("Spawn do líder caiu em parede!");

 // Conta total de tiles de chão
 let totalChao = 0;
 for (let y = 0; y < mapa.altura; y++) {
 for (let x = 0; x < mapa.largura; x++) {
 if (mapa.matriz[y][x] === 0) totalChao++;
 }
 }
 console.log(`Total de SQMs exploráveis: ${totalChao} blocos`);
}

console.log("\n Todos os testes de geração procedural passaram com 100% de sucesso!");

