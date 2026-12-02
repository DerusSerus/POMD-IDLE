// --- MENU DE PAUSA — Esc sem nada na tela (canônico RogueEssence/Menu/MainMenu.cs) ---
// No PMDO, EngineServiceEvents.MenuButtonPressed só abre MainMenu quando nenhum menu
// está na pilha; MainMenu.SetupChoices monta Skills/Inventory/Tactics/Team/Ground/Others.
// Aqui a pilha é reduzida a BOLSA, TIME, MOVES, TATICAS, OPCOES, FUGIR e SAIR.
//
// FUGIR = saida da dungeon sem exigir item. Aplica a penalidade canonica de abandono
// (metade dos itens e do ouro) e preserva o checkpoint do andar ja com a perda registrada.
// SAIR = apenas fecha o menu e continua no andar atual; nao sai da dungeon e nao perde nada.
// O Orbe de Fuga usado pela bolsa segue o resultado Escaped canonico (sem penalidade).
//
// Cabeçalho mostra DUNGEON/JORNADA, o nome da zona ativa e o andar (BnF), para o
// jogador saber qual mapa escolheu mesmo depois de descer muitos andares.
// Moldura 9-patch e cursor piscante reaproveitados de MenuBolsa (MenuBG/MenuBorder).
class MenuPausa extends window.MenuBolsa {
    constructor() {
        super();
        this.aberto = false;
        this.cursor = 0;
        this.subtela = null;       // null | 'time' | 'taticas' | 'opcoes'
        this.cursorSub = 0;
        this.aviso = '';
        this.avisoAte = 0;
        this.cursorTick = 0;
        window.menuPausaAberto = false;
    }

    get opcoes() {
        // Ordem alinhada ao canônico PMDO (MainMenu): Golpes, Itens, Táticas, Equipe, Chão, Outros, Sair/Descansar.
        const itens = [
            { rotulo: 'GOLPES', acao: 'moves', desc: 'Abre os golpes e os slots do lider.' },
            { rotulo: 'ITENS', acao: 'bolsa', desc: 'Abre a bolsa da equipe.' },
            { rotulo: 'TATICAS', acao: 'taticas', desc: 'Altera a tatica de cada aliado da equipe.' },
            { rotulo: 'EQUIPE', acao: 'time', desc: 'Mostra o lider e os aliados vivos.' },
        ];
        // Canônico PMDO (MainMenu): Ground aparece quando há item/tile interativo sob os pés.
        if (this._temInteracaoChao()) {
            itens.push({ rotulo: 'CHAO', acao: 'chao', desc: 'Interage com o item ou tile sob os pes do lider.' });
        }
        itens.push(
            { rotulo: 'OUTROS', acao: 'opcoes', desc: 'Configuracoes e opcoes do jogo.' },
            { rotulo: 'FUGIR', acao: 'fugir', desc: 'Sai da dungeon e perde metade dos itens e do ouro.' },
            { rotulo: 'SAIR', acao: 'sair', desc: 'Fecha este menu e continua no andar atual.' }
        );
        return itens;
    }

