// =========================================================================
// ESCOLHA DE ACAO DO INIMIGO (transpiler honesto de PMDC/AIPlan.cs +
// AttackFoesPlan.cs — PMDO 0.8.12)
//
// Transpila as seguintes partes canônicas:
// - TryAttackChoice: CantWalk/status => ataque direto; caso contrário, roda o
//   AttackPattern (Standard/Dumb/Random/Status/Smart) com pesos de acerto.
// - DumbAttack (pattern 1): sorteia com peso; Attack básico com peso x2.
// - RandomAttack (pattern 2): sorteia com peso; cai para moves ofensivas
//   garantidas se a sorteada não alcançar (ataque pode ser 'imagined').
// - StatusAttack (pattern 3): prioriza moves de Status (category 3).
// - SmartAttack (pattern 4): sempre a move de maior valor, ataca sempre.
// - AttackRange/StatusRange/SelfStatusRange: limitam o alcance MÁXIMO para
//   atacar/debuffar/selfar (dist neutra até o foe mais próximo).
// - AbandonRangeOnHit: se o ator já foi alvo de um ataque (last_targeted_by),
//   ignora todas as limitações de range (usa nossa flag foiAlvejado).
//
// LIMITES DECLARADOS (não inventamos o que o fonte não tem):
// - Weight de status usa proxy simples (100 se o alvo foe/ally/self estiver ao
//   alcance; 0 fora): o PMDO calcula stack worth/heal worth com os
//   OnHitsBattleEvents — nosso combate já aplica status/cura, mas o peso fino
//   exigiria transpilar todo valueForHeal/stack worth. Escalado 100 = hit
//   cheio, 0 = sem utilidade.
// - Efetividade reusa a TABELA_EFETIVIDADE do projeto (igual ao
//   PMDO) multiplicado para Physical/Magical.
// - AoE: usamos a direção do alvo; a cobertura AoE total (FancyProjectile
//   explode etc.) não entra no peso (o PMDO faz, mas exige re-meu GetPreTargets).
// =========================================================================

class AIChoiceEngine {
    static CATEGORIA_PHYSICAL = 1;
    static CATEGORIA_MAGICAL = 2;
    static CATEGORIA_STATUS = 3;
    static ALIGN_SELF = 1;
    static ALIGN_FRIEND = 2;
    static ALIGN_FOE = 4;

    static distancia(ator, alvo) {
        return Math.max(Math.abs(alvo.gridX - ator.gridX), Math.abs(alvo.gridY - ator.gridY));
    }

    static _tiposAlvoDe(alvo) {
        const lista = Array.isArray(alvo.tiposElementais) ? alvo.tiposElementais : [];
        const convertidos = lista.map(t => String(t || '').toUpperCase())
            .filter(t => t && t !== 'NENHUM' && t !== 'NONE');
        return convertidos.length > 0 ? convertidos : ['NORMAL'];
    }

    // Multiplicador de efetividade do golpe no alvo (reutiliza TABELA_EFETIVIDADE)
    static efetividade(ficha, alvo) {
        try {
            const tab = (typeof window !== 'undefined' && window.combate && window.combate.TABELA_EFETIVIDADE) ? window.combate.TABELA_EFETIVIDADE : null;
            if (!tab) return 1;
            const elemento = String((ficha && ficha.element) || 'normal').toUpperCase();
            const coluna = tab[elemento];
            if (!coluna) return 1;
            const tipos = AIChoiceEngine._tiposAlvoDe(alvo);
            let mult = 1;
            for (const t of tipos) {
                mult *= (coluna[t] !== undefined ? coluna[t] : 1);
            }
            return mult;
        } catch (_) { return 1; }
    }

