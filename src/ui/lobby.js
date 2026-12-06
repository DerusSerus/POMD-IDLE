// Casa da equipe: lobby visual antes da selecao de dungeon.
// A sala usa os sprites de objeto do PMDO e as animacoes reais dos Pokemons
// da equipe. Nenhum estado de jogo e alterado aqui.
class LobbyCena {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.ctx.imageSmoothingEnabled = false;
        this.renderizador = new Renderer(canvas);
        this.atores = [];
        this.rodando = false;
        this.idQuadro = null;
        this.imagens = Object.create(null);
        this.limites = { minX: 1, maxX: 26, minY: 4, maxY: 15 };
        this.obstaculos = [
            { x1: 3, y1: 6, x2: 4, y2: 7 },
            { x1: 11, y1: 8, x2: 13, y2: 9 },
            { x1: 22, y1: 6, x2: 22, y2: 6 },
            { x1: 22, y1: 12, x2: 22, y2: 12 }
        ];
        // Único baú da casa: ponto de armazenamento normal de itens.
        this.baus = [
            { id: "unico", nome: "BAU", x: 72, y: 144, largura: 40, altura: 40 }
        ];
        this.bauSobCursor = null;
        // Modo da cena: "equipe" e a sala original; "cidade" e "area" usam a
        // cena da cidade no mesmo canvas, sem criar outro canvas nem iframe.
        this.modo = "equipe";
        this.cidade = null;
        this._precarregarImagens();
        this._instalarInteracaoBaus();
    }

    // GERENCIAR, a frase CASA DA EQUIPE, ENTRAR NA CIDADE e ABRIR MAPAS sao
    // controles da sala (modo equipe). Fora dela o canvas e usado pela cidade
    // e pela Area Luminosa, entao nenhum deles pode aparecer.
    _setControlesSalaVisiveis(visivel) {
        for (const id of ['btn-gerenciador-mesa', 'btn-entrar-cidade', 'btn-abrir-mapas', 'lobby-rodape']) {
            const botao = document.getElementById(id);
            if (botao) botao.style.display = visivel ? '' : 'none';
        }
    }

    entrarCidade() {
        if (!window.CidadeModo || !window.CidadeEstado || !window.CidadeRegras) return;
        // EndDayCycle (common.lua:1327): reamostra a loja quando o dia mudou.
        if (window.kecleonCidade && typeof window.kecleonCidade.sincronizarDia === 'function') {
            window.kecleonCidade.sincronizarDia();
        }
        this._setControlesSalaVisiveis(false);
        this.cidade = window.CidadeModo.criar({
            ctx: this.ctx,
            canvas: this.canvas,
            regras: window.CidadeRegras,
            estado: window.CidadeEstado.criar()
        });
        if (!this.cidade) return;
        this.modo = "cidade";
        this.desenhar();
    }

    voltarAoLobby() {
        this.modo = "equipe";
        this.cidade = null;
        this._setControlesSalaVisiveis(true);
        this.desenhar();
    }

    _precarregarImagens() {
        const caminhos = {
            casa: "assets/object/House_Normal.png",
            tapete: "assets/object/Tile_Rescue.png",
            mesa: "assets/object/Stump_Table_Indoors.png",
            cadeira: "assets/object/Stump_Chair_Indoors.png",
            baul: "assets/object/Chest.png",
            quadro: "assets/object/Mission_Board.png",
            vaso: "assets/object/Flowerpot_Pink.png",
            estatua: "assets/object/Statue_Guild.png",
            placa: "assets/object/Sign.png"
        };
        for (const chave of Object.keys(caminhos)) {
            const imagem = new Image();
            imagem.src = caminhos[chave];
            this.imagens[chave] = imagem;
        }
    }

    _aguardarImagem(imagem, timeoutMs = 8000, aoCarregarTardio = null) {
        if (!imagem) return Promise.resolve();
        if (imagem.complete && imagem.naturalWidth > 0) {
            return (typeof imagem.decode === "function")
                ? imagem.decode().catch(() => {})
                : Promise.resolve();
        }
        return new Promise((resolve) => {
            let finalizado = false;
            const concluir = () => {
                if (finalizado) return;
                finalizado = true;
                if (timer != null) clearTimeout(timer);
                resolve();
            };
            const onLoad = () => {
                const posDecode = () => {
                    if (finalizado && typeof aoCarregarTardio === "function") {
                        try { aoCarregarTardio(); } catch (_) { }
                    }
                    concluir();
                };
                if (typeof imagem.decode === "function") {
                    imagem.decode().catch(() => {}).finally(posDecode);
                } else {
                    posDecode();
                }
            };
            const onError = () => concluir();
            const timer = (typeof setTimeout === "function") ? setTimeout(concluir, timeoutMs) : null;
            if (typeof imagem.addEventListener === "function") {
                imagem.addEventListener("load", onLoad, { once: true });
                imagem.addEventListener("error", onError, { once: true });
            } else {
                concluir();
            }
        });
    }

    aguardarImagensProntas() {
        const lista = Object.values(this.imagens || {});
        if (!lista.length) return Promise.resolve();
        const redesenhar = () => { try { this.desenhar(); } catch (_) { } };
        return Promise.all(lista.map(img => this._aguardarImagem(img, 8000, redesenhar)));
    }

    aguardarSpritesProntos(atores) {
        const lista = Array.isArray(atores) ? atores : (this.atores || []);
        if (!lista.length) return Promise.resolve();
        const imagens = new Set();
        for (const ator of lista) {
            if (!ator) continue;
            const sheets = ator.animationSheets || {};
            const shadows = ator.shadowSheets || {};
            const candidatas = [
                sheets.Idle,
                sheets.Walk,
                ator.sheetAtual,
                shadows.Idle,
                shadows.Walk
            ];
            if (!sheets.Idle && !sheets.Walk && sheets.Attack) candidatas.push(sheets.Attack);
            for (const img of candidatas) {
                if (img) imagens.add(img);
            }
        }
        if (!imagens.size) return Promise.resolve();
        const redesenhar = () => {
            try { this.desenhar(); } catch (_) { }
            try {
                const fallback = this.atores.length ? { lider: this.atores[0], aliados: this.atores.slice(1) } : null;
                window.portraitRend?.atualizarMiniaturaLider?.(true, fallback);
            } catch (_) { }
        };
        return Promise.all(Array.from(imagens).map(img => this._aguardarImagem(img, 8000, redesenhar)));
    }

    _aplicarDadosIniciaisLider(ator, nomePoke) {
        if (!ator) return;
        const nivelInicial = 5;
        ator.nivel = nivelInicial;
        ator.expAtual = 0;
        let expProx = Math.floor(25 * nivelInicial + Math.pow(nivelInicial, 1.4));
        let statsIniciais = null;
        if (typeof window !== "undefined" && window.speciesData) {
            if (typeof window.speciesData.expNecessariaEspecie === "function") {
                const alvo = window.speciesData.expNecessariaEspecie(nomePoke, nivelInicial);
                if (alvo !== null && alvo !== undefined) expProx = alvo;
            }
            if (typeof window.speciesData.statsDeEspecie === "function") {
                statsIniciais = window.speciesData.statsDeEspecie(nomePoke, nivelInicial);
            }
        }
        ator.expProximoNivel = Math.max(1, Math.trunc(Number(expProx) || 1));
        ator.vidaMaximaBase = statsIniciais && Number.isFinite(Number(statsIniciais.hp))
            ? Math.max(1, Math.trunc(Number(statsIniciais.hp)))
            : 45;
        ator.vidaMaximaExtra = 0;
        ator.atkFisicoUsuario = statsIniciais ? statsIniciais.atk : 19;
        ator.atkMagicoUsuario = statsIniciais ? statsIniciais.matk : 20;
        ator.defFisicaAlvo = statsIniciais ? statsIniciais.def : 15;
        ator.defMagicaAlvo = statsIniciais ? statsIniciais.mdef : 16;
        ator.velocidade = statsIniciais ? (Number(statsIniciais.speed ?? statsIniciais.spe) || 10) : 10;
        const hpMax = (typeof ator.obterVidaMaxima === "function") ? ator.obterVidaMaxima() : ator.vidaMaximaBase;
        ator.hpAtual = hpMax;
        ator.hpRemainder = 0;
    }

    _desenharImagem(chave, x, y, largura, altura) {
        const imagem = this.imagens[chave];
        if (!imagem || !imagem.complete || imagem.naturalWidth === 0) return false;
        this.ctx.drawImage(imagem, x, y, largura || imagem.naturalWidth, altura || imagem.naturalHeight);
        return true;
    }

    _pontoCanvas(evento) {
        const canvas = this.canvas;
        if (!canvas || typeof canvas.getBoundingClientRect !== "function") return null;
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;
        return {
            x: (Number(evento.clientX) - rect.left) * (canvas.width / rect.width),
            y: (Number(evento.clientY) - rect.top) * (canvas.height / rect.height)
        };
    }

    _bauEm(x, y) {
        return this.baus.find(bau =>
            x >= bau.x && x <= bau.x + bau.largura && y >= bau.y && y <= bau.y + bau.altura) || null;
    }

    _instalarInteracaoBaus() {
        if (!this.canvas || typeof this.canvas.addEventListener !== "function") return;
        this.canvas.addEventListener("pointerdown", (evento) => {
            if (window.menuBau && window.menuBau.aberto && typeof window.menuBau.tratarCliqueCanvas === "function") {
                window.menuBau.tratarCliqueCanvas(evento);
                return;
            }
            const ponto = this._pontoCanvas(evento);
            if (!ponto) return;

            if (this.modo === "equipe" && ponto.x >= 520 && ponto.x <= 592
                && ponto.y >= 14 && ponto.y <= 86) {
                evento.preventDefault();
                if (window.quadroMissoes && typeof window.quadroMissoes.abrir === "function") {
                    window.quadroMissoes.abrir();
                }
                return;
            }

            if (this.modo !== "equipe") {
                if (this.cidade) {
                    this.cidade.clicar(ponto.x, ponto.y);
                    if (this.cidade.pediuVoltarAoLobby) this.voltarAoLobby();
                }
                evento.preventDefault();
                return;
            }

            const bau = this._bauEm(ponto.x, ponto.y);
            if (!bau) return;
            evento.preventDefault();
            if (window.menuBau && typeof window.menuBau.abrir === "function") window.menuBau.abrir(bau.id);
        });
        this.canvas.addEventListener("pointermove", (evento) => {
            if (this.modo !== "equipe") {
                this.bauSobCursor = null;
                this.canvas.style.cursor = "default";
                return;
            }
            const ponto = this._pontoCanvas(evento);
            const aberto = !!(window.menuBau && window.menuBau.aberto);
            this.bauSobCursor = (ponto && !aberto) ? this._bauEm(ponto.x, ponto.y) : null;
            const sobreQuadro = !aberto && ponto && ponto.x >= 520 && ponto.x <= 592
                && ponto.y >= 14 && ponto.y <= 86;
            this.canvas.style.cursor = aberto ? "default"
                : ((this.bauSobCursor || sobreQuadro) ? "pointer" : "default");
        });
        this.canvas.addEventListener("pointerleave", () => {
            this.bauSobCursor = null;
            this.canvas.style.cursor = "default";
        });
    }

    // A casa mostra o elenco inteiro: lider, aliados do time ativo e os
    // integrantes da guild/base (ExplorerTeam.Storage do PMDO). Os da base
    // entram depois dos quatro do time e usam posicoes proprias para nao
    // sobrepor nenhum sprite.
    async definirEquipe(nomeLider, nomesAliados, configLider, dtos, nomesBase) {
        const lista = [{ nome: nomeLider, config: configLider || null, lider: true, dto: dtos && dtos.lider }];
        // Nomes repetidos sao criaturas distintas (o checkpoint nao tem uid).
        // Deduplica somente a referencia do mesmo DTO, que e o unico caso de
        // duplicacao real ao mesclar memoria da dungeon com o checkpoint.
        const dtosVistos = new Set();
        if (dtos && dtos.lider) dtosVistos.add(dtos.lider);

        const adicionar = (origem, destino, chaveDto, naBase) => {
            let indice = 0;
            for (const aliado of (origem || [])) {
                if (!aliado) { indice++; continue; }
                const nome = typeof aliado === "string" ? aliado : aliado.nome;
                if (!nome) { indice++; continue; }
                const dto = dtos && Array.isArray(dtos[chaveDto]) ? dtos[chaveDto][indice] : null;
                if (dto && dtosVistos.has(dto)) { indice++; continue; }
                if (dto) dtosVistos.add(dto);
                destino.push({
                    nome,
                    config: (typeof aliado === "string") ? null : (aliado.config || null),
                    lider: false,
                    naBase: !!naBase,
                    dto
                });
                indice++;
            }
        };

        adicionar(nomesAliados, lista, "aliados", false);
        adicionar(nomesBase, lista, "base", true);

        const posicoes = [
            { x: 7, y: 12 },
            { x: 10, y: 13 },
            { x: 13, y: 12 },
            { x: 16, y: 13 },
            { x: 6, y: 10 },
            { x: 9, y: 10 },
            { x: 18, y: 10 },
            { x: 21, y: 10 },
            { x: 6, y: 14 },
            { x: 14, y: 14 },
            { x: 23, y: 14 }
        ];
        const configs = await Promise.all(lista.map(async (item) => {
            if (item.config) return item.config;
            if (window.animDataLoader && typeof window.animDataLoader.carregar === "function") {
                try { return await window.animDataLoader.carregar(item.nome); }
                catch (_) { return null; }
            }
            return null;
        }));

        const novos = [];

        for (let indice = 0; indice < lista.length; indice++) {
            const item = lista[indice];
            const config = configs[indice];
            const ator = new Personagem(0, 0, item.nome, () => config);
            const posicao = posicoes[Math.min(indice, posicoes.length - 1)];
            ator.ehLider = item.lider;
            ator.ehAliado = !item.lider;
            ator.naBase = item.naBase;
            ator.podePegarItens = false;
            ator.teleportarPara(posicao.x, posicao.y);
            ator.atualizarDirecaoOlhar(0, 1);
            ator.definirAnimacao("Idle", { loop: true });
            // No login com checkpoint, replica nivel/HP/EXP no ator da casa para
            // que os cards laterais nao mostrem valores genericos. Sem checkpoint,
            // o lider inicial nasce no nivel 5 canonico (mesma base de Player).
            if (item.dto) {
                try { ator.aplicarSaveDTO(item.dto); } catch (_) { }
            } else if (item.lider) {
                this._aplicarDadosIniciaisLider(ator, item.nome);
            }
            ator._esperaLobby = 20 + indice * 12;
            ator._destinoLobby = null;
            novos.push(ator);
        }

        this.atores = novos;
        await Promise.all([
            this.aguardarImagensProntas(),
            this.aguardarSpritesProntos(novos)
        ]);
        this.desenhar();
    }

    iniciar() {
        if (this.rodando) return;
        this.rodando = true;
        const passo = () => {
            if (!this.rodando) return;
            this.atualizar();
            this.desenhar();
            this.idQuadro = requestAnimationFrame(passo);
        };
        this.idQuadro = requestAnimationFrame(passo);
    }

    parar() {
        this.rodando = false;
        if (this.idQuadro != null) {
            cancelAnimationFrame(this.idQuadro);
            this.idQuadro = null;
        }
    }

    _posicaoLivre(x, y, ator) {
        if (x < this.limites.minX || x > this.limites.maxX) return false;
        if (y < this.limites.minY || y > this.limites.maxY) return false;
        for (const obstaculo of this.obstaculos) {
            if (x >= obstaculo.x1 && x <= obstaculo.x2 && y >= obstaculo.y1 && y <= obstaculo.y2) return false;
        }
        for (const outro of this.atores) {
            if (outro !== ator && outro.gridX === x && outro.gridY === y) return false;
        }
        return true;
    }

    _escolherDestino(ator) {
        const direcoes = [[0, 1], [1, 0], [0, -1], [-1, 0]];
        for (let indice = direcoes.length - 1; indice > 0; indice--) {
            const outro = Math.floor(Math.random() * (indice + 1));
            const temporario = direcoes[indice];
            direcoes[indice] = direcoes[outro];
            direcoes[outro] = temporario;
        }
        for (const direcao of direcoes) {
            const dx = direcao[0];
            const dy = direcao[1];
            const x = ator.gridX + dx;
            const y = ator.gridY + dy;
            if (!this._posicaoLivre(x, y, ator)) continue;

            ator.atualizarDirecaoOlhar(dx, dy);
            ator.gridX = x;
            ator.gridY = y;
            ator.destinoPixelX = x * 24;
            ator.destinoPixelY = y * 24;
            ator.estaAndando = true;
            ator.movendo = true;
            const walkSheet = ator.animationSheets && ator.animationSheets.Walk;
            if (walkSheet && walkSheet.complete && walkSheet.naturalWidth > 0) {
                ator.definirAnimacao("Walk", { loop: true });
            } else {
                ator.definirAnimacao("Idle", { loop: true });
            }
            ator._destinoLobby = { x, y };
            return;
        }
        ator._esperaLobby = 30;
    }

    atualizar() {
        if (this.modo !== "equipe") return;
        if (window.menuBau && window.menuBau.aberto) return;
        for (const ator of this.atores) {
            if (!ator) continue;

            if (!ator._destinoLobby) {
                ator._esperaLobby = Math.max(0, (ator._esperaLobby || 0) - 1);
                if (ator._esperaLobby === 0) this._escolherDestino(ator);
                if (typeof ator._avancarAnimacao === "function") ator._avancarAnimacao();
                continue;
            }

            const dx = ator.destinoPixelX - ator.pixelX;
            const dy = ator.destinoPixelY - ator.pixelY;
            const distancia = Math.hypot(dx, dy);
            if (distancia <= 1.5) {
                ator.pixelX = ator.destinoPixelX;
                ator.pixelY = ator.destinoPixelY;
                ator.estaAndando = false;
                ator.movendo = false;
                ator._destinoLobby = null;
                ator._esperaLobby = 30 + Math.floor(Math.random() * 70);
                ator.definirAnimacao("Idle", { loop: true });
            } else {
                const passo = Math.min(1.5, distancia);
                ator.pixelX += (dx / distancia) * passo;
                ator.pixelY += (dy / distancia) * passo;
            }
            if (typeof ator._avancarAnimacao === "function") ator._avancarAnimacao();
        }
    }

    _desenharSala() {
        const ctx = this.ctx;

        const parede = ctx.createLinearGradient(0, 0, 0, 112);
        parede.addColorStop(0, "#3a2719");
        parede.addColorStop(1, "#1d140d");
        ctx.fillStyle = parede;
        ctx.fillRect(0, 0, 640, 112);
        ctx.fillStyle = "rgba(255, 210, 140, 0.06)";
        for (let y = 8; y < 96; y += 16) ctx.fillRect(0, y, 640, 1);

        ctx.fillStyle = "#5c3a21";
        ctx.fillRect(0, 96, 640, 16);
        ctx.fillStyle = "#2a1a10";
        ctx.fillRect(0, 110, 640, 2);

        if (!this._desenharImagem("casa", 248, 0)) {
            ctx.fillStyle = "#7a4b2a";
            ctx.fillRect(268, 38, 104, 58);
            ctx.fillStyle = "#9b3d2f";
            ctx.beginPath();
            ctx.moveTo(252, 40);
            ctx.lineTo(320, 6);
            ctx.lineTo(388, 40);
            ctx.closePath();
            ctx.fill();
        }

        this._desenharImagem("quadro", 520, 14);
        this._desenharImagem("placa", 30, 24);

        const piso = ctx.createLinearGradient(0, 112, 0, 392);
        piso.addColorStop(0, "#74512f");
        piso.addColorStop(1, "#4d341e");
        ctx.fillStyle = piso;
        ctx.fillRect(0, 112, 640, 280);
        ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
        for (let y = 112; y < 392; y += 16) ctx.fillRect(0, y, 640, 1);
        ctx.fillStyle = "rgba(255, 220, 150, 0.05)";
        for (let x = 0; x < 640; x += 48) ctx.fillRect(x, 112, 1, 280);

        const tapeteDesenhado = this._desenharTapete();
        if (!tapeteDesenhado) {
            ctx.fillStyle = "#6b2d2a";
            ctx.fillRect(240, 232, 160, 72);
            ctx.strokeStyle = "#d8b46a";
            ctx.lineWidth = 2;
            ctx.strokeRect(244, 236, 152, 64);
        }

        this._desenharImagem("estatua", 448, 328);
        this._desenharImagem("vaso", 528, 144);
        this._desenharImagem("cadeira", 264, 192);
        this._desenharImagem("cadeira", 344, 192);
        this._desenharImagem("mesa", 288, 192);
        this._desenharImagem("baul", 72, 144);
        this._desenharDicasBaus();

        ctx.fillStyle = "#2b1b10";
        ctx.fillRect(0, 392, 640, 88);
        ctx.fillStyle = "#7a5030";
        ctx.fillRect(0, 392, 640, 3);
        ctx.fillStyle = "rgba(255, 220, 160, 0.05)";
        ctx.fillRect(0, 398, 640, 1);
    }

    _desenharDicasBaus() {
        const ctx = this.ctx;
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "6px 'Press Start 2P', monospace";
        for (const bau of this.baus) {
            const centroX = bau.x + bau.largura / 2;
            const etiquetaY = bau.y + bau.altura + 9;
            ctx.fillStyle = "rgba(12, 18, 26, 0.78)";
            ctx.fillRect(centroX - 42, etiquetaY - 6, 84, 12);
            ctx.fillStyle = this.bauSobCursor === bau ? "#ffe67a" : "#d9eef5";
            ctx.fillText(bau.nome, centroX, etiquetaY);
            if (this.bauSobCursor === bau) {
                ctx.strokeStyle = "#ffe67a";
                ctx.lineWidth = 1;
                ctx.strokeRect(bau.x - 1, bau.y - 1, bau.largura + 2, bau.altura + 2);
            }
        }
        ctx.restore();
    }

    _desenharTapete() {
        const imagem = this.imagens.tapete;
        if (!imagem || !imagem.complete || imagem.naturalWidth === 0) return false;
        for (let y = 0; y < 3; y++) {
            for (let x = 0; x < 7; x++) {
                this.ctx.drawImage(imagem, 236 + x * 24, 232 + y * 24);
            }
        }
        return true;
    }

    _desenharEtiquetas() {
        const ctx = this.ctx;
        ctx.save();
        ctx.font = "7px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (const ator of this.atores) {
            if (!ator) continue;
            const texto = String(ator.nome || "").toUpperCase();
            const x = Math.round(ator.pixelX + 12);
            const y = Math.round(ator.pixelY + 30);
            ctx.fillStyle = "rgba(12, 18, 26, 0.8)";
            ctx.fillRect(x - 44, y - 7, 88, 13);
            ctx.fillStyle = ator.ehLider ? "#ffe67a" : (ator.naBase ? "#9fc8d8" : "#d9eef5");
            ctx.fillText(texto, x, y);
        }
        ctx.restore();
    }

    desenhar() {
        const ctx = this.ctx;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        if (this.modo !== "equipe") {
            if (this.cidade) this.cidade.desenhar();
            ctx.restore();
            return;
        }
        this._desenharSala();

        const ordem = this.atores.slice().sort((a, b) => a.pixelY - b.pixelY);
        for (const ator of ordem) {
            this.renderizador.desenharSombra(ator);
            this.renderizador.desenharPersonagem(ator);
        }
        this._desenharEtiquetas();
        if (window.menuBau && typeof window.menuBau.desenhar === "function") window.menuBau.desenhar(ctx);
        ctx.restore();
    }
}

window.LobbyCena = LobbyCena;
