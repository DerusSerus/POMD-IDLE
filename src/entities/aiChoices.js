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

// =============================================================
// FillRangeTargets (canonico PMDC/FillRangeTargets + updateDistanceTargetHash)
// Calcula os tiles de atacante validos para o alvo (aquele com maior valor),
// usados pelo AttackFoesPlan para posicionar o ator.
// =============================================================
class AIRangeCalculator {
    // updateDistanceTargetHash canonico: pondera distancia, resgata a menor
    static updateTargetHash(hash, key, value, weight) {
        if (!hash.has(key) || weight < hash.get(key).weight) {
            hash.set(key, { value, weight });
        }
    }

    // Checa se a habilidade do ator tem alguma chance real de causar dano
    // contra o alvo (atkVal > 0), respeitando category/type/effecti.
    // Em preenchimento minimo: qualquer move que acerta o alvo dentro de alignment retorno true.
    static canHitTarget(ator, alvo, ficha) {
        if (!ficha) return false;
        const align = Number(ficha.targetAlignments) || 4;
        if ((align & 4) === 0) return false; // n�o atinge foe
        // se objeto tem status de efeito de curapropria, nao conta como 'dano efetivo'; parametro alinhamento lida
        try {
            const val = AIChoiceEngine.valorMove(ator, alvo, ficha, { attackRange: 0, statusRange: 0, selfStatusRange: 0 }, false, ficha.id);
            return val > 0;
        } catch (_) {
            return true; // fallback: aceita
        }
    }

    // Retorna Map<String("x,y"), { value, weight }> com tiles onde o ator pode estar
    // para acertar o alvo, ponderado pela distancia do tile-alvo-alvo.
    static fillRangeTargets(ator, alvo) {
        const hash = new Map();
        if (!ator || !alvo) return hash;
        const rangeMov = (alvo && typeof alvo.gridX !== 'undefined') ? Math.max(1, 1) : 1;
        // dirigir iteracao de repeats por categoria de habilidade
        const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
            .filter(e => e !== null && e !== undefined).map(Number);

        // calcular impaceTodos: as movimentacoes ligadas (TargetAlignments Foe)
        for (const id of equipadas) {
            if (AIChoiceEngine._bloqueadoPorVolatil(ator, id)) continue;
            const ficha = AIChoiceEngine._ficha(id);
            if (!ficha) continue;
            const align = Number(ficha.targetAlignments) || 4;
            if ((align & 4) === 0) continue; // move nao atinge foes
            if (!AIRangeCalculator.canHitTarget(ator, alvo, ficha)) continue;

            const range = Math.max(1, Number(ficha.range) || 1);
            const tipo = String(ficha.hitboxType || '');
            // por tipo: DashAction/ProjectileAction/WaveMotionAction: expand linha reta nos 8 sentidos
            const isLinear = tipo === 'DashAction' || tipo === 'ProjectileAction' || tipo === 'WaveMotionAction';
            const isArea = tipo === 'AreaAction';
            const isOffset = tipo === 'OffsetAction';
            const isThrow = tipo === 'ThrowAction';
            const DIRS = [
                { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 1, y: -1 },
                { x: 0, y: -1 }, { x: -1, y: -1 }, { x: -1, y: 0 }, { x: -1, y: 1 }
            ];

            if (isLinear || isThrow) {
                // linha em todas as 8 dire��es
                for (const d of DIRS) {
                    for (let ii = 1; ii <= range; ii++) {
                        const x = alvo.gridX + d.x * ii;
                        const y = alvo.gridY + d.y * ii;
                        if (x < 0 || y < 0) continue;
                        // parede tracejada verifica via isChao (n�o checa diagonal)
                        if (window.dungeon && typeof window.dungeon.isChao === 'function' && !window.dungeon.isChao(x, y)) break;
                        const weight = Math.max(Math.abs(d.x) + Math.abs(d.y), 1) * ii;
                        AIRangeCalculator.updateTargetHash(hash, x + ',' + y, { id, linea: ii }, weight);
                        // wide coverage: so se encaixa no caso de !dols de single line
                    }
                }
            } else if (isArea) {
                // �rea em raio range*2
                const r = Math.max(1, Math.floor(range * 2));
                for (let dy = -r; dy <= r; dy++) {
                    for (let dx = -r; dx <= r; dx++) {
                        const weight = Math.max(Math.abs(dx), Math.abs(dy));
                        if (weight <= range) {
                            const x = alvo.gridX + dx;
                            const y = alvo.gridY + dy;
                            if (x < 0 || y < 0) continue;
                            AIRangeCalculator.updateTargetHash(hash, x + ',' + y, { id, area: true }, weight);
                        }
                    }
                }
            } else if (isOffset) {
                for (const d of DIRS) {
                    const x = alvo.gridX + d.x * range;
                    const y = alvo.gridY + d.y * range;
                    AIRangeCalculator.updateTargetHash(hash, x + ',' + y, { id, offset: true }, range);
                }
            } else {
                // AttackAction/SelfAction/etc: 1 SQM � frente
                for (const d of DIRS) {
                    const x = alvo.gridX + d.x;
                    const y = alvo.gridY + d.y;
                    AIRangeCalculator.updateTargetHash(hash, x + ',' + y, { id }, 1);
                }
            }
        }
        // Inclui o tile atual (ataque do ator sem movime
        hash.set(alvo.gridX + ',' + alvo.gridY, { id: -1, sameSpot: true });
        return hash;
    }

