// --- MENU DE ITENS (BOLSA) — pipeline de menus do PMDO com as SPRITES ORIGINAIS ---
// Reproduz o caminho canônico do RogueEssence/MenuBase.cs:
//   GameManager.Draw -> MenuManager.DrawMenus -> MenuBase.Draw (9-patch MenuBG + MenuBorder)
// As molduras vêm de assets/ui/pmdo/*.png (DumpAsset, Content/UI/),
// as MESMAS folhas que o motor importa via TileSheet.Import(..., 8, 8).
//
//   MenuBG.png    (24x48): 3x6 tiles de 8px — blocos 3x3 empilhados; rows 0-2 = OPACO (Transparent=false)
//   MenuBorder.png(120x72): 15x9 tiles — 5 estilos (addX = 3*BorderStyle) x 3 flashes (addY = 3*BorderFlash);
//                            padrão do motor: BorderStyle=0, BorderFlash=0 (verde)
//   Divider.png   (1x2)   : faixa fina esticada horizontalmente (MenuDivider.Draw -> DivTex)
//   Cursor.png    (22x11) : seta do cursor; OCULTA/EXIBE a cada CURSOR_FLASH_TIME/2 (MenuCursor.Draw)
//
// Estado atual: LISTA de teste (sprite 16x16 + nome + quantidade) em COLUNAS.
// Enche uma coluna de cada vez (10 linhas); NO MÁX. 3 colunas VISÍVEIS — havendo mais,
// a janela não cresce: as setas ←/→ movem o cursor entre colunas e a "página" avança/retrocede,
// revelando as colunas ocultas (setas laterais azuis nas bordas da lista).
// Sob a lista, uma ÁREA DE DESCRIÇÃO (até 3 linhas) exibe a descrição do item selecionado,
// vinda de window.ITENS_PMDO (src/data/itensPmdo.js, gerado do dataset do PMDO) —
// PT quando o dataset tem LocalTexts.pt, senão o inglês canônico (DefaultText).
// Hotkey "I" abre/fecha, setas movem o cursor, ESC fecha. Flag global espelha window.promptEscadaAtivo.

class MenuBolsa {
    constructor() {
        this.aberto = false;
        this.cursor = 0;      // índice do item selecionado (0..itens.length-1)
        // Capacidade canonica por rank (Data/Rank/BagSize), descontando aliados equipados.
        this.capacidade = (window.rankSystem && typeof window.rankSystem.capacidade === "function")
            ? window.rankSystem.capacidade() : 20;
        if (typeof window.capacidadeBolsa !== "number") window.capacidadeBolsa = this.capacidade;
        // Inventário real do jogador (espelhado pela bolsa). Mutável: pickups adicionam itens aqui.
        if (!Array.isArray(window.inventarioJogador)) window.inventarioJogador = [];
        this.cursorTick = 0;  // animação de pisca do cursor (60 fps)
        this.primeiraColuna = 0; // primeira coluna visível (páginas de até 3 colunas)

        // Moldura bem fina: tiles nativos de 8px na tela (×1)
        this.tamanhoTileUI = 8;

        // Escolha da borda (estilo/flash do MenuBorder) — ciclicável pelo DevTool
        this.bordaEstilo = 0; // BorderStyle (0..4) — 3 tiles por estilo no sheet
        this.bordaFlash = 0;  // BorderFlash (0..2) — 3 tiles por flash no sheet
        // Nomes das 15 variantes (linhas = flash, colunas = estilo)
        this.nomesBorda = [
            "Verde clássico", "Aço noturno", "Dourado oliva", "Verde-azulado", "Verde sólido",
            "Azul clássico", "Aço azul", "Azul-rosa", "Azul-esverdeado", "Azul sólido",
            "Rosa clássico", "Rosa aço", "Rosa-azul", "Rosa-dourado", "Rosa sólido"
        ];

        // Sprites originais do PMDO (Content/UI do DumpAsset)
        this.img = {};
        const ui = {
            bg:      "assets/ui/pmdo/MenuBG.png",
            borda:   "assets/ui/pmdo/MenuBorder.png",
            divisor: "assets/ui/pmdo/Divider.png",
            cursor:  "assets/ui/pmdo/Cursor.png"
        };
        for (const [chave, src] of Object.entries(ui)) {
            const imagem = new Image();
            imagem.src = src;
            this.img[chave] = imagem;
        }

        // Ícones de itens 16x16 (Content/Item do DumpAsset) — cache por sprite, carregado sob demanda
        this.imgItens = {};
        // Pré-carrega ícones de itens que já existam no inventário inicial (se houver)
        for (const item of (window.inventarioJogador || [])) {
            this._obterImgItem(item && item.sprite);
        }
        this.modoAcaoItem = false;
        this.acoesItem = [];
        this.cursorAcaoItem = 0;
        this.itemAcaoId = null;
        this.modoDarAliado = false;
        this.alvosDar = [];
        this.cursorDar = 0;
        window.menuBolsaAberto = false;
    }

    // Itens da bolsa: fonte viva do inventário do jogador
    get itens() {
        return Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
    }

