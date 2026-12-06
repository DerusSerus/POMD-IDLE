// Checkpoint de entrada de andar (RogueEssence/Data/GameProgress.cs: ActiveTeam,
// NextDest, inventario e estado da aventura; o mapa e regenerado, nunca salvo).
// Nenhuma gravacao automatica por timer, visibilitychange ou beforeunload.
class SaveSystem {
    static KEY = "pomd_idle_save_v1";
    static VERSION = 1;
    static GAME_VERSION = "20261124_save_v1";
    static CORRUPT_PREFIX = "pomd_idle_save_corrupt_";
    static LIDER_KEY = "pomd_idle_lider_v1";

    constructor(storage) {
        this.storage = storage || (typeof window !== "undefined" ? window.localStorage : null);
    }

    temSave() {
        try {
            return !!(this.storage && this.storage.getItem(SaveSystem.KEY));
        } catch (_) {
            return false;
        }
    }

    salvar(motivo) {
        if (!this.storage) return false;
        try {
            const envelope = {
                saveVersion: SaveSystem.VERSION,
                gameVersion: SaveSystem.GAME_VERSION,
                savedAt: new Date().toISOString(),
                motivo: String(motivo || "manual"),
                data: this._coletar()
            };
            if (!this._validar(envelope)) {
                console.warn("[SAVE] checkpoint invalido; nada foi gravado.");
                return false;
            }
            this.storage.setItem(SaveSystem.KEY, JSON.stringify(envelope));
            return true;
        } catch (erro) {
            console.warn("[SAVE] falha ao gravar checkpoint:", erro);
            return false;
        }
    }

    carregar() {
        if (!this.storage) return null;
        let raw = null;
        try {
            raw = this.storage.getItem(SaveSystem.KEY);
        } catch (erro) {
            console.warn("[SAVE] falha ao ler checkpoint:", erro);
            return null;
        }
        if (!raw) return null;

        let envelope = null;
        try {
            envelope = JSON.parse(raw);
        } catch (_) {
            this._preservarCorrompido(raw);
            return null;
        }

        if (!envelope || typeof envelope !== "object" || Array.isArray(envelope) ||
            !envelope.data || typeof envelope.data !== "object" || Array.isArray(envelope.data)) {
            this._preservarCorrompido(raw);
            return null;
        }
        const versao = Number(envelope.saveVersion);
        if (!Number.isInteger(versao) || versao < 1 || versao > SaveSystem.VERSION) {
            this._preservarCorrompido(raw);
            return null;
        }
        if (!this._validar(envelope)) {
            this._preservarCorrompido(raw);
            return null;
        }
        return this._migrar(envelope);
    }

    apagar() {
        if (!this.storage) return false;
        let ok = true;
        try {
            this.storage.removeItem(SaveSystem.KEY);
        } catch (erro) {
            console.warn("[SAVE] falha ao apagar checkpoint:", erro);
            ok = false;
        }
        try {
            this.storage.removeItem(SaveSystem.LIDER_KEY);
        } catch (erro) {
            console.warn("[SAVE] falha ao apagar lider salvo:", erro);
            ok = false;
        }
        return ok;
    }

    // Cache da selecao de lider: gravado no momento da escolha, antes da dungeon,
    // para que recarregar a pagina ja abra o lobby com o lider escolhido.
    salvarLiderSelecionado(nome) {
        if (!this.storage || typeof nome !== "string" || !nome) return false;
        try {
            this.storage.setItem(SaveSystem.LIDER_KEY, JSON.stringify({
                nome, savedAt: new Date().toISOString()
            }));
            return true;
        } catch (erro) {
            console.warn("[SAVE] falha ao gravar lider selecionado:", erro);
            return false;
        }
    }

