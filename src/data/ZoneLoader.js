// =================================================================================
// CARREGADOR DE ZONAS (ZoneLoader) — "Test Dungeon": um TEMA POR ANDAR
//
// Fonte: data/zone_spawns.json, gerado por scripts/gerar_zone_spawns.cjs a
// partir do Data/Zone do PMDO (TeamSpawnZoneStep de cada zona) cruzado com o
// Data/Monster (dex/gen). Todas as espécies de todas as gerações ficam
// preservadas no arquivo; a ATIVAÇÃO é por faixa etária em GERACOES_ATIVAS.
// Por enquanto só a Geração 1 (que tem sprites no SpriteCollab) sobe em campo.
//
// Jornada: as zonas ficam ordenadas pelo nível recomendado do PMDO e ciclam
// sem fim (B1F = 1º tema, B2F = 2º, ... e depois volta). Zonas sem nenhuma
// espécie ativa são preservadas no arquivo mas ficam fora da jornada até
// que seus sprites existam.
// =================================================================================
class ZoneLoader {
    constructor() {
        this.dados = null;
        this.erro = null;
        this.carregando = null;
        this._carregandoBasico = null;
        this._completoPronto = false;
        // Desbloqueio futuro (sprites das demais gens): [1] -> [1, 2] -> ...
        this.GERACOES_ATIVAS = [1, 2, 3];
        // Zonas de teste/placeholder do PMDO — fora da jornada do IDLE
        // (B1F era o Guildmaster Trail, mapa quebrado/incompleto; a jornada começa no Secret Garden)
        this.ZONAS_EXCLUIDAS = ['Debug Zone', 'Guildmaster Trail'];
        // Estado opcional: quando definido, a progressão usa esta dungeon em vez da jornada cíclica.
        this.dungeonSelecionada = null;
    }

    async _lerZonasBasico() {
        if (this.dados) return this.dados;
        if (!this._carregandoBasico) {
            this._carregandoBasico = fetch('data/zone_spawns.json?v=20261129_t1_clima')
                .then(resposta => {
                    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
                    return resposta.json();
                })
                .then(json => {
                    this.dados = json;
                    return this.dados;
                })
                .catch(e => {
                    this.erro = e;
                    console.error('[ZoneLoader] Nao consegui ler data/zone_spawns.json:', e);
                    return null;
                });
        }
        return this._carregandoBasico;
    }

    // Carrega apenas zone_spawns.json (suficiente para lobby e quadro de missoes)
    // e dispara em paralelo o pre-carregamento dos demais JSONs da dungeon.
    async carregarBasico() {
        const dados = await this._lerZonasBasico();
        if (!this._completoPronto && !this.carregando) {
            this.carregando = this._lerArquivo().catch(() => dados);
        }
        return dados;
    }

    async carregar() {
        if (this._completoPronto && this.dados) return this.dados;
        if (!this.carregando) this.carregando = this._lerArquivo();
        return this.carregando;
    }

    async _lerArquivo() {
        await Promise.all([
            this._lerZonasBasico(),
            this.carregarTraps().catch(() => null),
            this._lerItemSpawns().catch(() => null),
            this._lerTemasPorAndar().catch(() => null),
            this._lerTerrenosPorAndar().catch(() => null),
            this._lerTerrenosTilesets().catch(() => null),
            this._lerFloorPlan().catch(() => null)
        ]);
        this._completoPronto = true;
        return this.dados;
    }

    async _lerItemSpawns() {
        if (this.itemSpawns) return this.itemSpawns;
        if (!this.carregandoItemSpawns) {
            this.carregandoItemSpawns = fetch('data/item_spawns.json')
                .then(r => (r.ok ? r.json() : null))
                .catch(() => null)
                .then(j => {
                    const mapa = {};
                    for (const z of (j && j.zonas) || []) mapa[z.id] = z;
                    this.itemSpawns = { bruto: j || null, porZona: mapa };
                    return this.itemSpawns;
                });
        }
        return this.carregandoItemSpawns;
    }

