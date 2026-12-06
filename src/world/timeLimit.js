// =========================================================================
// TIME LIMIT (canonico PMDO)
// Equivalente ao TimeLimitEvent de SingleCharEvent.cs:4005-4125, disparado
// por OnMapTurnEnds em Data/MapStatus/somethings_stirring.json.
// Contador por ANDAR, independente de turnos.totalTurns (global persistido).
// =========================================================================
class TimeLimitEngine {
    static get WARN_1() { return 300; }
    static get WARN_2() { return 200; }
    static get WARN_3() { return 100; }

    constructor() {
        // Textos de Strings/stringsEx.resx (o projeto nao tem resx pt-br destas chaves).
        this.MENSAGENS = {
            300: "Something's stirring...",
            200: "Something's approaching...",
            100: "It's getting closer!",
            0: "It's right nearby! It's gusting hard!"
        };
        this.limite = 0;
        this.restante = 0;
        this.avisos = { 300: false, 200: false, 100: false };
        this.expirado = false;
        this._fadeAtivo = false;
        this._fadeFrame = 0;
        this._expulsaoPendente = false;
        this._expulsaoDisparada = false;
        this._timerExpulsao = null;
    }

    iniciar(limite) {
        const numero = Number(limite);
        this.limite = Number.isFinite(numero) && numero > 0 ? numero | 0 : 0;
        this.restante = this.limite;
        this.avisos = { 300: false, 200: false, 100: false };
        this.expirado = false;
        this._fadeAtivo = false;
        this._fadeFrame = 0;
        this._expulsaoPendente = false;
        this._expulsaoDisparada = false;
        if (this._timerExpulsao) {
            try { clearTimeout(this._timerExpulsao); } catch (_) {}
            this._timerExpulsao = null;
        }
        return this.estado();
    }

    estado() {
        return {
            limite: this.limite,
            restante: this.restante,
            avisos: { 300: this.avisos[300], 200: this.avisos[200], 100: this.avisos[100] },
            expirado: this.expirado
        };
    }

    _bgmAtual() {
        const audio = window.audio || window.audioManager;
        if (!audio) return null;
        if (typeof audio.bgmAtual === 'function') return audio.bgmAtual();
        return audio._bgmChave || null;
    }

    _avisar(valor) {
        if (this.avisos[valor]) return;
        this.avisos[valor] = true;
        window.hud?.enviarMensagemLog?.(this.MENSAGENS[valor]);
        this._emitirVento();
        const audio = window.audio || window.audioManager;
        if (!audio) return;
        // Canonico: se a BGM atual nao e Wind.ogg, toca como fanfarra;
        // se ja e a BGM do evento, toca como SE de batalha.
        if (this._bgmAtual() !== 'vento') {
            audio.tocar?.('tempoAviso');
        } else {
            audio.tocarSFX?.('DUN_Wind');
        }
    }

    _emitirVento() {
        const fx = window.effectManager;
        if (!fx || typeof fx.playEffect !== 'function') return;
        // WindEmitter do JSON canonico usa Wind_Leaves e Wind_Leaves_Small.
        for (const anim of ['Wind_Leaves', 'Wind_Leaves_Small']) {
            try { fx.playEffect(anim, { x: 0, y: 0, delay: 0 }); } catch (_) { /* silencioso */ }
        }
    }

    tick() {
        if (this.expirado || this.limite <= 0) return this.estado();
        this.restante = Math.max(0, this.restante - 1);
        if (this.restante === TimeLimitEngine.WARN_1) this._avisar(300);
        else if (this.restante === TimeLimitEngine.WARN_2) this._avisar(200);
        else if (this.restante === TimeLimitEngine.WARN_3) this._avisar(100);
        if (this.restante <= 0) this.encerrarPorTempo();
        return this.estado();
    }

    encerrarPorTempo() {
        if (this.expirado) return 'TimedOut';
        this.expirado = true;
        this.restante = 0;
        window.mapStatus?.limpar?.();
        window.hud?.enviarMensagemLog?.(this.MENSAGENS[0]);
        this._emitirVento();
        const audio = window.audio || window.audioManager;
        audio?.pararBGM?.(0);
        audio?.tocar?.('tempoEsgotado');
        this._fadeAtivo = true;
        this._fadeFrame = 0;
        this._expulsaoPendente = true;
        this._expulsaoDisparada = false;
        window.resultadoSegmento = 'TimedOut';
        // Fallback caso o canvas nao esteja em loop de desenho (ex.: aba oculta ou headless com timers).
        if (typeof setTimeout === 'function') {
            this._timerExpulsao = setTimeout(() => this.executarExpulsao(), 1100);
        }
        return 'TimedOut';
    }

    executarExpulsao() {
        if (!this._expulsaoPendente || this._expulsaoDisparada) return false;
        this._expulsaoPendente = false;
        this._expulsaoDisparada = true;
        this._fadeAtivo = false;
        if (this._timerExpulsao) {
            try { clearTimeout(this._timerExpulsao); } catch (_) {}
            this._timerExpulsao = null;
        }
        if (typeof window !== 'undefined' && typeof window.sairDaDungeon === 'function' && window.jogoIniciado !== false) {
            window._resultadoDerrotaDisparado = true;
            window.sairDaDungeon('derrota', { motivoDetalhe: 'TimedOut' });
            return true;
        }
        return false;
    }

    // Fade out canonico (FadeOut(true, 120) apos o SE de timeout) seguido de expulsao da dungeon.
    desenhar(ctx) {
        if (!this._fadeAtivo || !ctx) return;
        this._fadeFrame = Math.min(60, this._fadeFrame + 1);
        ctx.save();
        ctx.globalAlpha = this._fadeFrame / 60;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
        if (this._fadeFrame >= 60 && this._expulsaoPendente) {
            this.executarExpulsao();
        }
    }
}
window.TimeLimitEngine = TimeLimitEngine;
window.timeLimit = new TimeLimitEngine();
