// Renderização das sprites no formato do SpriteCollab.
// O tamanho do quadro compensa o tile; o marcador verde guia a âncora do corpo.
class Renderer {
    constructor(canvasElemento) {
        this.canvas = canvasElemento;
        this.ctx = canvasElemento.getContext("2d");
        this.ctx.imageSmoothingEnabled = false;
        this.cacheQuadros = new WeakMap();
        this.cacheAncoraCabeca = new WeakMap();
    }

    _recortarImagem(imagem, x, y, largura, altura) {
        if (!imagem || !imagem.complete || imagem.naturalWidth === 0) return null;
        const quadro = document.createElement("canvas");
        quadro.width = largura;
        quadro.height = altura;
        const contexto = quadro.getContext("2d", { willReadFrequently: true });
        contexto.imageSmoothingEnabled = false;
        try {
            contexto.drawImage(imagem, x, y, largura, altura, 0, 0, largura, altura);
            return { canvas: quadro, pixels: contexto.getImageData(0, 0, largura, altura).data };
        } catch (erro) {
            return null;
        }
    }

    _acharMarcador(pixels, largura, altura, tipo) {
        const testes = {
            centroCorpo: [
                (r, g, b) => g > 0 && r === 0 && b === 0,
                (r, g, b) => g > 0
            ],
            maoEsquerda: [
                (r, g, b) => r > 0 && g === 0 && b === 0,
                (r, g, b) => r > 0
            ],
            maoDireita: [
                (r, g, b) => b > 0 && r === 0 && g === 0,
                (r, g, b) => b > 0
            ],
            cabeca: [(r, g, b) => r === 0 && g === 0 && b === 0],
            ancoraSombra: [(r, g, b) => r === 255 && g === 255 && b === 255]
        }[tipo] || [];

        for (const testar of testes) {
            for (let y = 0; y < altura; y++) {
                for (let x = 0; x < largura; x++) {
                    const i = (y * largura + x) * 4;
                    if (pixels[i + 3] > 0 && testar(pixels[i], pixels[i + 1], pixels[i + 2])) {
                        return { x, y };
                    }
                }
            }
        }
        return null;
    }

    _criarMascaraSombra(pixels, largura, altura, tamanhoSombra, ehSombraDourada = false) {
        // Shadow.png do SpriteCollab codifica a silhueta de pixels em canais cumulativos:
        // Verde = Pequena (0)
        // Verde + Vermelho = Normal / Média (1)
        // Verde + Vermelho + Azul = Grande (>= 2)
        // O ponto branco (255, 255, 255) marca a âncora e fica dentro da silhueta da sombra.
        const tam = Number(tamanhoSombra) || 0;
        const mascara = document.createElement("canvas");
        mascara.width = largura;
        mascara.height = altura;
        const contexto = mascara.getContext("2d");
        const imagem = contexto.createImageData(largura, altura);
        const data = imagem.data;
        let temSombra = false;

        // 1. Mapeamento dos pixels pertencentes à sombra segundo o ShadowSize do AnimData
        const pertence = new Uint8Array(largura * altura);

        for (let y = 0; y < altura; y++) {
            for (let x = 0; x < largura; x++) {
                const idx = (y * largura + x);
                const i = idx * 4;
                const a = pixels[i + 3];
                if (!a) continue;

                const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
                const ehAncora = (r === 255 && g === 255 && b === 255);
                let incluir = ehAncora;

                if (!incluir) {
                    if (tam === 0) {
                        incluir = (g > 0); // Verde = Pequena (0)
                    } else if (tam === 1) {
                        incluir = (g > 0 || r > 0); // Verde + Vermelho = Média (1)
                    } else {
                        incluir = (g > 0 || r > 0 || b > 0); // Verde + Vermelho + Azul = Grande (>= 2)
                    }
                }

                if (incluir) {
                    pertence[idx] = 1;
                    temSombra = true;
                }
            }
        }

        if (!temSombra) return null;

        // 2. Renderização em Pixel Art dos pixels nativos da folha Shadow.png
        if (ehSombraDourada) {
            // BASE DOURADA DE EQUIPE DO PMDO (TEAM RING / BASE EM PIXEL ART NATIVO):
            // - Borda externa da silhueta: Amarelo ouro brilhante (#ffd800)
            // - Miolo/interior da silhueta: Âmbar/dourado escuro (#986f00)
            for (let y = 0; y < altura; y++) {
                for (let x = 0; x < largura; x++) {
                    const idx = (y * largura + x);
                    if (!pertence[idx]) continue;

                    // Checa se o pixel faz divisa com o exterior (borda da sombra)
                    const ehBorda = (
                        x === 0 || !pertence[idx - 1] ||
                        x === largura - 1 || !pertence[idx + 1] ||
                        y === 0 || !pertence[idx - largura] ||
                        y === altura - 1 || !pertence[idx + largura]
                    );

                    const i = idx * 4;
                    if (ehBorda) {
                        data[i]     = 255; // R
                        data[i + 1] = 216; // G
                        data[i + 2] = 0;   // B (#ffd800)
                        data[i + 3] = 255; // Opacidade 100%
                    } else {
                        data[i]     = 152; // R
                        data[i + 1] = 111; // G
                        data[i + 2] = 0;   // B (#986f00)
                        data[i + 3] = 215; // Opacidade ~85%
                    }
                }
            }
        } else {
            // SOMBRA NEGRA CLÁSSICA TRANSLÚCIDA EM PIXEL ART NATIVO:
            for (let idx = 0; idx < pertence.length; idx++) {
                if (pertence[idx]) {
                    const i = idx * 4;
                    data[i]     = 0;
                    data[i + 1] = 0;
                    data[i + 2] = 0;
                    data[i + 3] = 115; // Opacidade ~45%
                }
            }
        }

        contexto.putImageData(imagem, 0, 0);
        return mascara;
    }

