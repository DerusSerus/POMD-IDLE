// --- MENU DE PAUSA — Esc sem nada na tela (canônico RogueEssence/Menu/MainMenu.cs) ---
// No PMDO, EngineServiceEvents.MenuButtonPressed só abre MainMenu quando nenhum menu
// está na pilha; MainMenu.SetupChoices monta Skills/Inventory/Tactics/Team/Ground/Others.
// Aqui a pilha é reduzida a BOLSA, TIME, MOVES, OPCOES, FUGIR e SAIR.
//
// FUGIR = usar 1 Orbe de Fuga (PMDO Data/Item/orb_escape.json: UseAction SelfAction,
// UseEvent.OnHits -> PMDC.Dungeon.ExitDungeonEvent): teleporte imediato da equipe
// para fora da dungeon, sem perder itens, ouro nem o checkpoint do andar.
// SAIR = saida garantida com confirmacao (sem exigir item), mas custa metade dos
// itens e do dinheiro; a penalidade tambem fica registrada no checkpoint do andar.
//
// Cabeçalho mostra DUNGEON/JORNADA, o nome da zona ativa e o andar (BnF), para o
// jogador saber qual mapa escolheu mesmo depois de descer muitos andares.
// Moldura 9-patch e cursor piscante reaproveitados de MenuBolsa (MenuBG/MenuBorder).
class MenuPausa extends window.MenuBolsa {
    constructor() {
        super();
        this.aberto = false;
        this.cursor = 0;
        this.subtela = null;       // null | 'time' | 'opcoes' | 'confirmar_sair'
        this.cursorSub = 0;
        this.aviso = '';
        this.avisoAte = 0;
        this.cursorTick = 0;
        window.menuPausaAberto = false;
    }

    get opcoes() {
        return [
            { rotulo: 'BOLSA', acao: 'bolsa', desc: 'Abre a bolsa da equipe.' },
            { rotulo: 'TIME', acao: 'time', desc: 'Mostra o lider e os aliados vivos.' },
            { rotulo: 'MOVES', acao: 'moves', desc: 'Abre os golpes e os slots do lider.' },
            { rotulo: 'OPCOES', acao: 'opcoes', desc: 'Modo automatico e idioma dos itens.' },
            { rotulo: 'FUGIR', acao: 'fugir', desc: 'Usa 1 Orbe de Fuga e volta a casa da equipe.' },
            { rotulo: 'SAIR', acao: 'sair', desc: 'Volta a casa da equipe, mas perde metade dos itens e do dinheiro.' }
        ];
    }

