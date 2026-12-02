// =========================================================================
// TELA DE RESULTADO DA DUNGEON (R2 3.2 - ABAS DE FAMA E EQUIPE)
// Canvas proprio com loop independente: funciona mesmo com jogoIniciado false.
// =========================================================================
(function () {
    'use strict';

    const COR_MOLDURA = '#3c6f9c';
    const COR_TEXTO = '#e7ffe9';
    const COR_DESTAQUE = '#ffe6a8';
    // Mesmos assets e cores do menu da bolsa (MenuBase.Draw).
    const COR_JANELA_FUNDO = 'rgba(32, 32, 32, 0.78)';
    const COR_BORDA_VERDE = '#2fa84f';
    const SRC_MENU_BG = 'assets/ui/pmdo/MenuBG.png';
    const SRC_MENU_BORDER = 'assets/ui/pmdo/MenuBorder.png';
    const ABA_FAMA = { x: 32, y: 70, w: 120, h: 26 };
    const ABA_EQUIPE = { x: 160, y: 70, w: 120, h: 26 };
    const BOTAO_CONTINUAR = { x: 520, y: 420, w: 100, h: 32 };
    const COR_RETRATO_INICIO = '#ffebaa';
    const COR_RETRATO_FIM = '#ffb84d';
    const COR_RETRATO_BORDA = '#f8e0a0';
    const retratosCache = new Map();
    let instanciaAtiva = null;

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

    // O resultado mostra exp zerada como "+0", igual ao pedido do dono.
    function sinalExp(valor) {
        const numero = inteiro(valor);
        return (numero >= 0 ? '+' : '') + numero;
    }

    function retangulo(ctx, x, y, w, h, cor) {
        ctx.fillStyle = cor;
        ctx.fillRect(x, y, w, h);
    }

    function texto(ctx, conteudo, x, y, tamanho, cor) {
        const px = tamanho >= 18 ? Math.round(tamanho * 0.58)
            : (tamanho >= 12 ? Math.round(tamanho * 0.65) : Math.max(6, Math.round(tamanho * 0.7)));
        ctx.fillStyle = cor || COR_TEXTO;
        ctx.font = px + "px 'Press Start 2P', monospace";
        ctx.fillText(String(conteudo), x, y);
    }

    // Mesma fonte do nome no retrato do HUD da esquerda (PortraitRend).
    function textoHud(ctx, conteudo, x, y, tamanho, cor) {
        ctx.fillStyle = cor || COR_TEXTO;
        ctx.font = tamanho + "px 'Press Start 2P', monospace";
        ctx.fillText(String(conteudo), x, y);
    }

    function dentro(ponto, area) {
        return !!ponto && !!area && ponto.x >= area.x &&
            ponto.x <= area.x + area.w && ponto.y >= area.y &&
            ponto.y <= area.y + area.h;
    }

    // Retrato canonico: SpriteCollab/portrait/<dex>/Normal.png, o mesmo padrao
    // usado pela cidade, pelo seletor de mapas e pelo gerenciador de aliados.
    function dexPorRetrato(nome) {
        const cena = (typeof window !== 'undefined') ? window : {};
        const loader = cena.animDataLoader || cena.__animDataLoader;
        if (!loader || typeof loader.obterCaminho !== 'function') return null;
        let caminho = null;
        try {
            caminho = loader.obterCaminho(String(nome || ''));
        } catch (_) {
            return null;
        }
        const correspondencia = String(caminho || '').match(/(\d{4,})$/);
        const dex = correspondencia ? correspondencia[1] : null;
        return dex && dex !== '0000' ? dex : null;
    }

    function imagemRetrato(nome) {
        const dex = dexPorRetrato(nome);
        if (!dex || typeof Image !== 'function') return null;
        if (!retratosCache.has(dex)) {
            const imagem = new Image();
            imagem.onload = () => {
                if (instanciaAtiva && instanciaAtiva.rodando) instanciaAtiva.desenhar();
            };
            imagem.onerror = () => {};
            imagem.src = 'SpriteCollab/portrait/' + dex + '/Normal.png';
            retratosCache.set(dex, imagem);
        }
        const imagem = retratosCache.get(dex);
        return imagem && imagem.complete !== false && imagem.naturalWidth > 0 ? imagem : null;
    }

    function desenharRetrato(ctx, membro, x, y) {
        if (ctx.createLinearGradient) {
            const gradiente = ctx.createLinearGradient(x, y, x + 48, y + 48);
            gradiente.addColorStop(0, COR_RETRATO_INICIO);
            gradiente.addColorStop(1, COR_RETRATO_FIM);
            ctx.fillStyle = gradiente;
        } else {
            ctx.fillStyle = COR_RETRATO_INICIO;
        }
        ctx.fillRect(x, y, 48, 48);

        const imagem = imagemRetrato((membro && membro.nome) || '');
        if (imagem) {
            const suavizacaoOriginal = ctx.imageSmoothingEnabled;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(imagem, x + 4, y + 4, 40, 40);
            ctx.imageSmoothingEnabled = suavizacaoOriginal;
        } else {
            retangulo(ctx, x + 4, y + 4, 40, 40, '#16263d');
            texto(ctx, String((membro && membro.nome) || '?').slice(0, 1).toUpperCase(),
                x + 18, y + 30, 18, COR_TEXTO);
        }
        ctx.strokeStyle = COR_RETRATO_BORDA;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, 46, 46);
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
            this.pagina = 0;
            this._aoTeclado = null;
            this._aoPonteiro = null;
            this._imgItens = {};
            this._imgJanela = {
                bg: typeof Image === 'function' ? new Image() : null,
                borda: typeof Image === 'function' ? new Image() : null
            };
            if (this._imgJanela.bg) this._imgJanela.bg.src = SRC_MENU_BG;
            if (this._imgJanela.borda) this._imgJanela.borda.src = SRC_MENU_BORDER;
        }

        _obterImgItem(id) {
            const dados = (window.ITENS_PMDO || {})[String(id || '')];
            const sprite = dados && dados.sprite;
            if (!sprite) return null;
            if (!this._imgItens[sprite]) {
                if (typeof Image !== 'function') return null;
                const imagem = new Image();
                imagem.src = 'assets/itens/' + sprite + '.png';
                this._imgItens[sprite] = imagem;
            }
            return this._imgItens[sprite];
        }

        _imagensProntas() {
            const imagens = this._imgJanela || {};
            return !!(imagens.bg && imagens.borda && imagens.bg.complete &&
                imagens.borda.complete && imagens.bg.naturalWidth > 0 &&
                imagens.borda.naturalWidth > 0);
        }

        // Copia de MenuBase.DrawMenuPiece da bolsa: 4 cantos 8x8,
        // 4 arestas esticadas e centro (tile de 8 px na tela).
        desenhar9Patch(ctx, img, x, y, w, h, origemX, origemY) {
            const t = 8;
            const d = 8;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img, origemX, origemY, t, t, x, y, d, d);
            ctx.drawImage(img, origemX + 16, origemY, t, t, x + w - d, y, d, d);
            ctx.drawImage(img, origemX + 16, origemY + 16, t, t, x + w - d, y + h - d, d, d);
            ctx.drawImage(img, origemX, origemY + 16, t, t, x, y + h - d, d, d);
            ctx.drawImage(img, origemX + 8, origemY, t, t, x + d, y, w - 2 * d, d);
            ctx.drawImage(img, origemX + 8, origemY + 16, t, t, x + d, y + h - d, w - 2 * d, d);
            ctx.drawImage(img, origemX, origemY + 8, t, t, x, y + d, d, h - 2 * d);
            ctx.drawImage(img, origemX + 16, origemY + 8, t, t, x + w - d, y + d, d, h - 2 * d);
            ctx.drawImage(img, origemX + 8, origemY + 8, t, t, x + d, y + d, w - 2 * d, h - 2 * d);
        }

        desenharJanelaFallback(ctx, x, y, largura, altura) {
            ctx.fillStyle = COR_JANELA_FUNDO;
            ctx.fillRect(x, y, largura, altura);
            ctx.strokeStyle = COR_BORDA_VERDE;
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 1, y + 1, largura - 2, altura - 2);
        }

        abrir(relatorio, aoFechar) {
            if (this.rodando) return false;
            this.relatorio = relatorio || { motivo: 'desconhecido', itens: [], deltas: null, rank: null };
            this.aoFechar = typeof aoFechar === 'function' ? aoFechar : null;
            this.pagina = 0;
            this.rodando = true;
            instanciaAtiva = this;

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

        irParaPagina(indice) {
            const proxima = inteiro(indice);
            if (proxima !== 0 && proxima !== 1) return false;
            this.pagina = proxima;
            this.desenhar();
            return true;
        }

        paginaAtual() {
            return this.pagina;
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

        _tratarPonteiro(evento) {
            if (!this.rodando || !evento) return;
            const ponto = this._pontoCanvas(evento);
            if (!ponto) return;
            if (dentro(ponto, ABA_FAMA) || dentro(ponto, ABA_EQUIPE)) {
                if (typeof evento.preventDefault === 'function') evento.preventDefault();
                this.irParaPagina(dentro(ponto, ABA_EQUIPE) ? 1 : 0);
                return;
            }
            if (!dentro(ponto, BOTAO_CONTINUAR)) return;
            if (typeof evento.preventDefault === 'function') evento.preventDefault();
            this.fechar();
        }

        _tratarTeclado(evento) {
            if (!this.rodando || !evento) return;
            const tecla = String(evento.key || '');
            if (tecla === 'ArrowRight' || tecla === 'ArrowLeft') {
                if (typeof evento.preventDefault === 'function') evento.preventDefault();
                const delta = tecla === 'ArrowRight' ? 1 : -1;
                this.irParaPagina(Math.max(0, Math.min(1, this.pagina + delta)));
                return;
            }
            if (tecla !== 'Enter' && tecla !== 'Escape') return;
            if (typeof evento.preventDefault === 'function') evento.preventDefault();
            this.fechar();
        }

        fechar() {
            if (!this.rodando) return;
            this.rodando = false;
            if (instanciaAtiva === this) instanciaAtiva = null;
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

        _desenharFama(ctx, dados, largura) {
            if (dados.semSnapshot || !dados.deltas || !dados.rank) {
                texto(ctx, 'DADOS DE ENTRADA INDISPONIVEIS', 32, 130, 14, COR_TEXTO);
                return;
            }
            const deltas = dados.deltas;
            const rank = dados.rank;
            texto(ctx, 'FAMA ANTERIOR: ' + inteiro(rank.fameAntes), 32, 130, 15, COR_TEXTO);
            texto(ctx, 'FAMA GANHA: ' + sinal(rank.fameDepois - rank.fameAntes), 32, 154, 15, COR_DESTAQUE);
            texto(ctx, 'OURO: ' + sinal(deltas.ouro), 32, 182, 14, COR_TEXTO);
            texto(ctx, 'RANK: ' + String(rank.rankAntes || '-') + ' -> ' +
                String(rank.rankDepois || '-'), 32, 210, 14, COR_DESTAQUE);

            const def = (window.RANKS_PMDO || {})[rank.rankDepois] || {};
            const proximo = def.next ? (window.RANKS_PMDO || {})[def.next] : null;
            const alvo = inteiro(def.fameToNext);
            const fama = inteiro(rank.fameDepois);
            const maximo = !proximo || alvo <= 0;
            const larguraBarra = Math.max(1, largura - 64);
            const faltam = maximo ? 0 : Math.max(0, alvo - fama);
            const preenchido = maximo ? larguraBarra :
                Math.max(0, Math.min(larguraBarra, Math.round(larguraBarra * fama / alvo)));

            texto(ctx, maximo ? 'MAXIMO' :
                'FALTAM ' + faltam + ' PARA ' + String(proximo.nomePt || proximo.nome || def.next),
                32, 244, 14, COR_DESTAQUE);
            retangulo(ctx, 32, 258, larguraBarra, 18, '#16263d');
            retangulo(ctx, 32, 258, preenchido, 18, '#6ba368');
            ctx.strokeStyle = COR_MOLDURA;
            ctx.lineWidth = 1;
            ctx.strokeRect(32, 258, larguraBarra, 18);

            const promocoes = Array.isArray(rank.promocoes) ? rank.promocoes : [];
            if (promocoes.length > 0) {
                texto(ctx, 'PROMOCOES: ' + promocoes.join(', '), 32, 296, 12, COR_TEXTO);
            }

        }

        _desenharEquipe(ctx, dados, largura) {
            if (dados.semSnapshot || !Array.isArray(dados.equipe) || dados.equipe.length === 0) {
                texto(ctx, 'DADOS DE ENTRADA INDISPONIVEIS', 32, 130, 14, COR_TEXTO);
            } else {
                dados.equipe.slice(0, 4).forEach((membro, indice) => {
                    const coluna = indice % 2;
                    const linha = Math.floor(indice / 2);
                    const x = 32 + coluna * 292;
                    const y = 118 + linha * 112;
                    const larguraCartao = Math.min(280, largura - x - 32);
                    retangulo(ctx, x, y, larguraCartao, 104, '#16263d');
                    ctx.strokeStyle = COR_MOLDURA;
                    ctx.lineWidth = 1;
                    ctx.strokeRect(x, y, larguraCartao, 104);
                    desenharRetrato(ctx, membro, x + 8, y + 8);
                    textoHud(ctx, String((membro && membro.nome) || 'PKMN').slice(0, 14),
                        x + 64, y + 24, 8, COR_DESTAQUE);
                    const nivelAntes = inteiro(membro && membro.nivelAntes);
                    const nivelDepois = inteiro(membro && membro.nivelDepois);
                    const progresso = nivelDepois > nivelAntes ? ' -> ' + nivelDepois : '';
                    texto(ctx, 'NIVEL: ' + nivelAntes + progresso,
                        x + 64, y + 46, 12, COR_TEXTO);
                    texto(ctx, 'EXP: ' + sinalExp(membro && membro.deltaExp),
                        x + 64, y + 66, 12, COR_DESTAQUE);
                });
            }

            const itens = Array.isArray(dados.itens) ? dados.itens : [];
            texto(ctx, 'ITENS OBTIDOS', 32, 350, 14, COR_MOLDURA);
            if (itens.length === 0) {
                texto(ctx, 'NENHUM ITEM', 40, 372, 12, COR_TEXTO);
            } else {
                itens.slice(0, 6).forEach((item, indice) => {
                    const x = 40 + (indice % 3) * 190;
                    const y = 368 + Math.floor(indice / 3) * 20;
                    const icone = this._obterImgItem(item && item.id);
                    if (icone && icone.complete && icone.naturalWidth > 0) {
                        ctx.drawImage(icone, x, y - 12, 16, 16);
                    } else {
                        retangulo(ctx, x, y - 12, 16, 16, '#16263d');
                    }
                    const nome = String((item && (item.nome || item.id)) || 'ITEM').slice(0, 12);
                    texto(ctx, nome + ' x' + inteiro(item && item.qtd), x + 20, y, 12, COR_TEXTO);
                });
            }
        }

        desenhar() {
            const ctx = this.ctx;
            if (!ctx || !this.relatorio) return;
            const dados = this.relatorio;
            const largura = this.canvas && this.canvas.width ? this.canvas.width : 640;
            const altura = this.canvas && this.canvas.height ? this.canvas.height : 480;
            const motivo = String(dados.motivo || '');
            const titulo = TITULOS[motivo] || 'RESULTADO DA DUNGEON';

            const janela = { x: 16, y: 16, w: largura - 32, h: altura - 32 };
            const prontas = this._imagensProntas();
            ctx.save();
            if (prontas) {
                const alpha = ctx.globalAlpha;
                ctx.globalAlpha = 0.78;
                this.desenhar9Patch(ctx, this._imgJanela.bg,
                    janela.x, janela.y, janela.w, janela.h, 0, 0);
                ctx.globalAlpha = alpha;
            } else {
                this.desenharJanelaFallback(ctx, janela.x, janela.y, janela.w, janela.h);
            }
            texto(ctx, titulo, 32, 48, 22, '#FFCEFF');
            if (typeof window !== 'undefined' && window.JanelaPMDO) {
                window.JanelaPMDO.desenharDivisor(ctx, 32, 60, largura - 64);
            }

            const famaAtiva = this.pagina === 0;
            const base = typeof window !== 'undefined' ? window.JanelaPMDO : null;
            if (base) {
                base.desenharBotao(ctx, ABA_FAMA.x, ABA_FAMA.y, ABA_FAMA.w, ABA_FAMA.h, 'FAMA', { selecionado: famaAtiva, tamanhoFonte: 8 });
                base.desenharBotao(ctx, ABA_EQUIPE.x, ABA_EQUIPE.y, ABA_EQUIPE.w, ABA_EQUIPE.h, 'EQUIPE', { selecionado: !famaAtiva, tamanhoFonte: 8 });
            } else {
                retangulo(ctx, ABA_FAMA.x, ABA_FAMA.y, ABA_FAMA.w, ABA_FAMA.h,
                    famaAtiva ? '#244363' : '#16263d');
                ctx.strokeStyle = famaAtiva ? COR_DESTAQUE : COR_MOLDURA;
                ctx.lineWidth = 1;
                ctx.strokeRect(ABA_FAMA.x, ABA_FAMA.y, ABA_FAMA.w, ABA_FAMA.h);
                texto(ctx, 'FAMA', ABA_FAMA.x + 38, ABA_FAMA.y + 18, 14,
                    famaAtiva ? COR_DESTAQUE : COR_TEXTO);

                retangulo(ctx, ABA_EQUIPE.x, ABA_EQUIPE.y, ABA_EQUIPE.w, ABA_EQUIPE.h,
                    famaAtiva ? '#16263d' : '#244363');
                ctx.strokeStyle = famaAtiva ? COR_MOLDURA : COR_DESTAQUE;
                ctx.strokeRect(ABA_EQUIPE.x, ABA_EQUIPE.y, ABA_EQUIPE.w, ABA_EQUIPE.h);
                texto(ctx, 'EQUIPE', ABA_EQUIPE.x + 26, ABA_EQUIPE.y + 18, 14,
                    famaAtiva ? COR_TEXTO : COR_DESTAQUE);
            }

            if (famaAtiva) this._desenharFama(ctx, dados, largura);
            else this._desenharEquipe(ctx, dados, largura);

            if (base) {
                base.desenharBotao(ctx, BOTAO_CONTINUAR.x, BOTAO_CONTINUAR.y,
                    BOTAO_CONTINUAR.w, BOTAO_CONTINUAR.h, 'CONTINUAR', { selecionado: true, tamanhoFonte: 8 });
            } else {
                retangulo(ctx, BOTAO_CONTINUAR.x, BOTAO_CONTINUAR.y,
                    BOTAO_CONTINUAR.w, BOTAO_CONTINUAR.h, '#244363');
                ctx.strokeStyle = COR_DESTAQUE;
                ctx.strokeRect(BOTAO_CONTINUAR.x, BOTAO_CONTINUAR.y,
                    BOTAO_CONTINUAR.w, BOTAO_CONTINUAR.h);
                texto(ctx, 'CONTINUAR', BOTAO_CONTINUAR.x + 12, BOTAO_CONTINUAR.y + 21, 14, COR_TEXTO);
            }
            // MenuBase.Draw desenha a borda por cima de todo o conteudo.
            if (prontas) {
                const refBorda = (typeof window !== 'undefined' && window.menuBolsa) ? window.menuBolsa : null;
                const ox = (Math.max(0, Math.min(4, Math.trunc(Number(refBorda && refBorda.bordaEstilo) || 0)))) * 24;
                const oy = (Math.max(0, Math.min(2, Math.trunc(Number(refBorda && refBorda.bordaFlash) || 0)))) * 24;
                this.desenhar9Patch(ctx, this._imgJanela.borda,
                    janela.x, janela.y, janela.w, janela.h, ox, oy);
            }
            ctx.restore();
        }
    }

    window.TelaResultadoDungeon = TelaResultadoDungeon;
})();