    _obterDadosQuadro(entidade, largura, altura, coluna, linha) {
        let cache = this.cacheQuadros.get(entidade);
        if (!cache) {
            cache = new Map();
            this.cacheQuadros.set(entidade, cache);
        }

        let tamanhoSombra = 1;
        if (entidade.config && entidade.config.ShadowSize !== undefined) {
            tamanhoSombra = Number(entidade.config.ShadowSize);
        } else if (typeof entidade.configFunc === "function") {
            try {
                const cfg = entidade.configFunc();
                if (cfg && cfg.ShadowSize !== undefined) tamanhoSombra = Number(cfg.ShadowSize);
            } catch (_) { }
        }
        if (!Number.isFinite(tamanhoSombra) || tamanhoSombra < 0) tamanhoSombra = 1;

        const ehSombraDourada = Boolean(
            entidade === window.player
            || entidade.ehLider
            || entidade.ehAliado
            || entidade.ehEquipe
            || entidade.alvoMissao
            || entidade.ehAlvoMissao
            || entidade._shopkeeper
            || entidade._shopGuard
            || entidade.ehNpc
            || (Array.isArray(window.listaAliados) && window.listaAliados.includes(entidade))
            || (entidade.ehInimigo === false)
        );
        const chave = `${entidade.acaoAtual}:${largura}:${altura}:${coluna}:${linha}:${tamanhoSombra}:${ehSombraDourada ? 1 : 0}`;
        if (cache.has(chave)) return cache.get(chave);

        const offsetsSheet = entidade.offsetSheets?.[entidade.acaoAtual];
        const shadowSheet = entidade.shadowSheets?.[entidade.acaoAtual];
        const sx = coluna * largura;
        const sy = linha * altura;
        const offsets = this._recortarImagem(offsetsSheet, sx, sy, largura, altura);
        const sombras = this._recortarImagem(shadowSheet, sx, sy, largura, altura);

        // Enquanto PNGs auxiliares carregam, não guarde um resultado vazio:
        // a próxima renderização poderá aproveitá-los assim que estiverem prontos.
        if ((offsetsSheet && !offsetsSheet.complete) || (shadowSheet && !shadowSheet.complete)) return null;

        const marcadores = offsets ? {
            centroCorpo: this._acharMarcador(offsets.pixels, largura, altura, "centroCorpo"),
            maoEsquerda: this._acharMarcador(offsets.pixels, largura, altura, "maoEsquerda"),
            maoDireita: this._acharMarcador(offsets.pixels, largura, altura, "maoDireita"),
            cabeca: this._acharMarcador(offsets.pixels, largura, altura, "cabeca")
        } : {};
        const ancoraSombra = sombras
            ? this._acharMarcador(sombras.pixels, largura, altura, "ancoraSombra")
            : null;
        const sombra = sombras
            ? this._criarMascaraSombra(sombras.pixels, largura, altura, tamanhoSombra, ehSombraDourada)
            : null;
        const dados = { marcadores, ancoraSombra, sombra };
        cache.set(chave, dados);
        return dados;
    }