    get opcoesSub() {
        // Referência PMD: menu "Táticas" com linha Todos + membros e colunas Nome | ► | Tática.
        if (this.subtela === 'taticas') {
            const membros = this.obterMembrosEquipe();
            const taticaTodos = this._nomeTaticaTodos(membros);
            const itens = [{
                rotulo: `TODOS: ${taticaTodos.toUpperCase()}`,
                nomeLabel: 'Todos:',
                taticaLabel: taticaTodos,
                desc: 'Aplica a mesma tatica a todos os aliados. ENTER ou A/D alterna.',
                lider: false,
                ator: null,
                todos: true,
                acao: 'tatica'
            }];
            for (const m of membros) {
                const tatica = this._nomeTatica(m.ator);
                itens.push({
                    rotulo: `${String(m.nome || (m.lider ? 'LIDER' : 'ALIADO')).toUpperCase()}: ${tatica.toUpperCase()}`,
                    nomeLabel: `${String(m.nome || (m.lider ? 'Lider' : 'Aliado'))}:`,
                    taticaLabel: tatica,
                    desc: m.lider
                        ? 'O lider comanda a equipe. Sua tatica fica fixa neste menu.'
                        : `Tatica atual: ${tatica}. ENTER ou A/D alterna para a proxima.`,
                    lider: !!m.lider,
                    ator: m.ator,
                    todos: false,
                    acao: 'tatica'
                });
            }
            itens.push({ rotulo: 'VOLTAR', acao: 'voltar', desc: 'Volta ao menu de pausa.', nomeLabel: 'Voltar', taticaLabel: '' });
            return itens;
        }
        if (this.subtela === 'moves') {
            const membros = this.obterMembrosEquipe();
            const itens = membros.map((m, idx) => ({
                rotulo: String(m.nome || (m.lider ? 'LIDER' : 'ALIADO')).toUpperCase(),
                desc: m.lider ? 'Abrir golpes do lider.' : 'Abrir golpes e configurar IA deste aliado.',
                lider: !!m.lider,
                ator: m.ator,
                membroIndex: idx,
                acao: 'abrir_golpes_membro'
            }));
            itens.push({ rotulo: 'VOLTAR', acao: 'voltar', desc: 'Volta ao menu de pausa.' });
            return itens;
        }
        if (this.subtela === 'opcoes') {
            return [
                { rotulo: 'MODO AUTOMATICO', acao: 'modo', desc: 'Liga ou desliga o loop de exploracao automatica.' },
                { rotulo: 'CONTROLAR EQUIPE', acao: 'equipe', desc: 'Liga ou desliga o turno manual dos quatro membros.' },
                { rotulo: `IDIOMA: ${(window.idiomaItens === 'en') ? 'EN' : 'PT'}`, acao: 'idioma', desc: 'Alterna os nomes dos itens entre PT e EN.' },
                { rotulo: `BORDA: ${this._nomeBordaAtual()}`, acao: 'borda', desc: 'Alterna a moldura do menu entre as 15 variantes do MenuBorder.png.' },
                { rotulo: 'VOLTAR', acao: 'voltar', desc: 'Volta ao menu de pausa.' }
            ];
        }
        return [];
    }

    // Nome da variante atual da moldura, reaproveitando o estado do MenuBolsa
    // (BorderStyle 0..4 e BorderFlash 0..2, conforme MenuBase.cs).
    _nomeBordaAtual() {
        const bolsa = window.menuBolsa;
        if (!bolsa || typeof bolsa.ciclarBorda !== 'function') return 'INDISPONIVEL';
        const nomes = Array.isArray(bolsa.nomesBorda) ? bolsa.nomesBorda : [];
        const indice = (Number(bolsa.bordaFlash) || 0) * 5 + (Number(bolsa.bordaEstilo) || 0);
        return nomes[indice] ? String(nomes[indice]).toUpperCase() : `VARIANTE ${indice + 1}`;
    }

    // Nome da tatica atual do aliado, reaproveitando AITactic (mesma fonte dos logs T/Y).
    _nomeTatica(ator) {
        const id = ator && (ator.taticaId || (ator.tatica && ator.tatica.id)) || 'stick_together';
        const info = (window.AITactic && typeof window.AITactic.obterTaticaEquipe === 'function')
            ? window.AITactic.obterTaticaEquipe(id) : null;
        return info && info.nome ? info.nome : String(id);
    }

    _nomeTaticaTodos(membros) {
        const aliados = (Array.isArray(membros) ? membros : []).filter(m => m && !m.lider && m.ator);
        if (aliados.length === 0) return '---';
        const ids = aliados.map(m => String(m.ator.taticaId || (m.ator.tatica && m.ator.tatica.id) || 'stick_together').toLowerCase());
        const todosIguais = ids.every(id => id === ids[0]);
        if (!todosIguais) return '---';
        return this._nomeTatica(aliados[0].ator);
    }

    _alternarTaticaTodos(delta) {
        const membros = this.obterMembrosEquipe().filter(m => m && !m.lider && m.ator);
        if (membros.length === 0) return false;
        const ids = membros.map(m => String(m.ator.taticaId || (m.ator.tatica && m.ator.tatica.id) || 'stick_together').toLowerCase());
        const baseId = ids.every(id => id === ids[0]) ? ids[0] : 'stick_together';
        const prox = (window.AITactic && typeof window.AITactic.ciclarTaticaEquipe === 'function')
            ? window.AITactic.ciclarTaticaEquipe(baseId, delta) : null;
        if (!prox) return false;
        for (const m of membros) this._alternarTaticaDe(m.ator, 0, prox.id);
        window.hud?.enviarMensagemLog?.(` Tatica de todos: <b>${prox.nome}</b>`);
        return true;
    }