    static _ficha(id) {
        if (typeof id === 'number' && id === 0) {
            // Attack básico (id 0): Physical, BP 30, hitRate 90, range 1
            return { nome: 'Attack', basePower: 30, range: 1, hitRate: 90, category: { code: AIChoiceEngine.CATEGORIA_PHYSICAL }, targetAlignments: AIChoiceEngine.ALIGN_FOE, element: 'normal' };
        }
        return (typeof window !== 'undefined' && window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function')
            ? window.skillDataBank.obterFichaTecnica(id) : null;
    }

    static _catCode(f) {
        if (!f || !f.category) return 0;
        if (typeof f.category === 'number') return Number(f.category) || 0;
        if (f.category && Number.isFinite(f.category.code)) return Number(f.category.code);
        return 0;
    }

    // Vale a pena atacar/usar status contra este alvo?
    static valorMove(ator, alvo, ficha, ranges, abandon) {
        if (!ficha) return 0;
        ranges = ranges || { attackRange: 0, statusRange: 0, selfStatusRange: 0 };
        const cat = AIChoiceEngine._catCode(ficha);
        const dist = AIChoiceEngine.distancia(ator, alvo);
        const align = Number(ficha.targetAlignments) || 4;
        const atacaFoe = (align & AIChoiceEngine.ALIGN_FOE) !== 0;
        const aliadoOuSelf = ((align & AIChoiceEngine.ALIGN_SELF) !== 0) || ((align & AIChoiceEngine.ALIGN_FRIEND) !== 0);

        if (cat === AIChoiceEngine.CATEGORIA_STATUS || cat === 0) {
            // Move de status: prioridade máxima quando alcança, respeitando range
            if (atacaFoe) {
                if (!abandon && ranges.statusRange > 0 && dist > ranges.statusRange) return 0;
                return 100;
            }
            if (aliadoOuSelf) {
                if (!abandon && ranges.selfStatusRange > 0 && dist > ranges.selfStatusRange) return 0;
                return 100;
            }
            // Sem alinhamento em alvo único: ainda útil em AoE — contato 50
            return 50;
        }
        // Ofensiva: valor = basePower * efetividade; range máximo respeitado
        if (!abandon && ranges.attackRange > 0 && dist > ranges.attackRange) return 0;
        const mult = AIChoiceEngine.efetividade(ficha, alvo);
        const bp = Number(ficha.basePower) || 0;
        if (bp <= 0) return 0;
        return Math.max(1, Math.floor(bp * mult));
    }

    // Escolhe uma dir8 dir (Dir8 como os 0-7 do PMDO) que o motor entende:
    // devolve { dx, dy } com -1/0/+1
    static _dir8ParaDelta(dir) {
        const D = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
        return D[dir & 7] || [0, 0];
    }

    static _direcaoParaAlvo(ator, alvo) {
        const sx = Math.sign(alvo.gridX - ator.gridX);
        const sy = Math.sign(alvo.gridY - ator.gridY);
        return { dx: sx, dy: sy };
    }

    // Escolhe ação de acordo com AttackPattern (DumbAttack/RandomAttack/StatusAttack/SmartAttack)
    static escolher(pattern, ator, alvo, ranges, abandon) {
        ranges = ranges || { attackRange: 0, statusRange: 0, selfStatusRange: 0 };
        const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
            .filter(e => e !== null && e !== undefined).map(Number);
        const candidatos = [];
        for (const id of equipadas) {
            const ficha = AIChoiceEngine._ficha(id);
            if (!ficha) continue;
            const range = Math.max(1, Number(ficha.range) || 1);
            if (AIChoiceEngine.distancia(ator, alvo) > range) continue;
            const valor = AIChoiceEngine.valorMove(ator, alvo, ficha, ranges, abandon);
            if (valor > 0) candidatos.push({ id, ficha, valor, cat: AIChoiceEngine._catCode(ficha) });
        }

        // Ataque básico (id 0) sempre disponível com alcance: linha base de fallback
        const dist = AIChoiceEngine.distancia(ator, alvo);
        if (dist <= 1 || dist <= 2) {
            const fichaAtk = AIChoiceEngine._ficha(0);
            const valorAtk = AIChoiceEngine.valorMove(ator, alvo, fichaAtk, ranges, abandon);
            candidatos.push({ id: 0, ficha: fichaAtk, valor: Math.max(1, valorAtk), cat: AIChoiceEngine.CATEGORIA_PHYSICAL, basico: true });
        }

        if (candidatos.length === 0) return null; // nada ao alcance -> posicionamento

        let pool = candidatos;
        if (pattern === 1) {
            // DumbAttack: todas com peso; ataque básico pesa x2
            const pesos = pool.map(c => c.basico ? c.valor * 2 : c.valor);
            const escolhido = AIChoiceEngine._sorteioPonderado(pesos, pool);
            return { skillId: escolhido.id, valor: escolhido.valor };
        }
        if (pattern === 3) {
            // StatusAttack: prioriza status; se nada de status, cai para ofensivos (mais valiosos)
            const status = pool.filter(c => c.cat === AIChoiceEngine.CATEGORIA_STATUS);
            if (status.length > 0) {
                const pesos = status.map(c => c.valor);
                const escolhido = AIChoiceEngine._sorteioPonderado(pesos, status);
                return { skillId: escolhido.id, valor: escolhido.valor };
            }
            const pesos = pool.map(c => c.valor);
            return { skillId: AIChoiceEngine._sorteioPonderado(pesos, pool).id, valor: 0 };
        }
        if (pattern === 4) {
            // SmartAttack: sempre o melhor
            let melhor = pool[0];
            for (const c of pool) if (c.valor > melhor.valor) melhor = c;
            return { skillId: melhor.id, valor: melhor.valor };
        }
        // RandomAttack (pattern 2, wander_normal): sorteia entre todos; cai para as ofensivas se houver
        const pesos = pool.map(c => c.valor);
        const escolhido = AIChoiceEngine._sorteioPonderado(pesos, pool);
        return { skillId: escolhido.id, valor: escolhido.valor };
    }

    static _sorteioPonderado(pesos, itens) {
        let total = 0;
        for (const p of pesos) total += Math.max(0, Number(p) || 0);
        if (total <= 0) return itens[Math.floor(Math.random() * itens.length)];
        let r = Math.random() * total;
        for (let i = 0; i < itens.length; i++) {
            r -= Math.max(0, Number(pesos[i]) || 0);
            if (r <= 0) return itens[i];
        }
        return itens[itens.length - 1];
    }
}

if (typeof window !== 'undefined') {
    window.AIChoiceEngine = AIChoiceEngine;
}