    _obterGeometria(entidade, imagemOverride = null, larguraOverride = null, alturaOverride = null, acaoOverride = null) {
        const largura = Math.max(1, larguraOverride || entidade.fw || 24);
        const altura = Math.max(1, alturaOverride || entidade.fh || 32);
        const imagem = imagemOverride || entidade.sheetAtual;
        if (!imagem || !imagem.complete || imagem.naturalWidth === 0) return null;

        const colunasDisponiveis = Math.max(1, Math.floor(imagem.naturalWidth / largura));
        const linhasDisponiveis = Math.max(1, Math.floor(imagem.naturalHeight / altura));
        const coluna = Math.min(Math.max(0, entidade.coluna || 0), colunasDisponiveis - 1);
        const linha = Math.min(Math.max(0, entidade.linha || 0), linhasDisponiveis - 1);
        const srcX = coluna * largura;
        const srcY = linha * altura;
        const acaoOriginal = entidade.acaoAtual;
        if (acaoOverride) entidade.acaoAtual = acaoOverride;
        const quadro = this._obterDadosQuadro(entidade, largura, altura, coluna, linha);
        if (acaoOverride) entidade.acaoAtual = acaoOriginal;

        // AnimData define o tamanho de cada frame, mas a origem da entidade
        // continua sendo o canto superior esquerdo do tile 24x24. SpriteCollab
        // alinha o desenho ao centro do frame; portanto, centralizamos o frame
        // completo no SQM nos dois eixos. Não alinhar pela borda inferior:
        // isso desloca animações altas (por exemplo Attack 64x64) para cima.
        const offsetX = (largura - 24) / 2;
        const offsetY = (altura - 24) / 2;
        // Alinhamento simétrico e inteiro para eliminar distorções de escala (Nearest-Neighbor Pixel-Perfect)
        const destBaseX = Math.round(entidade.pixelX - offsetX);
        const destBaseY = Math.round(entidade.pixelY - offsetY);
        // Voo de processo (Sky Drop): a sprite sobe, a sombra fica no chão
        const alturaVoo = entidade.alturaVoo ? Math.round(entidade.alturaVoo) : 0;
        // Tremor de morte (CharAnimDefeated): deslocamento de 1px no sprite, nao na sombra
        const shakeX = entidade._deathShakeX || 0;
        const shakeY = entidade._deathShakeY || 0;
        // Os Offsets identificam partes do corpo para efeitos; não deslocam o
        // desenho. A sprite usa apenas a centralização do frame no tile.
        const destX = destBaseX + shakeX;
        const destY = destBaseY - alturaVoo + shakeY;
        // O ponto branco (255, 255, 255) de Shadow.png é a âncora canônica da sombra do SpriteCollab.
        // Ele rastreia o ponto de contato dos pés com o solo a cada frame (inclusive no bote de ataque).
        const ancoraSombra = quadro?.ancoraSombra;
        const centroSombraX = ancoraSombra
            ? Math.round(destBaseX + ancoraSombra.x)
            : Math.round(entidade.pixelX + 12);
        const centroSombraY = ancoraSombra
            ? Math.round(destBaseY + ancoraSombra.y)
            : Math.round(entidade.pixelY + 16);
        return { largura, altura, coluna, linha, srcX, srcY, destX, destY, centroSombraX, centroSombraY, quadro };
    }

