// =========================================================================
// ALVO DE RESGATE NO ANDAR
// Spawn de um Pokemon neutro (MakeNeutralEvent / slow_wander) quando a missao
// ativa cobre o andar atual. F olhando para ele conversa e resgata, sem dano.
// O alvo e criado pelo caminho de gameplay, com AnimData e InimigoSelvagem,
// sem passar pelo DevSandbox (ferramenta de debug).
// =========================================================================
(function () {
    'use strict';

    const CHANCE_BASE = 0.25;
    const ANDARES_FINAIS = 3;
    const TATICA = 'slow_wander';

    class SpawnMissao {
        constructor() {
            this.chance = CHANCE_BASE;
        }

        chanceNoAndar(andar, maxAndar) {
            const a = Math.max(1, Math.trunc(Number(andar) || 1));
            const max = Math.max(1, Math.trunc(Number(maxAndar) || a));
            if (a >= Math.max(1, max - (ANDARES_FINAIS - 1))) return 1;
            if (a <= 1) return CHANCE_BASE;
            const intervalo = Math.max(1, max - ANDARES_FINAIS);
            return Math.min(1, CHANCE_BASE
                + (1 - CHANCE_BASE) * (a - 1) / intervalo);
        }

        alvoVivo() {
            const alvo = window.missaoAlvo;
            if (!alvo || alvo.estaMorrendo) {
                window.missaoAlvo = null;
                return null;
            }
            const lista = Array.isArray(window.listaInimigos) ? window.listaInimigos : [];
            if (!lista.includes(alvo)) {
                window.missaoAlvo = null;
                return null;
            }
            return alvo;
        }

        limpar() {
            if (Array.isArray(window.listaInimigos)) {
                window.listaInimigos = window.listaInimigos.filter(e => !e || !e.alvoMissao);
            }
            window.missaoAlvo = null;
            return true;
        }

        _tilesCandidatos(candidatos) {
            const informados = Array.isArray(candidatos) ? candidatos : [];
            let tiles = informados.filter(t => t && Number.isFinite(t.x) && Number.isFinite(t.y));
            if (!tiles.length && window.respawnInimigos
                && typeof window.respawnInimigos.tilesLivresForaDaVisao === 'function') {
                const livres = window.respawnInimigos.tilesLivresForaDaVisao();
                tiles = Array.isArray(livres) ? livres.slice() : [];
            }
            const dungeon = window.dungeon;
            if (!dungeon) return tiles;
            const escada = dungeon.mapaAtual && dungeon.mapaAtual.escada;
            return tiles.filter(t => {
                if (escada && t.x === escada.x && t.y === escada.y) return false;
                if (typeof dungeon.obterAtorEm === 'function' && dungeon.obterAtorEm(t.x, t.y)) return false;
                if (typeof dungeon.ehEscada === 'function' && dungeon.ehEscada(t.x, t.y)) return false;
                if (typeof dungeon.verificarChaoCaminhavel === 'function'
                    && !dungeon.verificarChaoCaminhavel(t.x, t.y)) return false;
                return true;
            });
        }

        async _criarAlvo(tile, card, andar) {
            const xml = await window.animDataLoader?.carregar?.(card.especie);
            if (!xml) return null;
            const g = new InimigoSelvagem(tile.x, tile.y, card.especie, () => xml,
                TATICA, andar);
            g.alvoMissao = true;
            g.ehAlvoMissao = true;
            g.ehInimigo = true;
            g.ehAliado = false;
            g.team = 'enemy';
            g.taticaId = TATICA;
            if (window.AITactic && typeof window.AITactic.obter === 'function') {
                g.tatica = window.AITactic.obter(TATICA);
            }
            if (Array.isArray(window.listaInimigos) && !window.listaInimigos.includes(g)) {
                if (window.turnos && !Number.isFinite(g._ordemSpawnTurno)) {
                    if (!Number.isFinite(window.turnos._nextSpawnOrder)) {
                        window.turnos._nextSpawnOrder = 1;
                    }
                    g._ordemSpawnTurno = window.turnos._nextSpawnOrder++;
                }
                window.listaInimigos.push(g);
            }
            window.missaoAlvo = g;
            const nome = String(card.nome || card.especie);
            window.hud?.enviarMensagemLog?.('ALVO DE RESGATE: <b>' + nome + '</b> apareceu no andar.');
            return g;
        }

        async tentarSpawn(candidatos) {
            const modulo = window.missoes;
            if (!modulo || typeof modulo.alvoAtivo !== 'function') return null;
            if (window.mapaDebugSemCriaturas) return null;
            if (this.alvoVivo()) return null;
            const estado = (typeof modulo.estado === 'function') ? modulo.estado() : null;
            if (estado && estado.resgatada) return null;
            const card = modulo.alvoAtivo();
            if (!card) return null;

            const andar = Number(window.andarAtual);
            const maxAndar = Math.max(1, Math.trunc(Number(card.maxAndar)
                || Number(card.andarFim) || andar));
            if (!Number.isFinite(andar) || andar < 1 || andar > maxAndar) return null;
            const zona = (window.zoneLoader && typeof window.zoneLoader.zonaDoAndar === 'function')
                ? window.zoneLoader.zonaDoAndar(andar) : null;
            if (!zona || String(zona.id) !== String(card.zonaId)) return null;
            if (Math.random() >= this.chanceNoAndar(andar, maxAndar)) return null;

            const tiles = this._tilesCandidatos(candidatos);
            if (!tiles.length) return null;
            const tile = tiles[Math.floor(Math.random() * tiles.length)];
            if (!tile) return null;
            return await this._criarAlvo(tile, card, andar);
        }

        resgatar(alvo) {
            const vivo = this.alvoVivo();
            if (!alvo) return false;
            if (vivo && alvo !== vivo) return false;
            if (!vivo && alvo !== window.missaoAlvo) return false;
            if (this._resgatando) return false;
            const modulo = window.missoes;
            if (!modulo || typeof modulo.registrarResgate !== 'function') return false;
            this._resgatando = true;
            const nome = String(alvo.nome || alvo.especie || '');

            // VFX antes de remover o alvo do mapa (posição ainda válida).
            try {
                const fx = window.effectManager;
                if (fx && typeof fx.playEffect === 'function') {
                    const px = (Number(alvo.pixelX) || 0) + 12;
                    const py = (Number(alvo.pixelY) || 0) + 12;
                    fx.playEffect('Emote_Happy', { x: px, y: py - 20, dir: alvo.linha || 2 });
                    if (typeof fx._dispararColunaBeam === 'function') {
                        fx._dispararColunaBeam({ animIndex: 'Column_Yellow', frameTime: 3, layer: 3 }, { x: px, y: py });
                    }
                }
            } catch (_) {}
            try {
                const am = window.audioManager;
                if (am && typeof am.tocar === 'function') {
                    if (am._catalogo && am._catalogo.sendHome) am.tocar('sendHome');
                    else am.tocar('DUN_Send_Home');
                }
            } catch (_) {}

            const ok = !!modulo.registrarResgate(alvo);
            if (!ok) { this._resgatando = false; return false; }

            // Remove da logica de gameplay imediatamente, mas mantem no visual
            // ate o meio do Column_Yellow (pedido: alvo sai no meio da coluna).
            if (Array.isArray(window.listaInimigos)) {
                window.listaInimigos = window.listaInimigos.filter(e => e !== alvo);
            }
            window.missaoAlvo = null;
            alvo._resgateEmAndamento = true;
            if (!Array.isArray(window._atoresResgateVfx)) window._atoresResgateVfx = [];
            if (!window._atoresResgateVfx.includes(alvo)) window._atoresResgateVfx.push(alvo);

            window.hud?.enviarMensagemLog?.(nome
                ? '<b>' + nome + '</b> foi resgatado.'
                : 'O alvo foi resgatado.');
            window.turnos?.registrarAcaoJogador?.(false, { walked: false, action: true });

            const concluirVisual = () => {
                try {
                    if (Array.isArray(window._atoresResgateVfx)) {
                        window._atoresResgateVfx = window._atoresResgateVfx.filter(e => e !== alvo);
                    }
                } catch (_) {}
                alvo._resgateEmAndamento = false;
                alvo.opacidadeVisual = 0;
                this._resgatando = false;
            };
            // Column_Yellow: 14 frames * 3 frameTime = ~42 ticks; meio ~21 ticks.
            setTimeout(concluirVisual, 350);
            return true;
        }
    }

    window.SpawnMissao = SpawnMissao;
    window.missaoSpawn = new SpawnMissao();
})();