    // Tabelas de armadilhas por zona, exportadas de Data/Zone (data/zone_traps.json).
    // Mesmo padrao de cache best-effort de _lerItemSpawns().
    async carregarTraps() {
        if (this.trapsPorZona) return this.trapsPorZona;
        if (!this.carregandoTraps) {
            this.carregandoTraps = fetch('data/zone_traps.json')
                .then(r => (r.ok ? r.json() : null))
                .catch((e) => {
                    console.warn('[ZoneLoader] falha ao ler data/zone_traps.json:', e);
                    return null;
                })
                .then(j => {
                    const mapa = {};
                    for (const z of (j && j.zonas) || []) mapa[z.id] = z;
                    this.trapsPorZona = mapa;
                    return this.trapsPorZona;
                });
        }
        return this.carregandoTraps;
    }

    async _lerTemasPorAndar() {
        if (this.temasPorAndar) return this.temasPorAndar;
        if (!this.carregandoTemasPorAndar) {
            this.carregandoTemasPorAndar = fetch('data/zone_floor_themes.json')
                .then(r => (r.ok ? r.json() : {}))
                .catch(() => ({}))
                .then(j => { this.temasPorAndar = j || {}; return this.temasPorAndar; });
        }
        return this.carregandoTemasPorAndar;
    }

    // Bundle separado de terrenos, gerado dos IDs canonicos de Data/Terrain
    // presentes nos GenSteps de cada zona/piso.
    async _lerTerrenosPorAndar() {
        if (this.terrenosPorAndar) return this.terrenosPorAndar;
        if (!this.carregandoTerrenosPorAndar) {
            this.carregandoTerrenosPorAndar = fetch('data/terrenos_zone.json?v=20261129_r2_2_2_terrenos')
                .then(r => (r.ok ? r.json() : {}))
                .catch(() => ({}))
                .then(j => {
                    const porZona = {};
                    for (const z of (j && j.zonas) || []) porZona[z.id] = z.terrenos || [];
                    this.terrenosPorAndar = { bruto: j || {}, porZona };
                    return this.terrenosPorAndar;
                });
        }
        return this.carregandoTerrenosPorAndar;
    }

    // Mapeamento canonico de autotiles por terreno (Data/Zone -> TextureMap/WaterTileset).
    async _lerTerrenosTilesets() {
        if (this.terrenosTilesets) return this.terrenosTilesets;
        if (!this.carregandoTerrenosTilesets) {
            this.carregandoTerrenosTilesets = fetch('data/zone_terrain_tilesets.json?v=20261206_terrenos_pmdo_v1')
                .then(r => (r.ok ? r.json() : null))
                .catch(() => null)
                .then(j => {
                    this.terrenosTilesets = (j && j.zonas) ? j.zonas : {};
                    return this.terrenosTilesets;
                });
        }
        return this.carregandoTerrenosTilesets;
    }

    terrenoTilesetsDoAndar(zona, andar) {
        if (!zona || !this.terrenosTilesets) return null;
        const ranges = this.terrenosTilesets[zona.id];
        if (!Array.isArray(ranges) || !ranges.length) return null;
        const piso = Math.max(0, (Number(andar) || 1) - 1);
        for (const r of ranges) {
            if (piso >= Number(r.min) && piso <= Number(r.max)) return r.map || null;
        }
        const ult = ranges[ranges.length - 1];
        return (ult && ult.map) || null;
    }

    // Plano canonico de GenSteps por zona/andar (B2): tipos/ranges por segmento.
    async _lerFloorPlan() {
        if (this.floorPlan) return this.floorPlan;
        if (!this.carregandoFloorPlan) {
            const loader = (typeof window !== 'undefined' && window.zoneFloorPlan)
                ? window.zoneFloorPlan
                : null;
            if (loader && typeof loader.carregar === 'function') {
                this.carregandoFloorPlan = loader.carregar().then(() => {
                    this.floorPlan = loader;
                    return this.floorPlan;
                });
            } else {
                this.carregandoFloorPlan = fetch('data/zone_floor_plan.json?v=20261206_pattern_terrain_v1')
                    .then(r => (r.ok ? r.json() : null))
                    .catch(() => null)
                    .then(j => {
                        const porZona = {};
                        for (const z of (j && j.zonas) || []) porZona[z.id] = z;
                        this.floorPlan = { bruto: j || null, porZona, obterZona: (id) => porZona[String(id)] || null };
                        return this.floorPlan;
                    });
            }
        }
        return this.carregandoFloorPlan;
    }

