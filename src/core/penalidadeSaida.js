// Penalidade da opcao FUGIR do Menu de pausa.
// Canonico PMD/RogueEssence: abandonar a dungeon sem o Orbe de Fuga custa metade
// dos itens e do dinheiro. Aqui FUGIR aplica essa perda sem exigir item; o Orbe
// de Fuga usado pela bolsa (orb_escape.json -> PMDC.Dungeon.ExitDungeonEvent)
// mantem o resultado Escaped e nao perde nada.
//
// Regra transposta: cada pilha do inventario fica com metade da quantidade
// (arredondando para baixo); pilhas que chegam a zero sao removidas. O ouro
// tambem e reduzido a metade, arredondando para baixo. Nenhum campo extra do
// item e alterado (id, sprite e metadados permanecem intactos).
class PenalidadeSaida {
    constructor() {
        window.penalidadeSaida = this;
    }

    // Reduz o inventario e o ouro pela metade. Retorna um resumo para log/teste.
    aplicar() {
        const antes = this.resumo();
        this._reduzirInventario();
        this._reduzirOuro();
        return { antes, depois: this.resumo() };
    }

    _reduzirInventario() {
        if (!Array.isArray(window.inventarioJogador)) window.inventarioJogador = [];
        const reduzidos = [];
        for (const item of window.inventarioJogador) {
            if (!item || typeof item !== 'object') {
                reduzidos.push(item);
                continue;
            }
            const temQtd = Object.prototype.hasOwnProperty.call(item, 'qtd');
            if (!temQtd) {
                reduzidos.push(item);
                continue;
            }
            const atual = Math.max(0, Math.floor(Number(item.qtd) || 0));
            const metade = Math.floor(atual / 2);
            if (metade <= 0) continue;
            const copia = Object.assign({}, item);
            copia.qtd = metade;
            reduzidos.push(copia);
        }
        window.inventarioJogador = reduzidos;
    }

    _reduzirOuro() {
        const atual = Math.max(0, Math.floor(Number(window.ouro) || 0));
        window.ouro = Math.floor(atual / 2);
        const el = (typeof document !== 'undefined' && document)
            ? document.getElementById('txt-ouro') : null;
        if (el) el.innerText = String(window.ouro);
    }

    resumo() {
        const itens = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
        let quantidade = 0;
        for (const item of itens) {
            if (item && typeof item === 'object') quantidade += Math.max(0, Math.floor(Number(item.qtd) || 0));
        }
        return {
            slots: itens.length,
            quantidade,
            ouro: Math.max(0, Math.floor(Number(window.ouro) || 0))
        };
    }
}

window.PenalidadeSaida = PenalidadeSaida;
window.penalidadeSaida = new PenalidadeSaida();
