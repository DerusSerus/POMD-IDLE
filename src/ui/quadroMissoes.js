// =========================================================================
// QUADRO DE MISSOES DO LOBBY
// Quatro cards verticais com retrato, destino, faixa de andares e recompensa.
// Abre somente pelo mural Mission_Board.png da sala da equipe.
// =========================================================================
(function () {
    'use strict';

    class QuadroMissoes {
        constructor() {
            this.iniciado = false;
        }

        inicializar() {
            const botao = document.getElementById('quadro-missoes-fechar');
            if (botao && !this.iniciado) {
                botao.addEventListener('click', () => this.fechar());
                if (typeof window.addEventListener === 'function') {
                    window.addEventListener('keydown', evento => this._aoTeclado(evento), true);
                }
                this.iniciado = true;
            }
            return this;
        }

        _aoTeclado(evento) {
            if (!evento || evento.key !== 'Escape') return;
            const quadro = document.getElementById('quadro-missoes');
            if (!quadro || quadro.style.display === 'none') return;
            if (typeof evento.preventDefault === 'function') evento.preventDefault();
            if (typeof evento.stopPropagation === 'function') evento.stopPropagation();
            this.fechar();
        }

        abrir() {
            this.inicializar();
            this._renderizar();
            const quadro = document.getElementById('quadro-missoes');
            if (quadro) {
                quadro.style.display = 'block';
                if (window.JanelaPMDO && typeof window.JanelaPMDO.aplicarEmDOM === 'function') {
                    window.JanelaPMDO.aplicarEmDOM(quadro, { alphaFundo: 0.88 });
                }
            }
        }

        fechar() {
            const quadro = document.getElementById('quadro-missoes');
            if (quadro) quadro.style.display = 'none';
        }

        _limpar(container) {
            if (typeof container.replaceChildren === 'function') {
                container.replaceChildren();
            } else if (typeof container.firstChild !== 'undefined') {
                while (container.firstChild) container.removeChild(container.firstChild);
            } else if (Array.isArray(container.children)) {
                container.children.length = 0;
            }
        }

        _retrato(card) {
            let caminho = '';
            try {
                if (window.animDataLoader && typeof window.animDataLoader.obterCaminho === 'function') {
                    caminho = window.animDataLoader.obterCaminho(card.especie) || '';
                }
            } catch (_) { /* loader ausente usa o dex do card */ }
            const encontrado = String(caminho).match(/(\d{4})\s*$/);
            const dex = encontrado ? encontrado[1]
                : String(card.dex || '0000').padStart(4, '0');
            return 'SpriteCollab/portrait/' + dex + '/Normal.png';
        }

        _renderizar() {
            const container = document.getElementById('quadro-missoes-cards');
            if (!container) return;
            this._limpar(container);
            const estado = (window.missoes && typeof window.missoes.estado === 'function')
                ? window.missoes.estado() : null;
            const cards = (estado && Array.isArray(estado.cards)) ? estado.cards : [];
            const ativaId = estado ? estado.ativaId : null;
            const resgatada = estado ? !!estado.resgatada : false;

            cards.forEach((card, indice) => {
                const ativo = card.id === ativaId;
                const concluido = card.concluido === true;
                const cartao = document.createElement('div');
                cartao.className = 'card-missao' + (ativo ? ' ativo' : '')
                    + (concluido ? ' concluido' : '');
                cartao.style.cssText = 'display:flex;flex-direction:column;flex:1 1 0;'
                    + 'height:260px;box-sizing:border-box;overflow-wrap:anywhere;overflow:hidden;'
                    + 'padding:4px;border:2px solid '
                    + (concluido ? '#555555' : (ativo ? '#ffe6a8' : 'var(--cor-borda, #2fa84f)'))
                    + ';background:' + (concluido ? 'rgba(34,34,34,0.75)' : (ativo ? 'rgba(0,255,255,0.10)' : 'rgba(18,28,38,0.72)'))
                    + ';color:' + (concluido ? '#999999' : '#e7ffe9')
                    + ';opacity:' + (concluido ? '0.55' : '1')
                    + ';font:8px "Press Start 2P",monospace;text-align:center;';

                const retrato = document.createElement('img');
                retrato.src = this._retrato(card);
                retrato.width = 96;
                retrato.height = 96;
                retrato.alt = card.nome;
                retrato.style.cssText = 'display:block;width:96px;height:96px;margin:0 auto 4px;'
                    + 'flex:0 0 96px;max-width:96px;max-height:96px;';
                retrato.onerror = () => { retrato.style.display = 'none'; };
                cartao.appendChild(retrato);

                const nome = document.createElement('div');
                nome.textContent = String(card.nome || card.especie).toUpperCase();
                cartao.appendChild(nome);

                const destino = document.createElement('div');
                destino.textContent = String(card.zonaNome || 'Jornada').toUpperCase();
                destino.style.cssText = (concluido ? '' : 'color:#ffe6a8;')
                    + 'margin:4px 0;max-width:100%;box-sizing:border-box;'
                    + 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
                cartao.appendChild(destino);

                const recompensa = (window.missoes && typeof window.missoes.recompensa === 'function')
                    ? window.missoes.recompensa(card) : { poke: 0, fama: 0 };
                const pagamento = document.createElement('div');
                pagamento.style.cssText = 'margin:4px 0;max-width:100%;box-sizing:border-box;';

                const linhaRecompensa = (iconeSrc, texto) => {
                    const linha = document.createElement('div');
                    linha.style.cssText = 'display:flex;align-items:center;max-width:100%;'
                        + 'box-sizing:border-box;overflow:hidden;margin:2px 0;';
                    if (iconeSrc) {
                        const icone = document.createElement('img');
                        icone.src = iconeSrc;
                        icone.width = 16;
                        icone.height = 16;
                        icone.alt = '';
                        icone.style.cssText = 'width:16px;height:16px;image-rendering:pixelated;'
                            + 'flex:0 0 16px;margin-right:4px;';
                        linha.appendChild(icone);
                    }
                    const descricao = document.createElement('span');
                    descricao.textContent = texto;
                    descricao.style.cssText = 'overflow:hidden;text-overflow:ellipsis;'
                        + 'white-space:nowrap;max-width:100%;';
                    linha.appendChild(descricao);
                    return linha;
                };

                pagamento.appendChild(linhaRecompensa(
                    'assets/ui/font_glyphs/Icon_Dinheiro.png', String(Number(recompensa.poke))));
                pagamento.appendChild(linhaRecompensa('assets/itens/Oran_Berry.png', '1 ORAN'));
                pagamento.appendChild(linhaRecompensa('assets/itens/Leppa_Berry.png', '1 LEPA'));
                pagamento.appendChild(linhaRecompensa('', '+' + Number(recompensa.fama) + ' FAMA'));
                cartao.appendChild(pagamento);

                if (!concluido) {
                    const botao = document.createElement('button');
                    botao.className = 'btn-poke';
                    botao.style.cssText = 'margin-top:auto;width:100%;height:24px;'
                        + 'flex:0 0 24px;box-sizing:border-box;padding:0 4px;line-height:16px;';
                    if (ativo && resgatada) {
                        botao.textContent = 'CONCLUIR';
                        botao.addEventListener('click', () => this.concluir());
                    } else {
                        botao.textContent = ativo ? 'ATIVA' : 'ACEITAR';
                        botao.addEventListener('click', () => this.aceitar(indice));
                    }
                    cartao.appendChild(botao);
                }

                container.appendChild(cartao);
            });
        }

        concluir() {
            if (typeof window.concluirMissaoNoBoard !== 'function') return false;
            const resultado = window.concluirMissaoNoBoard();
            if (!resultado || !resultado.concluida) {
                this._renderizar();
                return false;
            }
            this._renderizar();
            return true;
        }

        aceitar(indice) {
            const estado = (window.missoes && typeof window.missoes.estado === 'function')
                ? window.missoes.estado() : null;
            const card = estado && Array.isArray(estado.cards) ? estado.cards[indice] : null;
            if (!card || !window.missoes || typeof window.missoes.aceitar !== 'function') return false;
            const aceito = !!window.missoes.aceitar(card.id);
            if (aceito) this.fechar();
            else this._renderizar();
            return aceito;
        }
    }

    window.QuadroMissoes = QuadroMissoes;
    window.quadroMissoes = new QuadroMissoes();
})();