    _obterAncoraCabeca(entidade) {
        // Âncora de cabeça estimada pela SILHUETA do frame (sem marcadores nem .chara):
        //  - topoCabeca: primeira linha cuja contagem de pixels opacos >= 60% da largura máxima
        //    (o "joelho" onde a massa começa — ignora pontas/folhas estreitas do topo)
        //  - headX: centro horizontal médio dos pixels opacos da banda superior (~35% da silhueta, mín. 4px)
        // Funciona para qualquer espécie que renderize hoje, sem *-Offsets.png.
        const largura = Math.max(1, entidade.fw || 24);
        const altura = Math.max(1, entidade.fh || 32);
        const imagem = entidade.sheetAtual;
        if (!imagem || !imagem.complete || imagem.naturalWidth === 0) return null;

        const colunasDisponiveis = Math.max(1, Math.floor(imagem.naturalWidth / largura));
        const linhasDisponiveis = Math.max(1, Math.floor(imagem.naturalHeight / altura));
        const coluna = Math.min(Math.max(0, entidade.coluna || 0), colunasDisponiveis - 1);
        const linha = Math.min(Math.max(0, entidade.linha || 0), linhasDisponiveis - 1);

        let cache = this.cacheAncoraCabeca.get(entidade);
        if (!cache) { cache = new Map(); this.cacheAncoraCabeca.set(entidade, cache); }
        const chave = `${entidade.acaoAtual}:${largura}:${altura}:${coluna}:${linha}`;
        if (cache.has(chave)) return cache.get(chave);

        let ancora = null;
        const frame = this._recortarImagem(imagem, coluna * largura, linha * altura, largura, altura);
        if (frame) {
            const px = frame.pixels;
            const porLinha = new Array(altura).fill(0);
            let topoY = -1, baixoY = -1, larguraMax = 0;
            for (let y = 0; y < altura; y++) {
                let c = 0;
                for (let x = 0; x < largura; x++) {
                    if (px[(y * largura + x) * 4 + 3] > 0) c++;
                }
                porLinha[y] = c;
                if (c > 0) {
                    if (topoY === -1) topoY = y;
                    baixoY = y;
                    if (c > larguraMax) larguraMax = c;
                }
            }
            if (topoY !== -1) {
                const limiarMassa = Math.max(3, Math.round(larguraMax * 0.6));
                let topoCabeca = -1;
                for (let y = topoY; y <= baixoY; y++) {
                    if (porLinha[y] >= limiarMassa) { topoCabeca = y; break; }
                }
                if (topoCabeca === -1) topoCabeca = topoY; // nada atinge 60% (silhueta finíssima): usa o topo
                const alturaSil = baixoY - topoCabeca + 1;
                const banda = Math.max(4, Math.round(alturaSil * 0.35));
                let somaX = 0, qtd = 0;
                const fimBanda = Math.min(topoCabeca + banda, altura);
                for (let y = topoCabeca; y < fimBanda; y++) {
                    for (let x = 0; x < largura; x++) {
                        if (px[(y * largura + x) * 4 + 3] > 0) { somaX += x; qtd++; }
                    }
                }
                ancora = { x: qtd ? somaX / qtd : largura / 2, y: topoCabeca };
            }
        }
        cache.set(chave, ancora);
        return ancora;
    }

    // Âncora de cabeça em coordenadas de tela (canto sup-esq da sprite + posição do frame).
    // Formato híbrido (V3):
    //   - X: marcador OFICIAL de cabeça do *-Offsets.png (preto; acompanha a direção do
    //     frame — a cabeça vira para o lado). Fallback: centro do corpo (verde),
    //     depois o centro da silhueta (V2).
    //   - Y: topo da massa da silhueta (V2, validada com o jogador). O ponto oficial
    //     varia demais entre frames (medido no Idle do Bulbasaur: y=4 a 23 nas 24 células)
    //     e, em sprites "blob", fica sobre o corpo — o ícone cobria o personagem inteiro.
    //     Sem silhueta (sheet vazio), usa o Y oficial.
    // Retorna null enquanto o sprite não carrega; nesse caso o chamador faz fallback.
    getHeadAnchor(entidade) {
        const geometria = this._obterGeometria(entidade);
        if (!geometria) return null;
        const marcadores = geometria.quadro?.marcadores || {};
        const silhueta = this._obterAncoraCabeca(entidade);
        const oficial = marcadores.cabeca || marcadores.centroCorpo || null;
        const xFrame = oficial ? oficial.x : (silhueta ? silhueta.x : null);
        const yFrame = silhueta ? silhueta.y : (oficial ? oficial.y : null);
        if (xFrame == null || yFrame == null) return null;
        return {
            x: Math.round(geometria.destX + xFrame),
            y: Math.round(geometria.destY + yFrame)
        };
    }

