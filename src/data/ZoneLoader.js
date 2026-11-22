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
        // Desbloqueio futuro (sprites das demais gens): [1] -> [1, 2] -> ...
        this.GERACOES_ATIVAS = [1];
        // Zonas de teste/placeholder do PMDO — fora da jornada do IDLE
        // (B1F era o Guildmaster Trail, mapa quebrado/incompleto; a jornada começa no Secret Garden)
        this.ZONAS_EXCLUIDAS = ['Debug Zone', 'Guildmaster Trail'];
    }

    async carregar() {
        if (this.dados) return this.dados;
        if (!this.carregando) this.carregando = this._lerArquivo();
        return this.carregando;
    }

    async _lerArquivo() {
        try {
            const resposta = await fetch('data/zone_spawns.json');
            if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
            this.dados = await resposta.json();
        } catch (e) {
            this.erro = e;
            console.error('[ZoneLoader] N?o consegui ler data/zone_spawns.json:', e);
        }
        // Carrega spawns de itens/dinheiro (PMDO ItemSpawnZoneStep/MoneySpawnZoneStep) em paralelo best-effort.
        try { await this._lerItemSpawns(); } catch (_) {}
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

    // Zona temática do andar atual (ciclagem infinita)
    zonaDoAndar(andar) {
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
    // Se a zona trouxer `armadilhas` (lista por piso ou objeto unico), normaliza
    // e retorna a configuracao para o piso; caso contrario retorna null e o
    // TrapEngine aplica seu molde padrao por andar.
    armadilhasDoAndar(zona, andar) {
        if (!zona) return null;
        const fonte = zona.armadilhas || zona.traps || zona.spawnArmadilhas || null;
        if (!fonte) return null;

        const pisoAlvo = Math.max(0, (Number(andar) || 1) - 1);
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

    // Spawns de itens/dinheiro do andar (can?nico PMDO: ItemSpawnZoneStep + MoneySpawnZoneStep).
    // Retorna null se dados ainda n?o carregados/ausentes para a zona.
    itemSpawnsDoAndar(zona, andar) {
        if (!zona || !this.itemSpawns || !this.itemSpawns.porZona) return null;
        const z = this.itemSpawns.porZona[zona.id];
        if (!z) return null;
        const piso = Math.max(0, (Number(andar) || 1) - 1);
        const itemStep = Array.isArray(z.itemSteps) && z.itemSteps.length ? z.itemSteps[0] : null;
        const moneyStep = Array.isArray(z.moneySteps) && z.moneySteps.length ? z.moneySteps[0] : null;
        return { zonaId: z.id, piso, itemStep, moneyStep };
    }
}

window.zoneLoader = new ZoneLoader();
