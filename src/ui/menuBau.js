// Menu do baú de itens no lobby.
// Transposição do mecanismo canônico do PMDO: ExplorerTeam.Storage e BoxStorage
// (Team.cs:396-407), StoreItems/TakeItems (Team.cs:508-582), API Lua de storage
// (ScriptGameInventory.cs:232-326) e COMMON.ShowTeamStorageMenu (common.lua:1008-1050).
// A bolsa do POMD IDLE já tem limite de slots; o baú não tem limite próprio,
// seguindo o storage canônico. A retirada usa adicionarAoInventario para
// preservar empilhamento, ícone e validação de capacidade da bolsa.
class MenuBau {
    constructor() {
        this.aberto = false;
        this.origem = null;
        this.cursorBolsa = 0;
        this.cursorBau = 0;
        this.paginaBolsa = 0;
        this.paginaBau = 0;
        this.linhasPorPagina = 12;
        this.abaBau = "todos";
        this.mensagem = "";
        this.botoes = [];
        this.janela = { x: 36, y: 28, largura: 568, altura: 424 };
        this._carregadoDoSave = false;

        this.img = {};
        const ui = {
            bg: "assets/ui/pmdo/MenuBG.png",
            borda: "assets/ui/pmdo/MenuBorder.png",
            divisor: "assets/ui/pmdo/Divider.png"
        };
        for (const [chave, src] of Object.entries(ui)) {
            const imagem = new Image();
            imagem.src = src;
            this.img[chave] = imagem;
        }
        this.imgItens = Object.create(null);

        this._garantirArrays();
        if (typeof document !== "undefined") {
            document.addEventListener("keydown", (evento) => {
                if (!this.aberto) return;
                if (evento.key === "Escape" || evento.key === "Esc") {
                    evento.preventDefault();
                    evento.stopPropagation();
                    this.fechar();
                }
            }, true);
        }
    }

    _garantirArrays() {
        if (!Array.isArray(window.inventarioJogador)) window.inventarioJogador = [];
        if (!Array.isArray(window.armazenamentoJogador)) window.armazenamentoJogador = [];
    }

    get bolsa() {
        this._garantirArrays();
        return window.inventarioJogador;
    }

    get armazenamento() {
        if (window.storageSystem && typeof window.storageSystem.itens === 'function') {
            return window.storageSystem.itens();
        }
        this._garantirArrays();
        return window.armazenamentoJogador;
    }

    reiniciar() {
        window.armazenamentoJogador = [];
        if (window.storageSystem && typeof window.storageSystem.estado === 'function') {
            window.storage = {};
            window.boxStorage = [];
            window.bank = 0;
        }
        this._carregadoDoSave = true;
        this.cursorBolsa = 0;
        this.cursorBau = 0;
        this.paginaBolsa = 0;
        this.paginaBau = 0;
        this.mensagem = "";
    }

    _carregarDoSaveSeNecessario() {
        if (this._carregadoDoSave) return;
        const save = (window.saveSystem && typeof window.saveSystem.carregar === "function")
            ? window.saveSystem.carregar()
            : null;
        const global = save && save.data && save.data.global;
        const armazenamento = global && global.armazenamento;
        if (Array.isArray(armazenamento)) {
            window.armazenamentoJogador = armazenamento.map(item => ({ ...item }));
        }
        if (global && window.storageSystem && typeof window.storageSystem.estado === 'function') {
            const temChavesNovas = Object.prototype.hasOwnProperty.call(global, 'storage')
                || Object.prototype.hasOwnProperty.call(global, 'boxStorage');
            if (temChavesNovas) {
                window.storage = (global.storage && typeof global.storage === 'object'
                    && !Array.isArray(global.storage)) ? { ...global.storage } : {};
                window.boxStorage = Array.isArray(global.boxStorage)
                    ? global.boxStorage.map(item => ({ ...item })) : [];
                window.bank = Number.isFinite(Number(global.bank)) && Number(global.bank) >= 0
                    ? Number(global.bank) : 0;
            } else if (Array.isArray(armazenamento)) {
                window.storage = {};
                window.boxStorage = [];
                window.bank = 0;
                window.storageSystem.migrar(armazenamento);
            }
        }
        this._carregadoDoSave = true;
    }

