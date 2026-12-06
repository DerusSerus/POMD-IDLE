// =========================================================================
// CAMADA DE TERRENO CANONICA DO PMDO (Data/Terrain/*.json + TerrainData.cs)
// Metadados exatos dos 9 terrenos (BlockType, BlockLight, BlockDiagonal,
// MinimapColor, ItemLand, ItemDraw, ItemAllow, TerrainStates, LandedOnTiles)
// e calculo canonico de Mobility (ElementMobilityEvent de Universal.json +
// AddMobilityEvent de abilities/itens/status/IQ).
// =========================================================================
class TerrenoEngine {
    constructor() {
        // TerrainData.Mobility (TerrainData.cs:18-27)
        this.MOBILITY = Object.freeze({
            Impassable: -1,
            Passable: 0,
            Water: 1,
            Lava: 2,
            Abyss: 4,
            Block: 8,
            All: 15
        });

        // TerrainData.TileItemLand / TileItemDraw / TileItemAllowance
        this.ITEM_LAND = Object.freeze({ Normal: 0, Fall: 1, Destroy: 2 });
        this.ITEM_DRAW = Object.freeze({ Normal: 0, Transparent: 1, Hide: 2 });
        this.ITEM_ALLOW = Object.freeze({ Allow: 0, Force: 1, Forbid: 2 });

        // ElementMobilityEvent (Data/Universal.json:782-790)
        this.ELEMENT_MOBILITY = Object.freeze({
            water: 1,
            fire: 2,
            dragon: 3,
            flying: 7,
            ghost: 8
        });

        this.BLOCK = {
            floor: 0, floor_cloud: 0, grass: 0,
            water: 1, water_poison: 1,
            lava: 2, pit: 4,
            wall: 8, unbreakable: -1
        };
        this.BLOCK_LIGHT = {
            floor: false, floor_cloud: false, grass: true,
            water: false, water_poison: false,
            lava: false, pit: false,
            wall: true, unbreakable: true
        };
        this.BLOCK_DIAGONAL = {
            floor: false, floor_cloud: false, grass: false,
            water: false, water_poison: false,
            lava: false, pit: false,
            wall: true, unbreakable: true
        };
        this.ITEM_LAND_BY_TYPE = {
            floor: 0, floor_cloud: 1, grass: 0,
            water: 0, water_poison: 0,
            lava: 2, pit: 1,
            wall: 0, unbreakable: 0
        };
        this.ITEM_DRAW_BY_TYPE = {
            floor: 0, floor_cloud: 0, grass: 1,
            water: 1, water_poison: 1,
            lava: 1, pit: 1,
            wall: 2, unbreakable: 2
        };
        this.ITEM_ALLOW_BY_TYPE = {
            floor: 0, floor_cloud: 1, grass: 0,
            water: 0, water_poison: 0,
            lava: 1, pit: 1,
            wall: 2, unbreakable: 2
        };
        this.MINIMAP_COLOR = {
            floor: null,
            floor_cloud: null,
            grass: '#008080',
            water: '#1e64ff',
            water_poison: '#7b3fe4',
            lava: '#ff8c00',
            pit: '#6e6e6e',
            wall: null,
            unbreakable: null
        };
        this.ESTADOS = {
            grass: 'FoliageTerrainState', water: 'WaterTerrainState',
            water_poison: 'WaterTerrainState', lava: 'LavaTerrainState',
            pit: 'AbyssTerrainState', wall: 'WallTerrainState',
            floor: null, floor_cloud: null, unbreakable: null
        };
        this.TIPOS = Object.keys(this.BLOCK);
        this.camada = [];

        // Moldes canonicos extraidos de Data/Map/pattern_*.rsmap (PMDO).
        // '#' = tile marcado para o padrao (!RoomTerrain.TileEquivalent); '.' = vazio.
        this.PATTERN_MAPS = Object.freeze({
            pattern_blob: ['.....', '.###.', '.###.', '.###.', '.....'],
            pattern_blob_small: ['....', '.##.', '.##.', '....'],
            pattern_bubble: ['.......', '..###..', '.#...#.', '.#...#.', '.#...#.', '..###..', '.......'],
            pattern_checker: ['#.', '.#'],
            pattern_checker_large: ['##..', '##..', '..##', '..##'],
            pattern_crosshair: ['..#..', '..#..', '##.##', '..#..', '..#..'],
            pattern_dither_fourth: ['.#', '..'],
            pattern_dither_three_fourth: ['#.', '##'],
            pattern_double_colon: ['.....', '.#.#.', '.....', '.#.#.', '.....'],
            pattern_plus: ['.....', '..#..', '.###.', '..#..', '.....'],
            pattern_slash: ['#.....', '.#....', '..#...', '...#..', '....#.', '.....#'],
            pattern_squiggle: ['##..', '..##'],
            pattern_teeth: ['.#....', '.#..#.', '.#..#.', '....#.'],
            pattern_x: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
            pattern_x_repeat: ['.#...#', '..#.#.', '...#..', '..#.#.', '.#...#', '#.....']
        });

        // Fallback ponderado canonico (Tiny Tunnel) caso algum PatternTerrainStep nao declare maps
        this.PATTERN_MAPS_DEFAULT = Object.freeze([
            { mapId: 'pattern_dither_three_fourth', pattern: 0, rate: 20 },
            { mapId: 'pattern_blob_small', pattern: 0, rate: 10 },
            { mapId: 'pattern_plus', pattern: 0, rate: 5 },
            { mapId: 'pattern_crosshair', pattern: 0, rate: 5 }
        ]);
    }

