// --- MINIMAP CANÔNICO PMDO (SEMPRE ATIVO + FOG OF WAR POR EXPLORAÇÃO) ---
// Quadrado lateral entre o canvas do jogo e o Dev Toolkit.
//
// Marcadores canônicos:
// - JOGADOR: pontinho BRANCO com borda preta, piscando (~2x por segundo)
// - ALIADOS: pontinho AMARELO
// - INIMIGOS: pontinho VERMELHO (somente em tiles já revelados)
// - ITENS: pontinho AZUL-CIANO
// - ARMADILHA RUIM: X vermelho
// - ESCADA: quadrado AZUL-CIANO com centro transparente
// - ARMADILHA BOA: um único pixel azul-ciano
//
// Fog of War canônico: só aparece o que o personagem já explorou.
// - Ao entrar em uma SALA: a sala inteira é revelada de uma vez (PMDO).
// - Em CORREDOR: revela apenas o SQM por onde o líder passa.
class MiniMapManager {
    constructor() {
        this.escala = 3; // 3 px por SQM (mapa 42x32 => 126x96 px)

        this.canvas = document.getElementById("minimap-canvas");
        this.ctx = this.canvas ? this.canvas.getContext("2d") : null;

        // Camada offscreen do chão revelado: pintada incrementalmente a cada
        // tile revelado (o desenho por frame apenas a copia por cima do fundo).
        this.camadaChao = document.createElement("canvas");
        this.ctxCamada = this.camadaChao.getContext("2d");

        this.tilesRevelados = new Set();
        this.refPlayerVisto = null;
        this.ultimoGridX = null;
        this.ultimoGridY = null;

        // Piscar do pontinho do jogador (~500ms por estado)
        this.acumuladorPiscar = 0;
        this.jogadorVisivel = true;
        this.ultimoTimestamp = 0;

        this._configurarDimensoes(42, 32);

        if (this.ctx) {
            this.ctx.imageSmoothingEnabled = false;
            this.iniciarLoop();
        }
    }

    _configurarDimensoes(largura, altura) {
        this.larguraMapa = largura;
        this.alturaMapa = altura;
        const pxLargura = largura * this.escala;
        const pxAltura = altura * this.escala;
        if (this.canvas) {
            this.canvas.width = pxLargura;
            this.canvas.height = pxAltura;
        }
        this.camadaChao.width = pxLargura;
        this.camadaChao.height = pxAltura;
        this.ctxCamada.imageSmoothingEnabled = false;
    }

    reiniciar() {
        // Nova partida detectada: limpa o fog of war e recalibra as dimensões
        this.tilesRevelados.clear();
        const largura = window.dungeon?.colunasGrid || 42;
        const altura = window.dungeon?.linhasGrid || 32;
        this._configurarDimensoes(largura, altura);
        this.ultimoGridX = null;
        this.ultimoGridY = null;
    }

    _pintarTileRevelado(x, y) {
        this.ctxCamada.fillStyle = "#8ba6c8"; // cinza-azulado claro do chão revelado
        this.ctxCamada.fillRect(x * this.escala, y * this.escala, this.escala, this.escala);
    }

    revelarTile(x, y) {
        const chave = `${x},${y}`;
        if (this.tilesRevelados.has(chave)) return;
        if (!window.dungeon?.isChao(x, y)) return;
        this.tilesRevelados.add(chave);
        this._pintarTileRevelado(x, y);
    }

    revelarSalaInteira(sala) {
        if (!sala) return;
        for (let y = sala.y; y < sala.y + sala.h; y++) {
            for (let x = sala.x; x < sala.x + sala.w; x++) {
                this.revelarTile(x, y);
            }
        }
    }