    _persistir() {
        try {
            if (!window.saveSystem || typeof window.saveSystem.temSave !== "function") return;
            if (!window.saveSystem.temSave()) return;
            if (!window.player || typeof window.player.toSaveDTO !== "function") return;
            window.saveSystem.salvar("bau");
        } catch (erro) {
            console.warn("[BAU] falha ao salvar o checkpoint:", erro);
        }
    }

    _setLobbyBotoesVisiveis(visivel) {
        const rodape = document.getElementById("lobby-rodape");
        const acoes = document.getElementById("lobby-acoes");
        const display = visivel ? "" : "none";
        if (rodape) rodape.style.display = display;
        if (acoes) acoes.style.display = display;
    }

    abrir(origem = null) {
        this._carregarDoSaveSeNecessario();
        this._garantirArrays();
        this.origem = origem;
        this.aberto = true;
        this.mensagem = "CLIQUE EM UM ITEM E DEPOIS EM GUARDAR OU RETIRAR";
        this._limitarCursors();
        this._setLobbyBotoesVisiveis(false);
    }

    fechar() {
        this.aberto = false;
        this.origem = null;
        const lobbyVisivel = document.getElementById("tela-lobby");
        if (lobbyVisivel && lobbyVisivel.style.display !== "none") {
            this._setLobbyBotoesVisiveis(true);
        }
    }

    alternar() {
        if (this.aberto) this.fechar();
        else this.abrir();
    }

    _limitarCursors() {
        const totalBolsa = this.bolsa.length;
        const totalBau = this._bauFiltradoEntries().length;
        const paginasBolsa = Math.max(1, Math.ceil(totalBolsa / this.linhasPorPagina));
        const paginasBau = Math.max(1, Math.ceil(totalBau / this.linhasPorPagina));
        this.cursorBolsa = totalBolsa === 0 ? 0 : Math.max(0, Math.min(this.cursorBolsa, totalBolsa - 1));
        this.cursorBau = totalBau === 0 ? 0 : Math.max(0, Math.min(this.cursorBau, totalBau - 1));
        this.paginaBolsa = Math.max(0, Math.min(this.paginaBolsa, paginasBolsa - 1));
        this.paginaBau = Math.max(0, Math.min(this.paginaBau, paginasBau - 1));
    }

    _obterImgItem(sprite) {
        if (!sprite) return null;
        const chave = String(sprite);
        if (!this.imgItens[chave]) {
            const imagem = new Image();
            imagem.src = "assets/itens/" + chave + ".png";
            this.imgItens[chave] = imagem;
        }
        return this.imgItens[chave];
    }

    _nomeItem(item) {
        const id = String((item && item.id) || "");
        const db = (window.ITENS_PMDO && window.ITENS_PMDO[id]) || null;
        const idioma = window.idiomaItens === "en" ? "en" : "pt";
        if (db) {
            const nome = idioma === "en" ? (db.nomeEn || db.nomePt || id) : (db.nomePt || db.nomeEn || id);
            return String(nome || id);
        }
        return id || "ITEM";
    }

    _abasBauDef() {
        return [
            { id: "todos", label: "TODOS" },
            { id: "fruta", label: "FRUTA" },
            { id: "apricorn", label: "APRICORN" },
            { id: "usaveis", label: "USAVEIS" },
            { id: "tm", label: "TM" }
        ];
    }

    _itemCorrespondeAbaBau(item, aba) {
        const id = String((item && item.id) || "").toLowerCase();
        if (aba === "fruta") return /^(berry_|food_.*apple|food_apple|apple_|gummi_)/i.test(id);
        if (aba === "apricorn") return /^apricorn_/i.test(id);
        if (aba === "usaveis") return /^(seed_|orb_|wand_|ammo_)/i.test(id);
        if (aba === "tm") return /^tm_/i.test(id);
        return true;
    }

