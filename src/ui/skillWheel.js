// --- Roda de Skills (ALT) — estilo "Enter.png" do PMDO: texto pixel branco, sem moldura de botão ---
// ALT + W/A/S/D dispara na hora a skill do slot correspondente (canônico PMDO).
//
// Cada slot na disposição em cruz exibe, como no Atalho de Skill (ROM hack Origens) e no PMDO:
//   W: INVESTIDA   22/22
//   ● NORMAL
//
// A tecla é texto puro (branco pixel-art, sombra azul-cinza na base — igual ao Content\UI\Enter.png
// do PMDO). O círculo de elemento usa a cor canônica do tipo (elementoSkillParaPt).
class SkillWheelUI extends window.MenuBolsa {
    constructor() {
        super();
        this.visivel = false;
    }

    mostrar() {
        if (this.visivel) return;
        this.visivel = true;
    }

    esconder() {
        if (!this.visivel) return;
        this.visivel = false;
    }

    toggle() { this.visivel ? this.esconder() : this.mostrar(); }

    _nomeSkill(id) {
        const ator = window.obterAtorControlado?.() || window.player;
        if (!ator || typeof ator._nomeSkill !== 'function') return `#${id}`;
        return ator._nomeSkill(id);
    }

    _pp(id) {
        const ator = window.obterAtorControlado?.() || window.player;
        if (!ator) return '—';
        const max = ator._cargasMaxSkill ? ator._cargasMaxSkill(id) : 0;
        if (max === 0) return '∞';
        const _slot = (window.skillSchema && window.skillSchema.obterSlotSkill) ? window.skillSchema.obterSlotSkill(ator, id) : null;
        const rest = _slot ? _slot.charges : (ator.skillCharges && ator.skillCharges[id] !== undefined ? ator.skillCharges[id] : max);
        return `${rest}/${max}`;
    }