    obterItemSelecionado() {
        const item = this.itens[this.cursor];
        return item || null;
    }

    obterSlotAtalhoParaItem(itemId) {
        if (itemId === null || itemId === undefined || itemId === '') return null;
        const id = String(itemId);
        const atalhos = (window.atalhosItens && typeof window.atalhosItens === 'object') ? window.atalhosItens : null;
        if (!atalhos) return null;
        for (let slot = 1; slot <= 4; slot++) {
            if (atalhos[slot] === id) return slot;
        }
        return null;
    }

    _obterImgItem(sprite) {
        if (!sprite) return null;
        if (!this.imgItens[sprite]) {
            const imagem = new Image();
            imagem.src = "assets/itens/" + sprite + ".png";
            this.imgItens[sprite] = imagem;
        }
        return this.imgItens[sprite];
    }

    alternar() {
        this.aberto = !this.aberto;
        if (this.aberto) { this.cursor = 0; this.primeiraColuna = 0; this.fecharAcoesItem(); }
        else { this.fecharAcoesItem(); }
        window.menuBolsaAberto = this.aberto;
    }

    fechar() {
        this.aberto = false;
        this.fecharAcoesItem();
        window.menuBolsaAberto = false;
    }

    moverCursor(dx, dy) {
        const total = this.itens.length;
        if (total === 0) return;
        const linhas = this.linhasVisiveis();

        if (dy !== 0) {
            // Cima/baixo: navega DENTRO da coluna (wrap no início/fim da própria coluna)
            const inicioColuna = Math.floor(this.cursor / linhas) * linhas;
            const fimColuna = Math.min(inicioColuna + linhas, total) - 1;
            let proximo = this.cursor + dy;
            if (proximo > fimColuna) proximo = inicioColuna;
            else if (proximo < inicioColuna) proximo = fimColuna;
            this.cursor = proximo;
            this.ajustarPaginaColuna(linhas);
            return;
        }
        if (dx !== 0) {
            // Esquerda/direita: pula UMA coluna inteira (wrap no conjunto)
            const proximo = this.cursor + dx * linhas;
            this.cursor = ((proximo % total) + total) % total;
            this.ajustarPaginaColuna(linhas);
        }
    }

    // Mantém a coluna do cursor visível: página de até 3 colunas, avança/retrocede conforme o cursor
    ajustarPaginaColuna(linhas) {
        const VISIVEIS = 3;
        const col = Math.floor(this.cursor / linhas);
        if (col < this.primeiraColuna) {
            this.primeiraColuna = col;
        } else if (col >= this.primeiraColuna + VISIVEIS) {
            this.primeiraColuna = col - VISIVEIS + 1;
        }
    }

    linhasVisiveis() {
        // Área da lista: entre o divisor (y+54) e o início da descrição; linha de 24px
        const alturaJanela = this.obterAlturaJanela();
        const area = alturaJanela - 54 - this.obterAlturaDescricao() - 24;
        return Math.max(1, Math.floor(area / 24));
    }

    obterAlturaJanela() {
        // Janela base (330) + área de descrição do item selecionado
        return 330 + this.obterAlturaDescricao();
    }

    obterAlturaDescricao() {
        // Divisor + até 3 linhas de descrição (mesmo tamanho da fonte dos nomes) + respiro
        return 84;
    }

    // Idioma atual para nomes/descrições de itens ("pt" ou "en"), alternável em runtime
    obterIdiomaItens() {
        return window.idiomaItens === "en" ? "en" : "pt";
    }

    alternarIdiomaItens() {
        window.idiomaItens = this.obterIdiomaItens() === "pt" ? "en" : "pt";
        return window.idiomaItens;
    }

    // Nome do item no idioma atual (database), com fallbacks seguros
    obterNomeItem(item) {
        if (!item) return "";
        const db = window.ITENS_PMDO && window.ITENS_PMDO[item.id];
        const idioma = this.obterIdiomaItens();
        if (db) {
            const nomePt = (db.nomePt || "").trim();
            const nomeEn = (db.nomeEn || "").trim();
            if (idioma === "pt") return nomePt || nomeEn || item.nome || item.id || "";
            return nomeEn || nomePt || item.nome || item.id || "";
        }
        return item.nome || item.id || "";
    }

    // Descrição do item selecionado no idioma atual, com fallback para o outro idioma
    obterDescricaoSelecionada() {
        const item = this.itens[this.cursor];
        if (!item) return "";
        const db = window.ITENS_PMDO && window.ITENS_PMDO[item.id];
        if (!db) return "";
        const idioma = this.obterIdiomaItens();
        const pt = (db.descPt || "").trim();
        const en = (db.descEn || "").trim();
        if (idioma === "pt") return pt || en || "";
        return en || pt || "";
    }