    _bauFiltradoEntries() {
        const aba = String(this.abaBau || "todos");
        return this.armazenamento
            .map((item, idxReal) => ({ item, idxReal }))
            .filter(({ item }) => aba === "todos" ? true : this._itemCorrespondeAbaBau(item, aba));
    }

    _indiceRealBau(indiceFiltrado) {
        const entries = this._bauFiltradoEntries();
        const entry = entries[indiceFiltrado];
        return entry ? entry.idxReal : -1;
    }

    _chaveItem(item) {
        const id = String((item && item.id) || "");
        const unpaid = !!(item && item.shopUnpaid);
        const preco = unpaid ? Math.max(0, Math.floor(Number(item.shopPrice) || 0)) : 0;
        return id + "|" + (unpaid ? "1" : "0") + "|" + preco;
    }

    _copiarItem(item, qtd) {
        const copia = { ...item };
        copia.qtd = Math.max(1, Math.trunc(Number(qtd) || 1));
        return copia;
    }

    _adicionarAoBau(item, qtd) {
        const chave = this._chaveItem(item);
        const existente = this.armazenamento.find(slot => this._chaveItem(slot) === chave);
        if (existente) existente.qtd = (Number(existente.qtd) || 1) + qtd;
        else this.armazenamento.push(this._copiarItem(item, qtd));
    }

    guardar(indice, tudo = false, persistir = true) {
        this._garantirArrays();
        const selecionado = this.bolsa[indice];
        if (!selecionado) return false;
        const disponivel = Math.max(1, Math.trunc(Number(selecionado.qtd) || 1));
        const quantidade = tudo ? disponivel : 1;
        if (quantidade > disponivel) return false;
        if (window.storageSystem && typeof window.storageSystem.guardar === 'function') {
            if (!window.storageSystem.guardar(selecionado, quantidade)) return false;
        } else {
            this._adicionarAoBau(selecionado, quantidade);
        }
        if (quantidade >= disponivel) this.bolsa.splice(indice, 1);
        else selecionado.qtd = disponivel - quantidade;
        this.mensagem = tudo ? "ITENS GUARDADOS" : "ITEM GUARDADO";
        this._limitarCursors();
        if (persistir) this._persistir();
        return true;
    }

    guardarTudo() {
        let alterou = false;
        for (let indice = this.bolsa.length - 1; indice >= 0; indice--) {
            if (this.guardar(indice, true, false)) alterou = true;
        }
        if (alterou) {
            this.mensagem = "TODA A BOLSA FOI GUARDADA";
            this._persistir();
        } else {
            this.mensagem = "A BOLSA ESTA VAZIA";
        }
        return alterou;
    }

    retirar(indiceFiltrado, persistir = true) {
        this._garantirArrays();
        const indice = this._indiceRealBau(indiceFiltrado);
        if (indice < 0) return false;
        const selecionado = this.armazenamento[indice];
        if (!selecionado) return false;
        const gerenciador = window.itensChaoManager;
        if (!gerenciador || typeof gerenciador.adicionarAoInventario !== "function") {
            this.mensagem = "GERENCIADOR DE ITENS INDISPONIVEL";
            return false;
        }
        const opcoes = selecionado.shopUnpaid
            ? { shopUnpaid: true, shopPrice: Number(selecionado.shopPrice) || 0 }
            : {};
        if (window.storageSystem && typeof window.storageSystem.retirar === 'function') {
            const atual = window.storageSystem.estado();
            const noBau = (Number(atual.storage[selecionado.id]) || 0)
                + atual.boxStorage
                    .filter(slot => slot && String(slot.id) === String(selecionado.id))
                    .reduce((soma, slot) => soma + (Number(slot.qtd) || 1), 0);
            if (noBau < 1) {
                this.mensagem = "ITEM INDISPONIVEL";
                return false;
            }
        }
        const adicionado = gerenciador.adicionarAoInventario(selecionado.id, 1, opcoes);
        if (!adicionado) {
            this.mensagem = "A BOLSA ESTA CHEIA";
            return false;
        }
        if (window.storageSystem && typeof window.storageSystem.retirar === 'function') {
            window.storageSystem.retirar(selecionado.id, 1);
        } else if ((Number(selecionado.qtd) || 1) <= 1) {
            this.armazenamento.splice(indice, 1);
        } else {
            selecionado.qtd = (Number(selecionado.qtd) || 1) - 1;
        }
        this.mensagem = "ITEM RETIRADO";
        this._limitarCursors();
        if (persistir) this._persistir();
        return true;
    }

