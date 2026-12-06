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
                const aMin = Math.max(1, Number(step.amountMin) || 1);
                const aMax = Math.max(aMin, Number(step.amountMax) || aMin);
                const qtd = aMin + Math.floor(rng() * (aMax - aMin + 1));
                for (let i = 0; i < qtd && salas.length > 0; i++) {
                    const sala = salas[Math.floor(rng() * salas.length)];
                    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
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