    carregarLiderSelecionado() {
        if (!this.storage) return null;
        let raw = null;
        try { raw = this.storage.getItem(SaveSystem.LIDER_KEY); }
        catch (erro) { console.warn("[SAVE] falha ao ler lider salvo:", erro); return null; }
        if (!raw) return null;
        try {
            const dto = JSON.parse(raw);
            if (!dto || typeof dto !== "object" || typeof dto.nome !== "string" || !dto.nome) return null;
            return { nome: dto.nome, savedAt: typeof dto.savedAt === "string" ? dto.savedAt : "" };
        } catch (_) {
            return null;
        }
    }

    // Troca a composicao da equipe no checkpoint sem apagar o progresso da
    // aventura (equivalente local ao AssemblyMenu/TeamMenu do PMDO).
    salvarOrganizacao(lider, aliados, baseAliados) {
        if (!this.storage || !lider || typeof lider.nome !== "string" || !lider.nome) return false;
        const envelope = this.carregar() || {
            saveVersion: SaveSystem.VERSION,
            gameVersion: SaveSystem.GAME_VERSION,
            savedAt: new Date().toISOString(),
            motivo: "organizacao",
            data: {
                player: null,
                aliados: [],
                baseAliados: [],
                global: {
                    andarAtual: 1,
                    ouro: 0,
                    dungeonId: null,
                    inventario: [],
                    armazenamento: [],
                    modoAutomatico: false,
                    _aliadoInicialCriado: false,
                    mapaDebugSemCriaturas: false,
                    totalTurns: 0,
                    atalhosItens: {1:null,2:null,3:null,4:null}
                }
            }
        };
        const transformar = (lista) => (Array.isArray(lista) ? lista : [])
            .map(dto => this._clonarDTO(dto))
            .filter(dto => dto && dto.nome);
        const time = transformar(aliados).slice(0, 3);
        const base = transformar(baseAliados).slice(0, Math.max(0, 10 - time.length));
        envelope.data.player = this._clonarDTO(lider);
        envelope.data.aliados = time;
        envelope.data.baseAliados = base;
        envelope.motivo = "organizacao";
        envelope.savedAt = new Date().toISOString();
        if (!this._validar(envelope)) return false;
        try {
            this.storage.setItem(SaveSystem.KEY, JSON.stringify(envelope));
            return true;
        } catch (erro) {
            console.warn("[SAVE] falha ao gravar organizacao da equipe:", erro);
            return false;
        }
    }

    _clonarDTO(dto) {
        return dto && typeof dto === "object" ? JSON.parse(JSON.stringify(dto)) : null;
    }

    _normalizarAtalhos(src) {
        const base = (src && typeof src === "object" && !Array.isArray(src)) ? src : {};
        const out = { 1: null, 2: null, 3: null, 4: null };
        for (let i = 1; i <= 4; i++) {
            const v = base[i] ?? base[String(i)];
            out[i] = (typeof v === "string" && v) ? v : null;
        }
        return out;
    }

    resumo() {
        const save = this.carregar();
        if (save) {
            const data = save.data;
            return {
                nome: data.player.nome,
                nivel: Number(data.player.nivel) || 1,
                exp: Number(data.player.expAtual) || 0,
                andar: data.global.andarAtual,
                dungeonId: data.global.dungeonId,
                aliados: data.aliados.length,
                baseAliados: (Array.isArray(data.baseAliados) ? data.baseAliados : []).length,
                savedAt: save.savedAt
            };
        }
        const lider = this.carregarLiderSelecionado();
        if (!lider) return null;
        return { nome: lider.nome, andar: 1, dungeonId: null, aliados: 0, baseAliados: 0, savedAt: lider.savedAt };
    }

