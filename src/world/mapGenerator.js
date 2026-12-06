// =========================================================================
// MOTOR DE GERAÇÃO PROCEDURAL DE MASMORRAS CANÔNICO PMDO (GridFloorGen / RoomFloorGen)
// Inspirado na arquitetura RogueElements / RogueEssence / PMDC do PMDO
// Suporta B2 (pipeline por floorDef), B3 (topologias GridPath/FloorPath e RoomGen*),
// e B6 (PRNG determinístico por seed).
// =========================================================================

class MapGeneratorPMDO {
    constructor() {
        // Códigos canônicos de terreno na matriz binária de colisão base
        this.TIPO_CHAO = 0;
        this.TIPO_PAREDE = 1;
    }

    /**
     * Normaliza qualquer seed (number/bigint/string) para uint32 e cria PRNG Mulberry32.
     */
    _normalizarSeed(seed) {
        if (seed === null || seed === undefined || seed === '') {
            return (Math.floor(Math.random() * 0xFFFFFFFF) >>> 0) || 1;
        }
        if (typeof seed === 'number' && Number.isFinite(seed)) {
            return (Math.trunc(seed) >>> 0) || 1;
        }
        const str = String(seed);
        let h = 2166136261 >>> 0;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619) >>> 0;
        }
        return h || 1;
    }

    _criarPRNG(seedNum) {
        let a = seedNum >>> 0;
        return function rng() {
            a = (a + 0x6D2B79F5) >>> 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    _randInt(rng, min, max) {
        const lo = Math.min(Math.floor(min), Math.floor(max));
        const hi = Math.max(Math.floor(min), Math.floor(max));
        return lo + Math.floor(rng() * (hi - lo + 1));
    }

    _sortearPonderado(rng, lista, getPeso) {
        if (!Array.isArray(lista) || lista.length === 0) return null;
        let total = 0;
        for (const item of lista) total += Math.max(0, Number(getPeso(item)) || 0);
        if (total <= 0) return lista[Math.floor(rng() * lista.length)] || null;
        let r = rng() * total;
        for (const item of lista) {
            r -= Math.max(0, Number(getPeso(item)) || 0);
            if (r <= 0) return item;
        }
        return lista[lista.length - 1] || null;
    }

    /**
     * Gera um novo mapa procedural completo com salas e corredores interconectados.
     * Aceita argumentos posicionais legados (42, 32, 3, 3) ou objeto de opcoes:
     * { largura, altura, colsGrade, linsGrade, terrenos, floorDef, seed }.
     */
    gerar(larguraTotal = 42, alturaTotal = 32, colsGrade = 3, linsGrade = 3) {
        let tiposTerreno = null;
        let floorDef = null;
        let seedOpt = null;
        let larguraExplicita = false;
        let alturaExplicita = false;
        let gradeExplicita = false;

        if (larguraTotal && typeof larguraTotal === 'object') {
            const opcoes = larguraTotal;
            larguraExplicita = Number.isFinite(Number(opcoes.largura));
            alturaExplicita = Number.isFinite(Number(opcoes.altura));
            gradeExplicita = Number.isFinite(Number(opcoes.colsGrade)) || Number.isFinite(Number(opcoes.linsGrade));
            larguraTotal = Number(opcoes.largura) || 42;
            alturaTotal = Number(opcoes.altura) || 32;
            colsGrade = Number(opcoes.colsGrade) || 3;
            linsGrade = Number(opcoes.linsGrade) || 3;
            tiposTerreno = Array.isArray(opcoes.terrenos) ? opcoes.terrenos : null;
            floorDef = opcoes.floorDef || null;
            seedOpt = (opcoes.seed !== undefined) ? opcoes.seed : null;
        }

        const seed = this._normalizarSeed(seedOpt);
        const rng = this._criarPRNG(seed);

        const margemBorda = 2;
        const pathDef = (floorDef && floorDef.path) ? floorDef.path : null;
        const ehRoomFloorGen = !!(floorDef && (floorDef.floorType === 'RoomFloorGen' || (floorDef.list && !floorDef.grid)));

        let celW = null;
        let celH = null;
        let cellWall = 1;

        if (floorDef && floorDef.grid && !gradeExplicita) {
            const g = floorDef.grid;
            const cx = Math.max(2, Math.min(10, Number(g.cellX) || 3));
            const cy = Math.max(2, Math.min(8, Number(g.cellY) || 3));
            const cw = Math.max(5, Math.min(16, Number(g.cellWidth) || 10));
            const ch = Math.max(5, Math.min(16, Number(g.cellHeight) || 10));
            cellWall = Math.max(1, Math.min(2, Number(g.cellWall) || 1));
            colsGrade = cx;
            linsGrade = cy;
            celW = cw + cellWall;
            celH = ch + cellWall;
            if (!larguraExplicita) larguraTotal = Math.max(28, Math.min(84, (cx * celW) + margemBorda * 2));
            if (!alturaExplicita) alturaTotal = Math.max(24, Math.min(68, (cy * celH) + margemBorda * 2));
        } else if (ehRoomFloorGen && floorDef.list) {
            if (!larguraExplicita) larguraTotal = Math.max(32, Math.min(80, Number(floorDef.list.width) || 48));
            if (!alturaExplicita) alturaTotal = Math.max(26, Math.min(64, Number(floorDef.list.height) || 38));
        }

        // 1. Inicializa o mundo inteiro com rocha maciça impenetrável
        const matriz = Array.from({ length: alturaTotal }, () =>
            new Uint8Array(larguraTotal).fill(this.TIPO_PAREDE)
        );

        let salas = [];
        const hallTurnBias = (pathDef && Number.isFinite(Number(pathDef.hallTurnBias))) ? Number(pathDef.hallTurnBias) : 50;
        const hallWidth = (pathDef && Number.isFinite(Number(pathDef.hallWidth))) ? Math.max(1, Math.min(2, Number(pathDef.hallWidth))) : 1;
        const roomTypes = (pathDef && Array.isArray(pathDef.roomTypes) && pathDef.roomTypes.length) ? pathDef.roomTypes : null;
        const oasisCoords = [];

        if (ehRoomFloorGen) {
            salas = this._gerarRoomFloorGen(matriz, larguraTotal, alturaTotal, pathDef, roomTypes, hallTurnBias, hallWidth, rng, oasisCoords);
        } else {
            salas = this._gerarGridFloorGen(matriz, larguraTotal, alturaTotal, colsGrade, linsGrade, margemBorda, pathDef, roomTypes, hallTurnBias, hallWidth, rng, oasisCoords);
        }

        // Fallback absoluto se nenhuma sala foi criada
        if (salas.length === 0) {
            const sala = {
                id: 0, col: 0, row: 0,
                x: 3, y: 3, w: Math.max(5, larguraTotal - 6), h: Math.max(5, alturaTotal - 6),
                centroX: Math.floor(larguraTotal / 2), centroY: Math.floor(alturaTotal / 2),
                forma: 'RoomGenSquare', tiles: []
            };
            for (let sy = sala.y; sy < sala.y + sala.h; sy++) {
                for (let sx = sala.x; sx < sala.x + sala.w; sx++) {
                    matriz[sy][sx] = this.TIPO_CHAO;
                    sala.tiles.push({ x: sx, y: sy });
                }
            }
            salas.push(sala);
        }

        // Garante 100% de conectividade real na matriz a partir da sala 0 (BFS)
        this._garantirConectividadeBFS(matriz, salas, larguraTotal, alturaTotal, hallTurnBias, hallWidth, rng);

        // Atualiza os tiles efetivos de cada sala após escavações e conectividade
        for (const s of salas) {
            const tiles = [];
            for (let y = s.y; y < s.y + s.h; y++) {
                for (let x = s.x; x < s.x + s.w; x++) {
                    if (y > 0 && y < alturaTotal - 1 && x > 0 && x < larguraTotal - 1 && matriz[y][x] === this.TIPO_CHAO) {
                        tiles.push({ x, y });
                    }
                }
            }
            s.tiles = tiles;
            if (matriz[s.centroY]?.[s.centroX] !== this.TIPO_CHAO && tiles.length > 0) {
                const meio = tiles[Math.floor(tiles.length / 2)];
                s.centroX = meio.x;
                s.centroY = meio.y;
            }
        }

        // 5. Mapeia pontos livres para spawn de entidades dentro de cada sala (preferindo interior)
        const pontosLivresPorSala = salas.map(s => {
            const interior = [];
            const borda = [];
            for (const p of s.tiles) {
                if (p.x > s.x && p.x < s.x + s.w - 1 && p.y > s.y && p.y < s.y + s.h - 1) interior.push(p);
                else borda.push(p);
            }
            return { sala: s, pontos: interior.length ? interior : borda };
        });

        // Sorteia a sala do líder
        const indiceSalaLider = Math.floor(rng() * salas.length);
        const salaLider = salas[indiceSalaLider];
        const spawnLider = { x: salaLider.centroX, y: salaLider.centroY };

        // =========================================================================
        // ESCADA DE DESCIDA/SUBIDA (canônico: FloorStairsStep + RogueEssence)
        // Respeita stairMinDist quando declarado, evitando sala do líder.
        // =========================================================================
        const stairMinDist = (floorDef && Number.isFinite(Number(floorDef.stairMinDist))) ? Number(floorDef.stairMinDist) : 0;
        let salaEscada = null;
        let maiorDistanciaEscada = -1;
        for (let i = 0; i < salas.length; i++) {
            if (i === indiceSalaLider) continue;
            const s = salas[i];
            if (!s.tiles || s.tiles.length === 0) continue;
            const distancia = Math.hypot(s.centroX - spawnLider.x, s.centroY - spawnLider.y);
            if (distancia >= stairMinDist && distancia > maiorDistanciaEscada) {
                maiorDistanciaEscada = distancia;
                salaEscada = s;
            }
        }
        if (!salaEscada) {
            for (let i = 0; i < salas.length; i++) {
                if (i === indiceSalaLider) continue;
                const s = salas[i];
                if (!s.tiles || s.tiles.length === 0) continue;
                const distancia = Math.hypot(s.centroX - spawnLider.x, s.centroY - spawnLider.y);
                if (distancia > maiorDistanciaEscada) {
                    maiorDistanciaEscada = distancia;
                    salaEscada = s;
                }
            }
        }
        let escada = salaEscada
            ? { x: salaEscada.centroX, y: salaEscada.centroY }
            : { x: Math.min(larguraTotal - 2, salaLider.centroX + 1), y: salaLider.centroY };
        if (matriz[escada.y]?.[escada.x] !== this.TIPO_CHAO) {
            const listaCand = (salaEscada && salaEscada.tiles && salaEscada.tiles.length) ? salaEscada.tiles : salaLider.tiles;
            if (listaCand && listaCand.length) escada = { x: listaCand[0].x, y: listaCand[0].y };
            else matriz[escada.y][escada.x] = this.TIPO_CHAO;
        }
        const ehSQMEscada = (x, y) => (x === escada.x && y === escada.y);

        // Pontos de spawn para monstros: SQMs de chão em qualquer sala != líder e fora da visão (±11x / ±9y)
        const dentroDoCampoVisao = (x, y) =>
            Math.abs(x - spawnLider.x) <= 11 && Math.abs(y - spawnLider.y) <= 9;

        const candidatos = [];
        for (let i = 0; i < salas.length; i++) {
            if (i === indiceSalaLider) continue;
            const s = salas[i];
            for (const ponto of pontosLivresPorSala[i].pontos) {
                if (ehSQMEscada(ponto.x, ponto.y)) continue;
                if (dentroDoCampoVisao(ponto.x, ponto.y)) continue;
                candidatos.push({ x: ponto.x, y: ponto.y, salaId: s.id });
            }
        }
        for (let i = candidatos.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            const tmp = candidatos[i];
            candidatos[i] = candidatos[j];
            candidatos[j] = tmp;
        }

        // Camada de terreno: para qualquer andar real com floorDef (inclusive LoadGen como
        // Tiny Tunnel B9F e andares sem waterSteps), usa sempre gerarCamadaEspacial (floor/wall/unbreakable
        // + waterSteps/oasis com NoChokepoint e conectividade garantida), evitando o xadrez legado
        // gerarCamada que trancava corredores de 1 SQM com agua/pit. Sem floorDef, preserva
        // gerarCamada(tiposTerreno, w, h) por compatibilidade com testes R2 2.2.
        let camadaTerreno = null;
        if (window.terreno) {
            const waterSteps = (floorDef && Array.isArray(floorDef.waterSteps) && floorDef.waterSteps.length)
                ? floorDef.waterSteps : null;
            if ((floorDef || waterSteps || oasisCoords.length > 0) && typeof window.terreno.gerarCamadaEspacial === 'function') {
                camadaTerreno = window.terreno.gerarCamadaEspacial({
                    largura: larguraTotal,
                    altura: alturaTotal,
                    matriz,
                    salas,
                    waterSteps: waterSteps || [],
                    oasisCoords,
                    spawnLider,
                    escada,
                    terrenos: tiposTerreno,
                    rng
                });
            } else if (typeof window.terreno.gerarCamada === 'function') {
                camadaTerreno = window.terreno.gerarCamada(tiposTerreno, larguraTotal, alturaTotal);
            }
        }

        return {
            seed,
            largura: larguraTotal,
            altura: alturaTotal,
            matriz,
            salas,
            salaLiderId: salaLider.id,
            salaEscadaId: salaEscada ? salaEscada.id : salaLider.id,
            spawnLider,
            spawnsInimigos: candidatos,
            escada,
            floorType: floorDef ? floorDef.floorType : 'GridFloorGen',
            pathType: pathDef ? pathDef.type : 'GridPathBranch',
            camadaTerreno
        };
    }

    _gerarGridFloorGen(matriz, larguraTotal, alturaTotal, colsGrade, linsGrade, margemBorda, pathDef, roomTypes, hallTurnBias, hallWidth, rng, oasisCoords) {
        const espacoUtilX = larguraTotal - (margemBorda * 2);
        const espacoUtilY = alturaTotal - (margemBorda * 2);
        const tamCelX = Math.max(5, Math.floor(espacoUtilX / colsGrade));
        const tamCelY = Math.max(5, Math.floor(espacoUtilY / linsGrade));

        const celulas = [];
        const grid = Array.from({ length: linsGrade }, () => new Array(colsGrade).fill(null));
        let idCounter = 0;

        for (let row = 0; row < linsGrade; row++) {
            for (let col = 0; col < colsGrade; col++) {
                const cel = {
                    id: idCounter++,
                    col, row,
                    x0: margemBorda + (col * tamCelX),
                    y0: margemBorda + (row * tamCelY),
                    w: tamCelX,
                    h: tamCelY,
                    sala: null
                };
                celulas.push(cel);
                grid[row][col] = cel;
            }
        }

        // Seleciona quais células serão ativas conforme o GridPath* canônico
        const pathType = (pathDef && pathDef.type) ? String(pathDef.type) : 'GridPathBranch';
        const roomRatioMin = (pathDef && Number.isFinite(Number(pathDef.roomRatioMin))) ? Number(pathDef.roomRatioMin) : 70;
        const roomRatioMax = (pathDef && Number.isFinite(Number(pathDef.roomRatioMax))) ? Number(pathDef.roomRatioMax) : 85;
        const roomRatio = this._randInt(rng, Math.min(roomRatioMin, roomRatioMax), Math.max(roomRatioMin, roomRatioMax)) / 100;
        const midRow = Math.floor(linsGrade / 2);
        const midCol = Math.floor(colsGrade / 2);

        const escolhidas = new Set();
        if (pathType === 'GridPathCircle') {
            for (const cel of celulas) {
                const naBorda = cel.row === 0 || cel.row === linsGrade - 1 || cel.col === 0 || cel.col === colsGrade - 1;
                if (naBorda && rng() < Math.max(0.75, roomRatio)) escolhidas.add(cel);
            }
            if (rng() < 0.35 && grid[midRow]?.[midCol]) escolhidas.add(grid[midRow][midCol]);
        } else if (pathType === 'GridPathTwoSides') {
            for (let r = 0; r < linsGrade; r++) {
                if (grid[r][0] && rng() < 0.85) escolhidas.add(grid[r][0]);
                if (grid[r][colsGrade - 1] && rng() < 0.85) escolhidas.add(grid[r][colsGrade - 1]);
            }
        } else if (pathType === 'GridPathCross') {
            for (let r = 0; r < linsGrade; r++) if (grid[r][midCol]) escolhidas.add(grid[r][midCol]);
            for (let c = 0; c < colsGrade; c++) if (grid[midRow]?.[c]) escolhidas.add(grid[midRow][c]);
            for (const cel of celulas) if (!escolhidas.has(cel) && rng() < 0.25) escolhidas.add(cel);
        } else if (pathType === 'GridPathGrid') {
            for (const cel of celulas) if (rng() < Math.max(0.85, roomRatio)) escolhidas.add(cel);
        } else if (pathType === 'GridPathTiered') {
            for (let r = 0; r < linsGrade; r++) {
                for (let c = 0; c < colsGrade; c++) {
                    if ((r + c) % 2 === 0 || rng() < 0.45) escolhidas.add(grid[r][c]);
                }
            }
        } else if (pathType === 'GridPathBeetle') {
            for (let r = 0; r < linsGrade; r++) if (grid[r][midCol]) escolhidas.add(grid[r][midCol]);
            for (let r = 0; r < linsGrade; r++) {
                for (let c = 0; c < colsGrade; c++) {
                    if (c !== midCol && rng() < 0.72) escolhidas.add(grid[r][c]);
                }
            }
        } else if (pathType === 'GridPathPyramid') {
            for (let r = 0; r < linsGrade; r++) {
                const span = Math.max(1, Math.round(((r + 1) / linsGrade) * colsGrade));
                const startC = Math.max(0, Math.floor((colsGrade - span) / 2));
                for (let c = startC; c < Math.min(colsGrade, startC + span); c++) escolhidas.add(grid[r][c]);
            }
        } else {
            // GridPathBranch / GridPathBranchSpread / padrão
            const alvoQtd = Math.max(4, Math.min(celulas.length, Math.round(celulas.length * Math.max(0.45, Math.min(0.95, roomRatio)))));
            if (grid[midRow]?.[midCol]) escolhidas.add(grid[midRow][midCol]);
            const fila = [...escolhidas];
            while (escolhidas.size < alvoQtd && fila.length > 0) {
                const atual = fila[Math.floor(rng() * fila.length)];
                const viz = [];
                for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                    const nb = grid[atual.row + dr]?.[atual.col + dc];
                    if (nb && !escolhidas.has(nb)) viz.push(nb);
                }
                if (viz.length === 0) {
                    fila.splice(fila.indexOf(atual), 1);
                    continue;
                }
                const prox = viz[Math.floor(rng() * viz.length)];
                escolhidas.add(prox);
                fila.push(prox);
            }
            for (const cel of celulas) {
                if (escolhidas.size >= alvoQtd) break;
                if (!escolhidas.has(cel) && rng() < 0.8) escolhidas.add(cel);
            }
        }

        // Garante no mínimo 4 salas (ou todas as células se grid < 4)
        const minSalas = Math.min(4, celulas.length);
        for (const cel of celulas) {
            if (escolhidas.size >= minSalas) break;
            escolhidas.add(cel);
        }

        const salas = [];
        const celulasAtivas = [];
        for (const cel of celulas) {
            if (!escolhidas.has(cel)) continue;
            const sala = this._criarSalaNaCelula(matriz, cel, roomTypes, rng, oasisCoords);
            cel.sala = sala;
            salas.push(sala);
            celulasAtivas.push(cel);
        }

        const connectPercent = (pathDef && Number.isFinite(Number(pathDef.connectPercent))) ? Number(pathDef.connectPercent) : 30;
        this._conectarSalas(matriz, celulasAtivas, colsGrade, linsGrade, hallTurnBias, hallWidth, connectPercent, rng);
        return salas;
    }

    _gerarRoomFloorGen(matriz, larguraTotal, alturaTotal, pathDef, roomTypes, hallTurnBias, hallWidth, rng, oasisCoords) {
        const salas = [];
        const alvoSalas = Math.max(5, Math.min(11, Math.floor((larguraTotal * alturaTotal) / 210)));
        const margem = 2;
        let tentativas = 0;

        while (salas.length < alvoSalas && tentativas < 160) {
            tentativas++;
            const w = this._randInt(rng, 5, Math.min(11, Math.floor(larguraTotal / 4)));
            const h = this._randInt(rng, 4, Math.min(9, Math.floor(alturaTotal / 4)));
            const x = this._randInt(rng, margem, Math.max(margem, larguraTotal - w - margem));
            const y = this._randInt(rng, margem, Math.max(margem, alturaTotal - h - margem));

            const sobrepoe = salas.some(s =>
                x < s.x + s.w + 2 && x + w + 2 > s.x &&
                y < s.y + s.h + 2 && y + h + 2 > s.y
            );
            if (sobrepoe) continue;

            const celFalsa = { id: salas.length, col: 0, row: 0, x0: x - 1, y0: y - 1, w: w + 2, h: h + 2 };
            const sala = this._escavarFormaSala(matriz, celFalsa, x, y, w, h, roomTypes, rng, oasisCoords);
            salas.push(sala);
        }

        if (salas.length >= 2) {
            const connectPercent = (pathDef && Number.isFinite(Number(pathDef.connectPercent))) ? Number(pathDef.connectPercent) : 25;
            this._conectarSalasLivres(matriz, salas, hallTurnBias, hallWidth, connectPercent, rng);
        }
        return salas;
    }

    _criarSalaNaCelula(matriz, cel, roomTypes, rng, oasisCoords) {
        const larguraMin = Math.min(5, Math.max(3, cel.w - 2));
        const larguraMax = Math.max(larguraMin, Math.min(12, cel.w - 2));
        const alturaMin = Math.min(4, Math.max(3, cel.h - 2));
        const alturaMax = Math.max(alturaMin, Math.min(10, cel.h - 2));

        const salaW = this._randInt(rng, larguraMin, larguraMax);
        const salaH = this._randInt(rng, alturaMin, alturaMax);
        const folgaX = Math.max(0, cel.w - salaW - 2);
        const folgaY = Math.max(0, cel.h - salaH - 2);
        const salaX = cel.x0 + 1 + Math.floor(rng() * (folgaX + 1));
        const salaY = cel.y0 + 1 + Math.floor(rng() * (folgaY + 1));

        return this._escavarFormaSala(matriz, cel, salaX, salaY, salaW, salaH, roomTypes, rng, oasisCoords);
    }

    _escavarFormaSala(matriz, cel, salaX, salaY, salaW, salaH, roomTypes, rng, oasisCoords) {
        const chosen = roomTypes ? this._sortearPonderado(rng, roomTypes, r => r.rate || 1) : null;
        const forma = (chosen && chosen.type) ? String(chosen.type) : 'RoomGenSquare';
        const centroX = Math.floor(salaX + salaW / 2);
        const centroY = Math.floor(salaY + salaH / 2);
        const hLen = matriz.length;
        const wLen = matriz[0] ? matriz[0].length : 0;

        const marcarChao = (x, y) => {
            if (x > 0 && x < wLen - 1 && y > 0 && y < hLen - 1) {
                matriz[y][x] = this.TIPO_CHAO;
            }
        };

        if (forma === 'RoomGenCross' || forma === 'RoomGenPlus') {
            const mw = Math.max(2, Math.floor(salaW * 0.45));
            const mh = Math.max(2, Math.floor(salaH * 0.45));
            const cx0 = Math.floor(centroX - mw / 2);
            const cy0 = Math.floor(centroY - mh / 2);
            for (let y = salaY; y < salaY + salaH; y++) {
                for (let x = cx0; x < cx0 + mw; x++) marcarChao(x, y);
            }
            for (let y = cy0; y < cy0 + mh; y++) {
                for (let x = salaX; x < salaX + salaW; x++) marcarChao(x, y);
            }
        } else if (forma === 'RoomGenRound') {
            const rx = Math.max(1.5, salaW / 2);
            const ry = Math.max(1.5, salaH / 2);
            for (let y = salaY; y < salaY + salaH; y++) {
                for (let x = salaX; x < salaX + salaW; x++) {
                    const dx = (x + 0.5 - (salaX + salaW / 2)) / rx;
                    const dy = (y + 0.5 - (salaY + salaH / 2)) / ry;
                    if (dx * dx + dy * dy <= 1.05) marcarChao(x, y);
                }
            }
        } else if (forma === 'RoomGenDiamond') {
            const rx = Math.max(1.5, salaW / 2);
            const ry = Math.max(1.5, salaH / 2);
            for (let y = salaY; y < salaY + salaH; y++) {
                for (let x = salaX; x < salaX + salaW; x++) {
                    const dx = Math.abs(x + 0.5 - (salaX + salaW / 2)) / rx;
                    const dy = Math.abs(y + 0.5 - (salaY + salaH / 2)) / ry;
                    if (dx + dy <= 1.15) marcarChao(x, y);
                }
            }
        } else if (forma === 'RoomGenTriangle') {
            const orient = Math.floor(rng() * 4);
            for (let iy = 0; iy < salaH; iy++) {
                const frac = (orient < 2) ? ((iy + 1) / salaH) : ((salaH - iy) / salaH);
                const span = Math.max(2, Math.round(frac * salaW));
                const xStart = (orient % 2 === 0) ? salaX : (salaX + salaW - span);
                for (let x = xStart; x < xStart + span; x++) marcarChao(x, salaY + iy);
            }
        } else if (forma === 'RoomGenBump') {
            for (let y = salaY; y < salaY + salaH; y++) {
                for (let x = salaX; x < salaX + salaW; x++) {
                    const bordaCanto = (x === salaX || x === salaX + salaW - 1) && (y === salaY || y === salaY + salaH - 1);
                    if (bordaCanto && rng() < 0.65) continue;
                    marcarChao(x, y);
                }
            }
        } else if (forma === 'RoomGenBlocked' && salaW >= 5 && salaH >= 5) {
            const bw = Math.max(1, Math.min(salaW - 2, Math.floor(salaW * 0.4)));
            const bh = Math.max(1, Math.min(salaH - 2, Math.floor(salaH * 0.4)));
            const bx0 = Math.floor(centroX - bw / 2);
            const by0 = Math.floor(centroY - bh / 2);
            for (let y = salaY; y < salaY + salaH; y++) {
                for (let x = salaX; x < salaX + salaW; x++) {
                    if (x >= bx0 && x < bx0 + bw && y >= by0 && y < by0 + bh) continue;
                    marcarChao(x, y);
                }
            }
        } else if (forma === 'RoomGenCave' && salaW >= 4 && salaH >= 4) {
            const local = Array.from({ length: salaH }, () => new Uint8Array(salaW));
            for (let iy = 0; iy < salaH; iy++) {
                for (let ix = 0; ix < salaW; ix++) {
                    const naBorda = iy === 0 || ix === 0 || iy === salaH - 1 || ix === salaW - 1;
                    local[iy][ix] = naBorda ? (rng() < 0.5 ? 1 : 0) : (rng() < 0.85 ? 1 : 0);
                }
            }
            const cyL = Math.floor(salaH / 2), cxL = Math.floor(salaW / 2);
            local[cyL][cxL] = 1;
            // Flood-fill a partir do centro local para manter só uma caverna conexa
            const vis = Array.from({ length: salaH }, () => new Uint8Array(salaW));
            const q = [[cxL, cyL]];
            vis[cyL][cxL] = 1;
            while (q.length) {
                const [cx, cy] = q.shift();
                marcarChao(salaX + cx, salaY + cy);
                for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                    const nx = cx + dx, ny = cy + dy;
                    if (nx >= 0 && nx < salaW && ny >= 0 && ny < salaH && local[ny][nx] === 1 && !vis[ny][nx]) {
                        vis[ny][nx] = 1;
                        q.push([nx, ny]);
                    }
                }
            }
        } else if (forma === 'RoomGenOasis' && salaW >= 5 && salaH >= 5) {
            for (let y = salaY; y < salaY + salaH; y++) {
                for (let x = salaX; x < salaX + salaW; x++) {
                    marcarChao(x, y);
                    if (x > salaX + 1 && x < salaX + salaW - 2 && y > salaY + 1 && y < salaY + salaH - 2) {
                        if (oasisCoords) oasisCoords.push({ x, y });
                    }
                }
            }
        } else {
            // RoomGenSquare / RoomGenDefault
            for (let y = salaY; y < salaY + salaH; y++) {
                for (let x = salaX; x < salaX + salaW; x++) marcarChao(x, y);
            }
        }

        // Garante que o centro da sala seja chão para âncora de corredor/escada
        marcarChao(centroX, centroY);

        const tiles = [];
        for (let y = salaY; y < salaY + salaH; y++) {
            for (let x = salaX; x < salaX + salaW; x++) {
                if (matriz[y]?.[x] === this.TIPO_CHAO) tiles.push({ x, y });
            }
        }

        return {
            id: cel.id,
            col: cel.col,
            row: cel.row,
            x: salaX,
            y: salaY,
            w: salaW,
            h: salaH,
            centroX,
            centroY,
            forma,
            tiles
        };
    }

    _conectarSalas(matriz, celulasAtivas, colsGrade, linsGrade, hallTurnBias = 50, hallWidth = 1, connectPercent = 30, rng = Math.random) {
        const arestasPossiveis = [];
        for (let i = 0; i < celulasAtivas.length; i++) {
            for (let j = i + 1; j < celulasAtivas.length; j++) {
                const c1 = celulasAtivas[i];
                const c2 = celulasAtivas[j];
                const distCol = Math.abs(c1.col - c2.col);
                const distRow = Math.abs(c1.row - c2.row);
                if ((distCol === 1 && distRow === 0) || (distCol === 0 && distRow === 1)) {
                    arestasPossiveis.push({ c1, c2, peso: rng() });
                }
            }
        }
        arestasPossiveis.sort((a, b) => a.peso - b.peso);

        const parent = new Map();
        const find = (id) => {
            if (!parent.has(id)) parent.set(id, id);
            if (parent.get(id) === id) return id;
            const raiz = find(parent.get(id));
            parent.set(id, raiz);
            return raiz;
        };
        const union = (id1, id2) => {
            const r1 = find(id1);
            const r2 = find(id2);
            if (r1 !== r2) { parent.set(r1, r2); return true; }
            return false;
        };

        const arestasEscolhidas = [];
        const arestasSobrando = [];
        for (const aresta of arestasPossiveis) {
            if (union(aresta.c1.id, aresta.c2.id)) arestasEscolhidas.push(aresta);
            else arestasSobrando.push(aresta);
        }

        const frac = Math.max(0, Math.min(100, Number(connectPercent) || 0)) / 100;
        const extras = Math.min(arestasSobrando.length, Math.max(1, Math.round(arestasSobrando.length * frac)));
        for (let k = 0; k < extras; k++) arestasEscolhidas.push(arestasSobrando[k]);

        for (const aresta of arestasEscolhidas) {
            this._escavarCorredorAngulado(matriz, aresta.c1.sala, aresta.c2.sala, hallTurnBias, hallWidth, rng);
        }

        // Conecta eventuais componentes diagonais/isolados
        let raizes = new Set(celulasAtivas.map(c => find(c.id)));
        while (raizes.size > 1) {
            let melhorPar = null;
            let melhorDistancia = Infinity;
            for (let i = 0; i < celulasAtivas.length; i++) {
                for (let j = i + 1; j < celulasAtivas.length; j++) {
                    const a = celulasAtivas[i];
                    const b = celulasAtivas[j];
                    if (find(a.id) === find(b.id)) continue;
                    const distancia = Math.hypot(a.sala.centroX - b.sala.centroX, a.sala.centroY - b.sala.centroY);
                    if (distancia < melhorDistancia) {
                        melhorDistancia = distancia;
                        melhorPar = [a, b];
                    }
                }
            }
            if (!melhorPar) break;
            this._escavarCorredorAngulado(matriz, melhorPar[0].sala, melhorPar[1].sala, hallTurnBias, hallWidth, rng);
            union(melhorPar[0].id, melhorPar[1].id);
            raizes = new Set(celulasAtivas.map(c => find(c.id)));
        }
    }

    _conectarSalasLivres(matriz, salas, hallTurnBias, hallWidth, connectPercent, rng) {
        const arestas = [];
        for (let i = 0; i < salas.length; i++) {
            for (let j = i + 1; j < salas.length; j++) {
                const d = Math.hypot(salas[i].centroX - salas[j].centroX, salas[i].centroY - salas[j].centroY);
                arestas.push({ s1: salas[i], s2: salas[j], d });
            }
        }
        arestas.sort((a, b) => a.d - b.d);

        const parent = new Map();
        const find = (id) => {
            if (!parent.has(id)) parent.set(id, id);
            if (parent.get(id) === id) return id;
            const r = find(parent.get(id));
            parent.set(id, r);
            return r;
        };
        const union = (a, b) => {
            const ra = find(a), rb = find(b);
            if (ra !== rb) { parent.set(ra, rb); return true; }
            return false;
        };

        const sobrando = [];
        for (const a of arestas) {
            if (union(a.s1.id, a.s2.id)) {
                this._escavarCorredorAngulado(matriz, a.s1, a.s2, hallTurnBias, hallWidth, rng);
            } else {
                sobrando.push(a);
            }
        }
        const extras = Math.min(2, Math.round(salas.length * (connectPercent / 100)));
        for (let k = 0; k < extras && k < sobrando.length; k++) {
            this._escavarCorredorAngulado(matriz, sobrando[k].s1, sobrando[k].s2, hallTurnBias, hallWidth, rng);
        }
    }

    _garantirConectividadeBFS(matriz, salas, larguraTotal, alturaTotal, hallTurnBias, hallWidth, rng) {
        if (!salas || salas.length <= 1) return;
        const bfs = (sx, sy) => {
            const vis = Array.from({ length: alturaTotal }, () => new Uint8Array(larguraTotal));
            const q = [[sx, sy]];
            if (matriz[sy]?.[sx] === this.TIPO_CHAO) vis[sy][sx] = 1;
            let head = 0;
            while (head < q.length) {
                const [x, y] = q[head++];
                for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                    const nx = x + dx, ny = y + dy;
                    if (nx > 0 && nx < larguraTotal - 1 && ny > 0 && ny < alturaTotal - 1
                        && !vis[ny][nx] && matriz[ny][nx] === this.TIPO_CHAO) {
                        vis[ny][nx] = 1;
                        q.push([nx, ny]);
                    }
                }
            }
            return vis;
        };

        for (let pass = 0; pass < salas.length; pass++) {
            const vis = bfs(salas[0].centroX, salas[0].centroY);
            const desconexas = salas.filter(s => !vis[s.centroY]?.[s.centroX]);
            if (desconexas.length === 0) break;
            const alvo = desconexas[0];
            let melhorOrigem = salas[0];
            let melhorDist = Infinity;
            for (const s of salas) {
                if (!vis[s.centroY]?.[s.centroX]) continue;
                const d = Math.hypot(s.centroX - alvo.centroX, s.centroY - alvo.centroY);
                if (d < melhorDist) { melhorDist = d; melhorOrigem = s; }
            }
            this._escavarCorredorAngulado(matriz, melhorOrigem, alvo, hallTurnBias, hallWidth, rng);
        }
    }

    /**
     * Esculpe um corredor em 'L' (AngledHall) com largura 1 ou 2 SQMs.
     */
    _escavarCorredorAngulado(matriz, salaA, salaB, hallTurnBias = 50, hallWidth = 1, rng = Math.random) {
        const h = matriz.length;
        const w = matriz[0] ? matriz[0].length : 0;
        const pintar = (cx, cy) => {
            for (let dy = 0; dy < hallWidth; dy++) {
                for (let dx = 0; dx < hallWidth; dx++) {
                    const px = cx + dx, py = cy + dy;
                    if (px > 0 && px < w - 1 && py > 0 && py < h - 1) {
                        matriz[py][px] = this.TIPO_CHAO;
                    }
                }
            }
        };

        const startX = salaA.centroX;
        const startY = salaA.centroY;
        const endX = salaB.centroX;
        const endY = salaB.centroY;

        const bias = Math.max(0, Math.min(100, Number(hallTurnBias) || 50)) / 100;
        const primeiroHorizontal = rng() < bias;

        if (primeiroHorizontal) {
            const minX = Math.min(startX, endX), maxX = Math.max(startX, endX);
            for (let x = minX; x <= maxX; x++) pintar(x, startY);
            const minY = Math.min(startY, endY), maxY = Math.max(startY, endY);
            for (let y = minY; y <= maxY; y++) pintar(endX, y);
        } else {
            const minY = Math.min(startY, endY), maxY = Math.max(startY, endY);
            for (let y = minY; y <= maxY; y++) pintar(startX, y);
            const minX = Math.min(startX, endX), maxX = Math.max(startX, endX);
            for (let x = minX; x <= maxX; x++) pintar(x, endY);
        }
    }
}

// Vinculação global
window.MapGeneratorPMDO = MapGeneratorPMDO;
window.mapGenerator = new MapGeneratorPMDO();
