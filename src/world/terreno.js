// =========================================================================
// CAMADA DE TERRENO (R2 2.2 F2)
// Os IDs e os BlockType vem de third_party/PMDOSetup/PMDO/Data/Terrain/*.json.
// Esta camada e informativa: o mapa binario (0 chao / 1 parede) do motor
// permanece intacto. A geracao espacial usa distribuicao deterministica por
// faixas porque os GenSteps declaram QUAIS terrenos existem no piso, nao uma
// disposicao fixa de celulas.
// =========================================================================
class TerrenoEngine {
    constructor() {
        this.BLOCK = {
            floor: 0, floor_cloud: 0, grass: 0,
            water: 1, water_poison: 1,
            lava: 2, pit: 4,
            wall: 8, unbreakable: -1
        };
        this.ESTADOS = {
            grass: 'FoliageTerrainState', water: 'WaterTerrainState',
            water_poison: 'WaterTerrainState', lava: 'LavaTerrainState',
            pit: 'AbyssTerrainState', wall: 'WallTerrainState',
            floor: null, floor_cloud: null, unbreakable: null
        };
        this.TIPOS = Object.keys(this.BLOCK);
        this.camada = [];
    }

    definirCamada(camada) {
        this.camada = Array.isArray(camada) ? camada : [];
        return this.camada;
    }

    gerarCamada(tipos, largura, altura) {
        const w = Math.max(0, Number(largura) | 0);
        const h = Math.max(0, Number(altura) | 0);
        const declarados = Array.isArray(tipos)
            ? tipos.filter(t => this.TIPOS.includes(String(t))).map(String)
            : [];
        let camada;
        if (!declarados.length) {
            camada = Array.from({ length: h }, () => Array.from({ length: w }, () => 'floor'));
        } else {
            camada = Array.from({ length: h }, (_, y) =>
                Array.from({ length: w }, (_, x) => {
                    const faixa = declarados.length === 1 ? 0 : (x + y) % declarados.length;
                    return declarados[faixa];
                })
            );
        }
        this.definirCamada(camada);
        return camada;
    }

    tipoEm(x, y) {
        if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
        if (y < 0 || y >= this.camada.length) return null;
        const linha = this.camada[y];
        if (!Array.isArray(linha) || x < 0 || x >= linha.length) return null;
        return linha[x];
    }

    blockTypeEm(x, y) {
        const tipo = this.tipoEm(x, y);
        return tipo === null ? null : (this.BLOCK[tipo] ?? 0);
    }

    estadosEm(x, y) {
        const tipo = this.tipoEm(x, y);
        if (!tipo) return [];
        const estado = this.ESTADOS[tipo];
        return estado ? [estado] : [];
    }
}
window.TerrenoEngine = TerrenoEngine;
window.terreno = new TerrenoEngine();