    _coletar() {
        const globais = (typeof window !== "undefined") ? window : {};
        const player = globais.player;
        const aliados = Array.isArray(globais.listaAliados) ? globais.listaAliados : [];
        const baseAliados = Array.isArray(globais.baseAliados) ? globais.baseAliados : [];
        const inventario = Array.isArray(globais.inventarioJogador) ? globais.inventarioJogador : [];
        const armazenamento = Array.isArray(globais.armazenamentoJogador) ? globais.armazenamentoJogador : [];
        const estadoStorage = (globais.storageSystem && typeof globais.storageSystem.estado === "function")
            ? globais.storageSystem.estado()
            : { storage: globais.storage, boxStorage: globais.boxStorage, bank: globais.bank };
        const storage = (estadoStorage.storage && typeof estadoStorage.storage === "object"
            && !Array.isArray(estadoStorage.storage)) ? estadoStorage.storage : {};
        const boxStorage = Array.isArray(estadoStorage.boxStorage) ? estadoStorage.boxStorage : [];
        const bank = (Number.isFinite(Number(estadoStorage.bank)) && Number(estadoStorage.bank) >= 0)
            ? Number(estadoStorage.bank) : 0;
        const diaEstoque = (Number.isFinite(Number(globais.diaEstoque)) && Number(globais.diaEstoque) > 0)
            ? Math.trunc(Number(globais.diaEstoque)) : null;
        const estoqueCidade = Array.isArray(globais.estoqueCidade)
            ? globais.estoqueCidade.map(item => ({ ...item })) : [];
        return {
            player: (player && typeof player.toSaveDTO === "function") ? player.toSaveDTO() : null,
            aliados: aliados
                .filter(a => {
                    if (!a || typeof a.toSaveDTO !== "function") return false;
                    if (a.caidoNaDungeon === true) return true;
                    return !a.estaMorrendo && !a.dead && Number(a.hpAtual) > 0;
                })
                .map(a => {
                    const dto = a.toSaveDTO();
                    if (a.caidoNaDungeon === true && dto && typeof dto === 'object') dto.caidoNaDungeon = true;
                    return dto;
                }),
            baseAliados: baseAliados
                .filter(a => {
                    if (!a) return false;
                    if (typeof a.toSaveDTO === "function") {
                        if (a.caidoNaDungeon === true) return true;
                        return !a.estaMorrendo && !a.dead && Number(a.hpAtual) > 0;
                    }
                    if (a.caidoNaDungeon === true) return !!a.nome;
                    return !!a.nome;
                })
                .map(a => {
                    const dto = (typeof a.toSaveDTO === "function") ? a.toSaveDTO() : this._clonarDTO(a);
                    if (a && a.caidoNaDungeon === true && dto && typeof dto === 'object') dto.caidoNaDungeon = true;
                    return dto;
                }),
            global: {
                andarAtual: Number(globais.andarAtual) || 1,
                ouro: Number(globais.ouro) || 0,
                dungeonId: globais._dungeonSelecionadaId || null,
                inventario: inventario.map(item => ({ ...item })),
                // Storage da equipe fora da dungeon (ExplorerTeam.Storage/BoxStorage/Bank).
                armazenamento: armazenamento.map(item => ({ ...item })),
                storage: { ...storage },
                boxStorage: boxStorage.map(item => ({ ...item })),
                bank,
                diaEstoque,
                estoqueCidade,
                modoAutomatico: !!globais.modoAutomatico,
                _aliadoInicialCriado: !!globais._aliadoInicialCriado,
                mapaDebugSemCriaturas: !!globais.mapaDebugSemCriaturas,
                totalTurns: Number(globais.turnos && globais.turnos.totalTurns) || 0,
                // Rank/fama canonicos (Data/Rank/*.json); saves antigos migram abaixo.
                rank: typeof globais.rank === 'string' && globais.rank ? globais.rank : 'none',
                fame: Number.isFinite(Number(globais.fame)) && Number(globais.fame) >= 0 ? Number(globais.fame) : 0,
                rankExtra: Number.isFinite(Number(globais.rankExtra)) && Number(globais.rankExtra) >= 0
                    ? Number(globais.rankExtra) : 0,
                // Quadro de missoes de resgate (estado da corrida + cards sorteados).
                missoes: (globais.missoes && typeof globais.missoes.estado === 'function')
                    ? globais.missoes.estado() : null,
                atalhosItens: this._normalizarAtalhos(globais.atalhosItens)
            }
        };
    }