    // Alterna a tatica do aliado usando a ordem estavel de AITactic.ciclarTaticaEquipe.
    _alternarTaticaDe(ator, delta, idForcado = null) {
        if (!ator) return false;
        const idAtual = ator.taticaId || (ator.tatica && ator.tatica.id) || 'stick_together';
        const prox = idForcado
            ? ((window.AITactic && typeof window.AITactic.obterTaticaEquipe === 'function')
                ? (window.AITactic.obterTaticaEquipe(idForcado) || { id: idForcado, nome: idForcado, tatica: null })
                : { id: idForcado, nome: idForcado, tatica: null })
            : ((window.AITactic && typeof window.AITactic.ciclarTaticaEquipe === 'function')
                ? window.AITactic.ciclarTaticaEquipe(idAtual, delta) : null);
        if (!prox) return false;
        if (typeof window.definirTaticaAliado === 'function') {
            return window.definirTaticaAliado(ator, prox.id) !== false;
        }
        ator.taticaId = prox.id;
        ator.tatica = prox.tatica || ator.tatica;
        ator.ultimaAcaoIA = null;
        if (!idForcado) window.hud?.enviarMensagemLog?.(` Tatica de <b>${ator.nome}</b>: <b>${prox.nome}</b>`);
        return true;
    }

    _alternarTaticaSelecionada(delta) {
        const opt = this.opcoesSub[this.cursorSub];
        if (!opt) return false;
        if (opt.todos) return this._alternarTaticaTodos(delta);
        if (!opt.ator || opt.lider) {
            this.mostrarAviso('Escolha "Todos" ou um aliado para alternar a tatica.');
            return false;
        }
        return this._alternarTaticaDe(opt.ator, delta);
    }

    // Mantem o atalho T/Y em sincronia com o aliado destacado no menu.
    _sincronizarAliadoTatica() {
        const opt = this.opcoesSub[this.cursorSub];
        if (!opt || !opt.ator || opt.lider) return;
        if (typeof window._aliadosVivosTatica !== 'function') return;
        const idx = window._aliadosVivosTatica().indexOf(opt.ator);
        if (idx >= 0) window.indiceAliadoTaticaSelecionado = idx;
    }

    // Nenhum overlord: o Menu so abre quando nenhum outro menu/prompt esta na tela.
    temOutraTela() {
        if (window.menuGroundAberto || window.menuBolsaAberto || window.menuHabilidadesAberto) return true;
        if (window.levelUpAberto || window.promptEscadaAtivo || window.descendoAndar) return true;
        if (window.skillWheel && window.skillWheel.visivel) return true;
        return false;
    }

    // Zona fixa (dungeon escolhida) ou zona do tema do andar atual (jornada).
    obterInfoDungeon() {
        const andar = Math.max(1, Number(window.andarAtual) || 1);
        const selecionada = window.zoneLoader && typeof window.zoneLoader.obterDungeonSelecionada === 'function'
            ? window.zoneLoader.obterDungeonSelecionada() : null;
        const zona = selecionada
            || (window.zoneLoader && typeof window.zoneLoader.zonaDoAndar === 'function'
                ? window.zoneLoader.zonaDoAndar(andar) : null);
        const nome = zona && zona.nome ? String(zona.nome) : 'DUNGEON';
        return { nome, andar, tipo: selecionada ? 'DUNGEON' : 'JORNADA' };
    }

    abrir() {
        if (this.aberto || !window.jogoIniciado) return false;
        if (this.temOutraTela()) return false;
        this.aberto = true;
        window.menuPausaAberto = true;
        this.cursor = 0;
        this.subtela = null;
        this.cursorSub = 0;
        this.aviso = '';
        this.avisoAte = 0;
        const ctrl = window.engineControles;
        if (ctrl && typeof ctrl.cancelarCorridaLivre === 'function') ctrl.cancelarCorridaLivre('menu_pausa');
        if (ctrl) ctrl.teclasPressionadas = {};
        return true;
    }

    fechar() {
        this.aberto = false;
        window.menuPausaAberto = false;
        this.subtela = null;
        this.cursorSub = 0;
        this.aviso = '';
    }

    alternar() {
        if (this.aberto) { this.fechar(); return false; }
        return this.abrir();
    }

    // ESC dentro do menu volta de submenu; no menu principal, fecha.
    voltar() {
        if (!this.aberto) return false;
        if (this.subtela) {
            this.subtela = null;
            this.cursorSub = 0;
            return true;
        }
        this.fechar();
        return true;
    }

