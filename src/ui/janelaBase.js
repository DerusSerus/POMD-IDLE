// ============================================================================
// PADRAO UNICO DE JANELAS PMDO (MenuBase.cs)
// Centraliza fundo (MenuBG.png), borda 9-patch (MenuBorder.png), divisor
// (Divider.png), cursor (Cursor.png), paleta e tipografia ('Press Start 2P').
// Todas as janelas internas (640x480) reutilizam estes helpers mantendo
// fallback seguro quando carregadas isoladamente em testes headless.
// ============================================================================
(function () {
    'use strict';

    const FONTE = "'Press Start 2P', monospace";

    const COR = {
        backdrop: 'rgba(3, 6, 16, 0.52)',
        fundoFallback: 'rgba(32, 32, 32, 0.78)',
        bordaFallback: '#2fa84f',
        divisorFallback: 'rgba(140, 160, 220, 0.8)',
        titulo: '#FFCEFF',
        subtitulo: '#8484FF',
        subtituloClaro: '#8fd3ff',
        destaque: '#ffe67a',
        dourado: '#ffe6a8',
        texto: '#FFFFFF',
        textoSuave: '#cfcfcf',
        textoVerde: '#e7ffe9',
        cinza: '#9fc8d8',
        inativo: '#666666',
        vazio: '#8a8a8a',
        rodape: '#5f6b93',
        selecao: 'rgba(0, 255, 255, 0.14)',
        cursor: '#00ffff',
        aviso: '#ff9d5c'
    };

    const CAMINHOS = {
        bg: 'assets/ui/pmdo/MenuBG.png',
        borda: 'assets/ui/pmdo/MenuBorder.png',
        divisor: 'assets/ui/pmdo/Divider.png',
        cursor: 'assets/ui/pmdo/Cursor.png'
    };

    const img = {};
    const observadores = new Set();
    let cacheCorBorda = { chave: null, cor: COR.bordaFallback };

    if (typeof Image === 'function') {
        for (const [chave, src] of Object.entries(CAMINHOS)) {
            const imagem = new Image();
            imagem.onload = () => {
                cacheCorBorda.chave = null;
                for (const fn of observadores) {
                    try { fn(); } catch (_) {}
                }
            };
            imagem.src = src;
            img[chave] = imagem;
        }
    }

    function fonte(tamanho, negrito = false) {
        return (negrito ? 'bold ' : '') + (Number(tamanho) || 8) + 'px ' + FONTE;
    }

    function pronta(imagem, larguraMin = 1) {
        return !!(imagem && imagem.complete !== false
            && (typeof imagem.naturalWidth !== 'number' || imagem.naturalWidth >= larguraMin));
    }

    function imagensProntas(exigirDivisor = false) {
        const okBase = pronta(img.bg, 24) && pronta(img.borda, 24);
        if (!exigirDivisor) return okBase;
        return okBase && pronta(img.divisor, 1);
    }

    function registrarCarregamento(callback) {
        if (typeof callback === 'function') observadores.add(callback);
    }

    function obterVarianteBorda() {
        const ref = (typeof window !== 'undefined')
            ? (window.menuBolsa || window.menuHabilidades || window.menuPausa || null)
            : null;
        const estilo = Math.max(0, Math.min(4, Math.trunc(Number(ref && ref.bordaEstilo) || 0)));
        const flash = Math.max(0, Math.min(2, Math.trunc(Number(ref && ref.bordaFlash) || 0)));
        return {
            estilo,
            flash,
            origemX: estilo * 24,
            origemY: flash * 24
        };
    }

    function desenhar9Patch(ctx, imagem, x, y, w, h, origemX = 0, origemY = 0, tile = 8) {
        if (!ctx || !pronta(imagem, 24) || w < 2 * tile || h < 2 * tile) return false;
        const t = 8;
        const d = tile;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(imagem, origemX, origemY, t, t, x, y, d, d);
        ctx.drawImage(imagem, origemX + 16, origemY, t, t, x + w - d, y, d, d);
        ctx.drawImage(imagem, origemX + 16, origemY + 16, t, t, x + w - d, y + h - d, d, d);
        ctx.drawImage(imagem, origemX, origemY + 16, t, t, x, y + h - d, d, d);
        ctx.drawImage(imagem, origemX + 8, origemY, t, t, x + d, y, w - 2 * d, d);
        ctx.drawImage(imagem, origemX + 8, origemY + 16, t, t, x + d, y + h - d, w - 2 * d, d);
        ctx.drawImage(imagem, origemX, origemY + 8, t, t, x, y + d, d, h - 2 * d);
        ctx.drawImage(imagem, origemX + 16, origemY + 8, t, t, x + w - d, y + d, d, h - 2 * d);
        ctx.drawImage(imagem, origemX + 8, origemY + 8, t, t, x + d, y + d, w - 2 * d, h - 2 * d);
        return true;
    }

    function desenharBackdrop(ctx, alpha = 0.52) {
        if (!ctx || !ctx.canvas) return;
        ctx.save();
        ctx.fillStyle = alpha === 0.52 ? COR.backdrop : `rgba(3, 6, 16, ${alpha})`;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
    }

    function desenharFundo(ctx, x, y, w, h, alpha = 0.78) {
        if (!ctx) return;
        ctx.save();
        if (pronta(img.bg, 24)) {
            ctx.globalAlpha = alpha;
            desenhar9Patch(ctx, img.bg, x, y, w, h, 0, 0, 8);
        } else {
            ctx.fillStyle = alpha === 0.78 ? COR.fundoFallback : `rgba(32, 32, 32, ${alpha})`;
            ctx.fillRect(x, y, w, h);
        }
        ctx.restore();
    }

    function desenharBorda(ctx, x, y, w, h, variante = null) {
        if (!ctx) return;
        const v = variante || obterVarianteBorda();
        ctx.save();
        ctx.globalAlpha = 1;
        if (!desenhar9Patch(ctx, img.borda, x, y, w, h, v.origemX, v.origemY, 8)) {
            if (typeof ctx.strokeRect === 'function') {
                ctx.strokeStyle = COR.bordaFallback;
                ctx.lineWidth = 2;
                ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
            }
        }
        ctx.restore();
    }

    function desenharCaixa(ctx, x, y, w, h, opcoes = {}) {
        const alpha = opcoes.alpha != null ? opcoes.alpha : 0.78;
        desenharFundo(ctx, x, y, w, h, alpha);
        if (opcoes.selecionado) desenharSelecao(ctx, x + 6, y + 6, w - 12, h - 12);
        desenharBorda(ctx, x, y, w, h, opcoes.variante || null);
    }

    function desenharDivisor(ctx, x, y, largura) {
        if (!ctx || largura <= 0) return;
        ctx.save();
        if (pronta(img.divisor, 1)) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img.divisor, 0, 0, 1, 2, x, y, largura, 2);
        } else {
            ctx.strokeStyle = COR.divisorFallback;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, y + 1);
            ctx.lineTo(x + largura, y + 1);
            ctx.stroke();
        }
        ctx.restore();
    }

    function desenharSelecao(ctx, x, y, w, h) {
        if (!ctx) return;
        ctx.save();
        ctx.fillStyle = COR.selecao;
        ctx.fillRect(x, y, w, h);
        ctx.restore();
    }

    function desenharCursor(ctx, x, y, tick = 0, tamanho = 16) {
        if (!ctx) return;
        if (Math.floor(tick / 15) % 2 !== 0) return;
        ctx.save();
        if (pronta(img.cursor, 11)) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(img.cursor, 0, 0, 11, 11, x, y, tamanho, tamanho);
        } else {
            const meio = y + tamanho / 2;
            ctx.fillStyle = COR.cursor;
            ctx.beginPath();
            ctx.moveTo(x + 1, meio - 5);
            ctx.lineTo(x + tamanho - 3, meio);
            ctx.lineTo(x + 1, meio + 5);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();
    }

    function desenharBotao(ctx, x, y, w, h, rotulo, opcoes = {}) {
        if (!ctx) return;
        const ativo = opcoes.ativo !== false;
        const selecionado = !!opcoes.selecionado;
        const tamanho = Number(opcoes.tamanhoFonte) || 8;
        ctx.save();
        if (!ativo) ctx.globalAlpha = 0.45;
        desenharFundo(ctx, x, y, w, h, selecionado ? 0.92 : 0.78);
        if (selecionado) desenharSelecao(ctx, x + 4, y + 4, w - 8, h - 8);
        ctx.font = fonte(tamanho, !!opcoes.negrito);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = opcoes.corTexto || (selecionado ? COR.destaque : (ativo ? COR.texto : COR.inativo));
        ctx.fillText(String(rotulo || ''), x + w / 2, y + h / 2 + 1);
        desenharBorda(ctx, x, y, w, h, opcoes.variante || null);
        ctx.restore();
    }

    function truncarTexto(ctx, texto, maxLargura) {
        const s = String(texto || '');
        if (!ctx || typeof ctx.measureText !== 'function') return s;
        if (ctx.measureText(s).width <= maxLargura) return s;
        let fim = s.length;
        while (fim > 1 && ctx.measureText(s.slice(0, fim - 1) + '...').width > maxLargura) fim--;
        return s.slice(0, fim - 1) + '...';
    }

    function quebrarTexto(ctx, texto, maxLargura, maxLinhas = 4) {
        if (!texto) return [];
        const palavras = String(texto).split(/\s+/).filter(Boolean);
        const linhas = [];
        let atual = '';
        for (const p of palavras) {
            const tent = atual ? (atual + ' ' + p) : p;
            if (ctx && typeof ctx.measureText === 'function' && ctx.measureText(tent).width > maxLargura && atual) {
                linhas.push(atual);
                atual = p;
                if (linhas.length >= maxLinhas) break;
            } else {
                atual = tent;
            }
        }
        if (atual && linhas.length < maxLinhas) linhas.push(atual);
        return linhas.slice(0, maxLinhas);
    }

    function corDaBordaAtual() {
        const v = obterVarianteBorda();
        const chave = v.estilo + ':' + v.flash + ':' + (img.borda && img.borda.src ? img.borda.src : '');
        if (cacheCorBorda.chave === chave) return cacheCorBorda.cor;
        let cor = COR.bordaFallback;
        if (pronta(img.borda, 24) && typeof document !== 'undefined' && typeof document.createElement === 'function') {
            try {
                const c = document.createElement('canvas');
                c.width = 24;
                c.height = 24;
                const ctx = c.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img.borda, v.origemX, v.origemY, 24, 24, 0, 0, 24, 24);
                    const dados = ctx.getImageData(0, 0, 24, 24).data;
                    for (let p = 0; p < dados.length; p += 4) {
                        if (dados[p + 3] > 200) {
                            cor = `rgb(${dados[p]},${dados[p + 1]},${dados[p + 2]})`;
                            break;
                        }
                    }
                }
            } catch (_) {
                cor = COR.bordaFallback;
            }
        }
        cacheCorBorda = { chave, cor };
        return cor;
    }

    function aplicarEmDOM(node, opcoes = {}) {
        if (!node || typeof document === 'undefined') return;
        const largura = node.offsetWidth || node.clientWidth || 0;
        const altura = node.offsetHeight || node.clientHeight || 0;
        if (node.style && typeof node.style.setProperty === 'function') {
            node.style.setProperty('--cor-borda', corDaBordaAtual());
        }
        if (largura < 16 || altura < 16) return;
        const classe = opcoes.classeCanvas || 'pmdo-janela-canvas';
        let canvas = node.querySelector ? node.querySelector(':scope > canvas.' + classe) : null;
        if (!canvas && typeof document.createElement === 'function') {
            canvas = document.createElement('canvas');
            canvas.className = classe;
            canvas.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:0;';
            if (typeof node.insertBefore === 'function') {
                node.insertBefore(canvas, node.firstChild || null);
            }
        }
        if (!canvas || typeof canvas.getContext !== 'function') return;
        if (canvas.width !== largura || canvas.height !== altura) {
            canvas.width = largura;
            canvas.height = altura;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, largura, altura);
        if (opcoes.desenharFundo !== false) {
            desenharFundo(ctx, 0, 0, largura, altura, opcoes.alphaFundo != null ? opcoes.alphaFundo : 0.88);
        }
        desenharBorda(ctx, 0, 0, largura, altura);
    }

    if (typeof window !== 'undefined') {
        window.JanelaPMDO = {
            FONTE,
            COR,
            img,
            fonte,
            pronta,
            imagensProntas,
            registrarCarregamento,
            obterVarianteBorda,
            desenhar9Patch,
            desenharBackdrop,
            desenharFundo,
            desenharBorda,
            desenharCaixa,
            desenharDivisor,
            desenharSelecao,
            desenharCursor,
            desenharBotao,
            truncarTexto,
            quebrarTexto,
            corDaBordaAtual,
            aplicarEmDOM
        };
    }
})();