    _validar(save) {
        const data = save && save.data;
        if (!data || typeof data !== "object") return false;
        const player = data.player;
        if (!player || typeof player !== "object" || typeof player.nome !== "string" || !player.nome) return false;
        const global = data.global;
        if (!global || typeof global !== "object" || Array.isArray(global)) return false;
        if (!Number.isInteger(global.andarAtual) || global.andarAtual < 1) return false;
        if (!Array.isArray(data.aliados) || !Array.isArray(global.inventario)) return false;
        return true;
    }

    _migrar(envelope) {
        const data = envelope.data;
        if (!Array.isArray(data.aliados)) data.aliados = [];
        if (!Array.isArray(data.baseAliados)) data.baseAliados = [];
        // IQ classico: saves anteriores nao tinham o campo; normaliza para inteiro >= 0.
        const normalizarIq = dto => {
            if (!dto || typeof dto !== 'object') return;
            dto.iq = Math.max(0, Math.trunc(Number(dto.iq) || 0));
        };
        normalizarIq(data.player);
        data.aliados.forEach(normalizarIq);
        data.baseAliados.forEach(normalizarIq);
        if (!Array.isArray(data.global.inventario)) data.global.inventario = [];
        if (!Array.isArray(data.global.armazenamento)) data.global.armazenamento = [];
        // Save v1 sem as chaves novas: migra uma unica vez para nao duplicar itens
        // quando o checkpoint ja carregar storage/boxStorage separados.
        const temChavesNovas = Object.prototype.hasOwnProperty.call(data.global, "storage")
            || Object.prototype.hasOwnProperty.call(data.global, "boxStorage");
        if (Array.isArray(data.global.armazenamento) && !temChavesNovas
            && typeof window !== "undefined" && window.storageSystem
            && typeof window.storageSystem.migrar === "function") {
            window.storageSystem.migrar(data.global.armazenamento);
            const migrado = window.storageSystem.estado();
            data.global.storage = { ...migrado.storage };
            data.global.boxStorage = migrado.boxStorage.map(item => ({ ...item }));
            data.global.bank = migrado.bank;
        }
        if (!data.global.storage || typeof data.global.storage !== "object" || Array.isArray(data.global.storage)) data.global.storage = {};
        if (!Array.isArray(data.global.boxStorage)) data.global.boxStorage = [];
        if (!Number.isFinite(Number(data.global.bank)) || Number(data.global.bank) < 0) data.global.bank = 0;
        if (!Number.isFinite(Number(data.global.diaEstoque)) || Number(data.global.diaEstoque) <= 0) data.global.diaEstoque = null;
        if (!Array.isArray(data.global.estoqueCidade)) data.global.estoqueCidade = [];
        if (!Number.isFinite(Number(data.global.ouro))) data.global.ouro = 0;
        if (typeof data.global.dungeonId !== "string") data.global.dungeonId = null;
        if (typeof data.global.modoAutomatico !== "boolean") data.global.modoAutomatico = false;
        if (typeof data.global._aliadoInicialCriado !== "boolean") data.global._aliadoInicialCriado = false;
        if (typeof data.global.mapaDebugSemCriaturas !== "boolean") data.global.mapaDebugSemCriaturas = false;
        if (!Number.isInteger(data.global.totalTurns) || data.global.totalTurns < 0) data.global.totalTurns = 0;
        if (typeof data.global.rank !== 'string' || !data.global.rank) data.global.rank = 'none';
        if (!Number.isFinite(Number(data.global.fame)) || Number(data.global.fame) < 0) data.global.fame = 0;
        if (!Number.isFinite(Number(data.global.rankExtra)) || Number(data.global.rankExtra) < 0) data.global.rankExtra = 0;
        // Missoes: saves anteriores ao quadro nao tem o campo; o modulo gera cards.
        if (!data.global.missoes || typeof data.global.missoes !== 'object'
            || Array.isArray(data.global.missoes)) data.global.missoes = null;
        data.global.atalhosItens = this._normalizarAtalhos(data.global.atalhosItens);
        // Repara HP 0/0 em saves quebrados (derrota/recarga/saves antigos). Não há
        // checkpoint mid-dungeon neste sistema; líder/aliados não caídos devem estar vivos.
        let reparouHp = false;
        const curarDtoHp = (dto) => {
            if (!dto || typeof dto !== 'object' || dto.caidoNaDungeon === true) return;
            const hp = Number(dto.hpAtual);
            const morto = !!dto.estaMorrendo || !!dto.dead;
            if (Number.isFinite(hp) && hp > 0 && !morto) return;
            const base = Number.isFinite(Number(dto.vidaMaximaBase)) ? Number(dto.vidaMaximaBase) : 0;
            const extra = Number.isFinite(Number(dto.vidaMaximaExtra)) ? Number(dto.vidaMaximaExtra) : 0;
            const maximo = Math.max(1, base + extra, Number.isFinite(Number(dto.vidaMaxima)) ? Number(dto.vidaMaxima) : 0, Number.isFinite(Number(dto.hpMax)) ? Number(dto.hpMax) : 0, 20);
            dto.hpAtual = maximo;
            dto.hpRemainder = 0;
            dto.estaMorrendo = false;
            dto.dead = false;
            reparouHp = true;
        };
        curarDtoHp(data.player);
        if (Array.isArray(data.aliados)) data.aliados.forEach(curarDtoHp);
        if (Array.isArray(data.baseAliados)) data.baseAliados.forEach(curarDtoHp);

        if (typeof envelope.gameVersion !== "string") envelope.gameVersion = SaveSystem.GAME_VERSION;
        if (typeof envelope.savedAt !== "string") envelope.savedAt = "";
        if (typeof envelope.motivo !== "string") envelope.motivo = "manual";
        if (reparouHp && this.storage) {
            try { this.storage.setItem(SaveSystem.KEY, JSON.stringify(envelope)); } catch (_) {}
        }
        return envelope;
    }