    // Quebra texto em linhas que caibam em maxLargura (até maxLinhas)
    quebrarTexto(ctx, texto, maxLargura, maxLinhas) {
        if (!texto) return [];
        const palavras = texto.split(/\s+/).filter(Boolean);
        const linhas = [];
        let atual = "";
        for (const palavra of palavras) {
            const tentativa = atual ? (atual + " " + palavra) : palavra;
            if (ctx.measureText(tentativa).width <= maxLargura) {
                atual = tentativa;
            } else {
                if (atual) linhas.push(atual);
                // palavra maior que a linha: trunca
                if (ctx.measureText(palavra).width > maxLargura) {
                    atual = this.truncarTexto(ctx, palavra, maxLargura);
                } else {
                    atual = palavra;
                }
                if (linhas.length >= maxLinhas) break;
            }
            if (linhas.length >= maxLinhas) break;
        }
        if (linhas.length < maxLinhas && atual) linhas.push(atual);
        // se sobrou texto, adiciona reticências na última linha visível
        const consumido = linhas.join(" ").replace(/…$/, "");
        if (texto.length > consumido.length + 1 && linhas.length > 0) {
            linhas[linhas.length - 1] = this.truncarTexto(ctx, linhas[linhas.length - 1].replace(/…$/, ""), maxLargura);
        }
        return linhas.slice(0, maxLinhas);
    }

    // Corta o texto com reticências para caber na largura máxima (fonte pixel)
    truncarTexto(ctx, texto, maxLargura) {
        if (ctx.measureText(texto).width <= maxLargura) return texto;
        let corte = texto.length;
        while (corte > 1 && ctx.measureText(texto.slice(0, corte - 1) + "…").width > maxLargura) {
            corte--;
        }
        return texto.slice(0, corte - 1) + "…";
    }

    imagensProntas() {
        return ["bg", "borda", "divisor", "cursor"].every(k => this.img[k].complete && this.img[k].naturalWidth > 0);
    }

    // Avança para a próxima das 15 variantes de borda (5 estilos × 3 flashes)
    ciclarBorda() {
        const atual = this.bordaFlash * 5 + this.bordaEstilo;
        const proximo = (atual + 1) % 15;
        this.bordaFlash = Math.floor(proximo / 5);
        this.bordaEstilo = proximo % 5;
        const nome = this.nomesBorda[proximo];
        const info = { indice: proximo, estilo: this.bordaEstilo, flash: this.bordaFlash, nome };
        const menus = [window.menuBolsa, window.menuPausa, window.menuGround, window.menuHabilidades, window.skillWheel];
        for (const m of menus) {
            if (!m) continue;
            if ('bordaEstilo' in m) m.bordaEstilo = info.estilo;
            if ('bordaFlash' in m) m.bordaFlash = info.flash;
        }
        // Painel de organizacao e balao de recrutamento acompanham a mesma borda.
        window.organizacaoEquipe?.atualizarBorda?.();
        return info;
    }

    // =========================================================================
    // 9-PATCH CANÔNICO (MenuBase.DrawMenuPiece): 4 cantos 8x8 + 4 arestas
    // esticadas + centro. origemX/origemY em PIXELS no sheet (ex.: bloco 0,0 = 0,0).
    // =========================================================================
    desenhar9Patch(ctx, img, x, y, w, h, origemX, origemY) {
        const t = 8;    // tile px no sheet
        const d = this.tamanhoTileUI; // tile px na tela
        ctx.imageSmoothingEnabled = false;

        // cantos
        ctx.drawImage(img, origemX,      origemY,      t, t, x,         y,         d, d);
        ctx.drawImage(img, origemX + 16, origemY,      t, t, x + w - d, y,         d, d);
        ctx.drawImage(img, origemX + 16, origemY + 16, t, t, x + w - d, y + h - d, d, d);
        ctx.drawImage(img, origemX,      origemY + 16, t, t, x,         y + h - d, d, d);
        // arestas (esticadas)
        ctx.drawImage(img, origemX + 8,  origemY,      t, t, x + d,     y,         w - 2 * d, d);
        ctx.drawImage(img, origemX + 8,  origemY + 16, t, t, x + d,     y + h - d, w - 2 * d, d);
        ctx.drawImage(img, origemX,      origemY + 8,  t, t, x,         y + d,     d,         h - 2 * d);
        ctx.drawImage(img, origemX + 16, origemY + 8,  t, t, x + w - d, y + d,     d,         h - 2 * d);
        // centro
        ctx.drawImage(img, origemX + 8,  origemY + 8,  t, t, x + d,     y + d,     w - 2 * d, h - 2 * d);
    }

    // Moldura de emergência caso as sprites ainda não tenham carregado
    desenharJanelaFallback(ctx, x, y, largura, altura) {
        ctx.fillStyle = "rgba(32, 32, 32, 0.78)";
        ctx.fillRect(x, y, largura, altura);
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#2fa84f";
        ctx.strokeRect(x + 1, y + 1, largura - 2, altura - 2);
    }

    estaEmAcoesItem() {
        return !!(this.aberto && this.modoAcaoItem);
    }

    fecharAcoesItem() {
        this.modoAcaoItem = false;
        this.acoesItem = [];
        this.cursorAcaoItem = 0;
        this.itemAcaoId = null;
        this.fecharDarAliado();
    }

