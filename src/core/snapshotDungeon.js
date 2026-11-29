// =========================================================================
// SNAPSHOT DA DUNGEON (R2 3.1 - TELA DE RESULTADO)
// Guarda o estado de entrada, acumula itens coletados e amostras por turno.
// O snapshot vive apenas na sessao da dungeon: nada e gravado no save aqui.
// =========================================================================
(function () {
    'use strict';

    const FAMA_POR_CONCLUSAO = 100;
    const LIMITE_SERIE = 200;
    const MOTIVOS = {
        concluida: 'concluida',
        fugir: 'fugir',
        escapou: 'escapou',
        derrota: 'derrota'
    };

    let snapshot = null;
    let itens = Object.create(null);
    let serie = [];
    let famaConcedida = false;

    function inteiroSeguro(valor, minimo) {
        const numero = Math.floor(Number(valor) || 0);
        return Math.max(minimo, numero);
    }

    function expAcumulada(nivel, expAtual, calcularExpNecessaria, dono) {
        const alvo = Math.min(1000, inteiroSeguro(nivel, 1));
        let total = inteiroSeguro(expAtual, 0);
        for (let lv = 1; lv < alvo; lv++) {
            let necessaria = 0;
            try {
                // As funcoes reais de player/aliado leem this.nome: o receiver
                // precisa ser o personagem, senao o try engole o TypeError e
                // cada nivel entra como zero.
                necessaria = Number(calcularExpNecessaria && (dono === undefined
                    ? calcularExpNecessaria(lv)
                    : calcularExpNecessaria.call(dono, lv))) || 0;
            } catch (_) {
                necessaria = 0;
            }
            total += inteiroSeguro(necessaria, 0);
        }
        return total;
    }

    function lerEstadoRank() {
        try {
            if (window.rankSystem && typeof window.rankSystem.estado === 'function') {
                const estado = window.rankSystem.estado() || {};
                return {
                    rank: estado.rank || 'none',
                    fame: inteiroSeguro(estado.fame, 0)
                };
            }
        } catch (_) { /* estado de rank e best-effort */ }
        return { rank: window.rank || 'none', fame: inteiroSeguro(window.fame, 0) };
    }

    function normalizarMotivo(motivo) {
        const bruto = String(motivo || '').trim().toLowerCase();
        return MOTIVOS[bruto] || bruto || 'desconhecido';
    }

    function promocoesEntre(antes, depois) {
        const promocoes = [];
        let atual = antes;
        let guardas = 0;
        while (atual && atual !== depois && window.RANKS_PMDO &&
            window.RANKS_PMDO[atual] && guardas++ < 20) {
            const proximo = window.RANKS_PMDO[atual].next;
            if (!proximo) break;
            promocoes.push(proximo);
            atual = proximo;
        }
        return promocoes;
    }

    function capturarEquipe() {
        const lider = window.player || {};
        const capturados = [{
            chave: 'lider',
            nome: String(lider.nome || ''),
            nivel: inteiroSeguro(lider.nivel, 1),
            expAtual: inteiroSeguro(lider.expAtual, 0),
            calcular: typeof lider.calcularExpNecessaria === 'function'
                ? lider.calcularExpNecessaria
                : null,
            campo: 'calcularExpNecessaria',
            dono: lider
        }];
        const aliados = Array.isArray(window.listaAliados) ? window.listaAliados : [];
        aliados.slice(0, 3).forEach((aliado, indice) => {
            const membro = aliado || {};
            capturados.push({
                chave: 'aliado-' + (indice + 1),
                nome: String(membro.nome || ''),
                nivel: inteiroSeguro(membro.nivel, 1),
                expAtual: inteiroSeguro(membro.expAtual, 0),
                calcular: typeof membro.calcularExpNecessariaAliado === 'function'
                    ? membro.calcularExpNecessariaAliado
                    : null,
                campo: 'calcularExpNecessariaAliado',
                dono: membro
            });
        });
        return capturados.map(membro => ({
            chave: membro.chave,
            nome: membro.nome,
            nivel: membro.nivel,
            expAtual: membro.expAtual,
            expTotal: expAcumulada(membro.nivel, membro.expAtual, membro.calcular, membro.dono),
            calcular: membro.calcular,
            campo: membro.campo,
            dono: membro.dono
        }));
    }

    function membroFinal(chave) {
        if (chave === 'lider') return window.player || {};
        const parte = String(chave || '').split('aliado-')[1];
        const indice = inteiroSeguro(parte, 1) - 1;
        const aliados = Array.isArray(window.listaAliados) ? window.listaAliados : [];
        return aliados[indice] || {};
    }

    function relatorioEquipe(capturados) {
        if (!Array.isArray(capturados)) return null;
        return capturados.map(capturado => {
            const final = membroFinal(capturado.chave);
            const calcular = typeof capturado.calcular === 'function' ? capturado.calcular : null;
            const dono = final && typeof final[capturado.campo] === 'function'
                ? final : capturado.dono;
            // Sem funcao de EXP nao ha curva confiavel: mantem o zero do contrato.
            const expDepois = calcular
                ? expAcumulada(final.nivel, final.expAtual, calcular, dono)
                : capturado.expTotal;
            return {
                chave: capturado.chave,
                nome: String(final.nome || capturado.nome || ''),
                nivelAntes: capturado.nivel,
                nivelDepois: inteiroSeguro(final.nivel, 0),
                expAntes: capturado.expTotal,
                expDepois: expDepois,
                deltaExp: expDepois - capturado.expTotal
            };
        });
    }

    function iniciar() {
        const jogador = window.player || {};
        const inventario = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
        const estadoRank = lerEstadoRank();

        snapshot = {
            equipe: capturarEquipe(),
            nivel: inteiroSeguro(jogador.nivel, 1),
            expAtual: inteiroSeguro(jogador.expAtual, 0),
            ouro: inteiroSeguro(window.ouro, 0),
            fame: estadoRank.fame,
            rank: estadoRank.rank,
            inventario: inventario.map(item => ({
                id: String((item && item.id) || ''),
                qtd: inteiroSeguro(item && item.qtd, 0)
            }))
        };
        itens = Object.create(null);
        serie = [];
        famaConcedida = false;

        return {
            nivel: snapshot.nivel,
            expAtual: snapshot.expAtual,
            ouro: snapshot.ouro,
            fame: snapshot.fame,
            rank: snapshot.rank,
            equipe: snapshot.equipe.map(membro => ({
                chave: membro.chave,
                nome: membro.nome,
                nivel: membro.nivel,
                expAtual: membro.expAtual,
                expTotal: membro.expTotal
            })),
            inventario: snapshot.inventario.map(item => ({ id: item.id, qtd: item.qtd }))
        };
    }

    function registrarItem(id, qtd) {
        const chave = String(id || '').trim();
        const quantidade = inteiroSeguro(qtd, 0);
        if (!chave || quantidade <= 0) return false;
        itens[chave] = (itens[chave] || 0) + quantidade;
        return true;
    }

    function registrarTurno(amostra) {
        if (!amostra || typeof amostra !== 'object') return false;
        serie.push(Object.assign({}, amostra));
        if (serie.length > LIMITE_SERIE) serie.shift();
        return true;
    }

    function finalizar(motivo) {
        const motivoFinal = normalizarMotivo(motivo);

        if (motivoFinal === 'concluida' && snapshot && !famaConcedida &&
            window.rankSystem && typeof window.rankSystem.definirFama === 'function') {
            try {
                window.rankSystem.definirFama(snapshot.fame + FAMA_POR_CONCLUSAO);
                famaConcedida = true;
            } catch (_) { /* concessao de fama e best-effort */ }
        }

        const itensFinais = Object.keys(itens).sort().map(id => ({
            id: id,
            nome: ((window.ITENS_PMDO || {})[id] || {}).nomePt || id,
            qtd: itens[id]
        }));

        let deltas = null;
        let rank = null;
        if (snapshot) {
            const jogador = window.player || {};
            const calcular = typeof jogador.calcularExpNecessaria === 'function'
                ? jogador.calcularExpNecessaria
                : null;
            const expFinal = expAcumulada(jogador.nivel, jogador.expAtual, calcular, jogador);
            const expInicial = expAcumulada(snapshot.nivel, snapshot.expAtual, calcular, jogador);
            const estadoFinal = lerEstadoRank();

            deltas = {
                nivel: inteiroSeguro(jogador.nivel, 0) - snapshot.nivel,
                exp: expFinal - expInicial,
                ouro: inteiroSeguro(window.ouro, 0) - snapshot.ouro,
                fame: estadoFinal.fame - snapshot.fame
            };
            rank = {
                rankAntes: snapshot.rank,
                rankDepois: estadoFinal.rank,
                fameAntes: snapshot.fame,
                fameDepois: estadoFinal.fame,
                promocoes: promocoesEntre(snapshot.rank, estadoFinal.rank)
            };
        }

        const relatorio = {
            motivo: motivoFinal,
            semSnapshot: snapshot === null,
            itens: itensFinais,
            equipe: relatorioEquipe(snapshot && snapshot.equipe),
            deltas: deltas,
            rank: rank,
            serie: serie.map(amostra => Object.assign({}, amostra)),
            totais: {
                itensDistintos: itensFinais.length,
                unidadesColetadas: itensFinais.reduce((soma, item) => soma + item.qtd, 0),
                turnosRegistrados: serie.length
            }
        };

        snapshot = null;
        itens = Object.create(null);
        serie = [];
        famaConcedida = false;
        return relatorio;
    }

    window.expAcumulada = expAcumulada;
    window.snapshotDungeon = {
        iniciar: iniciar,
        registrarItem: registrarItem,
        registrarTurno: registrarTurno,
        finalizar: finalizar
    };
})();