    obterFloorPlan(zoneId, floor = 1, segmentIndex = 0) {
        const fp = this.floorPlan;
        if (!fp) return [];
        if (typeof fp.obterPassos === 'function') return fp.obterPassos(zoneId, floor, segmentIndex);
        const z = (typeof fp.obterZona === 'function') ? fp.obterZona(zoneId) : (fp.porZona || {})[String(zoneId)];
        const seg = z && Array.isArray(z.segments) ? (z.segments[Number(segmentIndex) || 0] || z.segments[0]) : null;
        if (!seg || !Array.isArray(seg.steps)) return [];
        const idx = Math.max(1, Number(floor) || 1) - 1;
        return seg.steps.filter((st) => {
            const r = st && st.range;
            if (!r) return true;
            const min = Number.isFinite(Number(r.min)) ? Number(r.min) : 0;
            const max = Number.isFinite(Number(r.max)) ? Number(r.max) : min;
            return idx >= min && idx <= max;
        });
    }

    // Terrenos gerados no andar (andar 1 = piso 0). Entradas com piso -1 vem
    // de SingularSegment com FloorSpan negativo e valem como fallback para
    // qualquer andar. Zona sem declaracao devolve null; nenhum tipo e inventado.
    terrenosDoAndar(zona, andar) {
        if (!zona) return null;
        const tabela = this.terrenosPorAndar && this.terrenosPorAndar.porZona;
        const pisos = tabela && tabela[zona.id];
        if (!pisos || !pisos.length) return null;
        const alvo = Math.max(0, (Number(andar) || 1) - 1);
        let escolhido = null;
        for (const entrada of pisos) {
            const p = Number(entrada.piso);
            if (p >= 0 && p <= alvo && (!escolhido || p > Number(escolhido.piso))) escolhido = entrada;
        }
        if (!escolhido) escolhido = pisos.find(e => Number(e.piso) === -1) || null;
        if (!escolhido || !Array.isArray(escolhido.tipos) || !escolhido.tipos.length) return null;
        return escolhido.tipos.slice();
    }

    temaDoAndarDaZona(zona, andar) {
        if (!zona) return null;
        const tabela = this.temasPorAndar && this.temasPorAndar[zona.id];
        const temas = tabela && Array.isArray(tabela.temas) ? tabela.temas : null;
        if (temas && temas.length) {
            const idx = Math.max(0, Math.min(temas.length - 1, (Number(andar) || 1) - 1));
            return temas[idx] || temas[temas.length - 1] || this.temaBaseDaZona(zona);
        }
        return this.temaBaseDaZona(zona);
    }

    _estaAtiva(entrada) {
        return Boolean(entrada && entrada.chave && this.GERACOES_ATIVAS.includes(entrada.gen));
    }

    // Zonas da jornada (com ao menos 1 espécie ativa), na ordem do JSON
    // (já ordenadas pelo nível recomendado do PMDO), excluindo as zonas de teste.
    jornada() {
        if (!this.dados) return [];
        return this.dados.zonas.filter(z =>
            z.equipe.some(e => this._estaAtiva(e)) && !this.ZONAS_EXCLUIDAS.includes(z.nome));
    }