    abrirAcoesItem() {
        const item = this.itens[this.cursor];
        if (!item || !item.id) return false;
        const acoes = (window.itensChaoManager && typeof window.itensChaoManager.obterAcoesItemInventario === 'function')
            ? window.itensChaoManager.obterAcoesItemInventario(item.id)
            : [
                { rotulo: 'Comer', acao: 'comer', desativado: true },
                { rotulo: 'Dar', acao: 'dar', desativado: true },
                { rotulo: 'Lançar', acao: 'lancar', desativado: true },
                { rotulo: 'Largar', acao: 'largar', desativado: true }
              ];
        this.itemAcaoId = item.id;
        this.acoesItem = Array.isArray(acoes) ? acoes : [];
        this.cursorAcaoItem = 0;
        this.modoAcaoItem = true;
        this._ajustarCursorAcaoItem(1);
        return true;
    }

    _opcaoAcaoDesativada(opt) {
        return !!(opt && opt.desativado);
    }

    _ajustarCursorAcaoItem(direcao = 1) {
        const total = this.acoesItem.length;
        if (!total) { this.cursorAcaoItem = 0; return; }
        let idx = Math.max(0, Math.min(this.cursorAcaoItem, total - 1));
        if (!this._opcaoAcaoDesativada(this.acoesItem[idx])) { this.cursorAcaoItem = idx; return; }
        const passo = direcao >= 0 ? 1 : -1;
        for (let i = 0; i < total; i++) {
            idx = (idx + passo + total) % total;
            if (!this._opcaoAcaoDesativada(this.acoesItem[idx])) { this.cursorAcaoItem = idx; return; }
        }
        this.cursorAcaoItem = 0;
    }

    moverCursorAcaoItem(dy) {
        const total = this.acoesItem.length;
        if (!total) return;
        const passo = dy > 0 ? 1 : -1;
        let tentativas = 0;
        do {
            this.cursorAcaoItem = (this.cursorAcaoItem + passo + total) % total;
            tentativas++;
        } while (this._opcaoAcaoDesativada(this.acoesItem[this.cursorAcaoItem]) && tentativas < total);
    }

    confirmarAcaoItem() {
        if (!this.modoAcaoItem) return false;
        const opt = this.acoesItem[this.cursorAcaoItem];
        if (!opt || this._opcaoAcaoDesativada(opt) || !this.itemAcaoId) return false;
        if (opt.acao === 'dar') {
            this.abrirDarAliado();
            return false;
        }
        if (!window.itensChaoManager || typeof window.itensChaoManager.executarAcaoItemInventario !== 'function') return false;
        const ok = !!window.itensChaoManager.executarAcaoItemInventario(this.itemAcaoId, opt.acao);
        if (ok) {
            // Canonico: ExitDungeonEvent marca TurnCancel.Cancel, entao a fuga por Orbe
            // nao consome um turno extra apos voltar ao lobby.
            const itemAcao = this.itemAcaoId;
            this.fechar();
            if (itemAcao !== 'orb_escape' && window.turnos && typeof window.turnos.registrarAcaoJogador === 'function') {
                window.turnos.registrarAcaoJogador(false, { walked: false, action: true });
            }
            return true;
        }
        return false;
    }

    estaEmDarAliado() {
        return !!(this.aberto && this.modoAcaoItem && this.modoDarAliado);
    }

    fecharDarAliado() {
        this.modoDarAliado = false;
        this.alvosDar = [];
        this.cursorDar = 0;
    }

    _nomeItemCurto(id) {
        if (window.itensChaoManager && typeof window.itensChaoManager._nomeItemUso === 'function') {
            return window.itensChaoManager._nomeItemUso(id);
        }
        return String(id || '');
    }

    abrirDarAliado() {
        if (!this.itemAcaoId) return false;
        const vivos = (typeof window._aliadosVivosTatica === 'function')
            ? window._aliadosVivosTatica()
            : (Array.isArray(window.listaAliados) ? window.listaAliados.filter(a => a && !a.estaMorrendo) : []);
        if (!vivos.length) {
            window.hud?.enviarMensagemLog(' Não há aliados para receber o item.');
            return false;
        }
        this.alvosDar = vivos.map((aliado) => {
            const equipado = aliado.equipadoItem ? String(aliado.equipadoItem) : null;
            const sufixo = equipado ? (' [' + this._nomeItemCurto(equipado) + ']') : ' [vazio]';
            return { rotulo: (aliado.nome || 'Aliado') + sufixo, aliado, desativado: false };
        });
        this.cursorDar = 0;
        this.modoDarAliado = true;
        return true;
    }

    moverCursorDar(dy) {
        const total = this.alvosDar.length;
        if (!total) return;
        const passo = dy > 0 ? 1 : -1;
        let tentativas = 0;
        do {
            this.cursorDar = (this.cursorDar + passo + total) % total;
            tentativas++;
        } while (this.alvosDar[this.cursorDar] && this.alvosDar[this.cursorDar].desativado && tentativas < total);
    }