    // posicao preferida (result the closest, mantem Approach comportamento)
    static bestAttackTile(hash, currentX, currentY) {
        if (!hash || hash.size === 0) return null;
        let bestTile = null;
        let bestKey = null;
        let bestWeight = Infinity;
        for (const [key, val] of hash) {
            const [x, y] = key.split(',').map(Number);
            const dist = Math.max(Math.abs(x - currentX), Math.abs(y - currentY));
            const peso = dist + (val.sameSpot ? 0 : 0);
            if (peso < bestWeight) {
                bestWeight = peso;
                bestTile = { x, y };
                bestKey = key;
            }
        }
        return bestTile;
    }
}

class AIChoiceEngine {
    // IDs confirmados no dump (Data/Skill/*.json da PMDO 0.8.12):
    static WATCH_OR_STRIKE_IDS = new Set([518, 519, 520, 514]); // Water/Fire/Grass Pledge, Retaliate
    static SLEEP_ONLY = new Set([173, 214]);       // Snore, Sleep Talk (StatusNeededEvent)
    static DISTANCE_ONLY = new Set([252, 660, 389]); // Fake Out, First Impression, Sucker Punch (primeiro turno)
    static USER_HP_DAMAGE = new Set([82, 515]);    // Dragon Rage, Final Gambit
    static CUT_HP_FRACTION = new Set([162]);       // Super Fang
    static MAXHP_DAMAGE = new Set([153, 120]);     // Explosion, Self-Destruct
    static ENDEAVOR = new Set([283]);              // Endeavor
    static REST = new Set([156]);                  // Rest

    static _efeitosDe(id) {
        if (typeof window === 'undefined') return [];
        const tbl = window.SKILLS_EFFECTS;
        const arr = tbl && tbl[String(id)];
        return Array.isArray(arr) ? arr : [];
    }

    static _turnoAtual() {
        try { return Number(window.turnos && window.turnos.numeroRodada) || 1; } catch (_) { return 1; }
    }

    // B7/B6: pré-condições que invalidam a move (Peso = 0)
    static _naoAtendidos(ator, alvo, id) {
        if (id === null || id === undefined) return true;
        const e = Number(id);
        if (AIChoiceEngine.SLEEP_ONLY.has(e) && (!ator || ator.statusAtual !== 'sleep')) return false;
        if (AIChoiceEngine.DISTANCE_ONLY.has(e) && AIChoiceEngine._turnoAtual() > 1) return false;
        if (AIChoiceEngine.WATCH_OR_STRIKE_IDS.has(e) && (!ator || !ator.foiAlvejado)) return false;
        return true;
    }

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

    // IQ Skills ajustam so o valor ja calculado pelo motor, sem nova formula.
    static aplicarIqAoValor(ator, valor) {
        const contexto = { valor: Number(valor) || 0 };
        if (typeof window !== 'undefined' && window.iqSkillsHooks
            && typeof window.iqSkillsHooks.aplicar === 'function') {
            window.iqSkillsHooks.aplicar('valorAcao', ator, contexto);
        }
        return Math.max(0, Number(contexto.valor) || 0);
    }