    atualizar(dtMs) {
        const jogador = window.player || window.player;
        if (!jogador || !window.dungeon || !window.jogoIniciado) return;

        // Nova partida (novo Player instanciado) => reinicia o fog of war
        if (this.refPlayerVisto !== jogador) {
            this.refPlayerVisto = jogador;
            this.reiniciar();
        }

        // Revela por onde o personagem passa:
        // - Em sala: revela a sala inteira de uma vez (comportamento PMDO)
        // - Em corredor: revela somente o SQM atual
        if (jogador.gridX !== this.ultimoGridX || jogador.gridY !== this.ultimoGridY) {
            this.ultimoGridX = jogador.gridX;
            this.ultimoGridY = jogador.gridY;

            const sala = typeof window.dungeon.obterSalaEm === "function"
                ? window.dungeon.obterSalaEm(jogador.gridX, jogador.gridY)
                : null;
            // MapDataStep.TileSight = Dark: revela só o FOV da equipe, não a sala inteira.
            if (window.visao && typeof window.visao.visiveisDaEquipe === "function" && window.visao.ehEscuro("tile")) {
                for (const chave of window.visao.visiveisDaEquipe("tile")) {
                    const [vx, vy] = chave.split(",").map(Number);
                    if (Number.isFinite(vx) && Number.isFinite(vy)) this.revelarTile(vx, vy);
                }
            } else if (sala) this.revelarSalaInteira(sala);
            else this.revelarTile(jogador.gridX, jogador.gridY);
        }

        // Piscar do pontinho do jogador (~2 piscadas por segundo)
        this.acumuladorPiscar += dtMs;
        if (this.acumuladorPiscar >= 500) {
            this.acumuladorPiscar -= 500;
            this.jogadorVisivel = !this.jogadorVisivel;
        }
    }

    // Canônico charge (ChargeOrReleaseEvent): o Pokémon fica oculto — nao aparece no minimap
    _ocultoPorCharge(entidade) {
        const st = entidade && entidade.statusAtual;
        if (!st) return false;
        const def = (typeof window !== "undefined" && window.STATUS_PMDO) ? window.STATUS_PMDO[st] : null;
        return !!(def && def.oculto);
    }

    // Marcador padrão de bolinha: contorno de 1px em volta do SQM + miolo colorido.
    // TODOS os pontinhos de entidades (jogador, aliados, inimigos e itens) usam
    // exatamente o mesmo tamanho de bolinha para leitura uniforme do minimap.
    // Borda: o JOGADOR usa contorno preto; aliados/inimigos/itens usam contorno
    // da MESMA COR do centro (realce da própria cor, como no PMDO).
    _desenharMarcador(gridX, gridY, cor, visivel = true, corBorda = null) {
        const px = gridX * this.escala;
        const py = gridY * this.escala;
        // Borda de 1 px em volta do SQM de 3x3 => 5x5 total
        this.ctx.fillStyle = corBorda || cor;
        this.ctx.fillRect(px - 1, py - 1, this.escala + 2, this.escala + 2);
        // Miolo colorido (pisca quando visivel = false recebe tom apagado)
        this.ctx.fillStyle = visivel ? cor : "#707880";
        this.ctx.fillRect(px, py, this.escala, this.escala);
    }