    confirmarDarAliado() {
        if (!this.estaEmDarAliado()) return false;
        const alvo = this.alvosDar[this.cursorDar];
        if (!alvo || alvo.desativado || !alvo.aliado || !this.itemAcaoId) return false;
        if (!window.itensChaoManager || typeof window.itensChaoManager.darItemInventarioParaAliado !== 'function') return false;
        const ok = !!window.itensChaoManager.darItemInventarioParaAliado(this.itemAcaoId, alvo.aliado);
        if (ok) {
            this.fechar();
            if (window.turnos && typeof window.turnos.registrarAcaoJogador === 'function') {
                window.turnos.registrarAcaoJogador(false, { walked: false, action: true });
            }
            return true;
        }
        return false;
    }

    desenhar(ctx) {
        if (!this.aberto) return;
        this.cursorTick++;
        // Mantém o cursor válido caso o inventário mude (pickup/remoção)
        if (this.itens.length === 0) {
            this.cursor = 0;
        } else if (this.cursor >= this.itens.length) {
            this.cursor = this.itens.length - 1;
        } else if (this.cursor < 0) {
            this.cursor = 0;
        }

        const larguraCanvas = ctx.canvas.width;
        const alturaCanvas = ctx.canvas.height;

        ctx.save();

        // Escurece o mundo por trás (análogo ao stencil do MenuBase.Draw)
        ctx.fillStyle = "rgba(3, 6, 16, 0.52)";
        ctx.fillRect(0, 0, larguraCanvas, alturaCanvas);

        // --- Geometria da janela: SEMPRE até 3 colunas visíveis; o resto vem por "página" ---
        const linhasEst = this.linhasVisiveis();
        const colunasTotais = Math.max(1, Math.ceil(this.itens.length / linhasEst));
        // Sempre 3 colunas VISÍVEIS (mesmo se a 3ª estiver vazia) — largura estável
        // para a área de descrição não ficar estreita/cortada com poucos itens.
        const colunasEst = 3;
        const larguraDesejada = 36 + colunasEst * 188 + (colunasEst - 1) * 8; // colunas mais largas para a fonte maior
        const largura = Math.min(Math.max(384, larguraDesejada), larguraCanvas - 32);
        const altura = this.obterAlturaJanela();
        const x = Math.floor((larguraCanvas - largura) / 2);
        const y = Math.floor((alturaCanvas - altura) / 2);
        const pronto = this.imagensProntas();

        // 1. Fundo da janela (MenuBG, bloco 0,0) — TRANSLÚCIDO; depois os ELEMENTOS — por fim a BORDA (opaca)
        if (pronto) {
            ctx.globalAlpha = 0.78; // fundo translúcido — o mundo aparece sutilmente por trás
            this.desenhar9Patch(ctx, this.img.bg, x, y, largura, altura, 0, 0);
            ctx.globalAlpha = 1;
        } else {
            this.desenharJanelaFallback(ctx, x, y, largura, altura);
        }

        // --- Título "BOLSA" + contador (TitledStripMenu: título em (2T, T), divisor sob ele) ---
        const cap = (typeof window.capacidadeBolsa === "number" && window.capacidadeBolsa > 0) ? window.capacidadeBolsa : this.capacidade;
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        ctx.font = "bold 13px 'Press Start 2P', monospace";
        ctx.fillStyle = "#FFCEFF"; // TextPale (MenuBase.cs)
        ctx.fillText("BOLSA", x + 48, y + 26);
        ctx.font = "12px 'Press Start 2P', monospace";
        ctx.textAlign = "right";
        ctx.fillStyle = this.itens.length >= cap ? "#ff8888" : "#8484FF"; // destaca quando cheia
        ctx.fillText(`${this.itens.length}/${cap}`, x + largura - 20, y + 28);

        // Divisor 1x2 esticado na largura (MenuDivider.Draw -> DivTex)
        if (pronto) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this.img.divisor, 0, 0, 1, 2, x + 24, y + 42, largura - 48, 2);
        } else {
            ctx.strokeStyle = "rgba(140, 160, 220, 0.8)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + 24, y + 43);
            ctx.lineTo(x + largura - 24, y + 43);
            ctx.stroke();
        }

        // --- Lista de itens em COLUNAS (sprite 16x16 + nome + quantidade) — MÁX. 3 VISÍVEIS ---
        // Enche uma coluna por vez (10 linhas). Com mais de 3 colunas, a janela não cresce:
        // o excesso aparece ao mover o cursor para a direita/esquerda ("página" horizontal).
        const descAltura = this.obterAlturaDescricao();
        const listY = y + 54;
        const listBottom = y + altura - 24 - descAltura; // reserva espaço para a área de descrição
        const rowH = 24;
        const areaX = x + 18;
        const areaLargura = largura - 36;
        const linhas = linhasEst;
        const colunasVisiveis = colunasEst;
        const primeira = Math.min(this.primeiraColuna, Math.max(0, colunasTotais - colunasVisiveis));
        const gapColuna = 8;
        const colW = (areaLargura - (colunasVisiveis - 1) * gapColuna) / colunasVisiveis;

        if (this.itens.length === 0) {
            // Mensagem de bolsa vazia
            ctx.textAlign = "center";
            ctx.font = "11px 'Press Start 2P', monospace";
            ctx.fillStyle = "#8a8a8a";
            ctx.fillText("A bolsa esta vazia...", x + largura / 2, (listY + listBottom) / 2);
        } else {
            for (let i = 0; i < this.itens.length; i++) {
                const item = this.itens[i];
                const col = Math.floor(i / linhas);
                if (col < primeira || col >= primeira + colunasVisiveis) continue; // fora da página visível
                const row = i % linhas;
                const colX = areaX + (col - primeira) * (colW + gapColuna);
                const ry = listY + row * rowH;
                const selecionado = i === this.cursor;

                // Faixa de seleção ciano translúcido (MenuChoice: Color.Cyan * 0.5f)
                if (selecionado) {
                    ctx.fillStyle = "rgba(0, 255, 255, 0.14)";
                    ctx.fillRect(colX, ry, colW, rowH - 2);
                }

                // Ícone do item 16x16 em ×1 (pixel art nativo)
                const icone = this._obterImgItem(item.sprite);
                const iconeX = colX + 20;
                const iconeY = ry + (rowH - 2 - 16) / 2;
                ctx.imageSmoothingEnabled = false;
                if (icone && icone.complete && icone.naturalWidth > 0) {
                    ctx.drawImage(icone, iconeX, iconeY, 16, 16);
                } else {
                    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
                    ctx.fillRect(iconeX, iconeY, 16, 16);
                }

                // Quantidade ("xN") alinhada à direita da coluna
                ctx.textAlign = "right";
                ctx.font = "12px 'Press Start 2P', monospace";
                ctx.fillStyle = selecionado ? "#FFCEFF" : "#8f8f8f";
                ctx.fillText("x" + item.qtd, colX + colW - 4, ry + (rowH - 2) / 2 + 1);

                // Badge de atalho 1-4 (se houver neste item)
                const slotAtalho = this.obterSlotAtalhoParaItem(item.id);
                let nomeX = colX + 46;
                let nomeMax = colW - 46 - 42;
                if (slotAtalho !== null) {
                    const textoBadge = `[${slotAtalho}]`;
                    ctx.textAlign = "left";
                    ctx.font = "bold 10px 'Press Start 2P', monospace";
                    ctx.fillStyle = "#ffff00";
                    ctx.fillText(textoBadge, colX + 38, ry + (rowH - 2) / 2 + 1);
                    const larguraBadge = ctx.measureText(textoBadge).width;
                    nomeX = Math.max(nomeX, colX + 38 + larguraBadge + 4);
                    nomeMax = colW - (nomeX - colX) - 42;
                }
                if (nomeMax < 8) nomeMax = 8;

                // Nome do item (idioma atual, truncado com reticências se não couber na coluna)
                ctx.textAlign = "left";
                ctx.font = "12px 'Press Start 2P', monospace";
                ctx.fillStyle = selecionado ? "#FFFFFF" : "#cfcfcf";
                ctx.fillText(this.truncarTexto(ctx, this.obterNomeItem(item), nomeMax), nomeX, ry + (rowH - 2) / 2 + 1);

                // Cursor do PMDO (seta piscando) na linha selecionada
                if (selecionado && (Math.floor(this.cursorTick / 15) % 2 === 0)) {
                    if (pronto) {
                        ctx.drawImage(this.img.cursor, 0, 0, 11, 11, colX + 1, ry + (rowH - 2 - 16) / 2, 16, 16);
                    } else {
                        ctx.fillStyle = "#00ffff";
                        ctx.beginPath();
                        ctx.moveTo(colX + 1, ry + (rowH - 2) / 2 - 6);
                        ctx.lineTo(colX + 13, ry + (rowH - 2) / 2);
                        ctx.lineTo(colX + 1, ry + (rowH - 2) / 2 + 6);
                        ctx.closePath();
                        ctx.fill();
                    }
                }
            }

            // Separador vertical sutil entre as 3 colunas visíveis (mesmo se uma estiver vazia)
            ctx.strokeStyle = "rgba(90, 110, 180, 0.35)";
            ctx.lineWidth = 1;
            for (let c = 1; c < colunasVisiveis; c++) {
                const sepX = Math.floor(areaX + c * (colW + gapColuna) - gapColuna / 2) + 0.5;
                ctx.beginPath();
                ctx.moveTo(sepX, listY + 2);
                ctx.lineTo(sepX, listBottom - 2);
                ctx.stroke();
            }

            // Setas laterais de "página" quando há colunas fora da vista
            const meioY = (listY + listBottom) / 2;
            if (primeira > 0) {
                ctx.fillStyle = "#8484FF";
                ctx.beginPath();
                ctx.moveTo(x + 10, meioY);
                ctx.lineTo(x + 3, meioY - 6);
                ctx.lineTo(x + 3, meioY + 6);
                ctx.closePath();
                ctx.fill();
            }
            if (primeira + colunasVisiveis < colunasTotais) {
                ctx.fillStyle = "#8484FF";
                ctx.beginPath();
                ctx.moveTo(x + largura - 10, meioY);
                ctx.lineTo(x + largura - 3, meioY - 6);
                ctx.lineTo(x + largura - 3, meioY + 6);
                ctx.closePath();
                ctx.fill();
            }
        }

        // --- Área de descrição do item selecionado (abaixo das colunas) ---
        const descY = y + altura - 24 - descAltura;
        if (pronto) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this.img.divisor, 0, 0, 1, 2, x + 24, descY, largura - 48, 2);
        } else {
            ctx.strokeStyle = "rgba(140, 160, 220, 0.8)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x + 24, descY + 1);
            ctx.lineTo(x + largura - 24, descY + 1);
            ctx.stroke();
        }

        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = "12px 'Press Start 2P', monospace";
        ctx.fillStyle = "#d7d7d7";
        const descTexto = this.obterDescricaoSelecionada();
        const descLinhas = this.quebrarTexto(ctx, descTexto, largura - 56, 3);
        if (descLinhas.length === 0) {
            ctx.fillStyle = "#6f6f6f";
            ctx.fillText(this.itens.length ? "Sem descrição." : "Selecione um item.", x + 28, descY + 10);
        } else {
            for (let li = 0; li < descLinhas.length; li++) {
                ctx.fillText(descLinhas[li], x + 28, descY + 10 + li * 16);
            }
        }

        // --- Rodapé com as teclas + indicador de coluna/página + idioma ---
        const colunaCursor = colunasTotais > 1 ? Math.floor(this.cursor / linhas) + 1 : 1;
        const idiomaLabel = this.obterIdiomaItens().toUpperCase();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "9px 'Press Start 2P', monospace";
        ctx.fillStyle = "#5f6b93";
        let textoRodape;
        if (this.modoDarAliado) textoRodape = `SETAS: ALIADO  ENTER/F: DAR  ESC: VOLTAR  L: ${idiomaLabel}`;
        else if (this.modoAcaoItem) textoRodape = `SETAS: NAVEGAR  ENTER/F: CONFIRMAR  ESC: VOLTAR  L: ${idiomaLabel}`;
        else textoRodape = `SETAS: CURSOR  ENTER: ACOES  L: ${idiomaLabel}  I/ESC: FECHAR  COL ${colunaCursor}/${colunasTotais}`;
        ctx.fillText(textoRodape, x + largura / 2, y + altura - 12);

        // SUBMENU DE ACOES DO ITEM (ao confirmar item na bolsa)
        if (this.modoAcaoItem && Array.isArray(this.acoesItem) && this.acoesItem.length) {
            const subW = 190;
            const rowH = 30;
            const subH = 24 + this.acoesItem.length * rowH;
            let subX = x + largura - 8;
            let subY = y + 54;
            if (subX + subW > larguraCanvas - 8) subX = Math.max(8, x - subW + 8);
            if (subY + subH > alturaCanvas - 8) subY = Math.max(8, alturaCanvas - subH - 8);
            if (pronto) {
                ctx.globalAlpha = 0.92;
                this.desenhar9Patch(ctx, this.img.bg, subX, subY, subW, subH, 0, 0);
                ctx.globalAlpha = 1;
            } else {
                this.desenharJanelaFallback(ctx, subX, subY, subW, subH);
            }
            const listAY = subY + 12;
            for (let i = 0; i < this.acoesItem.length; i++) {
                const opt = this.acoesItem[i];
                const ry = listAY + i * rowH;
                const selecionado = i === this.cursorAcaoItem;
                const desativado = !!opt.desativado;
                if (selecionado) {
                    ctx.fillStyle = "rgba(0, 255, 255, 0.14)";
                    ctx.fillRect(subX + 8, ry, subW - 16, rowH - 2);
                }
                ctx.textAlign = "left";
                ctx.textBaseline = "middle";
                ctx.font = "11px 'Press Start 2P', monospace";
                if (desativado) ctx.fillStyle = selecionado ? "#8f8f8f" : "#666666";
                else ctx.fillStyle = selecionado ? "#ffe67a" : "#FFFFFF";
                const seta = selecionado ? "> " : "  ";
                ctx.fillText(seta + opt.rotulo, subX + 16, ry + rowH / 2);
                if (selecionado && (Math.floor(this.cursorTick / 15) % 2 === 0)) {
                    if (pronto) {
                        ctx.drawImage(this.img.cursor, 0, 0, 11, 11, subX + 2, ry + (rowH - 16) / 2, 16, 16);
                    } else {
                        ctx.fillStyle = "#00ffff";
                        ctx.beginPath();
                        ctx.moveTo(subX + 3, ry + rowH / 2 - 5);
                        ctx.lineTo(subX + 12, ry + rowH / 2);
                        ctx.lineTo(subX + 3, ry + rowH / 2 + 5);
                        ctx.closePath();
                        ctx.fill();
                    }
                }
            }
            if (pronto) {
                const origemX = this.bordaEstilo * 24;
                const origemY = this.bordaFlash * 24;
                this.desenhar9Patch(ctx, this.img.borda, subX, subY, subW, subH, origemX, origemY);
            }

            // SUBMENU DE SELECAO DE ALIADO (acao Dar)
            if (this.modoDarAliado && Array.isArray(this.alvosDar) && this.alvosDar.length) {
                const alvoW = 230;
                const alvoH = 24 + this.alvosDar.length * rowH;
                let alvoX = subX - alvoW + 6;
                let alvoY = subY;
                if (alvoX < 8) alvoX = subX + subW - 6;
                if (alvoX + alvoW > larguraCanvas - 8) alvoX = Math.max(8, larguraCanvas - alvoW - 8);
                if (alvoY + alvoH > alturaCanvas - 8) alvoY = Math.max(8, alturaCanvas - alvoH - 8);
                if (pronto) {
                    ctx.globalAlpha = 0.94;
                    this.desenhar9Patch(ctx, this.img.bg, alvoX, alvoY, alvoW, alvoH, 0, 0);
                    ctx.globalAlpha = 1;
                } else {
                    this.desenharJanelaFallback(ctx, alvoX, alvoY, alvoW, alvoH);
                }
                const alvoListY = alvoY + 12;
                for (let i = 0; i < this.alvosDar.length; i++) {
                    const alvo = this.alvosDar[i];
                    const ry = alvoListY + i * rowH;
                    const selecionado = i === this.cursorDar;
                    const desativado = !!alvo.desativado;
                    if (selecionado) {
                        ctx.fillStyle = "rgba(0, 255, 255, 0.14)";
                        ctx.fillRect(alvoX + 8, ry, alvoW - 16, rowH - 2);
                    }
                    ctx.textAlign = "left";
                    ctx.textBaseline = "middle";
                    ctx.font = "11px 'Press Start 2P', monospace";
                    if (desativado) ctx.fillStyle = selecionado ? "#8f8f8f" : "#666666";
                    else ctx.fillStyle = selecionado ? "#ffe67a" : "#FFFFFF";
                    const seta = selecionado ? "> " : "  ";
                    ctx.fillText(seta + (alvo.rotulo || 'Aliado'), alvoX + 16, ry + rowH / 2);
                    if (selecionado && (Math.floor(this.cursorTick / 15) % 2 === 0)) {
                        if (pronto) {
                            ctx.drawImage(this.img.cursor, 0, 0, 11, 11, alvoX + 2, ry + (rowH - 16) / 2, 16, 16);
                        } else {
                            ctx.fillStyle = "#00ffff";
                            ctx.beginPath();
                            ctx.moveTo(alvoX + 3, ry + rowH / 2 - 5);
                            ctx.lineTo(alvoX + 12, ry + rowH / 2);
                            ctx.lineTo(alvoX + 3, ry + rowH / 2 + 5);
                            ctx.closePath();
                            ctx.fill();
                        }
                    }
                }
                if (pronto) {
                    const origemX = this.bordaEstilo * 24;
                    const origemY = this.bordaFlash * 24;
                    this.desenhar9Patch(ctx, this.img.borda, alvoX, alvoY, alvoW, alvoH, origemX, origemY);
                }
            }
        }

        // 2. BORDA por cima de tudo (MenuBase.Draw: MenuBorder DEPOIS dos elementos)
        if (pronto) {
            const origemX = this.bordaEstilo * 24; // 3 tiles por estilo
            const origemY = this.bordaFlash * 24;  // 3 tiles por flash
            this.desenhar9Patch(ctx, this.img.borda, x, y, largura, altura, origemX, origemY);
        }

        ctx.restore();
    }
}

