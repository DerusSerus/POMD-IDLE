// =========================================================================
// CAMADA DE TERRENO (R2 2.2 F2 + B3/B4)
// Os IDs, BlockType e BlockLight vem de third_party/PMDOSetup/PMDO/Data/Terrain/*.json.
// Esta camada e informativa (preserva a matriz binaria 0 chao / 1 parede),
// suportando geracao espacial via PerlinWaterStep / BlobWaterStep / PatternTerrainStep / Oasis
// e BlockLight canonico (grass, wall, unbreakable = true) para visao e StalkerPlan.
// =========================================================================
class TerrenoEngine {
    constructor() {
        this.BLOCK = {
            floor: 0, floor_cloud: 0, grass: 0,
            water: 1, water_poison: 1,
            lava: 2, pit: 4,
            wall: 8, unbreakable: -1
        };
        // BlockLight canonico de Data/Terrain/*.json
        this.BLOCK_LIGHT = {
            floor: false, floor_cloud: false, grass: true,
            water: false, water_poison: false,
            lava: false, pit: false,
            wall: true, unbreakable: true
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

    // Gera camada espacial canonica a partir dos PerlinWaterStep / BlobWaterStep /
    // PatternTerrainStep / RoomGenOasis do andar, respeitando spawn, escada e conectividade.
    gerarCamadaEspacial(opcoes = {}) {
        const w = Math.max(0, Number(opcoes.largura) | 0);
        const h = Math.max(0, Number(opcoes.altura) | 0);
        const matriz = Array.isArray(opcoes.matriz) ? opcoes.matriz : null;
        const salas = Array.isArray(opcoes.salas) ? opcoes.salas : [];
        const waterSteps = Array.isArray(opcoes.waterSteps) ? opcoes.waterSteps : [];
        const oasisCoords = Array.isArray(opcoes.oasisCoords) ? opcoes.oasisCoords : [];
        const spawnLider = opcoes.spawnLider || null;
        const escada = opcoes.escada || null;
        const rng = (typeof opcoes.rng === 'function') ? opcoes.rng : Math.random;

        const camada = Array.from({ length: h }, (_, y) =>
            Array.from({ length: w }, (_, x) => (matriz && matriz[y] && matriz[y][x] !== 0) ? 'wall' : 'floor')
        );

        const protegido = (x, y) => {
            if (x <= 0 || y <= 0 || x >= w - 1 || y >= h - 1) return true;
            if (spawnLider && spawnLider.x === x && spawnLider.y === y) return true;
            if (escada && escada.x === x && escada.y === y) return true;
            return false;
        };

        const ehPassavelChao = (x, y) => {
            if (x <= 0 || y <= 0 || x >= w - 1 || y >= h - 1) return false;
            if (matriz && matriz[y] && matriz[y][x] !== 0) return false;
            const t = camada[y][x];
            return (this.BLOCK[t] ?? 0) === 0;
        };

        // NoChokepoint local: evita cortar corredor de 1 tile ou isolar passagem cardinal com agua/lava/pit
        const criaChokepoint = (x, y, tipo) => {
            if ((this.BLOCK[tipo] ?? 0) === 0) return false;
            const n = ehPassavelChao(x, y - 1);
            const s = ehPassavelChao(x, y + 1);
            const l = ehPassavelChao(x - 1, y);
            const o = ehPassavelChao(x + 1, y);
            // Ponte horizontal ou vertical
            if (n && s && !l && !o) return true;
            if (l && o && !n && !s) return true;
            // Se tiver apenas 2 vizinhos ortogonais em L e a diagonal entre eles estiver bloqueada
            if (n && l && !ehPassavelChao(x - 1, y - 1)) return true;
            if (n && o && !ehPassavelChao(x + 1, y - 1)) return true;
            if (s && l && !ehPassavelChao(x - 1, y + 1)) return true;
            if (s && o && !ehPassavelChao(x + 1, y + 1)) return true;
            return false;
        };

        const pintarTile = (x, y, tipo) => {
            if (!this.TIPOS.includes(tipo)) return false;
            if (protegido(x, y)) return false;
            if (matriz && matriz[y] && matriz[y][x] !== 0) return false;
            if (criaChokepoint(x, y, tipo)) return false;
            camada[y][x] = tipo;
            return true;
        };

        for (const step of waterSteps) {
            if (!step || !step.terrain) continue;
            const tipo = this.TIPOS.includes(String(step.terrain)) ? String(step.terrain) : 'water';
            if (step.type === 'PerlinWaterStep') {
                const pMin = Number(step.percentMin) || 10;
                const pMax = Math.max(pMin, Number(step.percentMax) || pMin);
                const pct = Math.max(0, Math.min(85, pMin + rng() * (pMax - pMin))) / 100;
                // Value noise suave 2D interpolado (escala 4x4)
                const gW = Math.max(4, Math.ceil(w / 4) + 2);
                const gH = Math.max(4, Math.ceil(h / 4) + 2);
                const grade = Array.from({ length: gH }, () => Array.from({ length: gW }, () => rng()));
                const valores = [];
                for (let y = 1; y < h - 1; y++) {
                    for (let x = 1; x < w - 1; x++) {
                        if (matriz && matriz[y] && matriz[y][x] !== 0) continue;
                        const gx = x / 4, gy = y / 4;
                        const x0 = Math.floor(gx), y0 = Math.floor(gy);
                        const fx = gx - x0, fy = gy - y0;
                        const v00 = grade[y0][x0], v10 = grade[y0][x0 + 1];
                        const v01 = grade[y0 + 1][x0], v11 = grade[y0 + 1][x0 + 1];
                        const ix0 = v00 + (v10 - v00) * fx;
                        const ix1 = v01 + (v11 - v01) * fx;
                        const val = ix0 + (ix1 - ix0) * fy;
                        valores.push({ x, y, val });
                    }
                }
                valores.sort((a, b) => b.val - a.val);
                const alvo = Math.floor(valores.length * pct);
                for (let i = 0; i < alvo; i++) {
                    pintarTile(valores[i].x, valores[i].y, tipo);
                }
            } else if (step.type === 'BlobWaterStep') {
                const aMin = Math.max(1, Number(step.amountMin) || 1);
                const aMax = Math.max(aMin, Number(step.amountMax) || aMin);
                const blobs = aMin + Math.floor(rng() * (aMax - aMin + 1));
                const sMin = Math.max(3, Number(step.sizeMin) || 6);
                const sMax = Math.max(sMin, Number(step.sizeMax) || sMin);
                for (let b = 0; b < blobs; b++) {
                    const sala = salas.length ? salas[Math.floor(rng() * salas.length)] : null;
                    const sx = sala ? sala.centroX : (2 + Math.floor(rng() * Math.max(1, w - 4)));
                    const sy = sala ? sala.centroY : (2 + Math.floor(rng() * Math.max(1, h - 4)));
                    const tamanho = sMin + Math.floor(rng() * (sMax - sMin + 1));
                    const fila = [{ x: sx, y: sy }];
                    const vistos = new Set([sx + ',' + sy]);
                    let colocados = 0;
                    while (fila.length > 0 && colocados < tamanho) {
                        const idx = Math.floor(rng() * fila.length);
                        const p = fila.splice(idx, 1)[0];
                        if (pintarTile(p.x, p.y, tipo)) colocados++;
                        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                            const nx = p.x + dx, ny = p.y + dy;
                            const k = nx + ',' + ny;
                            if (!vistos.has(k) && nx > 0 && nx < w - 1 && ny > 0 && ny < h - 1) {
                                vistos.add(k);
                                fila.push({ x: nx, y: ny });
                            }
                        }
                    }
                }
            } else if (step.type === 'PatternTerrainStep') {
                const aMin = Math.max(1, Number(step.amountMin) || 1);
                const aMax = Math.max(aMin, Number(step.amountMax) || aMin);
                const qtd = aMin + Math.floor(rng() * (aMax - aMin + 1));
                for (let i = 0; i < qtd && salas.length > 0; i++) {
                    const sala = salas[Math.floor(rng() * salas.length)];
                    for (const [dx, dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
                        pintarTile(sala.centroX + dx, sala.centroY + dy, tipo);
                    }
                }
            }
        }

        for (const p of oasisCoords) {
            if (p) pintarTile(p.x, p.y, 'water');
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

    blockLightEm(x, y) {
        const tipo = this.tipoEm(x, y);
        if (tipo === null) return true;
        return Boolean(this.BLOCK_LIGHT[tipo]);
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