    // Fase 3: consulta o statusEngine (TauntEvent/MoveLockEvent/DisableEvent).
    static _bloqueadoPorVolatil(ator, id) {
        try {
            if (typeof window !== 'undefined' && window.skillSchema && typeof window.skillSchema.podeUsarSkill === 'function') {
                const r = window.skillSchema.podeUsarSkill(ator, id);
                return !!(r && (r.pode === false || r.ok === false));
            }
            if (typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.podeUsarSkill === 'function') {
                const r = window.statusEngine.podeUsarSkill(ator, id);
                return !!(r && r.pode === false);
            }
        } catch (_) { }
        return false;
    }

    // True se o ator possui alguma move ofensiva utilizavel AGORA contra o alvo.
    static canAttackTarget(ator, alvo) {
        if (!ator || !alvo) return false;
        const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
            .filter(e => e !== null && e !== undefined).map(Number);
        for (const id of equipadas) {
            if (AIChoiceEngine._bloqueadoPorVolatil(ator, id)) continue;
            const ficha = AIChoiceEngine._ficha(id);
            if (!ficha) continue;
            if (!AIChoiceEngine.podeAtingirAgora(ator, alvo, ficha, id)) continue;
            const cat = AIChoiceEngine._catCode(ficha);
            const bp = Number(ficha.basePower) || 0;
            if (cat !== AIChoiceEngine.CATEGORIA_STATUS && bp > 0) return true;
            try {
                const val = AIChoiceEngine.valorMove(ator, alvo, ficha, { attackRange: 0, statusRange: 0, selfStatusRange: 0 }, true, id);
                if (val > 0 && cat !== AIChoiceEngine.CATEGORIA_STATUS) return true;
            } catch (_) { }
        }
        return false;
    }

    // Status puro (categoria Status/None ou basePower 0) nao e ofensiva: Leer/Growl/
    // Focus Energy nao causam dano e nao devem contar como "potencial de ataque".
    static _ehStatusSemDano(ficha) {
        if (!ficha) return false;
        const cat = AIChoiceEngine._catCode(ficha);
        return cat === AIChoiceEngine.CATEGORIA_STATUS || (Number(ficha.basePower) || 0) === 0;
    }

    static choiceEhStatusSemDano(choice) {
        if (!choice || choice.skillId === null || choice.skillId === undefined) return false;
        return AIChoiceEngine._ehStatusSemDano(AIChoiceEngine._ficha(choice.skillId));
    }

    // Potencial ofensivo: existe move ofensiva usavel (PP/status ok) cujo alcance cobre a distancia atual,
    // mesmo que exija reposicionamento/alinhamento para acertar neste turno.
    static hasOffensivePotential(ator, alvo) {
        if (!ator || !alvo) return false;
        const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
            .filter(e => e !== null && e !== undefined).map(Number);
        const dist = AIChoiceEngine.distancia(ator, alvo);
        for (const id of equipadas) {
            if (AIChoiceEngine._bloqueadoPorVolatil(ator, id)) continue;
            const ficha = AIChoiceEngine._ficha(id);
            if (!ficha) continue;
            if (AIChoiceEngine._ehStatusSemDano(ficha)) continue;
            const range = Math.max(1, Number(ficha.range) || 1);
            if (range < dist) continue;
            const align = Number(ficha.targetAlignments) || 4;
            if ((align & 4) === 0) continue;
            const cat = AIChoiceEngine._catCode(ficha);
            const bp = Number(ficha.basePower) || 0;
            if (cat !== AIChoiceEngine.CATEGORIA_STATUS && bp > 0) return true;
            try {
                const val = AIChoiceEngine.valorMove(ator, alvo, ficha, { attackRange: 0, statusRange: 0, selfStatusRange: 0 }, true, id);
                if (val > 0) return true;
            } catch (_) { }
        }
        // ataque basico sempre potencialmente disponivel em alcance curto
        if (dist <= 1) return true;
        return false;
    }