window.MenuBolsa = MenuBolsa;
window.obterNomeItemPorIdioma = function(itemOrId) {
    const item = (itemOrId && typeof itemOrId === 'object') ? itemOrId : { id: String(itemOrId || '') };
    const id = String(item.id || itemOrId || '');
    const db = window.ITENS_PMDO && window.ITENS_PMDO[id];
    const idioma = window.idiomaItens === 'en' ? 'en' : 'pt';
    if (db) {
        const pt = String(db.nomePt || '').trim();
        const en = String(db.nomeEn || '').trim();
        if (idioma === 'en') return en || pt || item.nome || id || '';
        return pt || en || item.nome || id || '';
    }
    return item.nome || id || '';
};
window.obterNomeSkillPorIdioma = function(skillOrId) {
    const skill = (skillOrId && typeof skillOrId === 'object') ? skillOrId : null;
    const id = skill ? (skill.id ?? skill.internalName ?? skill.name ?? '') : String(skillOrId || '');
    const ficha = skill || (window.obterSkill ? window.obterSkill(id) : null) || (window.SKILL_DATA && window.SKILL_DATA[id]) || (window.SKILLS_AUTO && window.SKILLS_AUTO[id]) || null;
    const idioma = window.idiomaItens === 'en' ? 'en' : 'pt';
    if (ficha) {
        const pt = String(ficha.nomePt || ficha.nomePT || '').trim();
        const en = String(ficha.nomeEn || ficha.nomeEN || ficha.nome || ficha.name || '').trim();
        if (idioma === 'en') return en || pt || String(id || '');
        return pt || en || String(id || '');
    }
    return String(id || '');
};
window.menuBolsa = new MenuBolsa();
window.menuBolsaAberto = window.menuBolsa.aberto;