    listarDungeonsSelecionaveis() {
        return this.jornada()
            .map(z => ({
                id: z.id, nome: z.nome, nivelPMDO: Number(z.nivelPMDO) || 0,
                maxAndar: this.maxAndarDaZona(z),
                temaId: this.temaDoAndarDaZona(z, 1) || this.temaBaseDaZona(z),
                totalEspecies: (z.equipe || []).filter(e => this._estaAtiva(e)).length
            }))
            .filter(d => d.totalEspecies > 0 && d.maxAndar > 0);
    }
    obterZonaPorId(id) { return this.dados && id ? (this.dados.zonas || []).find(z => z.id === id) || null : null; }
    definirDungeonSelecionada(id) {
        if (!id) { this.dungeonSelecionada = null; return null; }
        const zona = this.obterZonaPorId(id);
        this.dungeonSelecionada = zona || null;
        return this.dungeonSelecionada;
    }
    obterDungeonSelecionada() { return this.dungeonSelecionada || null; }
    maxAndarDaZona(zona) {
        if (!zona) return 1; let m = 0;
        for (const r of (zona.reposicao || [])) m = Math.max(m, Number(r.piso) || 0);
        for (const p of (zona.populacaoInicial || [])) m = Math.max(m, Number(p.piso) || 0);
        for (const e of (zona.equipe || [])) m = Math.max(m, Number(e.alcanceMax) || 0);
        return m + 1;
    }

    // Direção da escada de cada andar, extraída dos MapTileStep canônicos
    // (Data/Zone -> Tile.ID stairs_go_up / stairs_go_down). O piso do PMDO é
    // 0-indexado (piso 0 = B1F), por isso o desconto de 1 no andar do motor.
    // Sem dado explícito, a jornada legada continua sempre descendente.
    direcaoEscadaDoAndar(zona, andar) {
        if (!zona || !Array.isArray(zona.escadas) || zona.escadas.length === 0) return 'descer';
        const piso = Math.max(0, (Number(andar) || 1) - 1);
        const exata = zona.escadas.find(e => Number(e.piso) === piso
            && (e.id === 'stairs_go_up' || e.id === 'stairs_go_down'));
        if (exata) return exata.id === 'stairs_go_up' ? 'subir' : 'descer';
        const anterior = zona.escadas
            .filter(e => Number(e.piso) <= piso && (e.id === 'stairs_go_up' || e.id === 'stairs_go_down'))
            .sort((a, b) => Number(b.piso) - Number(a.piso))[0];
        return anterior && anterior.id === 'stairs_go_up' ? 'subir' : 'descer';
    }

    // Clima inicial canonico do piso (DefaultMapStatusStep com SetterID
    // default_weather). piso = andar-1 (B1F = 0). Sem definicao, devolve null.
    climaDoAndar(zona, andar) {
        const pisos = (zona && Array.isArray(zona.climasIniciais)) ? zona.climasIniciais : [];
        if (!pisos.length) return null;
        const alvo = Math.max(0, (Number(andar) || 1) - 1);
        return pisos.find(c => Number(c.piso) === alvo) || null;
    }

    // Limite de turnos do piso (canonico MapTimeLimitStep.TimeLimit).
    // piso = andar-1 (B1F = 0). A entrada com piso -1 vem de um SingularSegment
    // com FloorSpan < 0, cujo BaseFloor e servido a qualquer piso pelo motor.
    // Zona sem definicao devolve null: nenhum limite e inventado.
    limiteTurnosAndar(zona, andar) {
        const pisos = (zona && Array.isArray(zona.limitesTurnos)) ? zona.limitesTurnos : [];
        if (!pisos.length) return null;
        const alvo = Math.max(0, (Number(andar) || 1) - 1);
        let escolhido = null;
        for (const entrada of pisos) {
            const p = Number(entrada.piso);
            if (p >= 0 && p <= alvo && (!escolhido || p > Number(escolhido.piso))) escolhido = entrada;
        }
        if (!escolhido) escolhido = pisos.find(e => Number(e.piso) === -1) || null;
        if (!escolhido) return null;
        const limite = Number(escolhido.limite);
        return Number.isFinite(limite) ? limite : null;
    }