    desenhar() {
        if (!this.ctx) return;
        const escala = this.escala;

        // 1. Fundo escuro (áreas ainda não exploradas)
        this.ctx.fillStyle = "#10131c";
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 2. Chão revelado (camada incremental copiada por cima do fundo)
        this.ctx.drawImage(this.camadaChao, 0, 0);

        const jogador = window.player || window.player;

        // 3. ESCADA: quadrado azul-ciano com centro transparente
        //    (fonte futura: window.escadaGrid = { x, y })
        if (window.escadaGrid && Number.isFinite(window.escadaGrid.x)) {
            const px = window.escadaGrid.x * escala;
            const py = window.escadaGrid.y * escala;
            this.ctx.strokeStyle = "#3fd8e8";
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(px + 0.5, py + 0.5, escala - 1, escala - 1);
        }

        // 4. ITENS: bolinha azul-ciano no tamanho padrão — SÓ em tilesRevelados (fog-of-war canônico)
        if (Array.isArray(window.listaItens)) {
            for (const item of window.listaItens) {
                if (!item || !Number.isFinite(item.gridX)) continue;
                if (!this.tilesRevelados.has(`${item.gridX},${item.gridY}`)) continue; // invisível até ser revelado
                this._desenharMarcador(item.gridX, item.gridY, "#3fd8e8");
            }
        }

        // 5. ARMADILHAS (EffectTile): so aparecem apos revelacao e em tiles
        //    ja percorridos, como no minimapa canonico (DungeonScene.cs:1160).
        if (Array.isArray(window.listaArmadilhas)) {
            for (const armadilha of window.listaArmadilhas) {
                if (!armadilha || !Number.isFinite(armadilha.gridX)) continue;
                if (armadilha.revelada === false) continue;
                if (!this.tilesRevelados.has(`${armadilha.gridX},${armadilha.gridY}`)) continue;
                const px = armadilha.gridX * escala;
                const py = armadilha.gridY * escala;
                if (armadilha.ruim) {
                    // TRAP RUIM: X vermelho
                    this.ctx.strokeStyle = "#f85040";
                    this.ctx.lineWidth = 1;
                    this.ctx.beginPath();
                    this.ctx.moveTo(px + 0.5, py + 0.5); this.ctx.lineTo(px + escala - 0.5, py + escala - 0.5);
                    this.ctx.moveTo(px + escala - 0.5, py + 0.5); this.ctx.lineTo(px + 0.5, py + escala - 0.5);
                    this.ctx.stroke();
                } else {
                    // TRAP BOA: um único pixel azul-ciano no centro do SQM
                    this.ctx.fillStyle = "#3fd8e8";
                    this.ctx.fillRect(px + 1, py + 1, 1, 1);
                }
            }
        }

        // 6. ALIADOS: bolinha amarela no tamanho padrão (fonte futura: window.listaAliados)
        if (Array.isArray(window.listaAliados)) {
            for (const aliado of window.listaAliados) {
                if (!aliado || !Number.isFinite(aliado.gridX) || this._ocultoPorCharge(aliado)) continue;
                this._desenharMarcador(aliado.gridX, aliado.gridY, "#ffd800");
            }
        }

        // 7. INIMIGOS: bolinha vermelha no tamanho padrão — apenas se estiverem
        //    PERTO do líder (~8 SQMs) e em tiles já revelados (detecção PMDO)
        if (Array.isArray(window.listaInimigos) && jogador) {
            const ALCANCE_DETECCAO_INIMIGO = 8; // SQMs de proximidade do líder
            for (const inimigo of window.listaInimigos) {
                if (!inimigo || inimigo.estaMorrendo || this._ocultoPorCharge(inimigo)) continue;
                if (!this.tilesRevelados.has(`${inimigo.gridX},${inimigo.gridY}`)) continue;
                // CharSight = Dark: inimigo fora do FOV atual nao aparece, mesmo em tile ja explorado.
                if (window.visao && typeof window.visao.podeVer === "function"
                    && !window.visao.podeVer(jogador, inimigo, "char")) continue;
                const distancia = Math.hypot(inimigo.gridX - jogador.gridX, inimigo.gridY - jogador.gridY);
                if (distancia > ALCANCE_DETECCAO_INIMIGO) continue;
                this._desenharMarcador(inimigo.gridX, inimigo.gridY, "#f85040");
            }
        }

        // 8. JOGADOR: bolinha branca no tamanho padrão com BORDA PRETA, piscando (~2x por segundo)
        if (jogador && !this._ocultoPorCharge(jogador)) {
            this._desenharMarcador(jogador.gridX, jogador.gridY, "#ffffff", this.jogadorVisivel, "#000000");
        }
    }

    iniciarLoop() {
        const loop = (timestamp) => {
            const dt = this.ultimoTimestamp ? (timestamp - this.ultimoTimestamp) : 16.7;
            this.ultimoTimestamp = timestamp;
            this.atualizar(dt);
            this.desenhar();
            requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
    }
}
window.minimap = new MiniMapManager();