    _imagensProntas() {
        return !!(this.img.bg && this.img.bg.complete && this.img.bg.naturalWidth > 0
            && this.img.borda && this.img.borda.complete && this.img.borda.naturalWidth > 0
            && this.img.divisor && this.img.divisor.complete && this.img.divisor.naturalWidth > 0);
    }

    _desenhar9Patch(ctx, imagem, x, y, largura, altura, origemX = 0, origemY = 0) {
        const base = window.menuBolsa;
        if (base && typeof base.desenhar9Patch === "function") {
            base.desenhar9Patch(ctx, imagem, x, y, largura, altura, origemX, origemY);
            return;
        }
        const tile = 8;
        ctx.drawImage(imagem, origemX, origemY, 8, 8, x, y, tile, tile);
        ctx.drawImage(imagem, origemX + 16, origemY, 8, 8, x + largura - tile, y, tile, tile);
        ctx.drawImage(imagem, origemX, origemY + 16, 8, 8, x, y + altura - tile, tile, tile);
        ctx.drawImage(imagem, origemX + 16, origemY + 16, 8, 8, x + largura - tile, y + altura - tile, tile, tile);
        ctx.drawImage(imagem, origemX + 8, origemY, 8, 8, x + tile, y, largura - 2 * tile, tile);
        ctx.drawImage(imagem, origemX + 8, origemY + 16, 8, 8, x + tile, y + altura - tile, largura - 2 * tile, tile);
        ctx.drawImage(imagem, origemX, origemY + 8, 8, 8, x, y + tile, tile, altura - 2 * tile);
        ctx.drawImage(imagem, origemX + 16, origemY + 8, 8, 8, x + largura - tile, y + tile, tile, altura - 2 * tile);
        ctx.drawImage(imagem, origemX + 8, origemY + 8, 8, 8, x + tile, y + tile, largura - 2 * tile, altura - 2 * tile);
    }

    _desenharFallback(ctx, x, y, largura, altura) {
        ctx.fillStyle = "rgba(32, 32, 32, 0.78)";
        ctx.fillRect(x, y, largura, altura);
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#2fa84f";
        ctx.strokeRect(x + 1, y + 1, largura - 2, altura - 2);
    }