    // Visibilidade por andar (canonico MapDataStep: TileSight/CharSight e raios).
    // piso = andar-1 (B1F = 0). Sem dado explicito, mantem o comportamento
    // legado do motor: tiles e personagens com visao livre.
    visaoDoAndar(zona, andar) {
        const padrao = { tileSight: 0, charSight: 0, tileSightRadius: -1, charSightRadius: -1 };
        const pisos = (zona && Array.isArray(zona.visao)) ? zona.visao : [];
        if (pisos.length === 0) return padrao;
        const alvo = Math.max(0, (Number(andar) || 1) - 1);
        let escolhido = null;
        for (const entrada of pisos) {
            if (Number(entrada.piso) <= alvo) escolhido = entrada;
            else break;
        }
        if (!escolhido) escolhido = pisos[0];
        const numeroOu = (valor, fallback) => {
            const numero = Number(valor);
            return Number.isFinite(numero) ? numero : fallback;
        };
        return {
            tileSight: numeroOu(escolhido.tileSight, padrao.tileSight),
            charSight: numeroOu(escolhido.charSight, padrao.charSight),
            tileSightRadius: numeroOu(escolhido.tileSightRadius, padrao.tileSightRadius),
            charSightRadius: numeroOu(escolhido.charSightRadius, padrao.charSightRadius)
        };
    }

    temaBaseDaZona(zona) {
        if (!zona) return null;
        const tabela = this.temasPorAndar && this.temasPorAndar[zona.id];
        const temas = tabela && Array.isArray(tabela.temas) ? tabela.temas : null;
        if (temas && temas.length) {
            const primeiro = temas.find(Boolean);
            if (primeiro) return primeiro;
        }
        const mapa = {
            ambush_forest:'deep_dusk_forest_1', barren_tundra:'snow_path', bramble_woods:'mystifying_forest',
            castaway_cave:'miracle_sea', champions_road:'sky_ruins', copper_quarry:'rock_maze',
            depleted_basin:'quicksand_cave', faded_trail:'tiny_meadow', faultline_ridge:'mt_horn',
            fertile_valley:'purity_forest_7', flyaway_cliffs:'mt_horn', forsaken_desert:'desert_region',
            geode_crevice:'lapis_cave', lava_floe_island:'chasm_cave_1', moonlit_courtyard:'wish_cave_1',
            overgrown_wilds:'mystifying_forest', relic_tower:'temporal_unused', secret_garden:'western_cave_1',
            sickly_hollow:'howling_forest_2', sleeping_caldera:'steam_cave', snowbound_path:'snow_path',
            thunderstruck_pass:'lightning_field', tiny_tunnel:'tiny_meadow', treacherous_mountain:'rock_maze',
            trickster_woods:'pitfall_valley_1', tropical_path:'howling_forest_1', veiled_ridge:'rock_path_tds',
            wayward_wetlands:'waterfall_pond'
        };
        return mapa[zona.id] || 'western_cave_1';
    }

        // Configuração de reposição do andar (canônico MobSpawnSettingsStep →
    // RespawnFromEligibleEvent): cada piso do PMDO define MaxFoes (inimigos
    // vivos máximos) e RespawnTime (de quantas em quantas rodadas a cota é
    // checada, no ProcessMapTurnEnd). piso = andar-1 (B1F = 0). Para andares
    // além dos pisos cadastrados (jornada infinita), usa o último piso.
    reposicaoDoAndar(zona, andar) {
        const padrao = { maxFoes: 6, respawnTime: 80, tipo: "PMDC.Dungeon.RespawnFromEligibleEvent" };
        const pisos = (zona && Array.isArray(zona.reposicao)) ? zona.reposicao : [];
        if (pisos.length === 0) return padrao;
        const alvo = Math.max(0, (Number(andar) || 1) - 1);
        let escolhido = null;
        for (const rp of pisos) {
            if (rp.piso <= alvo) escolhido = rp;
            else break;
        }
        if (!escolhido) escolhido = pisos[0];
        return {
            maxFoes: Number(escolhido.maxFoes) || padrao.maxFoes,
            respawnTime: Number(escolhido.respawnTime) || padrao.respawnTime,
            tipo: String(escolhido.tipo || padrao.tipo),
        };
    }

