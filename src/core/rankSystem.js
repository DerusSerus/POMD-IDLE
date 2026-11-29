// =========================================================================
// RANK E FAMA (R2 2.2 F3)
// Tabela canonica: Data/Rank/*.json (BagSize, FameToNext, Next).
// A fama nunca e concedida por este modulo: definirFama() apenas recebe o
// valor absoluto e promove quando o limiar FameToNext do rank e cruzado.
// =========================================================================
class RankSystem {
    constructor() {
        this.rank = 'none';
        this.fame = 0;
        this.rankExtra = 0;
    }

    inicializar() {
        let salvo = null;
        try {
            if (window.saveSystem && typeof window.saveSystem.carregar === 'function') {
                salvo = window.saveSystem.carregar();
            }
        } catch (_) { salvo = null; }
        const global = (salvo && salvo.data && salvo.data.global) || {};
        this.rank = (window.RANKS_PMDO && window.RANKS_PMDO[global.rank]) ? global.rank : 'none';
        this.fame = Number.isFinite(Number(global.fame)) && Number(global.fame) >= 0 ? Number(global.fame) : 0;
        this.rankExtra = Number.isFinite(Number(global.rankExtra)) && Number(global.rankExtra) >= 0
            ? Number(global.rankExtra) : 0;
        this._espelhar();
        return this.estado();
    }

    estado() {
        return { rank: this.rank, fame: this.fame, rankExtra: this.rankExtra };
    }

    _espelhar() {
        window.rank = this.rank;
        window.fame = this.fame;
        window.rankExtra = this.rankExtra;
        window.capacidadeBolsa = this.capacidade();
    }

    _persistir() {
        this._espelhar();
        try {
            window.saveSystem?.salvar?.('rank');
        } catch (_) { /* save e best-effort */ }
    }

    setRank(id) {
        if (!window.RANKS_PMDO || !window.RANKS_PMDO[id]) return false;
        this.rank = id;
        this._persistir();
        return true;
    }

    definirFama(valor) {
        const numero = Number(valor);
        this.fame = Number.isFinite(numero) && numero >= 0 ? Math.floor(numero) : 0;
        // Promocoes em cascata: o limiar de cada rank e o FameToNext do rank atual.
        let mudou = false;
        while (window.RANKS_PMDO && window.RANKS_PMDO[this.rank]) {
            const def = window.RANKS_PMDO[this.rank];
            if (!def.next || !def.fameToNext || this.fame < def.fameToNext) break;
            this.rank = def.next;
            mudou = true;
        }
        this._persistir();
        if (mudou) {
            try { (window.audio || window.audioManager)?.tocar?.('rankUp'); } catch (_) { /* audio best-effort */ }
        }
        return this.estado();
    }

    _temItemEquipado(aliado) {
        if (!aliado || typeof aliado !== 'object') return false;
        for (const chave of ['equipe', 'equipadas', 'equipped']) {
            const slots = aliado[chave];
            if (Array.isArray(slots) && slots.some(s => s !== null && s !== undefined)) return true;
        }
        return false;
    }

    capacidade() {
        const def = window.RANKS_PMDO && window.RANKS_PMDO[this.rank];
        let base = def ? Number(def.bagSize) || 24 : 24;
        const aliados = Array.isArray(window.listaAliados) ? window.listaAliados : [];
        const equipados = aliados.filter(a => this._temItemEquipado(a)).length;
        return Math.max(0, base - equipados);
    }
}
window.RankSystem = RankSystem;
window.rankSystem = new RankSystem();