    _botao(ctx, id, x, y, largura, altura, texto, acao, ativo = true) {
        const pronto = this._imagensProntas();
        const refBorda = window.menuBolsa || null;
        const ox = (Math.max(0, Math.min(4, Math.trunc(Number(refBorda && refBorda.bordaEstilo) || 0)))) * 24;
        const oy = (Math.max(0, Math.min(2, Math.trunc(Number(refBorda && refBorda.bordaFlash) || 0)))) * 24;
        ctx.save();
        if (!ativo) ctx.globalAlpha = 0.45;
        if (pronto) {
            ctx.globalAlpha = ativo ? 0.85 : 0.4;
            this._desenhar9Patch(ctx, this.img.bg, x, y, largura, altura, 0, 0);
            ctx.globalAlpha = ativo ? 1 : 0.45;
            if (ativo) {
                ctx.fillStyle = "rgba(0, 255, 255, 0.08)";
                ctx.fillRect(x + 4, y + 4, largura - 8, altura - 8);
            }
        } else {
            ctx.fillStyle = ativo ? "rgba(32, 32, 32, 0.88)" : "#3a3a3a";
            ctx.fillRect(x, y, largura, altura);
            ctx.lineWidth = 1;
            ctx.strokeStyle = ativo ? "#2fa84f" : "#666666";
            ctx.strokeRect(x + 0.5, y + 0.5, largura - 1, altura - 1);
        }
        ctx.font = "8px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = ativo ? "#ffffff" : "#999999";
        ctx.fillText(texto, x + largura / 2, y + altura / 2 + 1);
        if (pronto) this._desenhar9Patch(ctx, this.img.borda, x, y, largura, altura, ox, oy);
        ctx.restore();
        this.botoes.push({ id, x, y, largura, altura, acao, ativo });
    }

    _desenharLista(ctx, titulo, lista, cursor, pagina, x, largura, tipo) {
        const y = this.janela.y + 84;
        const alturaLinha = 16;
        const ehBau = tipo === "bau";
        const listaBase = ehBau ? this.armazenamento : lista;
        const entries = lista.map((raw, i) => (raw && raw.item && raw.idxReal !== undefined) ? raw : { item: raw, idxReal: i });

        ctx.font = "10px 'Press Start 2P', monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffd97a";
        ctx.fillText(titulo, x + 8, this.janela.y + 68);

        if (ehBau) {
            const abas = this._abasBauDef();
            ctx.font = "5px 'Press Start 2P', monospace";
            let tx = x + 44;
            for (const aba of abas) {
                const tw = Math.ceil(ctx.measureText(aba.label).width) + 6;
                const th = 14;
                const ty = this.janela.y + 60;
                const ativa = String(this.abaBau || "todos") === aba.id;
                ctx.fillStyle = ativa ? "#3a5f8a" : "#24324d";
                ctx.fillRect(tx, ty, tw, th);
                ctx.strokeStyle = ativa ? "#9fc0ff" : "#5d738b";
                ctx.strokeRect(tx + 0.5, ty + 0.5, tw - 1, th - 1);
                ctx.fillStyle = ativa ? "#ffffff" : "#dce8f5";
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(aba.label, tx + tw / 2, ty + th / 2 + 0.5);
                this.botoes.push({
                    id: "aba-bau-" + aba.id,
                    x: tx, y: ty, largura: tw, altura: th, ativo: true,
                    acao: () => {
                        if (this.abaBau === aba.id) return;
                        this.abaBau = aba.id;
                        this.cursorBau = 0;
                        this.paginaBau = 0;
                        this.mensagem = "ABA: " + aba.label;
                    }
                });
                tx += tw + 2;
            }
        }

        ctx.font = "7px 'Press Start 2P', monospace";
        ctx.fillStyle = "#b8c8b8";
        ctx.textAlign = "right";
        if (!ehBau) {
            ctx.fillText(String(entries.length) + " ITEM(S)", x + largura - 8, this.janela.y + 68);
        }

        const inicio = pagina * this.linhasPorPagina;
        const totalPaginas = Math.max(1, Math.ceil(entries.length / this.linhasPorPagina));
        const linhas = Math.min(this.linhasPorPagina, Math.max(0, entries.length - inicio));
        if (linhas === 0) {
            ctx.font = "8px 'Press Start 2P', monospace";
            ctx.fillStyle = "#9aa89a";
            ctx.textAlign = "center";
            const vazio = tipo === "bolsa" ? "BOLSA VAZIA" : (listaBase.length > 0 ? "NENHUM ITEM NESTA ABA" : "BAU VAZIO");
            ctx.fillText(vazio, x + largura / 2, y + 32);
        }

        for (let linha = 0; linha < linhas; linha++) {
            const indice = inicio + linha;
            const entry = entries[indice];
            const item = entry ? entry.item : null;
            const linhaY = y + linha * alturaLinha;
            if (indice === cursor) {
                ctx.fillStyle = "rgba(0, 255, 255, 0.14)";
                ctx.fillRect(x + 4, linhaY, largura - 8, alturaLinha);
            }
            const imagem = this._obterImgItem(item && item.sprite);
            ctx.fillStyle = "#6b5324";
            ctx.fillRect(x + 8, linhaY + 2, 12, 12);
            if (imagem && imagem.complete && imagem.naturalWidth > 0) {
                ctx.drawImage(imagem, x + 8, linhaY + 2, 12, 12);
            }
            ctx.font = "8px 'Press Start 2P', monospace";
            ctx.textAlign = "left";
            ctx.fillStyle = indice === cursor ? "#ffffff" : "#d9eef5";
            const nome = this._nomeItem(item);
            ctx.fillText(nome.slice(0, 22), x + 26, linhaY + 8);
            ctx.textAlign = "right";
            ctx.fillStyle = "#ffd97a";
            ctx.fillText("x" + Math.max(1, Math.trunc(Number(item && item.qtd) || 1)), x + largura - 10, linhaY + 8);
            this.botoes.push({
                id: tipo + "-item",
                x: x + 4,
                y: linhaY,
                largura: largura - 8,
                altura: alturaLinha,
                ativo: true,
                acao: () => {
                    if (tipo === "bolsa") this.cursorBolsa = indice;
                    else this.cursorBau = indice;
                    this.mensagem = tipo === "bolsa" ? "ITEM DA BOLSA SELECIONADO" : "ITEM DO BAU SELECIONADO";
                }
            });
        }

        const paginaY = y + this.linhasPorPagina * alturaLinha + 4;
        this._botao(ctx, tipo + "-anterior", x + 4, paginaY, 24, 18, "<", () => {
            if (pagina > 0) {
                const nova = pagina - 1;
                if (tipo === "bolsa") {
                    this.paginaBolsa = nova;
                    this.cursorBolsa = nova * this.linhasPorPagina;
                } else {
                    this.paginaBau = nova;
                    this.cursorBau = nova * this.linhasPorPagina;
                }
            }
        }, pagina > 0);
        ctx.font = "7px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = "#b8c8b8";
        ctx.fillText(String(pagina + 1) + "/" + String(totalPaginas), x + largura / 2, paginaY + 9);
        this._botao(ctx, tipo + "-proximo", x + largura - 28, paginaY, 24, 18, ">", () => {
            if (pagina + 1 < totalPaginas) {
                const nova = pagina + 1;
                if (tipo === "bolsa") {
                    this.paginaBolsa = nova;
                    this.cursorBolsa = nova * this.linhasPorPagina;
                } else {
                    this.paginaBau = nova;
                    this.cursorBau = nova * this.linhasPorPagina;
                }
            }
        }, pagina + 1 < totalPaginas);
    }