    // População inicial do andar (canônico PlaceRandomMobsStep, por piso).
    // Devolve a LISTA de steps registrados para o piso (geralmente 1; pisos
    // de evento podem ter um step de pool + um roteirizado). piso = andar-1.
    // Pisos além dos cadastrados (jornada infinita) usam o último piso.
    // Lista vazia = o piso NÃO tem spawn aleatório de mobs no PMDO (ex.:
    // Forsaken Desert) — o jogo não deve spawnar nada aqui.
    populacaoDoAndar(zona, andar) {
        const pisos = (zona && Array.isArray(zona.populacaoInicial)) ? zona.populacaoInicial : [];
        if (pisos.length === 0) return [];
        const alvo = Math.max(0, (Number(andar) || 1) - 1);
        let escolhido = null;
        for (const p of pisos) {
            if (p.piso <= alvo) escolhido = p.piso;
            else break;
        }
        if (escolhido === null) escolhido = pisos[0].piso;
        return pisos.filter(p => p.piso === escolhido);
    }

    // Rola quantos times nascem num step de população inicial.
    // RandRange  -> uniforme em [Min, Max] (TeamContextSpawner);
    // RandDecay  -> Min, +1 com Rate% de chance, e segue enquanto passar
    //               (LoopedTeamSpawner: Min + Rate%^k; igual ao PMDO).
    rolarQuantidadePopulacao(step) {
        const min = Math.max(0, Number(step && step.min) || 0);
        const max = Math.max(min, Number(step && step.max) || min);
        if (String(step && step.amountType || '') === 'RandDecay') {
            const rateRaw = Number(step.rate);
            const rate = Number.isFinite(rateRaw) ? rateRaw : 70;
            let i = min;
            for (; i < max; i++) {
                if (Math.random() * 100 >= rate) break;
            }
            return i;
        }
        return min + Math.floor(Math.random() * (max - min + 1));
    }

    // Distribui posições de spawn entre as SALAS respeitando o ClumpFactor
    // (canônico PlaceRandomMobsStep: cada sala começa com peso 10000 e o
    // peso cai para peso * ClumpFactor / 100 — mínimo 1 — após cada tentativa
    // naquela sala; salas sem tiles livres saem da disputa). candidates são
    // os tiles livres sorteáveis, com salaId. `seq` é uma lista de
    // { step, qtd } (um por step ativo). Devolve as posições escolhidas.
    selecionarPosicoesPopulacao(candidates, seq) {
        const escolhidos = [];
        const porSala = new Map();
        for (const sp of candidates || []) {
            const id = (sp && sp.salaId !== undefined) ? sp.salaId : -1;
            if (!porSala.has(id)) porSala.set(id, []);
            porSala.get(id).push(sp);
        }
        for (const { step, qtd } of seq || []) {
            if (!qtd || qtd <= 0) continue;
            const clump = Number(step && step.clumpFactor);
            const fator = (Number.isFinite(clump) ? Math.max(0, clump) : 100) / 100;
            const pesos = new Map();
            for (const id of porSala.keys()) pesos.set(id, 10000);
            const tentativasMax = 10 * qtd;
            let tentativas = 0;
            let restante = qtd;
            while (restante > 0 && tentativas < tentativasMax) {
                tentativas++;
                let total = 0;
                for (const [id, arr] of porSala) {
                    const p = pesos.get(id) || 0;
                    if (arr.length > 0 && p > 0) total += p;
                }
                if (total <= 0) break;
                let sorteio = Math.random() * total;
                let escolhidaId = null;
                for (const [id, arr] of porSala) {
                    const p = pesos.get(id) || 0;
                    if (arr.length === 0 || p <= 0) continue;
                    sorteio -= p;
                    if (sorteio <= 0) { escolhidaId = id; break; }
                }
                if (escolhidaId === null) break;
                const arr = porSala.get(escolhidaId);
                const idx = Math.floor(Math.random() * arr.length);
                escolhidos.push(arr.splice(idx, 1)[0]);
                restante--;
                if (arr.length === 0) pesos.set(escolhidaId, 0);
                else pesos.set(escolhidaId, Math.max(pesos.get(escolhidaId) * fator, 1));
            }
        }
        return escolhidos;
    }