    definirCamada(camada) {
        this.camada = Array.isArray(camada) ? camada : [];
        return this.camada;
    }

    definirTipoEm(x, y, tipo) {
        if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
        if (!this.TIPOS.includes(String(tipo))) return false;
        if (!Array.isArray(this.camada) || y < 0 || y >= this.camada.length) return false;
        if (!Array.isArray(this.camada[y]) || x < 0 || x >= this.camada[y].length) return false;
        if (this.camada[y][x] === 'unbreakable') return false;
        this.camada[y][x] = String(tipo);
        return true;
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
            Array.from({ length: w }, (_, x) => {
                if (x <= 0 || y <= 0 || x >= w - 1 || y >= h - 1) return 'unbreakable';
                return (matriz && matriz[y] && matriz[y][x] !== 0) ? 'wall' : 'floor';
            })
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
            if (n && s && !l && !o) return true;
            if (l && o && !n && !s) return true;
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
                        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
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
                this._aplicarPatternTerrainStep(step, tipo, {
                    salas,
                    camada,
                    rng,
                    pintarTile
                });
            }
        }

        for (const p of oasisCoords) {
            if (p) pintarTile(p.x, p.y, 'water');
        }

        // Garantia de conectividade terrestre (BlockType === 0):
        // se algum waterStep/oasis cercou a sala ou isolou a escada/outra sala,
        // restaura um corredor de 'floor' pelo menor caminho na matriz binaria.
        if (spawnLider && Number.isInteger(spawnLider.x) && Number.isInteger(spawnLider.y) && matriz) {
            if (camada[spawnLider.y] && camada[spawnLider.y][spawnLider.x] !== 'wall' && camada[spawnLider.y][spawnLider.x] !== 'unbreakable') {
                if ((this.BLOCK[camada[spawnLider.y][spawnLider.x]] ?? 0) !== 0) camada[spawnLider.y][spawnLider.x] = 'floor';
            }
            const alvos = [];
            if (escada && Number.isInteger(escada.x) && Number.isInteger(escada.y)) {
                alvos.push({ x: escada.x, y: escada.y });
            }
            for (const s of salas) {
                if (s && Number.isInteger(s.centroX) && Number.isInteger(s.centroY)) {
                    alvos.push({ x: s.centroX, y: s.centroY });
                }
            }
            const bfsTerrestre = () => {
                const vis = new Uint8Array(w * h);
                const fila = [spawnLider.x, spawnLider.y];
                vis[spawnLider.y * w + spawnLider.x] = 1;
                let head = 0;
                while (head < fila.length) {
                    const cx = fila[head++];
                    const cy = fila[head++];
                    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                        const nx = cx + dx, ny = cy + dy;
                        if (nx <= 0 || ny <= 0 || nx >= w - 1 || ny >= h - 1) continue;
                        const idx = ny * w + nx;
                        if (vis[idx] || !ehPassavelChao(nx, ny)) continue;
                        vis[idx] = 1;
                        fila.push(nx, ny);
                    }
                }
                return vis;
            };
            const abrirCaminhoNaMatriz = (ax, ay) => {
                if (ax <= 0 || ay <= 0 || ax >= w - 1 || ay >= h - 1) return;
                if (matriz[ay]?.[ax] !== 0) return;
                const prev = new Int32Array(w * h).fill(-1);
                const vis = new Uint8Array(w * h);
                const startIdx = spawnLider.y * w + spawnLider.x;
                const goalIdx = ay * w + ax;
                const fila = [startIdx];
                vis[startIdx] = 1;
                let head = 0;
                let achou = false;
                while (head < fila.length) {
                    const cur = fila[head++];
                    if (cur === goalIdx) { achou = true; break; }
                    const cx = cur % w, cy = (cur - cx) / w;
                    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                        const nx = cx + dx, ny = cy + dy;
                        if (nx <= 0 || ny <= 0 || nx >= w - 1 || ny >= h - 1) continue;
                        if (matriz[ny]?.[nx] !== 0) continue;
                        const nIdx = ny * w + nx;
                        if (vis[nIdx]) continue;
                        vis[nIdx] = 1;
                        prev[nIdx] = cur;
                        fila.push(nIdx);
                    }
                }
                if (!achou) return;
                for (let cur = goalIdx; cur !== -1; cur = prev[cur]) {
                    const cx = cur % w, cy = (cur - cx) / w;
                    if ((this.BLOCK[camada[cy][cx]] ?? 0) !== 0) camada[cy][cx] = 'floor';
                }
            };
            let vis = bfsTerrestre();
            for (const alvo of alvos) {
                if (alvo.x <= 0 || alvo.y <= 0 || alvo.x >= w - 1 || alvo.y >= h - 1) continue;
                if (matriz[alvo.y]?.[alvo.x] !== 0) continue;
                if (!vis[alvo.y * w + alvo.x]) {
                    abrirCaminhoNaMatriz(alvo.x, alvo.y);
                    vis = bfsTerrestre();
                }
            }
        }

        this.definirCamada(camada);
        return camada;
    }

    // Transposicao canonica de PMDC.LevelGen.PatternPlacerStep + PatternTerrainStep
    // (PatternPlacerStep.cs:49-265): sorteia salas sem repeticao, escolhe molde ponderado
    // por Rate em Data/Map/pattern_*.rsmap, aplica transposicao 50% e os 4 modos
    // PatternExtend (0=Single, 1=Extrapolate, 2=Repeat1D, 3=Repeat2D).
    _aplicarPatternTerrainStep(step, tipo, ctx) {
        const { salas, camada, rng, pintarTile } = ctx;
        if (!Array.isArray(salas) || !salas.length) return;

        const aMin = Math.max(0, Number(step.amountMin) || 0);
        const aMax = Math.max(aMin, Number(step.amountMax) || aMin);
        // RandRange.Pick (RogueElements): [Min, Max) quando Max > Min; senao Min
        const chosenAmount = (aMax > aMin)
            ? (aMin + Math.floor(rng() * (aMax - aMin)))
            : aMin;
        if (chosenAmount <= 0) return;

        const rawMaps = (Array.isArray(step.maps) && step.maps.length > 0)
            ? step.maps
            : this.PATTERN_MAPS_DEFAULT;
        const poolMaps = rawMaps.filter(m => m && this.PATTERN_MAPS[m.mapId]);
        if (!poolMaps.length) return;

        let totalRate = 0;
        for (const m of poolMaps) totalRate += Math.max(1, Number(m.rate) || 1);

        const sortearMapa = () => {
            let r = rng() * totalRate;
            for (const m of poolMaps) {
                r -= Math.max(1, Number(m.rate) || 1);
                if (r <= 0) return m;
            }
            return poolMaps[poolMaps.length - 1];
        };

        const openRooms = salas.filter(s => s && Number.isFinite(s.x) && Number.isFinite(s.y) && s.w > 0 && s.h > 0);
        const wrapMod = (v, m) => ((v % m) + m) % m;
        const clamp = (v, lo, hi) => (v < lo ? lo : (v > hi ? hi : v));

        for (let ii = 0; ii < chosenAmount && openRooms.length > 0; ii++) {
            const randIndex = Math.floor(rng() * openRooms.length);
            const room = openRooms.splice(randIndex, 1)[0];
            const chosenPattern = sortearMapa();
            const rows = this.PATTERN_MAPS[chosenPattern.mapId];
            if (!rows || !rows.length) continue;

            const origH = rows.length;
            const origW = rows[0].length;
            const transpose = (rng() < 0.5);
            const sizeW = transpose ? origH : origW;
            const sizeH = transpose ? origW : origH;

            const templateAt = (tx, ty) => {
                if (tx < 0 || ty < 0 || tx >= sizeW || ty >= sizeH) return false;
                return transpose ? (rows[tx][ty] === '#') : (rows[ty][tx] === '#');
            };

            const roomCenterX = room.x + Math.trunc(room.w / 2);
            const roomCenterY = room.y + Math.trunc(room.h / 2);
            const rectX = roomCenterX - Math.trunc(sizeW / 2);
            const rectY = roomCenterY - Math.trunc(sizeH / 2);
            const endX = rectX + sizeW;
            const endY = rectY + sizeH;
            const mode = Number(chosenPattern.pattern) || 0;

            const roomEndX = room.x + room.w;
            const roomEndY = room.y + room.h;

            for (let xx = room.x; xx < roomEndX; xx++) {
                for (let yy = room.y; yy < roomEndY; yy++) {
                    let marcado = false;
                    if (mode === 0) {
                        // Single
                        if (xx >= rectX && xx < endX && yy >= rectY && yy < endY) {
                            marcado = templateAt(xx - rectX, yy - rectY);
                        }
                    } else if (mode === 1) {
                        // Extrapolate
                        let accept = false;
                        if (xx >= rectX && xx < endX && yy >= rectY && yy < endY) {
                            accept = true;
                        } else if (xx > rectX && xx < endX - 1) {
                            accept = true;
                        } else if (yy > rectY && yy < endY - 1) {
                            accept = true;
                        } else {
                            let xDiff = -1;
                            if (xx < rectX) xDiff = rectX - xx;
                            else if (xx >= endX) xDiff = xx - endX + 1;
                            let yDiff = -1;
                            if (yy < rectY) yDiff = rectY - yy;
                            else if (yy >= endY) yDiff = yy - endY + 1;
                            if (xDiff === yDiff) accept = true;
                        }
                        if (accept) {
                            const sx = clamp(xx, rectX, endX - 1) - rectX;
                            const sy = clamp(yy, rectY, endY - 1) - rectY;
                            marcado = templateAt(sx, sy);
                        }
                    } else if (mode === 2) {
                        // Repeat1D
                        const accept = !transpose
                            ? (yy >= rectY && yy < endY)
                            : (xx >= rectX && xx < endX);
                        if (accept) {
                            const sx = wrapMod(xx - rectX, sizeW);
                            const sy = wrapMod(yy - rectY, sizeH);
                            marcado = templateAt(sx, sy);
                        }
                    } else if (mode === 3) {
                        // Repeat2D
                        const sx = wrapMod(xx - rectX, sizeW);
                        const sy = wrapMod(yy - rectY, sizeH);
                        marcado = templateAt(sx, sy);
                    }

                    // MapTerrainStencil(Room=true, Wall=false, Blocked=false): so pinta sobre chao livre
                    if (marcado && camada[yy] && camada[yy][xx] === 'floor') {
                        pintarTile(xx, yy, tipo);
                    }
                }
            }
        }
    }

    // ========== Consultas de metadados por coordenada ==========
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

    blockDiagonalEm(x, y) {
        const tipo = this.tipoEm(x, y);
        if (tipo === null) return true;
        return Boolean(this.BLOCK_DIAGONAL[tipo]);
    }

    itemLandEm(x, y) {
        const tipo = this.tipoEm(x, y);
        return tipo === null ? 0 : (this.ITEM_LAND_BY_TYPE[tipo] ?? 0);
    }

    itemDrawEm(x, y) {
        const tipo = this.tipoEm(x, y);
        return tipo === null ? 0 : (this.ITEM_DRAW_BY_TYPE[tipo] ?? 0);
    }

    itemAllowEm(x, y) {
        const tipo = this.tipoEm(x, y);
        return tipo === null ? 2 : (this.ITEM_ALLOW_BY_TYPE[tipo] ?? 0);
    }

    minimapColorEm(x, y) {
        const tipo = this.tipoEm(x, y);
        return tipo ? (this.MINIMAP_COLOR[tipo] || null) : null;
    }

    estadosEm(x, y) {
        const tipo = this.tipoEm(x, y);
        if (!tipo) return [];
        const estado = this.ESTADOS[tipo];
        return estado ? [estado] : [];
    }

    // ========== Mobility canonica (Universal.json + abilities + itens + status + IQ) ==========
    _normalizarElemento(el) {
        const raw = String(el || '').trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const mapa = {
            AGUA: 'water', WATER: 'water',
            FOGO: 'fire', FIRE: 'fire',
            DRAGAO: 'dragon', DRAGON: 'dragon',
            VOADOR: 'flying', FLYING: 'flying',
            FANTASMA: 'ghost', GHOST: 'ghost',
            VENENOSO: 'poison', POISON: 'poison',
            METAL: 'steel', STEEL: 'steel'
        };
        return mapa[raw] || raw.toLowerCase();
    }

    _elementosDe(ator) {
        if (!ator || typeof ator !== 'object') return [];
        const raw = [];
        if (Array.isArray(ator.tiposElementais)) raw.push(...ator.tiposElementais);
        if (Array.isArray(ator.tipos)) raw.push(...ator.tipos);
        if (ator.tipoElemental) raw.push(ator.tipoElemental);
        if (ator.tipoElemental2 && ator.tipoElemental2 !== 'NENHUM') raw.push(ator.tipoElemental2);
        return raw.map(e => this._normalizarElemento(e)).filter(Boolean);
    }

    obterMobilidade(ator) {
        if (!ator || typeof ator !== 'object') return 0;
        let mob = Number.isFinite(Number(ator.mobilityExtra)) ? (Number(ator.mobilityExtra) | 0) : 0;

        // 1. ElementMobilityEvent (Universal.json:782-790)
        const gravidadeAtiva = !!(typeof window !== 'undefined' && window.mapStatus
            && typeof window.mapStatus.temGravidade === 'function' && window.mapStatus.temGravidade());
        const enraizado = !!(ator.volateis && ator.volateis.ingrain);
        const ironBall = String(ator.equipadoItem || '').toLowerCase() === 'held_iron_ball';
        const grounded = gravidadeAtiva || enraizado || ironBall;

        for (const el of this._elementosDe(ator)) {
            if (el === 'flying' && grounded) continue;
            const flag = this.ELEMENT_MOBILITY[el];
            if (flag) mob |= flag;
        }

        // 2. Intrinsics (AddMobilityEvent em OnRefresh: Levitate -> Water|Lava|Abyss = 7)
        if (!grounded && typeof window !== 'undefined' && window.abilities
            && typeof window.abilities.extraMobility === 'function') {
            for (const f of window.abilities.extraMobility(ator)) {
                if (Number.isFinite(f) && f > 0) mob |= f;
            }
        }

        // 3. Held item (held_mobile_scarf) ou status mobile / magnet_rise
        const magicRoom = !!(typeof window !== 'undefined' && window.mapStatus
            && typeof window.mapStatus.temMagicRoom === 'function' && window.mapStatus.temMagicRoom());
        const klutz = !!(typeof window !== 'undefined' && window.abilities?.has?.(ator, 'klutz'));
        if (!magicRoom && !klutz && String(ator.equipadoItem || '').toLowerCase() === 'held_mobile_scarf') {
            mob |= this.MOBILITY.All;
        }
        if (ator.volateis && ator.volateis.mobile) mob |= this.MOBILITY.All;
        if (!grounded && ator.volateis && ator.volateis.magnet_rise) mob |= (this.MOBILITY.Water | this.MOBILITY.Lava | this.MOBILITY.Abyss);

        // 4. IQ Skill (all_terrain_hiker -> Water|Lava|Abyss; absolute_mover/super_mobile -> All)
        if (typeof window !== 'undefined' && window.iqSkillsHooks && typeof window.iqSkillsHooks.tem === 'function') {
            if (window.iqSkillsHooks.tem(ator, 'all_terrain_hiker')) mob |= (this.MOBILITY.Water | this.MOBILITY.Lava | this.MOBILITY.Abyss);
            if (window.iqSkillsHooks.tem(ator, 'absolute_mover') || window.iqSkillsHooks.tem(ator, 'super_mobile')) mob |= this.MOBILITY.All;
        }

        return mob;
    }

    podePassarTipo(ator, tipo) {
        if (!tipo) return false;
        const bt = this.BLOCK[String(tipo)];
        if (bt === undefined) return false;
        if (bt === -1) return false; // unbreakable: nunca passavel
        if (bt === 0) return true;   // floor, floor_cloud, grass
        if (!ator) return false;
        const mob = this.obterMobilidade(ator);
        return (mob & bt) === bt;
    }

    podePassar(ator, x, y) {
        const tipo = this.tipoEm(x, y);
        if (tipo === null) return false;
        return this.podePassarTipo(ator, tipo);
    }

    // ========== LandedOnTiles canonico (Data/Terrain/*.json) ==========
    aplicarLandedOnTiles(ator, x, y) {
        if (!ator || ator.estaMorrendo) return null;
        const tipo = (typeof window !== 'undefined' && window.dungeon && typeof window.dungeon.terrenoTipo === 'function')
            ? window.dungeon.terrenoTipo(x, y)
            : this.tipoEm(x, y);
        if (!tipo) return null;

        // water.json: RemoveStatusEvent('burn')
        if (tipo === 'water') {
            if (ator.statusAtual === 'burn' && typeof window !== 'undefined'
                && window.statusEngine && typeof window.statusEngine.removerStatus === 'function') {
                window.statusEngine.removerStatus(ator, 'burn', { silencioso: false });
                return 'water_extinguish';
            }
            return null;
        }

        // water_poison.json: SingleExceptEvent(PoisonState) -> GiveStatusEvent('poison')
        if (tipo === 'water_poison') {
            const els = this._elementosDe(ator);
            if (els.includes('poison') || els.includes('steel')) return null;
            if (typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.aplicarStatus === 'function') {
                const r = window.statusEngine.aplicarStatus(ator, 'poison', { silencioso: false, origemTerreno: 'water_poison' });
                return (r && r.ok) ? 'water_poison_applied' : null;
            }
            return null;
        }

        // lava.json: SingleExceptEvent(LavaState) -> GiveStatusEvent('burn')
        if (tipo === 'lava') {
            const els = this._elementosDe(ator);
            if (els.includes('fire')) return null;
            if (typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.aplicarStatus === 'function') {
                const r = window.statusEngine.aplicarStatus(ator, 'burn', { silencioso: false, origemTerreno: 'lava' });
                return (r && r.ok) ? 'lava_burn_applied' : null;
            }
            return null;
        }

        // wall.json: TeamHungerEvent(HungerAmount: 800) no lider/equipe
        if (tipo === 'wall') {
            if (typeof window !== 'undefined' && window.fome) {
                const alvoFome = (ator === window.player || (Array.isArray(window.listaAliados) && window.listaAliados.includes(ator)))
                    ? (window.player || ator)
                    : null;
                if (alvoFome) {
                    if (typeof window.fome.consumirFracao === 'function') {
                        window.fome.consumirFracao(alvoFome, 800);
                    } else if (typeof window.fome.aplicar === 'function') {
                        window.fome.aplicar(alvoFome, -1, { semHook: true });
                    }
                    return 'wall_hunger';
                }
            }
            return null;
        }

        return null;
    }

    // ========== Regras de pouso/visibilidade de itens em terrenos ==========
    avaliarPousoItem(x, y) {
        const tipo = (typeof window !== 'undefined' && window.dungeon && typeof window.dungeon.terrenoTipo === 'function')
            ? window.dungeon.terrenoTipo(x, y)
            : this.tipoEm(x, y);
        if (!tipo) return { acao: 'forbid', tipo: null, itemAllow: 2, itemLand: 0, itemDraw: 2 };
        const allow = this.ITEM_ALLOW_BY_TYPE[tipo] ?? 0;
        const land = this.ITEM_LAND_BY_TYPE[tipo] ?? 0;
        const draw = this.ITEM_DRAW_BY_TYPE[tipo] ?? 0;
        if (allow === 2) return { acao: 'forbid', tipo, itemAllow: allow, itemLand: land, itemDraw: draw };
        if (land === 1) return { acao: 'fall', tipo, itemAllow: allow, itemLand: land, itemDraw: draw };
        if (land === 2) return { acao: 'destroy', tipo, itemAllow: allow, itemLand: land, itemDraw: draw };
        return { acao: 'normal', tipo, itemAllow: allow, itemLand: land, itemDraw: draw };
    }
}
window.TerrenoEngine = TerrenoEngine;
window.terreno = new TerrenoEngine();
