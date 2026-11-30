// =========================================================================
// ALVO DE RESGATE NO ANDAR
// Spawn de um Pokemon neutro (MakeNeutralEvent / slow_wander) quando a missao
// ativa cobre o andar atual. F olhando para ele conversa e resgata, sem dano.
// =========================================================================
(function () {
    'use strict';

    const CHANCE_SPAWN = 0.25;
    const TATICA = 'slow_wander';

    class SpawnMissao {
        constructor() {
            this.chance = CHANCE_SPAWN;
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

        tentarSpawn() {
            const modulo = window.missoes;
            if (!modulo || typeof modulo.alvoAtivo !== 'function') return null;
            if (window.mapaDebugSemCriaturas) return null;
            if (this.alvoVivo()) return null;
            const estado = (typeof modulo.estado === 'function') ? modulo.estado() : null;
            if (estado && estado.resgatada) return null;
            const card = modulo.alvoAtivo();
            if (!card) return null;

            const andar = Number(window.andarAtual);
            if (!Number.isFinite(andar) || andar < Number(card.andarInicio)
                || andar > Number(card.andarFim)) return null;
            const zona = (window.zoneLoader && typeof window.zoneLoader.zonaDoAndar === 'function')
                ? window.zoneLoader.zonaDoAndar(andar) : null;
            if (!zona || String(zona.id) !== String(card.zonaId)) return null;
            if (Math.random() >= this.chance) return null;

            const livres = (window.respawnInimigos
                && typeof window.respawnInimigos.tilesLivresForaDaVisao === 'function')
                ? window.respawnInimigos.tilesLivresForaDaVisao() : [];
            if (!Array.isArray(livres) || !livres.length) return null;
            const tile = livres[Math.floor(Math.random() * livres.length)];
            if (!tile) return null;
            if (!window.DevSandbox || typeof window.DevSandbox.adicionar !== 'function') return null;

            const antes = Array.isArray(window.listaInimigos) ? window.listaInimigos.length : 0;
            window.DevSandbox.adicionar(card.especie, tile.x, tile.y, TATICA,
                Number(card.nivelPMDO) || 5, null, null, null, null);
            const lista = Array.isArray(window.listaInimigos) ? window.listaInimigos : [];
            const entidade = lista.length > antes ? lista[lista.length - 1] : null;
            if (!entidade) return null;

            entidade.alvoMissao = true;
            entidade.ehAlvoMissao = true;
            entidade.taticaId = TATICA;
            window.missaoAlvo = entidade;
            const nome = String(card.nome || card.especie);
            window.hud?.enviarMensagemLog?.('ALVO DE RESGATE: <b>' + nome + '</b> apareceu no andar.');
            return entidade;
        }

        resgatar(alvo) {
            if (!alvo || alvo !== this.alvoVivo()) return false;
            const modulo = window.missoes;
            if (!modulo || typeof modulo.registrarResgate !== 'function') return false;
            const ok = !!modulo.registrarResgate(alvo);
            if (!ok) return false;
            if (Array.isArray(window.listaInimigos)) {
                window.listaInimigos = window.listaInimigos.filter(e => e !== alvo);
            }
            const nome = String(alvo.nome || alvo.especie || '');
            window.hud?.enviarMensagemLog?.(nome
                ? '<b>' + nome + '</b> foi resgatado.'
                : 'O alvo foi resgatado.');
            window.missaoAlvo = null;
            window.turnos?.registrarAcaoJogador?.(false, { walked: false, action: true });
            return true;
        }
    }

    window.SpawnMissao = SpawnMissao;
    window.missaoSpawn = new SpawnMissao();
})();
