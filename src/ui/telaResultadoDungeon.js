// =========================================================================
// TELA DE RESULTADO DA DUNGEON (R2 3.1)
// Canvas proprio com loop independente: funciona mesmo com jogoIniciado false.
// =========================================================================
(function () {
    'use strict';

    const COR_FUNDO = '#0c1724';
    const COR_MOLDURA = '#3c6f9c';
    const COR_TEXTO = '#e7ffe9';
    const COR_DESTAQUE = '#ffe6a8';
    const BOTAO_CONTINUAR = { x: 520, y: 420, w: 100, h: 32 };

    const TITULOS = {
        concluida: 'DUNGEON CONCLUIDA',
        fugir: 'FUGIU DA DUNGEON',
        escapou: 'ESCAPOU DA DUNGEON',
        derrota: 'DERROTA'
    };

    function inteiro(valor) {
        return Math.trunc(Number(valor) || 0);
    }

    function sinal(valor) {
        const numero = inteiro(valor);
        return (numero > 0 ? '+' : '') + numero;
    }

    function retangulo(ctx, x, y, w, h, cor) {
        ctx.fillStyle = cor;
        ctx.fillRect(x, y, w, h);
    }

    function texto(ctx, conteudo, x, y, tamanho, cor) {
        ctx.fillStyle = cor || COR_TEXTO;
        ctx.font = tamanho + 'px Consolas, monospace';
        ctx.fillText(String(conteudo), x, y);
    }

    class TelaResultadoDungeon {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas && typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
            if (this.ctx) this.ctx.imageSmoothingEnabled = false;
            this.rodando = false;
            this.idQuadro = null;
            this.aoFechar = null;
            this.relatorio = null;
            this._aoTeclado = null;
            this._aoPonteiro = null;
        }

        abrir(relatorio, aoFechar) {
            if (this.rodando) return false;
            this.relatorio = relatorio || { motivo: 'desconhecido', itens: [], deltas: null, rank: null };
            this.aoFechar = typeof aoFechar === 'function' ? aoFechar : null;
            this.rodando = true;

            this._aoTeclado = (evento) => this._tratarTeclado(evento);
            this._aoPonteiro = (evento) => this._tratarPonteiro(evento);
            window.addEventListener('keydown', this._aoTeclado, { capture: true });
            window.addEventListener('pointerdown', this._aoPonteiro, { capture: true });

            this.desenhar();
            const ciclo = () => {
                if (!this.rodando) return;
                this.desenhar();
                this.idQuadro = requestAnimationFrame(ciclo);
            };
            this.idQuadro = requestAnimationFrame(ciclo);
            return true;
        }

        _pontoCanvas(evento) {
            if (!this.canvas || typeof this.canvas.getBoundingClientRect !== 'function') return null;
            const rect = this.canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return null;
            return {
                x: (Number(evento.clientX) - rect.left) * (this.canvas.width / rect.width),
                y: (Number(evento.clientY) - rect.top) * (this.canvas.height / rect.height)
            };
        }

        _dentroDoBotao(ponto) {
            return !!ponto && ponto.x >= BOTAO_CONTINUAR.x &&
                ponto.x <= BOTAO_CONTINUAR.x + BOTAO_CONTINUAR.w &&
                ponto.y >= BOTAO_CONTINUAR.y &&
                ponto.y <= BOTAO_CONTINUAR.y + BOTAO_CONTINUAR.h;
        }

        _tratarPonteiro(evento) {
            if (!this.rodando || !this._dentroDoBotao(this._pontoCanvas(evento))) return;
            if (evento && typeof evento.preventDefault === 'function') evento.preventDefault();
            this.fechar();
        }

        _tratarTeclado(evento) {
            if (!this.rodando || !evento) return;
            const tecla = String(evento.key || '');
            if (tecla !== 'Enter' && tecla !== 'Escape') return;
            if (typeof evento.preventDefault === 'function') evento.preventDefault();
            this.fechar();
        }

        fechar() {
            if (!this.rodando) return;
            this.rodando = false;
            if (this.idQuadro !== null && typeof cancelAnimationFrame === 'function') {
                cancelAnimationFrame(this.idQuadro);
            }
            this.idQuadro = null;
            window.removeEventListener('keydown', this._aoTeclado, { capture: true });
            window.removeEventListener('pointerdown', this._aoPonteiro, { capture: true });
            this._aoTeclado = null;
            this._aoPonteiro = null;
            const callback = this.aoFechar;
            this.aoFechar = null;
            if (callback) callback();
        }

        desenhar() {
            const ctx = this.ctx;
            if (!ctx || !this.relatorio) return;
            const dados = this.relatorio;
            const largura = this.canvas && this.canvas.width ? this.canvas.width : 640;
            const altura = this.canvas && this.canvas.height ? this.canvas.height : 480;
            const motivo = String(dados.motivo || '');
            const titulo = TITULOS[motivo] || 'RESULTADO DA DUNGEON';

            ctx.save();
            retangulo(ctx, 0, 0, largura, altura, COR_FUNDO);
            ctx.strokeStyle = COR_MOLDURA;
            ctx.lineWidth = 3;
            ctx.strokeRect(8, 8, largura - 16, altura - 16);

            texto(ctx, titulo, 32, 52, 22, COR_DESTAQUE);
            texto(ctx, 'ITENS OBTIDOS', 32, 92, 15, COR_MOLDURA);

            const itens = Array.isArray(dados.itens) ? dados.itens : [];
            if (itens.length === 0) {
                texto(ctx, 'NENHUM ITEM', 40, 118, 14, COR_TEXTO);
            } else {
                itens.slice(0, 14).forEach((item, indice) => {
                    const nome = String((item && (item.nome || item.id)) || 'ITEM');
                    const qtd = inteiro(item && item.qtd);
                    texto(ctx, nome + ' x' + qtd, 40, 118 + indice * 20, 14, COR_TEXTO);
                });
            }

            texto(ctx, 'GANHOS', 336, 92, 15, COR_MOLDURA);
            if (dados.semSnapshot || !dados.deltas) {
                texto(ctx, 'DADOS DE ENTRADA INDISPONIVEIS', 344, 118, 13, COR_TEXTO);
            } else {
                const deltas = dados.deltas;
                texto(ctx, 'NIVEL: ' + sinal(deltas.nivel), 344, 118, 14, COR_TEXTO);
                texto(ctx, 'EXP: ' + sinal(deltas.exp), 344, 142, 14, COR_TEXTO);
                texto(ctx, 'OURO: ' + sinal(deltas.ouro), 344, 166, 14, COR_TEXTO);
                texto(ctx, 'FAMA: ' + sinal(deltas.fame), 344, 190, 14, COR_TEXTO);
                const rank = dados.rank || {};
                texto(ctx, 'RANK: ' + String(rank.rankAntes || '-') + ' -> ' +
                    String(rank.rankDepois || '-'), 344, 218, 13, COR_DESTAQUE);
                const promocoes = Array.isArray(rank.promocoes) ? rank.promocoes : [];
                if (promocoes.length > 0) {
                    texto(ctx, 'PROMOCOES: ' + promocoes.join(', '), 344, 240, 12, COR_TEXTO);
                }
            }

            retangulo(ctx, 32, 344, 576, 56, '#16263d');
            ctx.strokeStyle = COR_MOLDURA;
            ctx.lineWidth = 1;
            ctx.strokeRect(32, 344, 576, 56);
            texto(ctx, 'SUPPLY ANALYSIS - EM PREPARACAO', 44, 366, 14, COR_MOLDURA);
            texto(ctx, 'GASTO E EXP POR TURNO: AGUARDANDO FATIA SEGUINTE', 44, 386, 12, COR_TEXTO);

            retangulo(ctx, BOTAO_CONTINUAR.x, BOTAO_CONTINUAR.y,
                BOTAO_CONTINUAR.w, BOTAO_CONTINUAR.h, '#244363');
            ctx.strokeStyle = COR_DESTAQUE;
            ctx.strokeRect(BOTAO_CONTINUAR.x, BOTAO_CONTINUAR.y,
                BOTAO_CONTINUAR.w, BOTAO_CONTINUAR.h);
            texto(ctx, 'CONTINUAR', BOTAO_CONTINUAR.x + 12, BOTAO_CONTINUAR.y + 21, 14, COR_TEXTO);
            ctx.restore();
        }
    }

    window.TelaResultadoDungeon = TelaResultadoDungeon;
})();