    desenhar(ctx) {
        if (!this.aberto) return;
        this._garantirArrays();
        this._limitarCursors();
        this.botoes = [];

        const larguraCanvas = ctx.canvas.width;
        const alturaCanvas = ctx.canvas.height;
        ctx.save();
        ctx.fillStyle = "rgba(3, 6, 16, 0.52)";
        ctx.fillRect(0, 0, larguraCanvas, alturaCanvas);

        const janela = this.janela;
        const pronto = this._imagensProntas();
        if (pronto) {
            ctx.globalAlpha = 0.78;
            this._desenhar9Patch(ctx, this.img.bg, janela.x, janela.y, janela.largura, janela.altura);
            ctx.globalAlpha = 1;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this.img.divisor, 0, 0, 1, 2,
                janela.x + 24, janela.y + 42, janela.largura - 48, 2);
        } else {
            this._desenharFallback(ctx, janela.x, janela.y, janela.largura, janela.altura);
        }

        ctx.font = "bold 13px 'Press Start 2P', monospace";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#FFCEFF";
        ctx.fillText("BAU", janela.x + 44, janela.y + 26);
        ctx.font = "7px 'Press Start 2P', monospace";
        ctx.fillStyle = "#b8c8b8";
        ctx.textAlign = "right";
        const contagemTopo = this._bauFiltradoEntries().length + "/" + this.armazenamento.length + " ITENS";
        ctx.fillText(contagemTopo, janela.x + janela.largura - 24, janela.y + 28);