    moverCursor(dx, dy) {
        if (!this.aberto) return;
        if (this.subtela === 'taticas' && dx !== 0 && dy === 0) {
            this._alternarTaticaSelecionada(dx > 0 ? 1 : -1);
            return;
        }
        if (dy === 0) return;
        if (this.subtela === 'time') {
            const total = this.obterMembrosEquipe().length;
            if (total > 0) this.cursorSub = (this.cursorSub + (dy > 0 ? 1 : -1) + total) % total;
        } else if (this.subtela) {
            const total = this.opcoesSub.length;
            if (total > 0) this.cursorSub = (this.cursorSub + (dy > 0 ? 1 : -1) + total) % total;
        } else {
            const total = this.opcoes.length;
            this.cursor = (this.cursor + (dy > 0 ? 1 : -1) + total) % total;
        }
        if (this.subtela === 'taticas') this._sincronizarAliadoTatica();
        this.cursorTick = 0;
    }

    _temInteracaoChao() {
        const ator = window.obterAtorControlado?.() || window.player;
        if (!ator) return false;
        const gx = ator.gridX, gy = ator.gridY;
        if (window.dungeon && typeof window.dungeon.ehEscada === 'function' && window.dungeon.ehEscada(gx, gy)) return true;
        if (window.itensChaoManager && typeof window.itensChaoManager.obterItemEm === 'function' && window.itensChaoManager.obterItemEm(gx, gy)) return true;
        return false;
    }

    _abrirMenuChao() {
        const ator = window.obterAtorControlado?.() || window.player;
        if (!ator || !window.menuGround || typeof window.menuGround.abrir !== 'function') return;
        const gx = ator.gridX, gy = ator.gridY;
        this.fechar();
        if (window.dungeon && typeof window.dungeon.ehEscada === 'function' && window.dungeon.ehEscada(gx, gy)) {
            window.menuGround.abrir('escada');
            return;
        }
        const itemChao = window.itensChaoManager?.obterItemEm?.(gx, gy);
        if (!itemChao) return;
        const shop = window.shopSystem;
        const precoLoja = (shop && !shop.thief) ? Math.max(0, Number(itemChao.price || itemChao.shopPrice) || 0) : 0;
        if (precoLoja > 0) {
            window.menuGround.abrir('item_loja', itemChao);
            return;
        }
        const cheio = typeof window.itensChaoManager.inventarioCheio === 'function'
            ? window.itensChaoManager.inventarioCheio()
            : (Array.isArray(window.inventarioJogador) && window.menuBolsa && window.inventarioJogador.length >= (Number(window.menuBolsa.capacidade) || 20));
        if (cheio) {
            window.menuGround.abrir('item_cheio', itemChao);
            return;
        }
        // Bolsa não cheia: canônico tem Pick Up; no POMD, item_chao permite pegar.
        window.menuGround.abrir('item_chao', itemChao);
    }

    obterMembrosEquipe() {
        const membros = [];
        if (window.player) membros.push({ nome: window.player.nome, lider: true, ator: window.player });
        for (const aliado of (Array.isArray(window.listaAliados) ? window.listaAliados : [])) {
            if (!aliado || aliado.estaMorrendo || Number(aliado.hpAtual) <= 0) continue;
            membros.push({ nome: aliado.nome, lider: false, ator: aliado });
        }
        return membros;
    }

    mostrarAviso(texto) {
        this.aviso = String(texto || '');
        this.avisoAte = Date.now() + 3500;
    }