    // True se existe alguma move (incluindo status util) utilizavel agora contra o alvo.
    static canUseAnyMoveNow(ator, alvo, ranges, abandon) {
        if (!ator || !alvo) return false;
        try {
            const choice = AIChoiceEngine.escolher(4, ator, alvo, ranges || { attackRange: 0, statusRange: 0, selfStatusRange: 0 }, !!abandon);
            return !!(choice && choice.skillId !== null && choice.skillId !== undefined);
        } catch (_) { return false; }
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
    static valorMove(ator, alvo, ficha, ranges, abandon, id) {
        if (!ficha) return 0;
        ranges = ranges || { attackRange: 0, statusRange: 0, selfStatusRange: 0 };
        const cat = AIChoiceEngine._catCode(ficha);
        const dist = AIChoiceEngine.distancia(ator, alvo);
        const align = Number(ficha.targetAlignments) || 4;
        const atacaFoe = (align & AIChoiceEngine.ALIGN_FOE) !== 0;
        const aliadoOuSelf = ((align & AIChoiceEngine.ALIGN_SELF) !== 0) || ((align & AIChoiceEngine.ALIGN_FRIEND) !== 0);

        // B6/B7 (WatchOrStrikeEvent / StatusNeededEvent / DistanceOnlyEvent):
        // move sem o pre-requisito ativo tem peso 0
        if (id !== null && id !== undefined && !AIChoiceEngine._naoAtendidos(ator, alvo, Number(id))) return 0;

        const efeitos = (id !== null && id !== undefined) ? AIChoiceEngine._efeitosDe(Number(id)) : [];
        const chanceDe = (ef) => Math.max(0, Math.min(1, Number(ef.chance) / 100));

        // B9 (heal worth): move que cura o usuario/aliado; valor de acordo com
        // quanto HP o alvo está faltando (canonico IHealEvent)
        const efeitosCura = efeitos.filter(e => e.k === 'heal');
        if (efeitosCura.length > 0 && ator && typeof ator.obterVidaMaxima === 'function' && ator.hpAtual !== undefined) {
            const maxHp = Math.max(1, ator.obterVidaMaxima());
            const hpToHeal = Math.max(0, maxHp - ator.hpAtual);
            if (hpToHeal <= 0) return 0; // vida cheia: sem valor
            let healHP = 0;
            for (const ef of efeitosCura) {
                healHP = Math.max(1, Math.floor(maxHp * Number(ef.num || 1) / Number(ef.den || 2)));
                break;
            }
            if (healHP <= 0) return 0;
            const hpWorthHealing = Math.max(hpToHeal - Math.floor(healHP / 2), 0);
            const valor = Math.floor((hpWorthHealing * 200) / healHP);
            if (valor > 0) return valor;
            return 0;
        }

        // Prankster (CategoryAddRangeEvent Category=3 Range=2): estende o alcance
        // de status na decisao da IA, igual a Compound Eyes/Hustle em _rangeAtaqueOfensiva.
        const bonusStatus = (typeof window !== 'undefined' && window.abilities && typeof window.abilities.statusRangeBonus === 'function')
            ? window.abilities.statusRangeBonus(ator) : 0;

        const _friendlyFire = () => {
            const motorArea = (typeof window !== 'undefined') ? (window.attackArea || window.hitboxEngine) : null;
            if (!motorArea || typeof motorArea.obterAlvosAfetados !== 'function') return 0;
            try {
                const atingidos = motorArea.obterAlvosAfetados(ator, alvo, ficha) || [];
                let af = 0;
                for (const d of atingidos) {
                    if (!d) continue;
                    if (d === ator) { af++; continue; }
                    const atorEhFoe = Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator);
                    const dEhFoe = Array.isArray(window.listaInimigos) && window.listaInimigos.includes(d);
                    if (atorEhFoe === dEhFoe && d !== alvo) af++;
                }
                return af;
            } catch (_) { return 0; }
        };
        if (cat === AIChoiceEngine.CATEGORIA_STATUS || cat === 0) {
            // Move de status: peso = stack/status worth (canonico calculateStatusStackWorth).
            // Sem ganho calculado (status ja ativo, estagio no limite etc.), peso 0 para evitar spam inutil.
            if (atacaFoe) {
                if (!abandon && ranges.statusRange > 0 && dist > ranges.statusRange + bonusStatus) return 0;
                if (_friendlyFire() > 0) return 0;
                const valor = Number(id) >= 0 ? AIChoiceEngine.calcularValorStatus(ator, alvo, id) : 0;
                if (valor > 0) return valor;
                return 0;
            }
            if (aliadoOuSelf) {
                if (!abandon && ranges.selfStatusRange > 0 && dist > ranges.selfStatusRange) return 0;
                // Canonico (AIPlan.cs:GetTargetBattleDataEffect): buff de self/aliado
                // e avaliado no proprio usuario, nunca no oponente. Consultar o alvo
                // inimigo fazia Focus Energy manter peso 100 mesmo ja ativo.
                const alvoStatus = ator || alvo;
                const valor = Number(id) >= 0 ? AIChoiceEngine.calcularValorStatus(ator, alvoStatus, id) : 0;
                if (valor > 0) return valor;
                return 0;
            }
            return 0;
        }
        // Ofensiva: valores especiais por efeito (canonico GetTargetEffect: CutHPDamageEvent,
        // UserHPDamageEvent); depois, basePower * efetividade; range respeitado
        if (!abandon && ranges.attackRange > 0 && dist > ranges.attackRange) return 0;
        const mult = AIChoiceEngine.efetividade(ficha, alvo);
        const targetHpMax = (alvo && typeof alvo.obterVidaMaxima === 'function') ? Math.max(1, alvo.obterVidaMaxima()) : 1;
        const targetHp = (alvo && alvo.hpAtual !== undefined) ? Math.max(0, alvo.hpAtual) : targetHpMax;
        // Super Fang (cut_hp_fraction / maxhp_damage)
        const cutEfeito = efeitos.find(e => e.k === 'cut_hp_fraction' || e.k === 'maxhp_damage');
        if (cutEfeito) return Math.max(1, Math.floor((200 * Math.max(1, targetHp) * chanceDe(cutEfeito)) / targetHpMax));
        const userDmg = efeitos.find(e => e.k === 'user_hp_damage');
        if (userDmg) {
            const userMax = (ator && typeof ator.obterVidaMaxima === 'function') ? Math.max(1, ator.obterVidaMaxima()) : 1;
            const userHp = (ator && ator.hpAtual !== undefined) ? Math.max(0, ator.hpAtual) : userMax;
            if (userDmg.reverse) return Math.max(0, 200 - Math.floor((200 * userHp * chanceDe(userDmg)) / userMax));
            return Math.floor((200 * userHp * chanceDe(userDmg)) / userMax);
        }
        const bp = Number(ficha.basePower) || 0;
        if (bp <= 0) return 0;

        // B10 (AoE no peso): recusa o golpe se atingir aliado do ator/ou a si mesmo
        const motorArea = (typeof window !== 'undefined') ? (window.attackArea || window.hitboxEngine) : null;
        if (motorArea && typeof motorArea.obterAlvosAfetados === 'function') {
            try {
                const atingidos = motorArea.obterAlvosAfetados(ator, alvo, ficha) || [];
                let afetoAliado = 0;
                for (const d of atingidos) {
                    if (!d) continue;
                    if (d === ator) afetoAliado++;
                    else if (d !== alvo) {
                        // aliado do ator na mesma faccao (evita friendly fire)
                        const atorEhFoe = Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator);
                        const dEhFoe = Array.isArray(window.listaInimigos) && window.listaInimigos.includes(d);
                        if (atorEhFoe === dEhFoe) afetoAliado++;
                    }
                }
                if (afetoAliado > 0) return 0;
            } catch (_) { /* silencioso: usa peso base */ }
        }
        // Fase 7: dano esperado inclui precisão, STAB e strikes (aprox. leve).
        let acc = Number(ficha.hitRate ?? ficha.accuracy);
        if (!Number.isFinite(acc) || acc < 0) acc = 100;
        acc = Math.max(0.5, Math.min(1, acc / 100));
        const strikes = Math.max(1, Math.min(5, Number(ficha.strikes) || 1));
        const moveEl = String((ficha.element || ficha.tipo || '')).toUpperCase();
        const tiposAtor = Array.isArray(ator?.tiposElementais) ? ator.tiposElementais.map(t => String(t).toUpperCase()) : [];
        const stab = (moveEl && tiposAtor.includes(moveEl)) ? 1.5 : 1;
        if (mult <= 0) return 0;
        return Math.max(1, Math.floor(bp * mult * acc * stab * strikes));
    }

    // Escolhe uma dir8 dir (Dir8 como os 0-7 do PMDO) que o motor entende:
    // devolve { dx, dy } com -1/0/+1
    static _dir8ParaDelta(dir) {
        const D = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
        return D[dir & 7] || [0, 0];
    }

    // Limites canonicos (StatStackCheck / DATA/Status/*.json do PMDO):
    // mod_speed min=-3/max=+3; demais mod_* min=-6/max=+6.
    static LIMITES_STAT = Object.freeze({
        mod_attack: [-6, 6], mod_defense: [-6, 6],
        mod_special_attack: [-6, 6], mod_special_defense: [-6, 6],
        mod_speed: [-3, 3], mod_evasion: [-6, 6], mod_accuracy: [-6, 6]
    });

    // Transpiler de calculateStatusStackWorth (AIPlan.cs):
    // stack>0 (buff): valor = 64 * addableStack / stack, dividido pela metade
    //   por cada estagio já existente no alvo.
    // stack<0 (debuff): mesma coisa com sinal invertido; mod_speed com
    //   KnowsMatchups=None tem min efetivo -1 (o dump usa essa excecao).
    static calcularStatusStackWorth(statusId, stack, existingStack) {
        const limites = AIChoiceEngine.LIMITES_STAT[statusId] || [-6, 6];
        let [minStack, maxStack] = limites;
        let addedWorth = 64;
        if (!Number.isFinite(Number(stack))) return 0;
        stack = Number(stack);
        existingStack = Number(existingStack) || 0;
        if (stack > 0) {
            if (existingStack >= maxStack) return 0;
            const addableStack = Math.min(stack, maxStack - existingStack);
            addedWorth = Math.floor((addedWorth * addableStack) / stack);
            for (let ii = 0; ii < Math.max(0, existingStack); ii++) addedWorth = Math.floor(addedWorth / 2);
        } else if (stack < 0) {
            if (statusId === 'mod_speed') minStack = -1;
            if (existingStack <= minStack) return 0;
            addedWorth *= -1;
            const addableStack = Math.max(stack, minStack - existingStack);
            addedWorth = Math.abs(Math.floor((addedWorth * addableStack) / stack));
            for (let ii = 0; ii < Math.max(0, -existingStack); ii++) addedWorth = Math.floor(addedWorth / 2);
        } else {
            return 0;
        }
        return Math.max(0, addedWorth);
    }

    // Valor de uma move de status: soma o peso de cada efeito de status do
    // move (stage: stack worth com o estagio atual do alvo).
    static calcularValorStatus(ator, alvo, id) {
        let total = 0;
        const efeitos = (typeof window !== 'undefined' && window.SKILLS_EFFECTS) ? window.SKILLS_EFFECTS[String(id)] : null;
        if (!Array.isArray(efeitos)) return 0;
        for (const ef of efeitos) {
            const chance = Number(ef.chance);
            if (!Number.isFinite(chance) || chance <= 0) continue;
            if (ef.k === 'stage' && window.MOD_PARA_STAT && window.statStageEngine && typeof window.statStageEngine.obterEstagio === 'function') {
                const stat = window.MOD_PARA_STAT[ef.status];
                if (!stat) continue;
                const existente = Math.trunc(window.statStageEngine.obterEstagio(alvo, stat)) || 0;
                const stack = Number(ef.delta) || 0;
                const valor = AIChoiceEngine.calcularStatusStackWorth(ef.status, stack, existente);
                total += Math.floor((valor * chance) / 100);
            } else if (ef.k === 'status') {
                // Status de baseline: vale enquanto o alvo ainda nao tem (SameStatusCheck).
                // Volateis (ex.: protect/taunted) vivem em alvo.volateis, nao em statusAtual.
                const jaTem = alvo && (alvo.statusAtual === ef.status || (alvo.volateis && alvo.volateis[ef.status]));
                if (jaTem) continue;
                total += Math.floor((100 * chance) / 100);
            }
            // user_hp_damage / maxhp_damage / knockback nao sao status; ignorados aqui
        }
        return total;
    }

    static _direcaoParaAlvo(ator, alvo) {
        const sx = Math.sign(alvo.gridX - ator.gridX);
        const sy = Math.sign(alvo.gridY - ator.gridY);
        return { dx: sx, dy: sy };
    }

    // Escolhe ação de acordo com AttackPattern (DumbAttack/RandomAttack/StatusAttack/SmartAttack)
    // Verifica se a skill pode atingir o alvo a partir da posicao atual (geometria/hitbox/direcao).
    static podeAtingirAgora(ator, alvo, ficha, id) {
        if (!ator || !alvo || !ficha) return false;
        const range = Math.max(1, Number(ficha.range) || 1);
        const dist = AIChoiceEngine.distancia(ator, alvo);
        const align = Number(ficha.targetAlignments) || 4;
        // Moves que nao miram inimigos (self/aliado): usaveis no lugar; valor/range de status e tratado em valorMove.
        if ((align & 4) === 0) {
            return true;
        }
        if (dist > range) return false;
        const motor = (typeof window !== 'undefined') ? (window.hitboxEngine || window.attackArea) : null;
        if (motor && typeof motor.obterAlvosAfetados === 'function') {
            try {
                const atingidos = motor.obterAlvosAfetados(ator, alvo, ficha) || [];
                if (atingidos.indexOf(alvo) >= 0) return true;
                return false;
            } catch (_) { /* fallback abaixo */ }
        }
        // Fallback conservador: exige alinhamento em 8 vias para skills direcionais/lineares
        const tipo = String(ficha.hitboxType || '');
        const linear = (tipo === 'ProjectileAction' || tipo === 'DashAction' || tipo === 'WaveMotionAction' || tipo === 'ThrowAction' || tipo === 'AttackAction');
        if (linear) {
            const dx = Math.abs(alvo.gridX - ator.gridX);
            const dy = Math.abs(alvo.gridY - ator.gridY);
            return dx === 0 || dy === 0 || dx === dy;
        }
        return dist <= range;
    }

    static escolher(pattern, ator, alvo, ranges, abandon, apenasOfensivos = false) {
        ranges = ranges || { attackRange: 0, statusRange: 0, selfStatusRange: 0 };
        const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
            .filter(e => e !== null && e !== undefined).map(Number);
        const candidatos = [];
        for (const id of equipadas) {
            const ficha = AIChoiceEngine._ficha(id);
            if (!ficha) continue;
            if (apenasOfensivos && AIChoiceEngine._ehStatusSemDano(ficha)) continue;
            // Fase 1/3: usabilidade canonica unica (status/volateis + enabled/sealed/released + PP)
            if (AIChoiceEngine._bloqueadoPorVolatil(ator, id)) continue;
            if (!AIChoiceEngine.podeAtingirAgora(ator, alvo, ficha, id)) continue;
            let valor = AIChoiceEngine.valorMove(ator, alvo, ficha, ranges, abandon, id);
            if (valor > 0) {
                // Fase 7: heuristica leve de conservacao de PP.
                let ppRatio = 1;
                try {
                    const _slot = (window.skillSchema && window.skillSchema.obterSlotSkill) ? window.skillSchema.obterSlotSkill(ator, id) : null;
                    const sc = _slot ? Number(_slot.charges) : (ator && ator.skillCharges ? Number(ator.skillCharges[id]) : NaN);
                    const maxPP = Number(ficha.charges) || 0;
                    if (Number.isFinite(sc) && maxPP > 0) ppRatio = Math.max(0.1, Math.min(1, sc / maxPP));
                } catch (_) {}
                valor = AIChoiceEngine.aplicarIqAoValor(ator, valor * (0.85 + 0.15 * ppRatio));
                candidatos.push({ id, ficha, valor, cat: AIChoiceEngine._catCode(ficha) });
            }
        }

        // Ataque básico (id 0) sempre disponível com alcance/alinhamento: linha base de fallback
        const dist = AIChoiceEngine.distancia(ator, alvo);
        const fichaAtk = AIChoiceEngine._ficha(0);
        if (fichaAtk && AIChoiceEngine.podeAtingirAgora(ator, alvo, fichaAtk, 0)) {
            const valorAtk = AIChoiceEngine.valorMove(ator, alvo, fichaAtk, ranges, abandon, 0);
            candidatos.push({ id: 0, ficha: fichaAtk, valor: Math.max(1, valorAtk), cat: AIChoiceEngine.CATEGORIA_PHYSICAL, basico: true });
        } else if (dist <= 1) {
            // fallback extremo: adjacente mas geometria estranha; permite ataque basico
            const valorAtk = AIChoiceEngine.valorMove(ator, alvo, fichaAtk, ranges, abandon, 0);
            candidatos.push({ id: 0, ficha: fichaAtk, valor: Math.max(1, valorAtk), cat: AIChoiceEngine.CATEGORIA_PHYSICAL, basico: true });
        }

        // exclusive_move_user remove o ataque basico e golpes sem PP da lista.
        if (typeof window !== 'undefined' && window.iqSkillsHooks
            && typeof window.iqSkillsHooks.aplicar === 'function') {
            const ctxCandidatos = { candidatos };
            window.iqSkillsHooks.aplicar('candidatosAtaque', ator, ctxCandidatos);
            const filtrados = ctxCandidatos.candidatos.slice();
            candidatos.length = 0;
            candidatos.push(...filtrados);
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
    window.AIRangeCalculator = AIRangeCalculator;
}