        const colunaEsquerda = janela.x + 28;
        const colunaDireita = janela.x + janela.largura - 28 - 240;
        const bauFiltrado = this._bauFiltradoEntries();
        this._desenharLista(ctx, "BOLSA", this.bolsa, this.cursorBolsa, this.paginaBolsa, colunaEsquerda, 240, "bolsa");
        this._desenharLista(ctx, "BAU", bauFiltrado, this.cursorBau, this.paginaBau, colunaDireita, 240, "bau");

        const linhaBotoes = janela.y + 306;
        this._botao(ctx, "guardar", colunaEsquerda, linhaBotoes, 112, 28, "GUARDAR 1",
            () => this.guardar(this.cursorBolsa), this.bolsa.length > 0);
        this._botao(ctx, "guardar-tudo", colunaEsquerda + 120, linhaBotoes, 120, 28, "GUARDAR TUDO",
            () => this.guardarTudo(), this.bolsa.length > 0);
        this._botao(ctx, "retirar", colunaDireita, linhaBotoes, 112, 28, "RETIRAR 1",
            () => this.retirar(this.cursorBau), bauFiltrado.length > 0);
        this._botao(ctx, "fechar", colunaDireita + 120, linhaBotoes, 120, 28, "FECHAR",
            () => this.fechar(), true);

        ctx.font = "7px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffd97a";
        ctx.fillText(this.mensagem.slice(0, 62), janela.x + janela.largura / 2, janela.y + 358);
        ctx.fillStyle = "#9aa89a";
        ctx.fillText("CLIQUE NOS ITENS PARA SELECIONAR - ESC FECHA", janela.x + janela.largura / 2, janela.y + 380);

        if (pronto) {
            const refBorda = window.menuBolsa || null;
            const ox = (Math.max(0, Math.min(4, Math.trunc(Number(refBorda && refBorda.bordaEstilo) || 0)))) * 24;
            const oy = (Math.max(0, Math.min(2, Math.trunc(Number(refBorda && refBorda.bordaFlash) || 0)))) * 24;
            this._desenhar9Patch(ctx, this.img.borda, janela.x, janela.y, janela.largura, janela.altura, ox, oy);
        }
        ctx.restore();
    }

    _pontoCanvas(evento) {
        const canvas = evento && evento.currentTarget;
        if (!canvas || typeof canvas.getBoundingClientRect !== "function") return null;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        return {
            x: (Number(evento.clientX) - rect.left) * (canvas.width / rect.width),
            y: (Number(evento.clientY) - rect.top) * (canvas.height / rect.height)
        };
    }

    tratarCliqueCanvas(evento) {
        const ponto = this._pontoCanvas(evento);
        if (!ponto) return false;
        return this.tratarClique(ponto.x, ponto.y);
    }

    tratarClique(x, y) {
        if (!this.aberto) return false;
        for (let indice = this.botoes.length - 1; indice >= 0; indice--) {
            const botao = this.botoes[indice];
            if (x < botao.x || x > botao.x + botao.largura) continue;
            if (y < botao.y || y > botao.y + botao.altura) continue;
            if (!botao.ativo) return true;
            botao.acao();
            return true;
        }
        const janela = this.janela;
        if (x < janela.x || x > janela.x + janela.largura || y < janela.y || y > janela.y + janela.altura) {
            this.fechar();
            return true;
        }
        return true;
    }
}

window.MenuBau = MenuBau;