    confirmar() {
        if (!this.aberto) return false;

        if (this.subtela === 'time') {
            this.subtela = null;
            this.cursorSub = 0;
            return true;
        }

        if (this.subtela === 'taticas') {
            const opt = this.opcoesSub[this.cursorSub];
            if (!opt) return false;
            if (opt.acao === 'voltar') {
                this.subtela = null;
                this.cursorSub = 0;
                return true;
            }
            if (opt.todos) {
                return this._alternarTaticaTodos(1);
            }
            if (!opt.ator || opt.lider) {
                this.mostrarAviso('A tatica do lider e fixa; escolha "Todos" ou um aliado abaixo.');
                return true;
            }
            this._sincronizarAliadoTatica();
            return this._alternarTaticaDe(opt.ator, 1);
        }

        if (this.subtela === 'moves') {
            const opt = this.opcoesSub[this.cursorSub];
            if (!opt) return false;
            if (opt.acao === 'voltar') {
                this.subtela = null;
                this.cursorSub = 0;
                return true;
            }
            if (opt.acao === 'abrir_golpes_membro') {
                this.fechar();
                if (window.menuHabilidades) {
                    window.menuHabilidades.membroIndex = Number(opt.membroIndex) || 0;
                    window.menuHabilidades.aberto = false;
                    window.menuHabilidades.alternar();
                    // alternar() toggles; ensure open
                    if (!window.menuHabilidades.aberto) window.menuHabilidades.alternar();
                }
                return true;
            }
            return false;
        }
        if (this.subtela === 'opcoes') {
            const opt = this.opcoesSub[this.cursorSub];
            if (!opt) return false;
            if (opt.acao === 'modo') {
                if (typeof window.alternarModoJogo === 'function') window.alternarModoJogo();
                else window.modoAutomatico = !window.modoAutomatico;
                window.hud?.enviarMensagemLog?.(` Modo automatico: ${window.modoAutomatico ? 'LIGADO' : 'DESLIGADO'}.`);
                return true;
            }
            if (opt.acao === 'equipe') {
                window.controlarEquipe = !window.controlarEquipe;
                window.hud?.enviarMensagemLog?.(` Controlar equipe: ${window.controlarEquipe ? 'LIGADO' : 'DESLIGADO'}.`);
                return true;
            }
            if (opt.acao === 'idioma') {
                if (window.menuBolsa && typeof window.menuBolsa.alternarIdiomaItens === 'function') {
                    const idioma = window.menuBolsa.alternarIdiomaItens();
                    window.hud?.enviarMensagemLog?.(` Idioma dos itens: ${idioma === 'en' ? 'EN' : 'PT'}.`);
                }
                return true;
            }
            if (opt.acao === 'borda') {
                const alvo = (window.menuBolsa && typeof window.menuBolsa.ciclarBorda === 'function') ? window.menuBolsa : this;
                const info = typeof alvo.ciclarBorda === 'function' ? alvo.ciclarBorda() : null;
                if (info) {
                    const menus = [window.menuBolsa, window.menuPausa, window.menuGround, window.menuHabilidades, window.skillWheel];
                    for (const m of menus) {
                        if (!m) continue;
                        if ('bordaEstilo' in m) m.bordaEstilo = info.estilo;
                        if ('bordaFlash' in m) m.bordaFlash = info.flash;
                    }
                    const nome = info.nome ? String(info.nome).toUpperCase() : 'INDISPONIVEL';
                    window.hud?.enviarMensagemLog?.(` Borda do menu: ${nome} (estilo ${info.estilo}, flash ${info.flash}).`);
                }
                return true;
            }
            this.subtela = null;
            this.cursorSub = 0;
            return true;
        }

        const opt = this.opcoes[this.cursor];
        if (!opt) return false;

        if (opt.acao === 'bolsa') {
            this.fechar();
            if (window.menuBolsa && !window.menuBolsaAberto) window.menuBolsa.alternar();
            return true;
        }
        if (opt.acao === 'moves') {
            this.subtela = 'moves';
            this.cursorSub = 0;
            return true;
        }
        if (opt.acao === 'time') {
            this.subtela = 'time';
            this.cursorSub = 0;
            return true;
        }
        if (opt.acao === 'taticas') {
            this.subtela = 'taticas';
            this.cursorSub = 0;
            this._sincronizarAliadoTatica();
            return true;
        }
        if (opt.acao === 'chao') {
            this._abrirMenuChao();
            return true;
        }
        if (opt.acao === 'opcoes') {
            this.subtela = 'opcoes';
            this.cursorSub = 0;
            return true;
        }
        if (opt.acao === 'sair') {
            this.fechar();
            return true;
        }
        if (opt.acao === 'fugir') return this._fugir();
        return false;
    }

    _fugir() {
        const nome = window.player && window.player.nome ? window.player.nome : 'Lider';
        window.hud?.enviarMensagemLog?.(` <b>${nome}</b> fugiu da dungeon.`);
        this.fechar();
        // A penalidade e aplicada pela integracao em jogo.html, que tambem regrava
        // o checkpoint. O Orbe de Fuga da bolsa nao passa essa opcao e sai sem perda.
        return window.sairDaDungeon ? window.sairDaDungeon('fugir', { penalidade: true }) !== false : false;
    }

