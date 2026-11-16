// --- Menu Contextual UNDERFOOT (GROUND) — layout de referência do PMDO ("Descer Andar.png") ---
// Estilo fiel ao pipeline de menus do PMDO (9-patch MenuBG/MenuBorder do HUD da Bolsa) e
// à referência visual `Descer Andar.png` do projeto (painel GROUND estilo o PMDO original):
//
//   ┌───────────────────┐   ┌────────────────┐
//   │ Chão              │   │ ▶ Proceder     │
//   │   Stairs   ●      │   │   Sair         │
//   └───────────────────┘   └────────────────┘
//   ┌──────────────────────────────────────────┐
//   │ Stairs leading to the next floor. If you │
//   │ are on the final floor, you will escape  │
//   │ from the dungeon.                        │
//   └──────────────────────────────────────────┘
//
// O painel da esquerda mostra o tile sob o líder (título "Chão" em PT
// canônico + o nome do tile em inglês, como no PMDO).
// O painel do canto superior-direito lista as opções daquele tile —
// na escada: "Proceder" (desce para o próximo andar) e "Sair".
// O painel do rodapé mostra a descrição daquele tile (string canônica do PMDO).
//
// Controles (como no menu original):
//   W/S ou ↑/↓ navegam entre as opções do submenu
//   ENTER/F confirma a opção destacada
//   ESC ou "Sair" fecha sem agir
//
// O jogo pausa enquanto aberto (bloqueio total da entrada, como menuBolsaAberto).
//
// Canônico PMDO (strings da janela): MENU_GROUND_TITLE ("Ground"), MENU_GROUND_PROCEED,
// MENU_GROUND_GET, MENU_GROUND_CHECK, MENU_GROUND_TRIGGER; Desc/Name do stairs_go_down.json.
// Este menu hoje só abre na escada — outros SQMs (item com bolsa cheia) entram em
// contexto equivalente ("Pick Up"/"Sair") e armadilhas/evolução poderão ser
// incorporadas aqui sem mudar a moldura (itens 3 e 9 do ROADMAP).
class MenuGround extends window.MenuBolsa {
    constructor() {
        super();
        this.cursor = 0;          // índice da opção no submenu
        this.opcoes = [];         // opções canônicas do tile sob o líder
        this.contexto = null;     // 'escada' | 'item_cheio'
        this._itemDoContexto = null;
        this.aberto = false;
        window.menuGroundAberto = false;
    }

    // Abre o menu com as opções canônicas para o contexto atual
    //   contexto = 'escada'      → a lista canônica de stairs_go_down: [ PROCEDER, SAIR ]
    //   contexto = 'item_cheio'  → [ PICK UP ] (mesma moldura, a bolsa cheia bloqueou a coleta)
    abrir(contexto, item) {
        if (contexto === 'escada') {
            // Nome/Descrição em flexibilidade ao dump canônico (stairs_go_down.json)
            this._tileInfo = {
                titulo: 'Chão',
                item: 'Stairs',
                descricao: 'Stairs leading to the next floor. If you are on the final floor, you will escape from the dungeon.'
            };
            this.opcoes = [
                { rotulo: 'Proceder', acao: 'descer', destaque: true },
                { rotulo: 'Sair',     acao: 'sair'                      }
            ];
        } else if (contexto === 'item_cheio') {
            const nome = (item && item.nome) ? item.nome : 'Item';
            this._tileInfo = {
                titulo: 'Chão',
                item: nome,
                descricao: 'Pegar o item da telha (a bolsa está cheia — não poderá carregá-lo).'
            };
            this.opcoes = [
                { rotulo: 'Pick Up', acao: 'pegar', destaque: true },
                { rotulo: 'Sair',    acao: 'sair'                    }
            ];
            this._itemDoContexto = item || null;
        } else {
            return;
        }
        this.contexto = contexto;
        this.cursor = 0;
        this.aberto = true;
        window.menuGroundAberto = true;
        window.promptEscadaAtivo = false; // o menu substitui o prompt antigo
    }

    fechar() {
        this.aberto = false;
        window.menuGroundAberto = false;
        this.contexto = null;
        this.opcoes = [];
        this._itemDoContexto = null;
        this._tileInfo = null;
    }

    alternar() {
        this.aberto ? this.fechar() : this.abrir('escada');
    }