    // Música do andar no PMDO (muda POR ANDAR dentro da mesma zona — o MapDataStep
    // do Floor carrega o Music). Lê data/tema_musicas.json (gerado dos Zone/*.json
    // locais do PMDO) com o mesmo padrão do carregar(). Andares além dos cadastrados
    // (jornada infinita) usam o último de cada zona.
    async _lerMusicas() {
        if (this.musicas) return this.musicas;
        if (!this.carregandoMusicas) {
            this.carregandoMusicas = fetch('data/tema_musicas.json')
                .then(r => (r.ok ? r.json() : null))
                .catch(() => null)
                .then(j => { this.musicas = j || {}; return this.musicas; });
        }
        return this.carregandoMusicas;
    }

    async musicaDoAndar(andar) {
        if (!this.dados) await this.carregar();
        const a = Math.max(1, Number(andar) || 1);
        const zona = this.zonaDoAndar(a);
        if (!zona) return null;
        const tabela = await this._lerMusicas();
        const lista = (tabela && tabela[zona.id]) || [];
        if (lista.length === 0) return null;
        const idx = Math.min(a - 1, lista.length - 1);
        return lista[idx] || lista[lista.length - 1] || null;
    }

    // Zona temática do andar atual.
    // - Modo jornada (padrão legado): ciclagem infinita entre zonas.
    // - Modo dungeon selecionada: usa sempre a dungeon escolhida até seu maxAndar.
    zonaDoAndar(andar) {
        const selecionada = this.obterDungeonSelecionada();
        if (selecionada) return selecionada;
        const jornada = this.jornada();
        if (jornada.length === 0) return null;
        const indice = (Math.max(1, Number(andar) || 1) - 1) % jornada.length;
        return jornada[indice];
    }

    // Posição do tema na jornada (para "TEMA 3/35", por exemplo)
    posicaoDaZona(zona) {
        const jornada = this.jornada();
        const indice = jornada.indexOf(zona);
        return indice >= 0 ? { atual: indice + 1, total: jornada.length } : null;
    }

    _sortearPonderado(pool) {
        if (!pool || pool.length === 0) return null;
        let total = 0;
        for (const e of pool) total += Math.max(1, Number(e.rate) || 1);
        let sorteio = Math.random() * total;
        for (const e of pool) {
            sorteio -= Math.max(1, Number(e.rate) || 1);
            if (sorteio <= 0) return e;
        }
        return pool[pool.length - 1];
    }

    // Sorteia uma espécie do pool ativo da zona, ponderado pelo Rate do PMDO.
    // Devolve a entrada completa ({ especie, chave, nome, dex, gen, ... }).
    sortearEspecie(zona) {
        const pool = zona ? zona.equipe.filter(e => this._estaAtiva(e)) : [];
        return this._sortearPonderado(pool);
    }

    // Sorteia no pool ATIVO do andar (canônico TeamSpawnZoneStep: o Range
    // filtra o TeamSpawns pelo piso no momento da geração). Se nenhuma
    // espécie ativa cobre este piso, cai de volta para o pool inteiro da
    // zona (jornada infinita) — a reposição nunca fica sem o que sortear.
    sortearEspecieDoAndar(zona, andar) {
        const alvo = Math.max(0, (Number(andar) || 1) - 1);
        if (zona && Array.isArray(zona.equipe)) {
            const poolPiso = zona.equipe.filter(e =>
                this._estaAtiva(e)
                && Number(e.alcanceMin) <= alvo
                && alvo <= Number(e.alcanceMax)
            );
            const escolha = this._sortearPonderado(poolPiso);
            if (escolha) return escolha;
        }
        return this.sortearEspecie(zona);
    }