    // === Desenho: opcoes a esquerda, dungeon/andar a direita e INFO abaixo (moldura 9-patch) ===
    desenhar(ctx) {
        if (!this.aberto) return;
        this.cursorTick++;

        const larguraCanvas = ctx.canvas.width;
        const alturaCanvas = ctx.canvas.height;
        ctx.save();

        // Escurece o mundo por tras (igual a Bolsa/Skills)
        ctx.fillStyle = 'rgba(3, 6, 16, 0.52)';
        ctx.fillRect(0, 0, larguraCanvas, alturaCanvas);

        const pronto = this.imagensProntas();
        const info = this.obterInfoDungeon();
        const itensDesenho = this.subtela === 'time'
            ? this.obterMembrosEquipe().map(m => ({
                rotulo: `${m.lider ? 'LIDER ' : 'ALIADO '}${this.truncarTexto(ctx, String(m.nome || '?').toUpperCase(), 200)}`,
                desc: ''
            }))
            : (this.subtela ? this.opcoesSub : this.opcoes);
        const cursorAtivo = this.subtela ? this.cursorSub : this.cursor;

        if (this.subtela === 'taticas') {
            this._desenharSubtelaTaticas(ctx, pronto, itensDesenho, cursorAtivo);
            ctx.restore();
            return;
        }

        const menuX = 12, menuY = 12;
        const infoW = 290, infoH = 96;
        const menuW = Math.min(304, Math.max(250, larguraCanvas - infoW - 36));
        const menuH = 34 + itensDesenho.length * 28 + 12;
        const infoX = larguraCanvas - infoW - 12, infoY = 12;
        const bottomH = 142;
        const bottomY = alturaCanvas - bottomH - 12;
        const descW = Math.min(280, larguraCanvas - 24), descH = bottomH;
        const descX = larguraCanvas - descW - 12, descY = bottomY;

        const caixas = [[menuX, menuY, menuW, Math.min(menuH, bottomY - 24)], [infoX, infoY, infoW, infoH]];
        caixas.push([descX, descY, descW, descH]);
        if (pronto) {
            ctx.globalAlpha = 0.78; // igual a bolsa: fundo translucido, mundo aparece por tras
            for (const [x,y,w,h] of caixas) this.desenhar9Patch(ctx, this.img.bg, x, y, w, h, 0, 0);
            ctx.globalAlpha = 1;
        } else {
            for (const [x,y,w,h] of caixas) this._desenharJanelaComBordaFallback(ctx, x, y, w, h);
        }

        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';

        // Info (dungeon/andar/dinheiro)
        {
            ctx.font = "9px 'Press Start 2P', monospace";
            ctx.fillStyle = '#8fd3ff';
            ctx.fillText(info.tipo, infoX + 12, infoY + 18);
            ctx.font = "10px 'Press Start 2P', monospace";
            ctx.fillStyle = '#ffffff';
            ctx.fillText(this.truncarTexto(ctx, info.nome.toUpperCase(), infoW - 24), infoX + 12, infoY + 40);
            ctx.font = "10px 'Press Start 2P', monospace";
            ctx.fillStyle = '#3fd8e8';
            ctx.fillText(`B${info.andar}F`, infoX + 12, infoY + 62);
            const dinheiro = Number(window.dinheiro ?? window.player?.dinheiro ?? 0) || 0;
            ctx.font = "8px 'Press Start 2P', monospace";
            ctx.fillStyle = '#ffd76a';
            ctx.fillText(`DINHEIRO: ${dinheiro}`, infoX + 12, infoY + 82);
        }

        // Menu
        const tituloLista = this.subtela === 'time' ? 'EQUIPE'
            : this.subtela === 'taticas' ? 'TATICAS'
            : this.subtela === 'moves' ? 'GOLPES'
            : this.subtela === 'opcoes' ? 'OUTROS' : 'MENU';
        ctx.font = "9px 'Press Start 2P', monospace";
        ctx.fillStyle = '#FFCEFF';
        ctx.fillText(tituloLista, menuX + 14, menuY + 16);
        if (pronto && this.img.divisor) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this.img.divisor, 0, 0, 1, 2, menuX + 14, menuY + 27, menuW - 28, 2);
        }
        const maxLinhas = Math.max(1, Math.floor((Math.min(menuH, bottomY - 24) - 44) / 28));
        const inicio = Math.max(0, Math.min(cursorAtivo - maxLinhas + 1, Math.max(0, itensDesenho.length - maxLinhas)));
        const fim = Math.min(inicio + maxLinhas, itensDesenho.length);
        const rowH = 28;
        const listaTopo = menuY + 32;
        for (let i = inicio; i < fim; i++) {
            const item = itensDesenho[i];
            const ry = listaTopo + (i - inicio) * rowH;
            const selecionado = i === cursorAtivo;
            if (selecionado) {
                ctx.fillStyle = 'rgba(0, 255, 255, 0.14)';
                ctx.fillRect(menuX + 8, ry, menuW - 16, rowH - 2);
            }
            ctx.font = "10px 'Press Start 2P', monospace";
            ctx.fillStyle = (this.subtela === 'taticas' && item.lider)
                ? '#5aa9ff' : (selecionado ? '#ffe67a' : '#ffffff');
            ctx.fillText(this.truncarTexto(ctx, item.rotulo, menuW - 40), menuX + 28, ry + rowH / 2);
            if (selecionado && (Math.floor(this.cursorTick / 15) % 2 === 0)) {
                if (pronto && this.img.cursor) {
                    ctx.drawImage(this.img.cursor, 0, 0, 11, 11, menuX + 10, ry + (rowH - 16) / 2, 16, 16);
                } else {
                    ctx.fillText('>', menuX + 12, ry + rowH / 2);
                }
            }
        }

        // Description (bottom-right)
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const itemAtual = itensDesenho[cursorAtivo] || null;
        const descricao = this.subtela === 'time'
            ? 'EQUIPE mostra o lider e os aliados vivos deste andar.'
            : (itemAtual && itemAtual.desc ? itemAtual.desc : '');
        ctx.font = "9px 'Press Start 2P', monospace";
        ctx.fillStyle = '#FFCEFF';
        ctx.fillText('INFO', descX + 12, descY + 10);
        if (pronto && this.img.divisor) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(this.img.divisor, 0, 0, 1, 2, descX + 12, descY + 24, descW - 24, 2);
        }
        ctx.fillStyle = '#d7d7d7';
        const linhas = this._quebrarTexto(descricao, 28, 4);
        for (let i = 0; i < linhas.length; i++) ctx.fillText(linhas[i], descX + 12, descY + 32 + i * 16);
        if (this.aviso && Date.now() < this.avisoAte) {
            ctx.fillStyle = '#ff9d5c';
            ctx.fillText(this.truncarTexto(ctx, this.aviso, descW - 24), descX + 12, descY + descH - 42);
        }
        ctx.fillStyle = '#5f6b93';
        ctx.fillText('W/S: NAVEGAR', descX + 12, descY + descH - 28);
        ctx.fillText('ENTER/F: OK ESC: VOLTAR', descX + 12, descY + descH - 16);

        // Borda 9-patch do MenuBorder.png por cima de todos os elementos (MenuBase.Draw).
        // Forca alpha 1 para a moldura nao herdar a transparencia do fundo 9-patch.
        ctx.globalAlpha = 1;
        if (pronto) {
            const origemX = this.bordaEstilo * 24;
            const origemY = this.bordaFlash * 24;
            for (const [x,y,w,h] of caixas) this.desenhar9Patch(ctx, this.img.borda, x, y, w, h, origemX, origemY);
        } else {
            // Sem sprite carregada, o fallback tambem desenha a moldura das janelas.
            for (const [x,y,w,h] of caixas) this._desenharBordaFallback(ctx, x, y, w, h);
        }
        ctx.restore();
    }

    _desenharSubtelaTaticas(ctx, pronto, itens, cursorAtivo) {
        const larguraCanvas = ctx.canvas.width;
        const alturaCanvas = ctx.canvas.height;
        const x = 16;
        const y = 16;
        const rowH = 28;
        const paddingTop = 34;
        const paddingBottom = 14;
        const w = Math.min(430, larguraCanvas - 32);
        const h = Math.min(paddingTop + itens.length * rowH + paddingBottom, alturaCanvas - 32);

        // Fundo
        if (pronto) {
            ctx.globalAlpha = 0.92;
            this.desenhar9Patch(ctx, this.img.bg, x, y, w, h, 0, 0);
            ctx.globalAlpha = 1;
        } else {
            ctx.fillStyle = 'rgba(20, 24, 40, 0.92)';
            ctx.fillRect(x, y, w, h);
        }

        // Titulo
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = "10px 'Press Start 2P', monospace";
        ctx.fillStyle = '#ffffff';
        ctx.fillText('TATICAS', x + 16, y + 16);

        const nomeX = x + 36;
        const setaX = x + Math.floor(w * 0.52);
        const taticaX = setaX + 28;
        const taticaMaxW = w - (taticaX - x) - 14;

        const maxLinhas = Math.max(1, Math.floor((h - paddingTop - paddingBottom) / rowH));
        const inicio = Math.max(0, Math.min(cursorAtivo - maxLinhas + 1, Math.max(0, itens.length - maxLinhas)));
        const fim = Math.min(inicio + maxLinhas, itens.length);

        for (let i = inicio; i < fim; i++) {
            const item = itens[i] || {};
            const ry = y + paddingTop + (i - inicio) * rowH;
            const selecionado = i === cursorAtivo;
            const isVoltar = item.acao === 'voltar';
            const nomeLabel = item.nomeLabel || String(item.rotulo || '');
            const taticaLabel = item.taticaLabel != null ? String(item.taticaLabel) : '';

            // Destaque de seleção
            if (selecionado) {
                ctx.fillStyle = 'rgba(0, 255, 255, 0.10)';
                ctx.fillRect(x + 8, ry, w - 16, rowH - 2);
            }

            // Cursor PMDO
            if (selecionado && (Math.floor(this.cursorTick / 15) % 2 === 0)) {
                if (pronto && this.img.cursor) {
                    ctx.drawImage(this.img.cursor, 0, 0, 11, 11, x + 10, ry + (rowH - 16) / 2, 16, 16);
                } else {
                    ctx.fillStyle = '#ffe67a';
                    ctx.fillRect(x + 12, ry + rowH / 2 - 3, 6, 6);
                }
            }

            // Cor do nome
            let corNome = '#ffe67a';
            if (isVoltar) corNome = selecionado ? '#ffe67a' : '#ffffff';
            else if (item.todos) corNome = '#ffffff';
            else if (item.lider) corNome = '#5aa9ff';
            else if (selecionado) corNome = '#66d9ff';
            else corNome = '#ffe67a';

            ctx.font = "10px 'Press Start 2P', monospace";
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = corNome;
            ctx.fillText(this.truncarTexto(ctx, nomeLabel, setaX - nomeX - 8), nomeX, ry + rowH / 2);

            if (!isVoltar) {
                // Caixa da seta
                const boxSize = 14;
                const bx = setaX;
                const by = ry + (rowH - boxSize) / 2;
                ctx.fillStyle = 'rgba(70, 70, 70, 0.95)';
                ctx.fillRect(bx, by, boxSize, boxSize);
                ctx.strokeStyle = '#9a9a9a';
                ctx.lineWidth = 1;
                ctx.strokeRect(bx + 0.5, by + 0.5, boxSize - 1, boxSize - 1);
                ctx.fillStyle = '#ffffff';
                ctx.font = "8px 'Press Start 2P', monospace";
                ctx.textAlign = 'center';
                ctx.fillText('>', bx + boxSize / 2 + 0.5, ry + rowH / 2 + 0.5);

                // Tática
                ctx.textAlign = 'left';
                ctx.font = "10px 'Press Start 2P', monospace";
                ctx.fillStyle = '#ffffff';
                ctx.fillText(this.truncarTexto(ctx, taticaLabel, taticaMaxW), taticaX, ry + rowH / 2);
            }
        }

        // Borda por cima
        ctx.globalAlpha = 1;
        if (pronto) {
            const origemX = this.bordaEstilo * 24;
            const origemY = this.bordaFlash * 24;
            this.desenhar9Patch(ctx, this.img.borda, x, y, w, h, origemX, origemY);
        } else {
            this._desenharBordaFallback(ctx, x, y, w, h);
        }
    }

    _desenharJanelaComBordaFallback(ctx, x, y, largura, altura) {
        ctx.fillStyle = 'rgba(32, 32, 32, 0.78)';
        ctx.fillRect(x, y, largura, altura);
        this._desenharBordaFallback(ctx, x, y, largura, altura);
    }

    // Moldura de emergencia usando apenas fillRect, compativel com o canvas headless.
    _desenharBordaFallback(ctx, x, y, largura, altura) {
        const espessura = 2;
        ctx.fillStyle = '#2fa84f';
        ctx.fillRect(x, y, largura, espessura);
        ctx.fillRect(x, y + altura - espessura, largura, espessura);
        ctx.fillRect(x, y, espessura, altura);
        ctx.fillRect(x + largura - espessura, y, espessura, altura);
    }

    _quebrarTexto(texto, maxChars, maxLinhas) {
        if (!texto) return [];
        const palavras = String(texto).split(/\s+/);
        const linhas = [];
        let atual = '';
        for (const palavra of palavras) {
            const tentativa = atual ? `${atual} ${palavra}` : palavra;
            if (tentativa.length > maxChars && atual) {
                linhas.push(atual);
                atual = palavra;
                if (linhas.length >= maxLinhas) break;
            } else {
                atual = tentativa;
            }
        }
        if (atual && linhas.length < maxLinhas) linhas.push(atual);
        return linhas;
    }
}

window.MenuPausa = MenuPausa;
window.menuPausa = new MenuPausa();