    // Canônico charge (ChargeOrReleaseEvent): o Pokémon fica OCULTO durante a carga
    // (flying/diving/digging/shadow_force/phantom_force/...). Não desenham corpo nem sombra.
    _ocultoPorCharge(entidade) {
        const st = entidade && entidade.statusAtual;
        if (!st) return false;
        const def = (typeof window !== "undefined" && window.STATUS_PMDO) ? window.STATUS_PMDO[st] : null;
        return !!(def && def.oculto);
    }

    desenharSombra(entidade) {
        if (!entidade || entidade.opacidadeVisual <= 0) return;
        if (this._ocultoPorCharge(entidade)) return;

        const geometria = this._obterGeometria(entidade);
        const opacidade = entidade.opacidadeVisual ?? 1;

        // =========================================================================
        // 1. PRIORIDADE MÁXIMA: SOMBRA EM PIXEL ART NATIVA DO SPRITECOLLAB (*-Shadow.png)
        // Desenhada exatamente nas coordenadas do frame da sprite, preservando cada pixel
        // artesanal e o deslocamento físico original dos animadores em cada frame.
        // =========================================================================
        if (geometria?.quadro?.sombra) {
            this.ctx.save();
            this.ctx.globalAlpha = opacidade;
            this.ctx.imageSmoothingEnabled = false;
            this.ctx.drawImage(
                geometria.quadro.sombra,
                geometria.destX,
                geometria.destY
            );
            this.ctx.restore();
            return;
        }

        // =========================================================================
        // 2. FALLBACK PROCEDURAL (apenas se a folha *-Shadow.png ainda estiver carregando)
        // =========================================================================
        const centroX = geometria ? geometria.centroSombraX : Math.round(entidade.pixelX + 12);
        const centroY = geometria ? geometria.centroSombraY : Math.round(entidade.pixelY + 16);

        let tam = 1;
        if (entidade.config && entidade.config.ShadowSize !== undefined) {
            tam = Number(entidade.config.ShadowSize);
        } else if (typeof entidade.configFunc === "function") {
            try {
                const cfg = entidade.configFunc();
                if (cfg && cfg.ShadowSize !== undefined) tam = Number(cfg.ShadowSize);
            } catch (_) { }
        }
        if (!Number.isFinite(tam) || tam < 0) tam = 1;

        // Dimensões proporcionais rigorosamente fiéis ao AnimData
        const raioX = tam === 0 ? 4.5 : (tam >= 2 ? 11.5 : 7.5);
        const raioY = tam === 0 ? 2.2 : (tam >= 2 ? 4.5 : 3.5);

        const ehSombraDourada = Boolean(
            entidade === window.player
            || entidade.ehLider
            || entidade.ehAliado
            || entidade.ehEquipe
            || entidade.alvoMissao
            || entidade.ehAlvoMissao
            || entidade._shopkeeper
            || entidade._shopGuard
            || entidade.ehNpc
            || (Array.isArray(window.listaAliados) && window.listaAliados.includes(entidade))
            || (entidade.ehInimigo === false)
        );

        this.ctx.save();
        if (ehSombraDourada) {
            // Preenchimento interno dourado/âmbar característico dos membros da equipe
            this.ctx.globalAlpha = opacidade * 0.85;
            this.ctx.fillStyle = "#986f00";
            this.ctx.beginPath();
            this.ctx.ellipse(centroX, centroY, raioX, raioY, 0, 0, Math.PI * 2);
            this.ctx.fill();

            // Anel de contorno amarelo ouro brilhante vivo (Team Ring PMDO)
            this.ctx.globalAlpha = opacidade * 1.0;
            this.ctx.strokeStyle = "#ffd800";
            this.ctx.lineWidth = 1.0;
            this.ctx.beginPath();
            this.ctx.ellipse(centroX, centroY, raioX, raioY, 0, 0, Math.PI * 2);
            this.ctx.stroke();

            // Filete externo sutil âmbar para integração com os blocos do mapa
            this.ctx.strokeStyle = "#b38200";
            this.ctx.lineWidth = 0.5;
            this.ctx.beginPath();
            this.ctx.ellipse(centroX, centroY, raioX + 0.5, raioY + 0.5, 0, 0, Math.PI * 2);
            this.ctx.stroke();
        } else {
            // Sombra elíptica negra translúcida clássica para inimigos e neutros no tamanho do AnimData
            this.ctx.globalAlpha = opacidade * 0.45;
            this.ctx.fillStyle = "#000000";
            const rX = tam === 0 ? 4.0 : (tam >= 2 ? 11.0 : 7.0);
            const rY = tam === 0 ? 2.0 : (tam >= 2 ? 4.0 : 3.0);
            this.ctx.beginPath();
            this.ctx.ellipse(centroX, centroY, rX, rY, 0, 0, Math.PI * 2);
            this.ctx.fill();
        }
        this.ctx.restore();
    }

