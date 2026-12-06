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
    _opcaoDesativada(opt) {
        return !!(opt && opt.desativado);
    }

    _ajustarCursorParaOpcaoValida(direcao = 1) {
        if (!Array.isArray(this.opcoes) || !this.opcoes.length) {
            this.cursor = 0;
            return;
        }
        const total = this.opcoes.length;
        let idx = Math.max(0, Math.min(this.cursor, total - 1));
        if (!this._opcaoDesativada(this.opcoes[idx])) {
            this.cursor = idx;
            return;
        }
        const passo = direcao >= 0 ? 1 : -1;
        for (let i = 0; i < total; i++) {
            idx = (idx + passo + total) % total;
            if (!this._opcaoDesativada(this.opcoes[idx])) {
                this.cursor = idx;
                return;
            }
        }
        this.cursor = 0;
    }

    _garantirOffsetCursorVisivel() {
        const MAX_VISIVEIS = 10;
        if (typeof this._offset !== 'number') this._offset = 0;
        if (this.cursor < this._offset) this._offset = this.cursor;
        if (this.cursor >= this._offset + MAX_VISIVEIS) this._offset = this.cursor - MAX_VISIVEIS + 1;
        const maxOffset = Math.max(0, this.opcoes.length - MAX_VISIVEIS);
        this._offset = Math.max(0, Math.min(this._offset, maxOffset));
    }

    _opcaoDesativada(opt) {
        return !!(opt && opt.desativado);
    }

    _ajustarCursorParaOpcaoValida(direcao = 1) {
        if (!Array.isArray(this.opcoes) || !this.opcoes.length) {
            this.cursor = 0;
            return;
        }
        const total = this.opcoes.length;
        let idx = Math.max(0, Math.min(this.cursor, total - 1));
        if (!this._opcaoDesativada(this.opcoes[idx])) {
            this.cursor = idx;
            return;
        }
        const passo = direcao >= 0 ? 1 : -1;
        for (let i = 0; i < total; i++) {
            idx = (idx + passo + total) % total;
            if (!this._opcaoDesativada(this.opcoes[idx])) {
                this.cursor = idx;
                return;
            }
        }
        this.cursor = 0;
    }

    _garantirOffsetCursorVisivel() {
        const MAX_VISIVEIS = 10;
        if (typeof this._offset !== 'number') this._offset = 0;
        if (this.cursor < this._offset) this._offset = this.cursor;
        if (this.cursor >= this._offset + MAX_VISIVEIS) this._offset = this.cursor - MAX_VISIVEIS + 1;
        const maxOffset = Math.max(0, this.opcoes.length - MAX_VISIVEIS);
        this._offset = Math.max(0, Math.min(this._offset, maxOffset));
    }

    abrir(contexto, item) {
        this.aberto = true;
        window.menuGroundAberto = true;
        this.cursor = 0;
        this._offset = 0;
        this.contexto = contexto || 'escada';
        this.cursorTick = 0;
        this.bordaFlash = 0;
        this.bordaEstilo = 0;
        this._itemDoContexto = item || null;

        if (contexto === 'escada') {
            const sobe = window.dungeon?.direcaoEscadaAtual === 'subir';
            const z = window.zoneLoader?.obterDungeonSelecionada?.();
            const max = z ? window.zoneLoader?.maxAndarDaZona?.(z) : 0;
            const rotuloFim = window.rotuloAndarPMD ? window.rotuloAndarPMD(max || 1) : `B${max}F`;
            const noUltimoAndar = max > 0 && Number(window.andarAtual) >= max;
            const descricao = noUltimoAndar
                ? 'Escada de saída da dungeon.'
                : ((z && max > 0)
                    ? `Escada para o próximo andar. Esta dungeon termina no ${rotuloFim}.`
                    : 'Escada que leva para o próximo andar. Na jornada, os andares continuam em ciclo.');
            this._tileInfo = {
                titulo: 'Chão',
                item: 'Escada',
                descricao
            };
            this.opcoes = [
                { rotulo: sobe ? 'Subir' : 'Proceder', acao: 'usar', destaque: true },
                { rotulo: 'Sair', acao: 'sair' }
            ];
        } else if (contexto === 'item_chao') {
            const db = (item && item.id && window.ITENS_PMDO) ? window.ITENS_PMDO[item.id] : null;
            const nome = (window.obterNomeItemPorIdioma ? window.obterNomeItemPorIdioma(item) : (db ? ((db.nomePt && String(db.nomePt).trim()) || db.nomeEn || item.id) : ((item && (item.nome || item.id)) || 'Item')));
            const idItem = item && item.id ? String(item.id) : '';
            const comestivel = !!(window.itensChaoManager && typeof window.itensChaoManager.ehComestivel === 'function' && window.itensChaoManager.ehComestivel(idItem));
            this._tileInfo = {
                titulo: 'Chão',
                item: nome,
                descricao: 'Escolha o que fazer com o item no chão.'
            };
            // Canônico PMDO (ItemUnderfootMenu): Pick Up, Replace, Use/Eat, Hold, Throw, Info.
            // POMD adapta: Pegar, Comer (se aplicável), Dar, Lançar, Largar.
            const opcoesChao = [{ rotulo: 'Pegar', acao: 'pegar', destaque: true }];
            if (comestivel) opcoesChao.push({ rotulo: 'Comer', acao: 'comer' });
            opcoesChao.push({ rotulo: 'Dar', acao: 'dar', desativado: true });
            opcoesChao.push({ rotulo: 'Lançar', acao: 'lancar' });
            opcoesChao.push({ rotulo: 'Largar', acao: 'largar' });
            this.opcoes = opcoesChao;
                } else if (contexto === 'item_loja') {
            const db = (item && item.id && window.ITENS_PMDO) ? window.ITENS_PMDO[item.id] : null;
            const nome = (window.obterNomeItemPorIdioma ? window.obterNomeItemPorIdioma(item) : (db ? ((db.nomePt && String(db.nomePt).trim()) || db.nomeEn || item.id) : ((item && (item.nome || item.id)) || 'Item')));
            const preco = Math.max(0, Number(item?.price || item?.shopPrice) || 0);
            this._tileInfo = {
                titulo: 'Loja',
                item: nome,
                descricao: preco > 0 ? `Item da loja por ${preco} ouro. Pegue e fale com o Kecleon para pagar.` : 'Item da loja.'
            };
            this.opcoes = [
                { rotulo: 'Pegar', acao: 'pegar', destaque: true },
                { rotulo: 'Sair', acao: 'sair' }
            ];
        } else if (contexto === 'item_cheio') {
            const db = (item && item.id && window.ITENS_PMDO) ? window.ITENS_PMDO[item.id] : null;
            const nome = (window.obterNomeItemPorIdioma ? window.obterNomeItemPorIdioma(item) : (db ? ((db.nomePt && String(db.nomePt).trim()) || db.nomeEn || item.id) : ((item && (item.nome || item.id)) || 'Item')));
            const idItem = item && item.id ? String(item.id) : '';
            const podeLancar = !!(window.itensChaoManager && typeof window.itensChaoManager.podeLancarInventario === 'function' && window.itensChaoManager.podeLancarInventario(idItem));
            const comestivel = !!(window.itensChaoManager && typeof window.itensChaoManager.podeComerInventario === 'function'
                ? window.itensChaoManager.podeComerInventario(idItem)
                : (typeof window.itensChaoManager?.ehComestivel === 'function' && window.itensChaoManager.ehComestivel(idItem)));
            this._tileInfo = {
                titulo: 'Bolsa Cheia',
                item: nome,
                descricao: 'A bolsa esta cheia - escolha o que fazer com o item no chao.'
            };
            const opcoes = [];
            if (podeLancar) opcoes.push({ rotulo: 'Lancar', acao: 'lancar', destaque: true });
            if (comestivel) opcoes.push({ rotulo: 'Comer', acao: 'comer', destaque: !podeLancar });
            opcoes.push({ rotulo: 'Substituir', acao: 'substituir' });
            opcoes.push({ rotulo: 'Sair', acao: 'sair' });
            this.opcoes = opcoes;
        } else if (contexto === 'substituir') {
            const db = (item && item.id && window.ITENS_PMDO) ? window.ITENS_PMDO[item.id] : null;
            const nome = (window.obterNomeItemPorIdioma ? window.obterNomeItemPorIdioma(item) : (db ? ((db.nomePt && String(db.nomePt).trim()) || db.nomeEn || item.id) : ((item && (item.nome || item.id)) || 'Item')));
            this._tileInfo = {
                titulo: 'Substituir',
                item: nome,
                descricao: 'Escolha o item da bolsa que será substituido pelo item no chão.'
            };
            const bolsa = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
            const getNome = (it) => (window.menuBolsa && typeof window.menuBolsa.obterNomeItem === 'function') ? window.menuBolsa.obterNomeItem(it) : (it.nome || it.id || 'Item');
            const opcoes = [];
            for (let i = 0; i < bolsa.length; i++) {
                const it = bolsa[i];
                const qtd = (it.qtd != null ? it.qtd : 1);
                opcoes.push({ rotulo: getNome(it) + (qtd > 1 ? ' x' + qtd : ''), acao: 'trocar_' + i });
            }
            if (!opcoes.length) opcoes.push({ rotulo: '(bolsa vazia)', acao: 'voltar' });
            opcoes.push({ rotulo: 'Voltar', acao: 'voltar' });
            this.opcoes = opcoes;
        } else {
            this._tileInfo = { titulo: 'Chão', item: 'Nada', descricao: '' };
            this.opcoes = [{ rotulo: 'Sair', acao: 'sair' }];
        }

        // Canônico PMDO (ItemUnderfootMenu): dinheiro no chão mostra apenas
        // Coletar/Pegar e Sair; demais opções (Substituir, Comer/Usar, Segurar,
        // Lançar) só aparecem para itens não-dinheiro.
        const ehDinheiroChao = !!(this._itemDoContexto && (this._itemDoContexto.isMoney || this._itemDoContexto.id === 'money'));
        if (ehDinheiroChao && this.contexto !== 'escada') {
            this._tileInfo = {
                titulo: 'Chão',
                item: (Math.max(1, Number(this._itemDoContexto.amount) || 0)) + ' Poke',
                descricao: 'Dinheiro no chão. Escolha coletar ou sair.'
            };
            this.opcoes = [
                { rotulo: 'Pegar', acao: 'pegar', destaque: true },
                { rotulo: 'Sair', acao: 'sair' }
            ];
        }

        this._ajustarCursorParaOpcaoValida(1);
        this._garantirOffsetCursorVisivel();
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
        if (dy !== 0) {
            const passo = dy > 0 ? 1 : -1;
            let tentativas = 0;
            do {
                this.cursor = (this.cursor + passo + total) % total;
                tentativas++;
            } while (this._opcaoDesativada(this.opcoes[this.cursor]) && tentativas < total);
        }
        this._garantirOffsetCursorVisivel();
        this.cursorTick = 0;
    }

    // ENTER/F: executa a ação da opção selecionada
    confirmar() {
        if (!this.aberto) return false;
        const opt = this.opcoes[this.cursor];
        if (!opt || this._opcaoDesativada(opt)) return false;

        if (this.contexto === 'escada' && (opt.acao === 'usar' || opt.acao === 'descer')) {
            this.fechar();
            if (typeof window.usarEscada === 'function') window.usarEscada();
            else if (typeof window.descerAndar === 'function') window.descerAndar();
            return true;
        }

        if (this.contexto === 'item_cheio' && opt.acao === 'lancar') {
            const item = this._itemDoContexto;
            const idItem = item && item.id ? String(item.id) : '';
            const nome = (item && item.nome) ? item.nome : (item && item.id) || 'item';
            const podeLancar = !!(window.itensChaoManager && typeof window.itensChaoManager.podeLancarInventario === 'function' && window.itensChaoManager.podeLancarInventario(idItem));
            if (!podeLancar) {
                window.hud?.enviarMensagemLog?.(` <b>${nome}</b> nao pode ser lancado.`);
                return false;
            }
            let sumiu = true;
            if (window.itensChaoManager && typeof window.itensChaoManager.removerDoChao === 'function') {
                try { sumiu = window.itensChaoManager.removerDoChao(item) !== false; } catch (_) { sumiu = false; }
            }
            if (!sumiu) {
                window.hud?.enviarMensagemLog?.(` Nao foi possivel lancar <b>${nome}</b>.`);
                return false;
            }
            let lancou = false;
            try {
                const atorItem = window.obterAtorControlado?.() || window.player;
                lancou = !!window.itensChaoManager.usarItemArremessado(atorItem, idItem, { naoConsumirInventario: true });
            } catch (_) { lancou = false; }
            if (!lancou) {
                // Falhou ao lancar: devolve o item ao chao para nao perder.
                try { window.itensChaoManager.largarItemNoChao(item.x, item.y, idItem); } catch (_) {}
                window.hud?.enviarMensagemLog?.(` <b>${nome}</b> nao pode ser lancado agora.`);
                return false;
            }
            this.fechar();
            return true;
        }

        if (this.contexto === 'item_chao' && opt.acao === 'lancar') {
            const item = this._itemDoContexto;
            const nome = (item && item.nome) ? item.nome : (item && item.id) || 'item';
            let sumiu = true;
            if (window.itensChaoManager && typeof window.itensChaoManager.removerDoChao === 'function') {
                try { sumiu = window.itensChaoManager.removerDoChao(item) !== false; } catch (_) { sumiu = false; }
            }
            window.hud?.enviarMensagemLog(` <b>${nome}</b> foi lancado fora da masmorra${sumiu ? '.' : '!'}`);
            this.fechar();
            return true;
        }

        const ehDinheiroChao = !!(this._itemDoContexto && (this._itemDoContexto.isMoney || this._itemDoContexto.id === 'money'));
        if ((this.contexto === 'item_chao' || this.contexto === 'item_cheio' || this.contexto === 'item_loja' || ehDinheiroChao) && opt.acao === 'pegar') {
            const item = this._itemDoContexto;
            let pegou = false;
            if (window.itensChaoManager && typeof window.itensChaoManager.tentarPegarNoChao === 'function') {
                try { pegou = !!window.itensChaoManager.tentarPegarNoChao(item); } catch (_) { pegou = false; }
            } else if (window.itensChaoManager && typeof window.itensChaoManager.tentarColetarNo === 'function' && item) {
                try { pegou = !!window.itensChaoManager.tentarColetarNo(item.x, item.y, { naoAbrirMenu: true }); } catch (_) { pegou = false; }
            }
            if (pegou) this.fechar();
            return !!pegou;
        }

        if (this.contexto === 'item_loja' && opt.acao === 'roubar') {
            const item = this._itemDoContexto;
            let roubou = false;
            if (window.itensChaoManager && typeof window.itensChaoManager.tentarRoubarItemLoja === 'function') {
                try { roubou = !!window.itensChaoManager.tentarRoubarItemLoja(item); } catch (_) { roubou = false; }
            }
            if (roubou) this.fechar();
            return !!roubou;
        }

        if ((this.contexto === 'item_chao' || this.contexto === 'item_cheio') && opt.acao === 'comer') {
            const item = this._itemDoContexto;
            let comeu = false;
            if (window.itensChaoManager && typeof window.itensChaoManager.consumirItemDoChao === 'function') {
                try { comeu = !!window.itensChaoManager.consumirItemDoChao(item); } catch (_) { comeu = false; }
            }
            if (comeu) this.fechar();
            return !!comeu;
        }

        if (this.contexto === 'item_chao' && opt.acao === 'largar') {
            this.fechar();
            return true;
        }

        if (this.contexto === 'item_chao' && opt.acao === 'dar') {
            window.hud?.enviarMensagemLog(' Ainda não é possível dar itens.');
            return false;
        }

        if (this.contexto === 'item_cheio' && opt.acao === 'substituir') {
            this.abrir('substituir', this._itemDoContexto);
            return true;
        }

        if (this.contexto === 'substituir' && typeof opt.acao === 'string' && opt.acao.indexOf('trocar_') === 0) {
            const idx = Number(opt.acao.split('_')[1]);
            const bolsa = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
            const alvo = Number.isFinite(idx) ? bolsa[idx] : null;
            const item = this._itemDoContexto;
            const nomeChao = (item && item.nome) ? item.nome : (item && item.id) || 'item';
            if (alvo && item) {
                const nomeBolsa = (window.menuBolsa && typeof window.menuBolsa.obterNomeItem === 'function') ? window.menuBolsa.obterNomeItem(alvo) : (alvo.nome || alvo.id);
                const alvoId = alvo.id;
                const alvoSprite = alvo.sprite;
                const dropX = Number.isFinite(item.x) ? item.x : (Number.isFinite(item.gridX) ? item.gridX : null);
                const dropY = Number.isFinite(item.y) ? item.y : (Number.isFinite(item.gridY) ? item.gridY : null);
                try { window.itensChaoManager.removerDoInventario(alvoId, 1); } catch (_) {}
                let entrou = false;
                try { entrou = !!window.itensChaoManager.adicionarAoInventario(item.id, 1); } catch (_) {}
                let sumiuChao = true;
                try { sumiuChao = window.itensChaoManager.removerDoChao(item) !== false; } catch (_) { sumiuChao = false; }
                let caiuNoChao = false;
                if (sumiuChao && dropX !== null && dropY !== null) {
                    try {
                        // Devolve o item da bolsa ao chao no mesmo SQM (swap 1x1).
                        caiuNoChao = !!window.itensChaoManager.largarItemNoChao(dropX, dropY, alvoId);
                        if (!caiuNoChao && Array.isArray(window.itensChaoManager.itens)) {
                            const db = (window.ITENS_PMDO && window.ITENS_PMDO[alvoId]) || null;
                            window.itensChaoManager.itens.push({ id: String(alvoId), sprite: alvoSprite || (db && db.sprite) || '', x: dropX, y: dropY, gridX: dropX, gridY: dropY });
                            caiuNoChao = true;
                        }
                    } catch (_) {}
                }
                window.hud?.enviarMensagemLog?.(` Trocou <b>${nomeBolsa}</b> por <b>${nomeChao}</b>${caiuNoChao ? ' (item da bolsa caiu no chao).' : (entrou ? '.' : '!')}`);
            }
            this.fechar();
            return true;
        }

        if (this.contexto === 'substituir' && opt.acao === 'voltar') {
            this.abrir('item_cheio', this._itemDoContexto);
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

        // Escurece o mundo por trás (padrao MenuBase.Draw)
        ctx.fillStyle = "rgba(3, 6, 16, 0.52)";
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
        // Altura dinamica: mostra ate 10 opcoes por vez (janela com offset)
        const MAX_VISIVEIS = 10;
        if (typeof this._offset !== 'number') this._offset = 0;
        const inicio = Math.max(0, Math.min(this._offset, Math.max(0, this.opcoes.length - 1)));
        const fim = Math.min(inicio + MAX_VISIVEIS, this.opcoes.length);
        const visiveis = this.opcoes.slice(inicio, fim);
        const subH = 24 + visiveis.length * 30;
        const subX = painelX + painelW + 10;
        const subY = painelY;

        // Rodapé (descrição do tile) — largura total embaixo
        const rodH = 92;
        const rodW = larguraCanvas - 32;
        const rodX = 16;
        const rodY = alturaCanvas - rodH - 12;

        // === Painel principal (Chão) ===
        if (pronto) {
            ctx.globalAlpha = 0.78;
            this.desenhar9Patch(ctx, this.img.bg, painelX, painelY, painelW, painelH, 0, 0);
            ctx.globalAlpha = 1;
        } else {
            this.desenharJanelaFallback(ctx, painelX, painelY, painelW, painelH);
        }

        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        ctx.font = "10px 'Press Start 2P', monospace";
        ctx.fillStyle = "#FFCEFF";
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
            ctx.globalAlpha = 0.78;
            this.desenhar9Patch(ctx, this.img.bg, subX, subY, subW, subH, 0, 0);
            ctx.globalAlpha = 1;
        } else {
            this.desenharJanelaFallback(ctx, subX, subY, subW, subH);
        }

        const listY = subY + 14;
        const rowH = 30;
        for (let i = inicio; i < fim; i++) {
            const opt = this.opcoes[i];
            const ry = listY + (i - inicio) * rowH;
            const selecionado = i === this.cursor;

            if (selecionado) {
                ctx.fillStyle = "rgba(0, 255, 255, 0.14)"; // MenuChoice canônico
                ctx.fillRect(subX + 8, ry, subW - 16, rowH - 2);
            }

            const desativado = !!opt.desativado;
            ctx.textAlign = "left";
            ctx.font = "11px 'Press Start 2P', monospace";
            if (desativado) {
                ctx.fillStyle = selecionado ? "#8f8f8f" : "#666666";
            } else {
                ctx.fillStyle = selecionado ? "#ffe67a" : "#FFFFFF";
            }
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
            ctx.globalAlpha = 0.78;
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
            const refBorda = (typeof window !== "undefined" && window.menuBolsa) ? window.menuBolsa : this;
            const origemX = (Math.max(0, Math.min(4, Math.trunc(Number(refBorda.bordaEstilo ?? this.bordaEstilo) || 0)))) * 24;
            const origemY = (Math.max(0, Math.min(2, Math.trunc(Number(refBorda.bordaFlash ?? this.bordaFlash) || 0)))) * 24;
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