    // Configuracao/molde de armadilhas do andar (insp. TileSpawnZoneStep do PMDO).
    // Sobrescrita manual (zona.armadilhas/traps/spawnArmadilhas) tem prioridade.
    // Sem ela, serve os passos canonicos de data/zone_traps.json para o piso;
    // sem dados para a zona retorna null e o TrapEngine aplica seu molde padrao.
    armadilhasDoAndar(zona, andar) {
        if (!zona) return null;

        const fonte = zona.armadilhas || zona.traps || zona.spawnArmadilhas || null;
        const pisoAlvo = Math.max(0, (Number(andar) || 1) - 1);

        if (fonte) {
            let escolhido = null;

            if (Array.isArray(fonte)) {
                // Lista por piso: [{ piso, ...conf }] (ultimo piso <= alvo, como populacao/reposicao)
                let cand = null;
                for (const item of fonte) {
                    if (!item || typeof item !== 'object') continue;
                    const p = Number(item.piso);
                    if (!Number.isFinite(p)) { if (!cand) cand = item; continue; }
                    if (p <= pisoAlvo) cand = item; else break;
                }
                escolhido = cand || fonte[0] || null;
                if (escolhido && escolhido.desativado === true) return { desativado: true };
            } else if (typeof fonte === 'object') {
                if (fonte.desativado === true) return { desativado: true };
                escolhido = fonte;
            }

            if (!escolhido || typeof escolhido !== 'object') return null;
            // Retorna copia rasa para o TrapEngine normalizar/consumir como molde.
            return { ...escolhido };
        }

        const tabela = this.trapsPorZona && this.trapsPorZona[zona.id];
        const passos = tabela && Array.isArray(tabela.armadilhas) ? tabela.armadilhas : null;
        if (!passos || !passos.length) return null;

        let pisoEscolhido = null;
        for (const passo of passos) {
            if (!passo || typeof passo !== 'object') continue;
            const p = Number(passo.piso);
            if (!Number.isFinite(p)) continue;
            if (p <= pisoAlvo) pisoEscolhido = p; else break;
        }
        if (pisoEscolhido === null) return null;

        const doPiso = passos.filter((passo) => passo && Number(passo.piso) === pisoEscolhido);
        return { piso: pisoEscolhido, passos: doPiso };
    }

    // Spawns de itens/dinheiro do andar (canonico PMDO: ItemSpawnZoneStep + MoneySpawnZoneStep).
    // Seleciona pelo segmento (default 0) e pelo range do piso quando declarado.
    // Retorna null se dados ainda nao carregados/ausentes para a zona.
    itemSpawnsDoAndar(zona, andar, segmentIndex = 0) {
        if (!zona || !this.itemSpawns || !this.itemSpawns.porZona) return null;
        const z = this.itemSpawns.porZona[zona.id];
        if (!z) return null;
        const piso = Math.max(0, (Number(andar) || 1) - 1);
        const segIdx = Math.max(0, Number(segmentIndex) || 0);
        const matchStep = (lista) => {
            if (!Array.isArray(lista) || !lista.length) return null;
            const doSeg = lista.filter(st => st && (st.seg === undefined || Number(st.seg) === segIdx));
            const base = doSeg.length ? doSeg : lista;
            const noRange = base.find(st => {
                const r = st && st.range;
                if (!r) return true;
                const min = Number.isFinite(Number(r.min)) ? Number(r.min) : 0;
                const max = Number.isFinite(Number(r.max)) ? Number(r.max) : min;
                return piso >= min && piso <= max;
            });
            return noRange || base[0] || null;
        };
        const itemStep = matchStep(z.itemSteps);
        const moneyStep = matchStep(z.moneySteps);
        const floorDef = this.floorPlan && typeof this.floorPlan.obterFloorDef === 'function'
            ? this.floorPlan.obterFloorDef(zona.id, andar, segIdx)
            : null;
        const dueItems = (floorDef && floorDef.dueItems) || null;
        return { zonaId: z.id, piso, itemStep, moneyStep, dueItems };
    }
}

window.zoneLoader = new ZoneLoader();