    _preservarCorrompido(raw) {
        try {
            const chave = SaveSystem.CORRUPT_PREFIX + Date.now();
            this.storage.setItem(chave, String(raw));
        } catch (erro) {
            console.warn("[SAVE] nao foi possivel preservar checkpoint corrompido:", erro);
        }
    }

    // Aliados caídos não revividos ficam salvos no roster e voltam utilizáveis
    // na próxima dungeon. Restaura HP para o máximo conhecido e limpa flags de morte.
    restaurarAliadosCaidosParaNovaDungeon(lista) {
        const origem = Array.isArray(lista) ? lista : [];
        return origem.map(item => {
            const dto = (item && typeof item.toSaveDTO === 'function')
                ? item.toSaveDTO()
                : (item && typeof item === 'object' ? JSON.parse(JSON.stringify(item)) : item);
            if (!dto || typeof dto !== 'object' || dto.caidoNaDungeon !== true) return dto;
            const base = Number.isFinite(Number(dto.vidaMaximaBase)) ? Number(dto.vidaMaximaBase) : 0;
            const extra = Number.isFinite(Number(dto.vidaMaximaExtra)) ? Number(dto.vidaMaximaExtra) : 0;
            const maximo = Math.max(1, base + extra, Number.isFinite(Number(dto.vidaMaxima)) ? Number(dto.vidaMaxima) : 0, Number.isFinite(Number(dto.hpMax)) ? Number(dto.hpMax) : 0);
            dto.caidoNaDungeon = false;
            dto.dead = false;
            dto.estaMorrendo = false;
            dto.hpAtual = maximo;
            return dto;
        });
    }
}

window.SaveSystem = SaveSystem;
window.saveSystem = new SaveSystem();
