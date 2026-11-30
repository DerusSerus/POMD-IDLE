// =========================================================================
// MISSOES DE RESGATE - quadro, corrida e recompensa
// Estrutura inspirada no Rescue Team do PMDO: um pedido por corrida, alvo
// neutro e recompensa em Poké/itens/fama. Valores definidos no desenho aprovado.
// =========================================================================
(function () {
    'use strict';

    const TOTAL_CARDS = 4;
    const MAX_DUNGEONS = 8;
    const CHANCE_SPAWN = 0.25;
    const FAIXA_ANDARES = 3;
    const MOTIVOS = ['concluida', 'fugir', 'escapou', 'derrota'];

    class Missoes {
        constructor() {
            this.estadoAtual = this._estadoVazio();
        }

        _estadoVazio() {
            return {
                cards: [],
                ativaId: null,
                resgatada: false,
                alvoResgatado: null,
                dungeonsDesdeReset: 0
            };
        }

        estado() {
            return this.estadoAtual;
        }

        inicializar() {
            const save = (window.saveSystem && typeof window.saveSystem.carregar === 'function')
                ? window.saveSystem.carregar() : null;
            const dados = (save && save.data && save.data.global)
                ? save.data.global.missoes : null;
            this.carregarDoSave(dados);
            if (!dados) this.persistir();
            return this.estadoAtual;
        }

        carregarDoSave(dados) {
            const base = this._estadoVazio();
            if (dados && typeof dados === 'object' && !Array.isArray(dados)) {
                const cards = Array.isArray(dados.cards)
                    ? dados.cards
                        .filter(c => c && typeof c.id === 'string' && typeof c.especie === 'string')
                        .slice(0, TOTAL_CARDS)
                        .map(c => ({
                            id: String(c.id),
                            zonaId: String(c.zonaId || ''),
                            zonaNome: String(c.zonaNome || ''),
                            especie: String(c.especie),
                            nome: String(c.nome || c.especie),
                            dex: String(c.dex || '0000').padStart(4, '0'),
                            nivelPMDO: Math.max(1, Math.trunc(Number(c.nivelPMDO) || 1)),
                            andarInicio: Math.max(1, Math.trunc(Number(c.andarInicio) || 1)),
                            andarFim: Math.max(1, Math.trunc(Number(c.andarFim) || 1)),
                            concluido: !!c.concluido
                        }))
                    : [];
                base.cards = cards.length === TOTAL_CARDS ? cards : this.gerarCards();
                const ids = base.cards.map(c => c.id);
                base.ativaId = (typeof dados.ativaId === 'string' && ids.includes(dados.ativaId))
                    ? dados.ativaId : null;
                base.resgatada = base.ativaId ? !!dados.resgatada : false;
                base.alvoResgatado = base.resgatada ? String(dados.alvoResgatado || '') : null;
                base.dungeonsDesdeReset = Math.max(0, Math.trunc(Number(dados.dungeonsDesdeReset) || 0));
            } else {
                base.cards = this.gerarCards();
            }
            this.estadoAtual = base;
            this.resetSeNecessario();
            return this.estadoAtual;
        }

        // Sorteio dentro do pool da zona (Rate do PMDO via ZoneLoader). O dex
        // 0000 e descartado: sem retrato o card do quadro ficaria generico.
        gerarCards() {
            const loader = window.zoneLoader;
            const zonas = (loader && typeof loader.jornada === 'function') ? loader.jornada() : [];
            const cards = [];
            const usados = new Set();
            for (let i = 0; i < TOTAL_CARDS; i++) {
                let zona = null;
                let candidato = null;
                if (zonas.length) {
                    for (let tentativa = 0; tentativa < TOTAL_CARDS * 2; tentativa++) {
                        const escolhida = zonas[Math.floor(Math.random() * zonas.length)];
                        const entrada = (loader && typeof loader.sortearEspecie === 'function')
                            ? loader.sortearEspecie(escolhida) : null;
                        if (!entrada) continue;
                        const dex = String(entrada.dex || '').padStart(4, '0');
                        if (!/^\d{4}$/.test(dex) || dex === '0000') continue;
                        const maxAndar = (loader && typeof loader.maxAndarDaZona === 'function')
                            ? Number(loader.maxAndarDaZona(escolhida)) || 1 : 1;
                        const inicio = 1 + Math.floor(Math.random()
                            * Math.max(1, maxAndar - FAIXA_ANDARES + 1));
                        const id = [escolhida.id, entrada.especie, inicio].join(':');
                        if (usados.has(id)) continue;
                        usados.add(id);
                        zona = escolhida;
                        candidato = { entrada, dex, inicio, id };
                        break;
                    }
                }
                if (!candidato) {
                    const genericos = ['bulbasaur', 'charmander', 'squirtle', 'pikachu'];
                    const nomes = ['Bulbasaur', 'Charmander', 'Squirtle', 'Pikachu'];
                    const dexes = ['0001', '0004', '0007', '0025'];
                    candidato = {
                        entrada: { especie: genericos[i], nome: nomes[i] },
                        dex: dexes[i],
                        inicio: 1,
                        id: ['jornada', genericos[i], 1].join(':')
                    };
                }
                const especie = String(candidato.entrada.especie || '').toLowerCase();
                cards.push({
                    id: candidato.id,
                    zonaId: zona ? String(zona.id || '') : 'jornada',
                    zonaNome: zona ? String(zona.nome || 'Jornada') : 'Jornada',
                    especie,
                    nome: String(candidato.entrada.nome || especie),
                    dex: candidato.dex,
                    nivelPMDO: Math.max(1, Math.trunc(Number(zona && zona.nivelPMDO) || 5)),
                    andarInicio: candidato.inicio,
                    andarFim: candidato.inicio + FAIXA_ANDARES - 1
                });
            }
            return cards;
        }

        aceitar(id) {
            if (this.estadoAtual.ativaId) return false;
            const card = this.estadoAtual.cards.find(c => c.id === id);
            if (!card) return false;
            this.estadoAtual.ativaId = card.id;
            this.estadoAtual.resgatada = false;
            this.estadoAtual.alvoResgatado = null;
            this.persistir();
            return true;
        }

        alvoAtivo() {
            const id = this.estadoAtual.ativaId;
            if (!id) return null;
            return this.estadoAtual.cards.find(c => c.id === id) || null;
        }

        registrarResgate(alvo) {
            if (!this.estadoAtual.ativaId || !this.alvoAtivo()) return false;
            const card = this.alvoAtivo();
            const nome = String((alvo && alvo.nome) || '').toLowerCase();
            this.estadoAtual.resgatada = true;
            this.estadoAtual.alvoResgatado = nome || card.especie;
            this.persistir();
            return true;
        }

        dificuldade(card) {
            const alvo = card || this.alvoAtivo();
            const nivel = Number(alvo && alvo.nivelPMDO);
            return Math.max(1, Math.ceil((Number.isFinite(nivel) ? nivel : 1) / 10));
        }

        recompensa(card) {
            const tier = this.dificuldade(card);
            return { poke: 100 * tier, oran: 1, leppa: 1, fama: 10 * tier };
        }

        concluirNoBoard() {
            const estado = this.estadoAtual;
            const card = this.alvoAtivo();
            if (!estado.ativaId || !estado.resgatada || !card) return null;
            const resposta = {
                concluida: true,
                recompensa: this.recompensa(card),
                especie: card.especie,
                nome: card.nome,
                dungeon: card.zonaNome,
                zonaId: card.zonaId,
                cardId: card.id
            };
            card.concluido = true;
            estado.ativaId = null;
            estado.resgatada = false;
            estado.alvoResgatado = null;
            this.persistir();
            return resposta;
        }

        registrarFimDungeon(motivo) {
            const m = String(motivo || '');
            if (!MOTIVOS.includes(m)) return { concluida: false, motivo: m };
            const estado = this.estadoAtual;
            estado.dungeonsDesdeReset += 1;
            const card = this.alvoAtivo();
            const concluida = !!(estado.ativaId && estado.resgatada && card);
            let resposta = { concluida: false, motivo: m };
            if (concluida) {
                resposta = {
                    concluida: true,
                    motivo: m,
                    recompensa: this.recompensa(card),
                    especie: card.especie,
                    nome: card.nome,
                    dungeon: card.zonaNome,
                    zonaId: card.zonaId,
                    andarInicio: card.andarInicio,
                    andarFim: card.andarFim
                };
                estado.ativaId = null;
                estado.resgatada = false;
                estado.alvoResgatado = null;
            }
            this.resetSeNecessario();
            this.persistir();
            return resposta;
        }

        resetSeNecessario() {
            const estado = this.estadoAtual;
            if (estado.dungeonsDesdeReset < MAX_DUNGEONS || estado.ativaId) return false;
            estado.cards = this.gerarCards();
            estado.dungeonsDesdeReset = 0;
            estado.resgatada = false;
            estado.alvoResgatado = null;
            this.persistir();
            return true;
        }

        persistir() {
            try {
                if (window.saveSystem && typeof window.saveSystem.salvar === 'function') {
                    window.saveSystem.salvar('missoes');
                }
            } catch (_) { /* checkpoint indisponivel no headless */ }
        }
    }

    window.Missoes = Missoes;
    window.missoes = new Missoes();
    window.MISSOES_CONFIG = { TOTAL_CARDS, MAX_DUNGEONS, CHANCE_SPAWN, FAIXA_ANDARES };
})();