    get opcoesSub() {
        if (this.subtela === 'confirmar_sair') {
            return [
                { rotulo: 'SIM', acao: 'sim', desc: 'Sai perdendo 50% dos itens e do ouro. Checkpoint do andar preservado.' },
                { rotulo: 'NAO', acao: 'nao', desc: 'Cancela e volta ao menu de pausa.' }
            ];
        }
        if (this.subtela === 'opcoes') {
            return [
                { rotulo: 'MODO AUTOMATICO', acao: 'modo', desc: 'Liga ou desliga o loop de exploracao automatica.' },
                { rotulo: 'IDIOMA DOS ITENS', acao: 'idioma', desc: 'Alterna os nomes dos itens entre PT e EN.' },
                { rotulo: 'VOLTAR', acao: 'voltar', desc: 'Volta ao menu de pausa.' }
            ];
        }
        return [];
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
        if (!this.aberto || dy === 0) return;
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
        this.cursorTick = 0;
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

        if (this.subtela === 'confirmar_sair') {
            const opt = this.opcoesSub[this.cursorSub];
            if (!opt) return false;
            this.subtela = null;
            this.cursorSub = 0;
            if (opt.acao === 'sim') {
                this.fechar();
                return window.sairDaDungeon ? window.sairDaDungeon('sair') !== false : false;
            }
            return true;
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
            if (opt.acao === 'idioma') {
                if (window.menuBolsa && typeof window.menuBolsa.alternarIdiomaItens === 'function') {
                    const idioma = window.menuBolsa.alternarIdiomaItens();
                    window.hud?.enviarMensagemLog?.(` Idioma dos itens: ${idioma === 'en' ? 'EN' : 'PT'}.`);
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
            this.fechar();
            if (window.menuHabilidades && !window.menuHabilidadesAberto) window.menuHabilidades.alternar();
            return true;
        }
        if (opt.acao === 'time') {
            this.subtela = 'time';
            this.cursorSub = 0;
            return true;
        }
        if (opt.acao === 'opcoes') {
            this.subtela = 'opcoes';
            this.cursorSub = 0;
            return true;
        }
        if (opt.acao === 'sair') {
            this.subtela = 'confirmar_sair';
            this.cursorSub = 1; // "NAO" e o padrao: saida exige confirmacao explicita
            return true;
        }
        if (opt.acao === 'fugir') return this._fugir();
        return false;
    }

    _fugir() {
        const idOrbe = 'orb_escape';
        const bolsa = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
        const temOrbe = bolsa.some(it => it && it.id === idOrbe && (it.qtd || 1) > 0);
        if (!temOrbe) {
            this.mostrarAviso('Sem Orbe de Fuga na bolsa. Use SAIR para voltar a casa.');
            return false;
        }
        if (!window.itensChaoManager || typeof window.itensChaoManager.removerDoInventario !== 'function'
            || !window.itensChaoManager.removerDoInventario(idOrbe, 1)) {
            this.mostrarAviso('Nao foi possivel usar o Orbe de Fuga.');
            return false;
        }
        const nome = window.player && window.player.nome ? window.player.nome : 'Lider';
        window.hud?.enviarMensagemLog?.(` <b>${nome}</b> usou <b>Orbe de Fuga</b> e voltou a casa da equipe.`);
        this.fechar();
        return window.sairDaDungeon ? window.sairDaDungeon('fugir') !== false : false;
    }

    // === Desenho: cabeçalho da dungeon + lista + rodapé (moldura canônica 9-patch) ===
    desenhar(ctx) {
        if (!this.aberto) return;
        this.cursorTick++;

        const larguraCanvas = ctx.canvas.width;
        const alturaCanvas = ctx.canvas.height;
        ctx.save();
        ctx.fillStyle = 'rgba(3, 6, 16, 0.62)';
        ctx.fillRect(0, 0, larguraCanvas, alturaCanvas);

        const pronto = this.imagensProntas();
        const cabecalhoX = 16;
        const cabecalhoY = 16;
        const cabecalhoW = Math.min(350, larguraCanvas - 260);
        const cabecalhoH = 128;
        const listaW = 256;
        const listaX = cabecalhoX + cabecalhoW + 10;
        const listaY = cabecalhoY;
        const listaH = 276;
        const rodX = 16;
        const rodH = 96;
        const rodY = alturaCanvas - rodH - 12;
        const rodW = larguraCanvas - 32;

        if (pronto) {
            ctx.globalAlpha = 0.9;
            this.desenhar9Patch(ctx, this.img.bg, cabecalhoX, cabecalhoY, cabecalhoW, cabecalhoH, 0, 0);
            this.desenhar9Patch(ctx, this.img.bg, listaX, listaY, listaW, listaH, 0, 0);
            this.desenhar9Patch(ctx, this.img.bg, rodX, rodY, rodW, rodH, 0, 0);
            ctx.globalAlpha = 1;
        } else {
            this.desenharJanelaFallback(ctx, cabecalhoX, cabecalhoY, cabecalhoW, cabecalhoH);
            this.desenharJanelaFallback(ctx, listaX, listaY, listaW, listaH);
            this.desenharJanelaFallback(ctx, rodX, rodY, rodW, rodH);
        }

        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';

        // Cabeçalho: qual mapa foi escolhido e em que andar o jogador está.
        const info = this.obterInfoDungeon();
        ctx.font = "9px 'Press Start 2P', monospace";
        ctx.fillStyle = '#8fd3ff';
        ctx.fillText(info.tipo, cabecalhoX + 14, cabecalhoY + 18);
        ctx.font = "11px 'Press Start 2P', monospace";
        ctx.fillStyle = '#ffffff';
        ctx.fillText(this.truncarTexto(ctx, info.nome.toUpperCase(), cabecalhoW - 28), cabecalhoX + 14, cabecalhoY + 50);
        ctx.font = "11px 'Press Start 2P', monospace";
        ctx.fillStyle = '#3fd8e8';
        ctx.fillText(`ANDAR B${info.andar}F`, cabecalhoX + 14, cabecalhoY + 82);
        ctx.font = "8px 'Press Start 2P', monospace";
        ctx.fillStyle = '#ffd76a';
        ctx.fillText('ESC ABRE ESTE MENU', cabecalhoX + 14, cabecalhoY + 108);

        // Lista principal ou submenu ativo.
        const tituloLista = this.subtela === 'time' ? 'TIME'
            : this.subtela === 'opcoes' ? 'OPCOES'
            : this.subtela === 'confirmar_sair' ? 'SAIR DA DUNGEON' : 'MENU';
        ctx.textAlign = 'left';
        ctx.font = "9px 'Press Start 2P', monospace";
        ctx.fillStyle = '#8fd3ff';
        ctx.fillText(tituloLista, listaX + 14, listaY + 16);

        const itensDesenho = this.subtela === 'time'
            ? this.obterMembrosEquipe().map(m => ({
                rotulo: `${m.lider ? 'LIDER ' : 'ALIADO '}${this.truncarTexto(ctx, String(m.nome || '?').toUpperCase(), 18)}`,
                desc: ''
            }))
            : (this.subtela ? this.opcoesSub : this.opcoes);
        const cursorAtivo = this.subtela ? this.cursorSub : this.cursor;
        const maxLinhas = 8;
        const inicio = Math.max(0, Math.min(cursorAtivo - maxLinhas + 1, itensDesenho.length - maxLinhas));
        const fim = Math.min(inicio + maxLinhas, itensDesenho.length);
        const rowH = 30;
        const listaTopo = listaY + 34;

        for (let i = inicio; i < fim; i++) {
            const item = itensDesenho[i];
            const ry = listaTopo + (i - inicio) * rowH;
            const selecionado = i === cursorAtivo;
            if (selecionado) {
                ctx.fillStyle = 'rgba(0, 255, 255, 0.14)';
                ctx.fillRect(listaX + 8, ry, listaW - 16, rowH - 2);
            }
            ctx.font = "10px 'Press Start 2P', monospace";
            ctx.fillStyle = selecionado ? '#ffe67a' : '#ffffff';
            ctx.fillText(`${selecionado ? '>' : ' '} ${item.rotulo}`, listaX + 18, ry + rowH / 2);
            if (selecionado && (Math.floor(this.cursorTick / 15) % 2 === 0)) {
                if (pronto) {
                    ctx.drawImage(this.img.cursor, 0, 0, 11, 11, listaX + 2, ry + (rowH - 16) / 2, 16, 16);
                } else {
                    ctx.fillStyle = '#00ffff';
                    ctx.beginPath();
                    ctx.moveTo(listaX + 3, ry + rowH / 2 - 5);
                    ctx.lineTo(listaX + 12, ry + rowH / 2);
                    ctx.lineTo(listaX + 3, ry + rowH / 2 + 5);
                    ctx.closePath();
                    ctx.fill();
                }
            }
        }

        // Rodapé: descrição da opção, aviso de Fugir e teclas.
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const itemAtual = itensDesenho[cursorAtivo] || null;
        const descricao = this.subtela === 'time'
            ? 'TIME mostra o lider e os aliados vivos deste andar.'
            : (itemAtual && itemAtual.desc ? itemAtual.desc : '');
        ctx.font = "9px 'Press Start 2P', monospace";
        ctx.fillStyle = '#d7d7d7';
        const linhas = this._quebrarTexto(descricao, 66, 3);
        for (let i = 0; i < linhas.length; i++) ctx.fillText(linhas[i], rodX + 14, rodY + 10 + i * 16);
        if (this.aviso && Date.now() < this.avisoAte) {
            ctx.fillStyle = '#ff9d5c';
            ctx.fillText(this.truncarTexto(ctx, this.aviso, rodW - 28), rodX + 14, rodY + 60);
        }
        ctx.textAlign = 'center';
        ctx.font = "9px 'Press Start 2P', monospace";
        ctx.fillStyle = '#5f6b93';
        ctx.fillText('W/S: NAVEGAR  ENTER/F: CONFIRMAR  ESC: VOLTAR', rodX + rodW / 2, rodY + rodH - 14);

        // MenuBase.Draw: borda 9-patch por cima de todos os elementos.
        if (pronto) {
            const origemX = this.bordaEstilo * 24;
            const origemY = this.bordaFlash * 24;
            this.desenhar9Patch(ctx, this.img.borda, cabecalhoX, cabecalhoY, cabecalhoW, cabecalhoH, origemX, origemY);
            this.desenhar9Patch(ctx, this.img.borda, listaX, listaY, listaW, listaH, origemX, origemY);
            this.desenhar9Patch(ctx, this.img.borda, rodX, rodY, rodW, rodH, origemX, origemY);
        }
        ctx.restore();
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