    moverCursor(dx, dy) {
        if (!this.opcoes.length) return;
        const total = this.opcoes.length;
        // W/S (↑↓) navegam entre as opções do submenu
        if (dy !== 0) {
            this.cursor = ((this.cursor + dy) % total + total) % total;
        } else if (dx !== 0) {
            // esquerda/direita também navegam (mesmo número pequeno de opções)
            this.cursor = ((this.cursor + dx) % total + total) % total;
        }
    }

    // ENTER/F: executa a ação da opção selecionada
    confirmar() {
        if (!this.aberto) return false;
        const opt = this.opcoes[this.cursor];
        if (!opt) return false;

        if (this.contexto === 'escada' && opt.acao === 'descer') {
            this.fechar();
            if (typeof window.descerAndar === 'function') window.descerAndar();
            return true;
        }
        if (this.contexto === 'item_cheio' && opt.acao === 'pegar') {
            const item = this._itemDoContexto;
            let pegou = false;
            if (window.itensChaoManager && typeof window.itensChaoManager.tentarPegarNoChao === 'function' && item) {
                pegou = window.itensChaoManager.tentarPegarNoChao(item);
            } else if (window.itensChaoManager && item) {
                window.hud?.enviarMensagemLog(`${window.player?.nome || 'Herói'} pegou ${item.nome || item.id}!`);
                pegou = true;
            }
            if (!pegou) {
                window.hud?.enviarMensagemLog(`${window.player?.nome || 'Herói'}: a bolsa está cheia!`);
            }
            this.fechar();
            return true;
        }
        if (opt.acao === 'sair') {
            this.fechar();
            return true;
        }
        return false;
    }