    _ficha(id) {
        return (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function')
            ? window.skillDataBank.obterFichaTecnica(id) : null;
    }

    _elementoPt(el) {
        return (typeof window.elementoSkillParaPt === 'function') ? window.elementoSkillParaPt(el) : 'NORMAL';
    }

    _corElemento(el) {
        const chave = String(el || 'normal').toLowerCase();
        const cores = {
            none: '#68A090', normal: '#A8A878', fighting: '#C03028', fire: '#F08030',
            water: '#6890F0', grass: '#78C850', electric: '#F8D030', ice: '#98D8D8',
            poison: '#A040A0', ground: '#E0C068', flying: '#A890F0', psychic: '#F85888',
            bug: '#A8B820', rock: '#B8A038', ghost: '#705898', dragon: '#7038F8',
            dark: '#705848', steel: '#B8B8D0', fairy: '#EE99AC'
        };
        return cores[chave] || '#A8A878';
    }

    // Desenha uma caixa de slot da cruz: moldura 9-patch do HUD da Bolsa (idêntica), texto no estilo Enter.png
    _desenharSlot(ctx, x, y, tecla, id) {
        const w = 224, h = 58;
        const vazio = id === null || id === undefined;
        const nome = vazio ? '???' : String(this._nomeSkill(id)).toUpperCase();
        const pp   = vazio ? '—'   : this._pp(id);
        const pronto = this.imagensProntas();
        const ator = window.obterAtorControlado?.() || window.player;
        const uso = (!vazio && ator && window.skillSchema && typeof window.skillSchema.podeUsarSkill === 'function') ? window.skillSchema.podeUsarSkill(ator, Number(id)||0, { ignoraPP:false }) : { ok:true, pode:true };
        const unusable = !vazio && !(uso && uso.pode !== false && uso.ok !== false);

        // Moldura 9-patch do menuBolsa (a MESMA moldura do HUD da Bolsa): translúcida
        if (pronto) {
            ctx.globalAlpha = 0.84;
            this.desenhar9Patch(ctx, this.img.bg, x, y, w, h, 0, 0);
            ctx.globalAlpha = 1;
        } else {
            this.desenharJanelaFallback(ctx, x, y, w, h);
        }

        const ficha = id != null ? this._ficha(id) : null;
        const elemento = ficha && ficha.element ? ficha.element : 'normal';
        const tipoPt = this._elementoPt(elemento);
        const corTipo = this._corElemento(elemento);

        ctx.imageSmoothingEnabled = false;
        ctx.textBaseline = "middle";

        // Linha 1: tecla em branco pixel (estilo Content\UI\Enter.png do PMDO)
        ctx.textAlign = "left";
        ctx.font = "bold 15px 'Press Start 2P', monospace";
        ctx.fillStyle = "#3e5a78"; // sombra azul na base
        ctx.fillText(tecla + ":", x + 13, y + 22);
        ctx.fillStyle = vazio ? "#5f6b93" : "#FFFFFF";
        ctx.fillText(tecla + ":", x + 13, y + 21);

        // Linha 1: nome da skill à direita da tecla
        ctx.font = "11px 'Press Start 2P', monospace";
        const posNomeX = x + 46;
        ctx.fillStyle = "#3e5a78";
        ctx.fillText(this.truncarTexto ? this.truncarTexto(ctx, nome, 112) : nome.slice(0, 18), posNomeX + 1, y + 22);
        ctx.fillStyle = vazio ? "#5f6b93" : (unusable ? "#ff9999" : "#FFFFFF");
        ctx.fillText(this.truncarTexto ? this.truncarTexto(ctx, nome, 112) : nome.slice(0, 18), posNomeX, y + 21);

        // PP à direita
        ctx.textAlign = "right";
        ctx.font = "10px 'Press Start 2P', monospace";
        let rotuloPp = pp;
        if (unusable && uso && uso.motivo && uso.motivo !== 'sem_pp') {
          const mapa = { selada:'SEL', desabilitada:'OFF', nao_lancada:'N/A', taunted:'TAUNT', encore:'ENC', disable:'DIS' };
          rotuloPp = mapa[uso.motivo] || 'BLOQ';
        }
        ctx.fillStyle = vazio ? "#5f6b93" : (unusable ? "#ff8888" : "#8af4ff");
        ctx.fillText(rotuloPp, x + w - 12, y + 21);

        // Linha 2: "● TIPO" com a cor canônica do elemento
        const cxTraco = x + 20;
        ctx.fillStyle = vazio ? "#3e4657" : corTipo;
        ctx.beginPath();
        ctx.arc(cxTraco, y + 43, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = "left";
        ctx.font = "9px 'Press Start 2P', monospace";
        ctx.fillStyle = vazio ? "#5f6b93" : "#cfcfcf";
        ctx.fillText(tipoPt, cxTraco + 10, y + 43);

        // Borda 9-patch do menuBolsa por cima (a MESMA moldura do HUD da Bolsa)
        if (pronto) {
            const origemX = this.bordaEstilo * 24;
            const origemY = this.bordaFlash * 24;
            this.desenhar9Patch(ctx, this.img.borda, x, y, w, h, origemX, origemY);
        }
    }

    desenhar(ctx) {
        if (!this.visivel) return;
        this.cursorTick++;
        const ator = window.obterAtorControlado?.() || window.player;
        if (!ator || !ator.equipadas) { this.visivel = false; return; }

        const W = ctx.canvas.width, H = ctx.canvas.height;
        ctx.save();

        // Posições em cruz (topo/esquerda/direita/baixo)
        const cx = W / 2;
        const slots = [
            { tecla: 'W', id: ator.equipadas[0], x: cx - 112, y: 18 },
            { tecla: 'A', id: ator.equipadas[1], x: 10,       y: H / 2 - 29 },
            { tecla: 'D', id: ator.equipadas[3], x: W - 234,  y: H / 2 - 29 },
            { tecla: 'S', id: ator.equipadas[2], x: cx - 112, y: H - 76 }
        ];

        for (const s of slots) {
            this._desenharSlot(ctx, s.x, s.y, s.tecla, s.id);
        }

        ctx.restore();
    }
}
window.skillWheel = new SkillWheelUI();