    // AfterImage do rush canônico (AfterImageEmitter): vultos do sprite sem o corpo.
 // Camada abaixo dos personagens, sobre o piso/sombras. AlphaSpeed canônico das
 // Released é 0 — o alpha é constante e o vulto some quando o TTL zera (Canvas
 // dá splice na expiração). Lista compartilhada: window.listaAfterImages.
 desenharAfterImages() {
 const lista = (typeof window !== "undefined") ? window.listaAfterImages : null;
 if (!Array.isArray(lista) || lista.length === 0) return;
 const ctx = this.ctx;
 for (let i = lista.length - 1; i >= 0; i--) {
 const a = lista[i];
 if (!a || !(a.ttl > 0)) { lista.splice(i, 1); continue; }
 const img = a.img;
 if (img && img.complete && img.naturalWidth > 0) {
 const largura = Math.max(1, a.fw || 24);
 const altura = Math.max(1, a.fh || 32);
 const srcX = Math.max(0, a.coluna || 0) * largura;
 const srcY = Math.max(0, a.linha || 0) * altura;
 const offsetX = (largura - 24) / 2;
 const offsetY = (altura - 24) / 2;
 ctx.save();
 ctx.globalAlpha = Math.max(0, Math.min(1, a.alpha));
 ctx.imageSmoothingEnabled = false;
 ctx.drawImage(img, srcX, srcY, largura, altura,
 Math.round(a.x - offsetX), Math.round(a.y - offsetY), largura, altura);
 ctx.restore();
 }
 a.ttl -= 1;
 }
 }

 desenharPersonagem(p) {
        if (!p || p.opacidadeVisual <= 0) return;
        if (this._ocultoPorCharge(p)) return;
        const vis = (typeof window !== 'undefined') ? window.visao : null;
        if (vis && typeof vis.alvoVisivelParaEquipe === 'function') {
            const ehLider = p.ehLider === true || (typeof window !== 'undefined' && p === window.player);
            const ehAliado = p.ehAliado === true
                || p.ehEquipe === true
                || p.ehTeamMember === true
                || p.ehParceiro === true
                || p.team === 'ally'
                || (Array.isArray(window.listaAliados) && window.listaAliados.includes(p));
            if (!ehLider && !ehAliado && !vis.alvoVisivelParaEquipe(p, 'char')) return;
        }
        let imagem = p.sheetAtual;
        let larguraOverride = null;
        let alturaOverride = null;
        let acaoOverride = null;
        if (!imagem || !imagem.complete || imagem.naturalWidth === 0) {
            const sheets = p.animationSheets || {};
            const acaoReserva = ['Idle', 'Walk'].find(a => sheets[a] && sheets[a].complete && sheets[a].naturalWidth > 0);
            if (acaoReserva) {
                imagem = sheets[acaoReserva];
                acaoOverride = acaoReserva;
                const cfg = p._animCfg || p.config || (typeof p.configFunc === 'function' ? p.configFunc() : null);
                const metaRes = cfg && cfg[acaoReserva];
                if (metaRes && Number.isFinite(metaRes.width) && metaRes.width > 0) larguraOverride = metaRes.width;
                if (metaRes && Number.isFinite(metaRes.height) && metaRes.height > 0) alturaOverride = metaRes.height;
            } else {
                this.ctx.fillStyle = "rgba(255, 204, 0, 0.4)";
                this.ctx.fillRect(p.pixelX, p.pixelY, 24, 24);
                return;
            }
        }

        const geometria = this._obterGeometria(p, imagem, larguraOverride, alturaOverride, acaoOverride);
        if (!geometria) return;
        this.ctx.save();
        this.ctx.globalAlpha = p.opacidadeVisual;
        this.ctx.imageSmoothingEnabled = false;
        this.ctx.drawImage(
            imagem,
            geometria.srcX, geometria.srcY, geometria.largura, geometria.altura,
            geometria.destX, geometria.destY, geometria.largura, geometria.altura
        );
        this.ctx.restore();
    }
}