    // === Desenho (3 painéis 9-patch, moldura canônica do HUD da Bolsa) ===
    desenhar(ctx) {
        if (!this.aberto) return;
        this.cursorTick++;

        const larguraCanvas = ctx.canvas.width;
        const alturaCanvas = ctx.canvas.height;
        ctx.save();

        // Escurece levemente o mundo por trás (como stencil do menuBolsa)
        ctx.fillStyle = "rgba(3, 6, 16, 0.42)";
        ctx.fillRect(0, 0, larguraCanvas, alturaCanvas);

        // Layout:  painéis 3 colunas
        const pronto = this.imagensProntas();

        // Painel principal (Chão + nome do tile) — superior-esquerda
        const painelW = Math.min(380, larguraCanvas - 220);
        const painelH = 84;
        const painelX = 16;
        const painelY = 16;

        // Submenu (opções PROCEDER / SAIR) — superior-direita
        const subW = 190;
        const subH = 84;
        const subX = painelX + painelW + 10;
        const subY = painelY;

        // Rodapé (descrição do tile) — largura total embaixo
        const rodH = 92;
        const rodW = larguraCanvas - 32;
        const rodX = 16;
        const rodY = alturaCanvas - rodH - 12;

        // === Painel principal (Chão) ===
        if (pronto) {
            ctx.globalAlpha = 0.84;
            this.desenhar9Patch(ctx, this.img.bg, painelX, painelY, painelW, painelH, 0, 0);
            ctx.globalAlpha = 1;
        } else {
            this.desenharJanelaFallback(ctx, painelX, painelY, painelW, painelH);
        }

        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        ctx.font = "10px 'Press Start 2P', monospace";
        ctx.fillStyle = "#8fd3ff"; // azul-claro (título compacto)
        ctx.fillText(this._tileInfo ? this._tileInfo.titulo.toUpperCase() : "GROUND", painelX + 14, painelY + 16);

        // Item sob o líder (Tile atual)
        ctx.fillStyle = "#FFFFFF"; // branco — texto do item
        ctx.font = "12px 'Press Start 2P', monospace";
        ctx.fillText(this._tileInfo ? this._tileInfo.item : "?", painelX + 14, painelY + 44);

        // divisor abaixo do tile (canônico)
        if (pronto) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this.img.divisor, 0, 0, 1, 2, painelX + 14, painelY + 66, painelW - 28, 2);
        } else {
            ctx.strokeStyle = "rgba(140, 160, 220, 0.8)";
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(painelX + 14, painelY + 67); ctx.lineTo(painelX + painelW - 14, painelY + 67); ctx.stroke();
        }

        // === Submenu (opções) ===
        if (pronto) {
            ctx.globalAlpha = 0.84;
            this.desenhar9Patch(ctx, this.img.bg, subX, subY, subW, subH, 0, 0);
            ctx.globalAlpha = 1;
        } else {
            this.desenharJanelaFallback(ctx, subX, subY, subW, subH);
        }

        const listY = subY + 14;
        const rowH = 30;
        for (let i = 0; i < this.opcoes.length; i++) {
            const opt = this.opcoes[i];
            const ry = listY + i * rowH;
            const selecionado = i === this.cursor;

            if (selecionado) {
                ctx.fillStyle = "rgba(0, 255, 255, 0.14)"; // MenuChoice canônico
                ctx.fillRect(subX + 8, ry, subW - 16, rowH - 2);
            }

            ctx.textAlign = "left";
            ctx.font = "11px 'Press Start 2P', monospace";
            ctx.fillStyle = selecionado ? "#ffe67a" : "#FFFFFF"; // Proceder em amarelo (destaque)
            const seta = selecionado ? "▶ " : "  ";
            ctx.fillText(seta + opt.rotulo, subX + 16, ry + rowH / 2);

            // Cursor do PMDO piscando na linha selecionada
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

        // === Rodapé (descrição do Tile) ===
        if (pronto) {
            ctx.globalAlpha = 0.84;
            this.desenhar9Patch(ctx, this.img.bg, rodX, rodY, rodW, rodH, 0, 0);
            ctx.globalAlpha = 1;
        } else {
            this.desenharJanelaFallback(ctx, rodX, rodY, rodW, rodH);
        }

        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.font = "10px 'Press Start 2P', monospace";
        ctx.fillStyle = "#d7d7d7";

        // Quebra o texto da descrição (até 4 linhas de 48 chars)
        const desc = this._tileInfo ? this._tileInfo.descricao : "";
        const linhas = this._quebrarTexto(desc, 58, 4);
        for (let li = 0; li < linhas.length; li++) {
            ctx.fillText(linhas[li], rodX + 14, rodY + 10 + li * 16);
        }

        // Rodapé-teclas (compacto)
        ctx.textAlign = "center";
        ctx.font = "9px 'Press Start 2P', monospace";
        ctx.fillStyle = "#5f6b93";
        ctx.fillText("W/S: NAVEGAR  ENTER/F: CONFIRMAR  ESC: SAIR", rodX + rodW / 2, rodY + rodH - 14);

        // === Bordas 9-patch por cima (MenuBase.Draw: MenuBorder DEPOIS dos elementos) ===
        if (pronto) {
            const origemX = this.bordaEstilo * 24;
            const origemY = this.bordaFlash * 24;
            this.desenhar9Patch(ctx, this.img.borda, painelX, painelY, painelW, painelH, origemX, origemY);
            this.desenhar9Patch(ctx, this.img.borda, subX, subY, subW, subH, origemX, origemY);
            this.desenhar9Patch(ctx, this.img.borda, rodX, rodY, rodW, rodH, origemX, origemY);
        }

        ctx.restore();
    }

    // Quebra texto em linhas de até `maxChars`, até `maxLinhas`
    _quebrarTexto(texto, maxChars, maxLinhas) {
        if (!texto) return [];
        const palavras = texto.split(/\s+/).filter(Boolean);
        const linhas = [];
        let atual = "";
        for (const p of palavras) {
            const tent = atual ? (atual + " " + p) : p;
            if (tent.length <= maxChars) {
                atual = tent;
            } else {
                if (atual) linhas.push(atual);
                atual = p.length > maxChars ? this._truncar(p, maxChars) : p;
            }
            if (linhas.length >= maxLinhas) break;
        }
        if (atual && linhas.length < maxLinhas) linhas.push(atual);
        return linhas.slice(0, maxLinhas);
    }

    _truncar(s, m) {
        return (typeof this.truncarTexto === 'function') ? this.truncarTexto({ measureText: t => ({ width: t.length * 8 }) }, s, m * 8) : s.slice(0, m) + '…';
    }
}

window.MenuGround = MenuGround;
window.menuGround = new MenuGround();
window.menuGroundAberto = window.menuGround.aberto;
