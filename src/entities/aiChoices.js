// =========================================================================
// ESCOLHA DE ACAO DO INIMIGO (transpiler de PMDC/AIPlan.cs + AttackFoesPlan.cs - PMDO 0.8.12)
//
// Transpila as seguintes partes canonicas:
// - TryAttackChoice: TrySleepAttackChoice / TryFreezeAttackChoice /
//   TryForcedAttackChoice / flinch & fullness->StandardAttack, e AttackPattern 0..4.
// - StandardAttack (0): somente o Attack basico (DefaultSkill).
// - DumbAttack (1): sorteia com peso entre skills + itens + Attack (x2).
// - RandomAttack (2): sorteia entre skills + itens (sem Attack basico);
//   se cair em imaginado, garante uma ofensiva nao-basica que acerta agora.
// - StatusAttack (3): somente skills de categoria Status; sem utilidade -> Wait.
// - SmartAttack (4): melhor nao-status (skills/itens) + melhor status (Status)
//   e sorteio uniforme entre a uniao (sem Attack basico).
// - FillRangeTargets: blindspotOnly, Linear Wide/StopAtWall/ShotBlocked,
//   Area/Throw quadrado, OffsetArea (Tile/Sides/Cross/Area), Loc.Zero e
//   visibilidade simetrica (updateDistanceTargetHash).
// - GetTargetEffect / GetActionDirValue / GetTargetBattleDataEffect:
//   DistanceOnlyEvent (>1 tile), TipOnlyEvent, ThrowBackEvent, WatchOrStrike,
//   Two-Turn/FocusPunch/Present/Ingrain/Splash/PerishSong/Counter/MirrorCoat/
//   Swallow/Bestow/Yawn/Teleport/Rest/Endeavor/DistanceDrop/FutureAttack/OnHit/
//   KnowsMatchups (WonderGuard, AbsorbElement, SemiInvul, Protect, imunidades
//   elementais de status e mod_speed).
// =========================================================================

class AIRangeCalculator {
    // updateDistanceTargetHash canonico: pondera distancia e exige visibilidade simetrica
    static updateTargetHash(hash, key, value, weight, ator = null, x = null, y = null, alvo = null) {
        if (ator && alvo && Number.isFinite(x) && Number.isFinite(y)) {
            if (typeof window !== 'undefined' && window.visao && typeof window.visao.podeVer === 'function') {
                const pode = window.visao.podeVer({ gridX: x, gridY: y, _temporarioIA: true }, alvo, 'char');
                if (!pode) return;
            }
        }
        if (!hash.has(key) || weight < hash.get(key).weight) {
            hash.set(key, { value, weight });
        }
    }

    // Checa se a habilidade do ator tem efeito util sobre o alvo (atkVal > 0)
    static canHitTarget(ator, alvo, ficha, opts = null) {
        if (!ficha) return false;
        const align = Number(ficha.targetAlignments) || 4;
        if ((align & 4) === 0) return false;
        try {
            const ranges = (opts && opts.ranges) || { attackRange: 0, statusRange: 0, selfStatusRange: 0 };
            const abandon = !!(opts && opts.abandon);
            const val = AIChoiceEngine.valorMove(ator, alvo, ficha, ranges, abandon, ficha.id, opts);
            return val > 0;
        } catch (_) {
            return true;
        }
    }

    // Retorna Map<String("x,y"), { value, weight }> com tiles onde o ator pode estar
    // para acertar o alvo, ponderado pela distancia do tile ao alvo.
    static fillRangeTargets(ator, alvo, opts = null) {
        const hash = new Map();
        if (!ator || !alvo) return hash;
        const blindspotOnly = !!(opts && opts.blindspotOnly);
        const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
            .filter(e => e !== null && e !== undefined).map(Number);

        const DIRS = [
            { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 0 }, { x: 1, y: -1 },
            { x: 0, y: -1 }, { x: -1, y: -1 }, { x: -1, y: 0 }, { x: -1, y: 1 }
        ];
        const wideSides = (idx) => {
            const dir = DIRS[idx];
            const isDiag = dir.x !== 0 && dir.y !== 0;
            if (isDiag) return [DIRS[(idx + 5) & 7], DIRS[(idx + 3) & 7]];
            return [DIRS[(idx + 6) & 7], DIRS[(idx + 2) & 7]];
        };
        const chaoLivre = (x, y) => !(window.dungeon && typeof window.dungeon.isChao === 'function' && !window.dungeon.isChao(x, y));

        for (const id of equipadas) {
            if (AIChoiceEngine._bloqueadoPorVolatil(ator, id)) continue;
            const ficha = AIChoiceEngine._ficha(id);
            if (!ficha) continue;
            const align = Number(ficha.targetAlignments) || 4;
            if ((align & 4) === 0) continue;
            if (!AIRangeCalculator.canHitTarget(ator, alvo, ficha, opts)) continue;

            const range = Math.max(1, Number(ficha.range) || 1);
            const tipo = String(ficha.hitboxType || '');
            const isLinear = tipo === 'DashAction' || tipo === 'ProjectileAction' || tipo === 'WaveMotionAction';
            const isArea = tipo === 'AreaAction';
            const isOffset = tipo === 'OffsetAction';
            const isThrow = tipo === 'ThrowAction';

            if (isArea || isThrow) {
                if (blindspotOnly) continue;
                const r = Math.max(1, Math.floor(range));
                for (let dy = -r; dy <= r; dy++) {
                    for (let dx = -r; dx <= r; dx++) {
                        const weight = Math.max(Math.abs(dx), Math.abs(dy));
                        const x = alvo.gridX + dx;
                        const y = alvo.gridY + dy;
                        if (x < 0 || y < 0) continue;
                        AIRangeCalculator.updateTargetHash(hash, x + ',' + y, { id, area: true }, weight, ator, x, y, alvo);
                    }
                }
            } else if (isLinear) {
                if (blindspotOnly) continue;
                const stopAtWall = ficha.stopAtWall !== false;
                const isWide = !!(ficha.wide || ficha.isWide || tipo === 'WaveMotionAction');
                for (let idx = 0; idx < DIRS.length; idx++) {
                    const d = DIRS[idx];
                    const [left, right] = wideSides(idx);
                    for (let ii = 1; ii <= range; ii++) {
                        const x = alvo.gridX + d.x * ii;
                        const y = alvo.gridY + d.y * ii;
                        if (x < 0 || y < 0) break;
                        if (stopAtWall && !chaoLivre(x, y)) break;
                        if (window.dungeon && typeof window.dungeon.obterAtorEm === 'function') {
                            const prevX = alvo.gridX + d.x * (ii - 1);
                            const prevY = alvo.gridY + d.y * (ii - 1);
                            const bl = (ii > 1) ? window.dungeon.obterAtorEm(prevX, prevY, ator) : null;
                            if (bl && !bl.estaMorrendo) break;
                        }
                        AIRangeCalculator.updateTargetHash(hash, x + ',' + y, { id, linea: ii }, ii, ator, x, y, alvo);
                        if (isWide) {
                            const lx = x + left.x, ly = y + left.y;
                            const rx = x + right.x, ry = y + right.y;
                            if (lx >= 0 && ly >= 0 && chaoLivre(lx, ly)) {
                                AIRangeCalculator.updateTargetHash(hash, lx + ',' + ly, { id, wide: true }, ii, ator, lx, ly, alvo);
                            }
                            if (rx >= 0 && ry >= 0 && chaoLivre(rx, ry)) {
                                AIRangeCalculator.updateTargetHash(hash, rx + ',' + ry, { id, wide: true }, ii, ator, rx, ry, alvo);
                            }
                        }
                    }
                }
            } else if (isOffset) {
                const hitArea = String(ficha.hitArea || ficha.HitArea || 'Tile');
                for (let idx = 0; idx < DIRS.length; idx++) {
                    const d = DIRS[idx];
                    const bx = alvo.gridX + d.x * range;
                    const by = alvo.gridY + d.y * range;
                    if (bx >= 0 && by >= 0) {
                        AIRangeCalculator.updateTargetHash(hash, bx + ',' + by, { id, offset: true }, range, ator, bx, by, alvo);
                    }
                    if (hitArea === 'Sides') {
                        const [left, right] = wideSides(idx);
                        for (const s of [left, right]) {
                            const sx = bx + s.x, sy = by + s.y;
                            if (sx >= 0 && sy >= 0) AIRangeCalculator.updateTargetHash(hash, sx + ',' + sy, { id, offset: true }, range, ator, sx, sy, alvo);
                        }
                    } else if (hitArea === 'Cross') {
                        for (const c of [{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 }]) {
                            const cx = bx + c.x, cy = by + c.y;
                            if (cx >= 0 && cy >= 0) AIRangeCalculator.updateTargetHash(hash, cx + ',' + cy, { id, offset: true }, range, ator, cx, cy, alvo);
                        }
                    } else if (hitArea === 'Area') {
                        for (let ox = -1; ox <= 1; ox++) {
                            for (let oy = -1; oy <= 1; oy++) {
                                const ax = bx + ox, ay = by + oy;
                                if (ax >= 0 && ay >= 0) AIRangeCalculator.updateTargetHash(hash, ax + ',' + ay, { id, offset: true }, range, ator, ax, ay, alvo);
                            }
                        }
                    }
                }
            } else {
                for (const d of DIRS) {
                    const x = alvo.gridX + d.x;
                    const y = alvo.gridY + d.y;
                    if (x < 0 || y < 0) continue;
                    AIRangeCalculator.updateTargetHash(hash, x + ',' + y, { id }, 1, ator, x, y, alvo);
                }
            }
        }
        if (opts && opts.incluirZero) {
            AIRangeCalculator.updateTargetHash(hash, alvo.gridX + ',' + alvo.gridY, { id: 0, zero: true }, 0);
        }
        return hash;
    }

    static bestAttackTile(hash, currentX, currentY) {
        if (!hash || hash.size === 0) return null;
        let bestTile = null;
        let bestWeight = Infinity;
        for (const [key] of hash) {
            const [x, y] = key.split(',').map(Number);
            const dist = Math.max(Math.abs(x - currentX), Math.abs(y - currentY));
            if (dist < bestWeight) {
                bestWeight = dist;
                bestTile = { x, y };
            }
        }
        return bestTile;
    }

    // PositionChoice canonico (AttackFoesPlan.comparePathValues):
    // - Approach (0): sem desvio, o pathfinding segue direto ao alvo;
    // - Close (1): tile de menor distancia ao alvo (peso do RangeTarget);
    // - Avoid (2): tile de maior distancia ao alvo.
    // Empate: o tile mais proximo do ator (menor caminhada).
    static escolherTileParaPosicao(hash, ator, alvo, posicionamento, extraTurns = 0) {
        if (!hash || hash.size === 0) return null;
        const p = Number(posicionamento);
        if (p === 0) return null;
        let temPesoPositivo = false;
        for (const [, val] of hash) {
            if (Number(val && val.weight) > 0) { temPesoPositivo = true; break; }
        }
        let melhor = null;
        for (const [key, val] of hash) {
            const [x, y] = key.split(',').map(Number);
            const peso = Number(val && val.weight);
            const pesoNum = Number.isFinite(peso) ? peso : 0;
            if (temPesoPositivo && pesoNum <= 0) continue;
            if (x === ator.gridX && y === ator.gridY && !(extraTurns > 0)) continue;
            const distAtor = Math.max(Math.abs(x - ator.gridX), Math.abs(y - ator.gridY));
            const candidato = { x, y, peso: pesoNum, distAtor };
            if (!melhor) { melhor = candidato; continue; }
            const compararPeso = p === 2
                ? candidato.peso > melhor.peso
                : candidato.peso < melhor.peso;
            if (compararPeso || (candidato.peso === melhor.peso && candidato.distAtor < melhor.distAtor)) {
                melhor = candidato;
            }
        }
        return melhor ? { x: melhor.x, y: melhor.y } : null;
    }
}

class AIChoiceEngine {
    // IDs confirmados no dump (Data/Skill/*.json da PMDO 0.8.12):
    static WATCH_OR_STRIKE_IDS = new Set([518, 519, 520, 514]); // Water/Fire/Grass Pledge, Retaliate
    static SLEEP_ONLY = new Set([173, 214]);       // Snore, Sleep Talk (StatusNeededEvent)
    static DISTANCE_ONLY = new Set([252, 660, 389]); // Fake Out, First Impression, Sucker Punch (DistanceOnlyEvent)
    static USER_HP_DAMAGE = new Set([82, 515]);    // Dragon Rage, Final Gambit
    static CUT_HP_FRACTION = new Set([162]);       // Super Fang
    static MAXHP_DAMAGE = new Set([153, 120]);     // Explosion, Self-Destruct
    static ENDEAVOR = new Set([283]);              // Endeavor
    static REST = new Set([156]);                  // Rest
    static SEMI_INVUL_IDS = new Set([91, 19, 291, 566, 340, 467]); // Dig, Fly, Dive, Phantom Force, Bounce, Shadow Force

    static CATEGORIA_PHYSICAL = 1;
    static CATEGORIA_MAGICAL = 2;
    static CATEGORIA_STATUS = 3;
    static ALIGN_SELF = 1;
    static ALIGN_FRIEND = 2;
    static ALIGN_FOE = 4;

    static _efeitosDe(id) {
        if (typeof window === 'undefined') return [];
        const tbl = window.SKILLS_EFFECTS;
        const arr = tbl && tbl[String(id)];
        return Array.isArray(arr) ? arr : [];
    }

    static _nomeInternoFicha(id, ficha) {
        if (ficha && ficha.internalName) return String(ficha.internalName).toLowerCase();
        if (typeof window !== 'undefined') {
            const sa = window.SKILLS_AUTO && window.SKILLS_AUTO[String(id)];
            if (sa && (sa.internalName || sa.idName)) return String(sa.internalName || sa.idName).toLowerCase();
            const sb = window.SKILLS_BATTLE_DATA && window.SKILLS_BATTLE_DATA[Number(id)];
            const iname = sb && ((sb.data && sb.data.internalName) || sb.internalName);
            if (iname) return String(iname).toLowerCase();
        }
        const n = ficha && (ficha.nome || ficha.name);
        return n ? String(n).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') : '';
    }

    static _temStatus(ator, statusId) {
        if (!ator || !statusId) return false;
        const s = String(statusId).toLowerCase();
        if (String(ator.statusAtual || '').toLowerCase() === s) return true;
        return !!(ator.volateis && ator.volateis[s]);
    }

    static _ehFoeEntre(ator, outro) {
        if (!ator || !outro || ator === outro) return false;
        const aFoe = Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator);
        const oFoe = Array.isArray(window.listaInimigos) && window.listaInimigos.includes(outro);
        return aFoe !== oFoe;
    }

    static _flagsDoAtor(ator, opts) {
        if (opts && opts.flags != null) return Number(opts.flags) || 0;
        if (ator && ator.flags != null) return Number(ator.flags) || 0;
        const tat = ator && (ator.tatica || (window.AITactic && window.AITactic.obter && window.AITactic.obter(ator.taticaId)));
        return tat && tat.flags != null ? Number(tat.flags) || 0 : 0;
    }

    static _temFlag(flags, bit) {
        const F = (typeof window !== 'undefined' && window.AIFlags) ? window.AIFlags : null;
        return !!(F && bit && typeof F.tem === 'function' && F.tem(flags, bit));
    }

    static _cantInteract(ator) {
        if (!ator || typeof window === 'undefined' || !window.statusEngine) return false;
        if (typeof window.statusEngine.cantInteract === 'function') return !!window.statusEngine.cantInteract(ator);
        if (typeof window.statusEngine.ehCharge === 'function') return !!window.statusEngine.ehCharge(ator);
        return false;
    }

    static _alvosVistosSimples(ator, apenasFoe = true) {
        if (!ator || typeof window === 'undefined') return [];
        const aFoe = Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator);
        const lista = aFoe
            ? [window.player, ...(Array.isArray(window.listaAliados) ? window.listaAliados : [])]
            : (Array.isArray(window.listaInimigos) ? window.listaInimigos : []);
        return lista.filter(c => {
            if (!c || c === ator || c.estaMorrendo) return false;
            if (apenasFoe && typeof window.ehAlvoHostilParaIA === 'function' && !window.ehAlvoHostilParaIA(ator, c)) return false;
            if (window.visao && typeof window.visao.podeVer === 'function') return window.visao.podeVer(ator, c, 'char');
            return true;
        });
    }

    // B7/B6: pre-condicoes que invalidam a move (Peso = 0)
    static _naoAtendidos(ator, alvo, id, ficha = null, opts = null) {
        if (id === null || id === undefined) return true;
        const e = Number(id);
        const iname = AIChoiceEngine._nomeInternoFicha(e, ficha);
        if ((AIChoiceEngine.SLEEP_ONLY.has(e) || iname === 'snore' || iname === 'sleep_talk')
            && (!ator || !AIChoiceEngine._temStatus(ator, 'sleep'))) {
            return false;
        }
        // AIPlan.cs:2017-2022: DistanceOnlyEvent exige dist > 1 (InRange(..., 1) -> return 0)
        if (AIChoiceEngine.DISTANCE_ONLY.has(e) || (ficha && ficha.distanceOnly)) {
            if (ator && alvo && AIChoiceEngine.distancia(ator, alvo) <= 1) return false;
        }
        // AIPlan.cs:2011-2016: TipOnlyEvent exige distancia exata maxima
        if (ficha && ficha.tipOnly && ator && alvo) {
            const range = Math.max(1, Number(ficha.range) || 1);
            if (AIChoiceEngine.distancia(ator, alvo) <= range - 1) return false;
        }
        // AIPlan.cs:1771-1782: WatchOrStrikeEvent retorna 0 se a ChargeStatus ja estiver ativa
        if (AIChoiceEngine.WATCH_OR_STRIKE_IDS.has(e) || iname === 'retaliate' || iname.endsWith('_pledge')) {
            const chargeKey = iname || 'retaliate';
            if (ator && (AIChoiceEngine._temStatus(ator, chargeKey) || AIChoiceEngine._temStatus(ator, 'watch_or_strike'))) {
                return false;
            }
        }
        return true;
    }

    static distancia(ator, alvo) {
        return Math.max(Math.abs(alvo.gridX - ator.gridX), Math.abs(alvo.gridY - ator.gridY));
    }

    static _tiposAlvoDe(alvo) {
        const lista = Array.isArray(alvo && alvo.tiposElementais) ? alvo.tiposElementais : [];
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
    static canAttackTarget(ator, alvo, opts = null) {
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
                const val = AIChoiceEngine.valorMove(ator, alvo, ficha, { attackRange: 0, statusRange: 0, selfStatusRange: 0 }, true, id, opts);
                if (val > 0 && cat !== AIChoiceEngine.CATEGORIA_STATUS) return true;
            } catch (_) { }
        }
        return false;
    }

    static _ehStatusSemDano(ficha) {
        if (!ficha) return false;
        const cat = AIChoiceEngine._catCode(ficha);
        return cat === AIChoiceEngine.CATEGORIA_STATUS || (Number(ficha.basePower) || 0) === 0;
    }

    static choiceEhStatusSemDano(choice) {
        if (!choice || choice.skillId === null || choice.skillId === undefined) return false;
        return AIChoiceEngine._ehStatusSemDano(AIChoiceEngine._ficha(choice.skillId));
    }

    static hasOffensivePotential(ator, alvo, opts = null) {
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
                const val = AIChoiceEngine.valorMove(ator, alvo, ficha, { attackRange: 0, statusRange: 0, selfStatusRange: 0 }, true, id, opts);
                if (val > 0) return true;
            } catch (_) { }
        }
        if (dist <= 1) return true;
        return false;
    }

    static canUseAnyMoveNow(ator, alvo, ranges, abandon, opts = null) {
        if (!ator || !alvo) return false;
        try {
            const choice = AIChoiceEngine.escolher(4, ator, alvo, ranges || { attackRange: 0, statusRange: 0, selfStatusRange: 0 }, !!abandon, false, opts);
            return !!(choice && choice.skillId !== null && choice.skillId !== undefined);
        } catch (_) { return false; }
    }

    static _ficha(id) {
        if (typeof id === 'number' && id === 0) {
            return { id: 0, nome: 'Attack', basePower: 30, range: 1, hitRate: 90, category: { code: AIChoiceEngine.CATEGORIA_PHYSICAL }, targetAlignments: AIChoiceEngine.ALIGN_FOE, element: 'normal' };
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

    // Avalia a utilidade do movimento segundo AIPlan.cs (GetAttackDirValue + GetTargetEffect + GetTargetBattleDataEffect)
    static valorMove(ator, alvo, ficha, ranges, abandon, id, opts = null) {
        if (!ficha) return 0;
        ranges = ranges || { attackRange: 0, statusRange: 0, selfStatusRange: 0 };
        const cat = AIChoiceEngine._catCode(ficha);
        const dist = AIChoiceEngine.distancia(ator, alvo);
        const distLimite = Number.isFinite(Number(ranges.closestFoeDist)) ? Number(ranges.closestFoeDist) : dist;
        const align = Number(ficha.targetAlignments) || 4;
        const atacaFoe = (align & AIChoiceEngine.ALIGN_FOE) !== 0;
        const aliadoOuSelf = ((align & AIChoiceEngine.ALIGN_SELF) !== 0) || ((align & AIChoiceEngine.ALIGN_FRIEND) !== 0);
        const F = (typeof window !== 'undefined' && window.AIFlags) ? window.AIFlags : {};
        const flags = AIChoiceEngine._flagsDoAtor(ator, opts);
        const knowsMatchups = AIChoiceEngine._temFlag(flags, F.KnowsMatchups);
        const playerSense = AIChoiceEngine._temFlag(flags, F.PlayerSense);
        const iname = (id !== null && id !== undefined) ? AIChoiceEngine._nomeInternoFicha(id, ficha) : '';

        // Casos especiais de GetAttackDirValue (AIPlan.cs:1749-1770)
        if (iname === 'dig' || iname === 'fly' || iname === 'dive' || iname === 'phantom_force') {
            if (!AIChoiceEngine._cantInteract(ator) && dist <= 3 && atacaFoe) {
                const multSemi = AIChoiceEngine.efetividade(ficha, alvo);
                if (multSemi > 0) return 100;
            }
        } else if (iname === 'focus_punch') {
            if (!AIChoiceEngine._cantInteract(ator)) return 100;
        }

        if (id !== null && id !== undefined && !AIChoiceEngine._naoAtendidos(ator, alvo, Number(id), ficha, opts)) return 0;

        // Casos especiais de GetTargetEffect (AIPlan.cs:2042-2156)
        const vistosRef = (opts && Array.isArray(opts.seenChars)) ? opts.seenChars : AIChoiceEngine._alvosVistosSimples(ator, true);
        if (iname === 'present' && !AIChoiceEngine._ehFoeEntre(ator, alvo)) {
            const maxHp = (alvo && typeof alvo.obterVidaMaxima === 'function') ? Math.max(1, alvo.obterVidaMaxima()) : 1;
            const hp = (alvo && alvo.hpAtual !== undefined) ? Math.max(0, alvo.hpAtual) : maxHp;
            const healHP = Math.max(1, Math.floor(maxHp / 3));
            const hpWorth = Math.max(maxHp - hp - Math.floor(healHP / 2), 0);
            return Math.floor((hpWorth * 200) / healHP);
        } else if (iname === 'ingrain') {
            const maxHp = (ator && typeof ator.obterVidaMaxima === 'function') ? Math.max(1, ator.obterVidaMaxima()) : 1;
            const hp = (ator && ator.hpAtual !== undefined) ? Math.max(0, ator.hpAtual) : maxHp;
            const perto = vistosRef.some(c => AIChoiceEngine.distancia(ator, c) <= 2);
            if ((hp * 4) / 3 > maxHp && !perto) return 0;
        } else if (iname === 'splash') {
            const perto = vistosRef.some(c => AIChoiceEngine.distancia(ator, c) <= 1);
            return perto ? 100 : 0;
        } else if (iname === 'perish_song') {
            if (!AIChoiceEngine._ehFoeEntre(ator, alvo)) return 0;
        } else if (iname === 'counter' && !knowsMatchups) {
            const mc = ator && ator.volateis && ator.volateis.mirror_coat;
            const c = mc ? Number(mc.contador ?? mc.Counter ?? mc._contador ?? 2) : 0;
            if (AIChoiceEngine._temStatus(ator, 'mirror_coat') && c > 1) return 0;
        } else if (iname === 'mirror_coat' && !knowsMatchups) {
            const ct = ator && ator.volateis && ator.volateis.counter;
            const c = ct ? Number(ct.contador ?? ct.Counter ?? ct._contador ?? 2) : 0;
            if (AIChoiceEngine._temStatus(ator, 'counter') && c > 1) return 0;
        } else if (iname === 'swallow') {
            const stk = ator && ator.volateis && Number(ator.volateis.stockpile?.stack ?? ator.volateis.stockpile ?? 0);
            if (stk > 0) {
                const maxHp = (ator && typeof ator.obterVidaMaxima === 'function') ? Math.max(1, ator.obterVidaMaxima()) : 1;
                const hp = (ator && ator.hpAtual !== undefined) ? Math.max(0, ator.hpAtual) : maxHp;
                const healHP = Math.max(1, Math.floor((maxHp * stk) / 2));
                const hpWorth = Math.max(maxHp - hp - Math.floor(healHP / 2), 0);
                return Math.floor((hpWorth * 200) / healHP);
            }
            return 0;
        } else if (iname === 'bestow') {
            return (ator && ator.equipadoItem && AIChoiceEngine._ehFoeEntre(ator, alvo)) ? 100 : 0;
        } else if (iname === 'yawn') {
            const st = String((alvo && alvo.statusAtual) || '').toLowerCase();
            if (st === 'sleep' || st === 'freeze' || st === 'burn' || st === 'paralyze' || st === 'poison' || st === 'poison_toxic') return 0;
        } else if (iname === 'teleport') {
            if (AIChoiceEngine._temFlag(flags, F.AttackToEscape)) {
                const maxHp = (ator && typeof ator.obterVidaMaxima === 'function') ? Math.max(1, ator.obterVidaMaxima()) : 1;
                const hp = (ator && ator.hpAtual !== undefined) ? Math.max(0, ator.hpAtual) : maxHp;
                if (hp < maxHp) return 100;
                const perto = vistosRef.some(c => AIChoiceEngine.distancia(ator, c) <= 3);
                if (perto) return 100;
            }
            return 0;
        }

        const efeitos = (id !== null && id !== undefined) ? AIChoiceEngine._efeitosDe(Number(id)) : [];
        const chanceDe = (ef) => Math.max(0, Math.min(1, Number(ef.chance) / 100));

        // ThrowBackEvent: arremesso de aliado em direcao a um foe quando !PlayerSense
        if (!playerSense && !AIChoiceEngine._ehFoeEntre(ator, alvo) && efeitos.some(e => e.k === 'throw_back')) {
            const dx = Math.sign(alvo.gridX - ator.gridX), dy = Math.sign(alvo.gridY - ator.gridY);
            if (dx || dy) {
                const foeNaLinha = vistosRef.some(f => {
                    const fdx = f.gridX - ator.gridX, fdy = f.gridY - ator.gridY;
                    return Math.sign(fdx) === dx && Math.sign(fdy) === dy && Math.max(Math.abs(fdx), Math.abs(fdy)) <= 6;
                });
                if (foeNaLinha) return 100;
            }
            return 0;
        }

        // SelfStatusRange aplicado antes de curas/buffs quando !abandon
        const checarSelfRange = () => {
            if (!abandon && ranges.selfStatusRange > 0 && distLimite > ranges.selfStatusRange) return false;
            return true;
        };

        // RestEvent (Rest id 156)
        if (AIChoiceEngine.REST.has(Number(id)) || iname === 'rest') {
            if (!checarSelfRange()) return 0;
            const alvoCura = ((align & AIChoiceEngine.ALIGN_FOE) === 0 && (align & AIChoiceEngine.ALIGN_FRIEND) !== 0 && alvo) ? alvo : ator;
            if (alvoCura && typeof alvoCura.obterVidaMaxima === 'function' && alvoCura.hpAtual !== undefined) {
                const maxHp = Math.max(1, alvoCura.obterVidaMaxima());
                if (alvoCura.hpAtual >= maxHp) return 0;
                const hpMissing = Math.max(maxHp - alvoCura.hpAtual - Math.floor(maxHp / 4), 1);
                return Math.floor((hpMissing * 200) / maxHp);
            }
        }

        // IHealEvent (AIPlan.cs:2217-2225): avaliado no alvo real da cura e sujeito a SelfStatusRange
        const efeitosCura = efeitos.filter(e => e.k === 'heal');
        if (efeitosCura.length > 0) {
            if (!checarSelfRange()) return 0;
            const alvoCura = ((align & AIChoiceEngine.ALIGN_FOE) === 0 && (align & AIChoiceEngine.ALIGN_FRIEND) !== 0 && alvo) ? alvo : ator;
            if (alvoCura && typeof alvoCura.obterVidaMaxima === 'function' && alvoCura.hpAtual !== undefined) {
                const maxHp = Math.max(1, alvoCura.obterVidaMaxima());
                const hpToHeal = Math.max(0, maxHp - alvoCura.hpAtual);
                if (hpToHeal <= 0) return 0;
                let healHP = 0;
                for (const ef of efeitosCura) {
                    healHP = Math.max(1, Math.floor(maxHp * Number(ef.num || 1) / Number(ef.den || 2)));
                    break;
                }
                if (healHP <= 0) return 0;
                const hpWorthHealing = Math.max(hpToHeal - Math.floor(healHP / 2), 0);
                const valor = Math.floor((hpWorthHealing * 200) / healHP);
                return valor > 0 ? valor : 0;
            }
        }

        // Prankster (CategoryAddRangeEvent Category=3 Range=2)
        const bonusStatus = (opts && opts.bonusStatusJaAplicado) ? 0
            : ((typeof window !== 'undefined' && window.abilities && typeof window.abilities.statusRangeBonus === 'function')
                ? window.abilities.statusRangeBonus(ator) : 0);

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
            if (atacaFoe) {
                if (!abandon && ranges.statusRange > 0 && distLimite > ranges.statusRange + bonusStatus) return 0;
                if ((playerSense || !opts || !opts.permitirFogoAmigo) && _friendlyFire() > 0) return 0;
                const valor = Number(id) >= 0 ? AIChoiceEngine.calcularValorStatus(ator, alvo, id, flags) : 0;
                return valor > 0 ? valor : 0;
            }
            if (aliadoOuSelf) {
                if (!checarSelfRange()) return 0;
                // GiveMapStatusEvent / RestorePPEvent / RemoveStateStatus
                if (efeitos.some(e => e.k === 'restore_pp')) {
                    const slots = Array.isArray(ator?.skillsEquipadas) ? ator.skillsEquipadas : [];
                    let tot = 0;
                    for (const sl of slots) {
                        if (sl && Number(sl.ppAtual ?? sl.charges) === 0) tot += (tot > 0 ? 50 : 100);
                    }
                    return tot;
                }
                if (efeitos.some(e => e.k === 'map_status' || e.k === 'clima')) {
                    const efM = efeitos.find(e => e.k === 'map_status' || e.k === 'clima');
                    const curM = (typeof window !== 'undefined' && window.mapStatus && window.mapStatus.id) ? String(window.mapStatus.id) : '';
                    if (curM && efM && String(efM.status || efM.id || '') === curM) return 0;
                    return 100;
                }
                const alvoStatus = ((align & AIChoiceEngine.ALIGN_FRIEND) !== 0 && (align & AIChoiceEngine.ALIGN_SELF) === 0 && alvo) ? alvo : (ator || alvo);
                const valor = Number(id) >= 0 ? AIChoiceEngine.calcularValorStatus(ator, alvoStatus, id, flags) : 0;
                return valor > 0 ? valor : 0;
            }
            return 0;
        }

        // Ofensiva (AIPlan.cs:2643-2785)
        if (!abandon && ranges.attackRange > 0 && distLimite > ranges.attackRange) return 0;
        let mult = AIChoiceEngine.efetividade(ficha, alvo);
        const targetHpMax = (alvo && typeof alvo.obterVidaMaxima === 'function') ? Math.max(1, alvo.obterVidaMaxima()) : 1;
        const targetHp = (alvo && alvo.hpAtual !== undefined) ? Math.max(0, alvo.hpAtual) : targetHpMax;

        // CutHPDamageEvent (Super Fang / MaxHP damage)
        const cutEfeito = efeitos.find(e => e.k === 'cut_hp_fraction' || e.k === 'maxhp_damage');
        if (cutEfeito || AIChoiceEngine.CUT_HP_FRACTION.has(Number(id)) || AIChoiceEngine.MAXHP_DAMAGE.has(Number(id))) {
            const ch = cutEfeito ? chanceDe(cutEfeito) : 1;
            return Math.max(1, Math.floor((200 * Math.max(1, targetHp) * ch) / targetHpMax));
        }

        // UserHPDamageEvent (Dragon Rage, Final Gambit, Water Spout/Eruption): < 20 vira 0
        const userDmg = efeitos.find(e => e.k === 'user_hp_damage');
        if (userDmg) {
            const userMax = (ator && typeof ator.obterVidaMaxima === 'function') ? Math.max(1, ator.obterVidaMaxima()) : 1;
            const userHp = (ator && ator.hpAtual !== undefined) ? Math.max(0, ator.hpAtual) : userMax;
            const ch = chanceDe(userDmg);
            let pwr = userDmg.reverse
                ? Math.max(0, 200 - Math.floor((200 * userHp * ch) / userMax))
                : Math.floor((200 * userHp * ch) / userMax);
            if (pwr < 20) pwr = 0;
            return pwr;
        }

        // EndeavorEvent (AIPlan.cs:2693-2694)
        if (AIChoiceEngine.ENDEAVOR.has(Number(id)) || iname === 'endeavor' || efeitos.some(e => e.k === 'endeavor')) {
            const userHp = (ator && ator.hpAtual !== undefined) ? Math.max(0, ator.hpAtual) : 1;
            return Math.floor((200 * Math.max(0, targetHp - userHp)) / targetHpMax);
        }

        // FutureAttackEvent (Future Sight / Doom Desire): 0 se o alvo ja tiver
        if (iname === 'future_sight' || iname === 'doom_desire') {
            if (AIChoiceEngine._temStatus(alvo, iname) || AIChoiceEngine._temStatus(alvo, 'future_attack')) return 0;
        }

        if ((playerSense || !opts || !opts.permitirFogoAmigo) && _friendlyFire() > 0) return 0;

        // Formula canonica (AIPlan.cs:2652-2665): Power * 2 * strikes (fallback 100), STAB 4/3
        const bp = Number(ficha.basePower) || 0;
        const strikes = Math.max(1, Math.min(5, Number(ficha.strikes) || 1));
        let power = bp > 0 ? (bp * 2 * strikes) : 100;
        if (bp <= 0 && !efeitos.some(e => e.k === 'damage' || e.k === 'fixed_damage' || e.k === 'ohko')) return 0;

        const moveEl = String((ficha.element || ficha.tipo || '')).toUpperCase();
        const tiposAtor = Array.isArray(ator?.tiposElementais) ? ator.tiposElementais.map(t => String(t).toUpperCase()) : [];
        if (moveEl && tiposAtor.includes(moveEl)) {
            power = Math.floor((power * 4) / 3);
        }

        // DistanceDropEvent (AIPlan.cs:2669-2674)
        if (efeitos.some(e => e.k === 'distance_drop')) {
            for (let nn = 0; nn < dist; nn++) power = Math.floor(power / 2);
        }

        // OnHitEvent: ContinuousDamage (*= 3) / Trapping Status (+= 100)
        for (const ef of efeitos) {
            if (ef.k === 'continuous_damage' || ef.k === 'trapping') power *= 3;
            else if (ef.k === 'status' && ef.status && !AIChoiceEngine._temStatus(alvo, ef.status)) power += 100;
        }

        // KnowsMatchups defensivo (AIPlan.cs:2722-2777)
        if (knowsMatchups && alvo) {
            const intr = String(alvo.intrinsic || alvo.habilidade || '').toLowerCase();
            if (intr === 'wonder_guard' && mult <= 1) return 0;
            if (AIChoiceEngine._temStatus(alvo, 'protect')) return 0;
            const alvoSemi = ['dig', 'fly', 'dive', 'phantom_force', 'shadow_force', 'bounce'].some(s => AIChoiceEngine._temStatus(alvo, s));
            const hitRate = Number(ficha.hitRate ?? ficha.accuracy);
            if (alvoSemi && (!Number.isFinite(hitRate) || hitRate >= 0)) return 0;
            if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.modifyDamageTaken === 'function') {
                try {
                    const pre = window.abilities.modifyDamageTaken(alvo, ator, ficha, null, power, { precheck: true, efetividade: mult });
                    if (pre && (pre.absorbed || pre.immune || Number(pre.dano) <= 0)) return 0;
                } catch (_) {}
            }
        }

        if (mult <= 0) return 0;
        power = Math.floor(power * mult);
        return Math.max(1, power);
    }

    static _dir8ParaDelta(dir) {
        const D = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
        return D[dir & 7] || [0, 0];
    }

    static LIMITES_STAT = Object.freeze({
        mod_attack: [-6, 6], mod_defense: [-6, 6],
        mod_special_attack: [-6, 6], mod_special_defense: [-6, 6],
        mod_speed: [-3, 3], mod_evasion: [-6, 6], mod_accuracy: [-6, 6]
    });

    // calculateStatusStackWorth (AIPlan.cs:2788-2829):
    // mod_speed so tem minStack=-1 quando !KnowsMatchups.
    static calcularStatusStackWorth(statusId, stack, existingStack, flags = 0) {
        const limites = AIChoiceEngine.LIMITES_STAT[statusId] || [-6, 6];
        let [minStack, maxStack] = limites;
        let addedWorth = 64;
        if (!Number.isFinite(Number(stack))) return 0;
        stack = Number(stack);
        existingStack = Number(existingStack) || 0;
        const F = (typeof window !== 'undefined' && window.AIFlags) ? window.AIFlags : {};
        const knowsMatchups = AIChoiceEngine._temFlag(flags, F.KnowsMatchups);
        if (stack > 0) {
            if (existingStack >= maxStack) return 0;
            const addableStack = Math.min(stack, maxStack - existingStack);
            addedWorth = Math.floor((addedWorth * addableStack) / stack);
            for (let ii = 0; ii < Math.max(0, existingStack); ii++) addedWorth = Math.floor(addedWorth / 2);
        } else if (stack < 0) {
            if (statusId === 'mod_speed' && !knowsMatchups) minStack = -1;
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

    static _temElemento(alvo, elem) {
        const u = String(elem || '').toUpperCase();
        return AIChoiceEngine._tiposAlvoDe(alvo).includes(u);
    }

    // Valor de uma move de status: soma o peso de cada efeito de status
    static calcularValorStatus(ator, alvo, id, flags = 0) {
        let total = 0;
        const efeitos = (typeof window !== 'undefined' && window.SKILLS_EFFECTS) ? window.SKILLS_EFFECTS[String(id)] : null;
        if (!Array.isArray(efeitos)) return 0;
        const F = (typeof window !== 'undefined' && window.AIFlags) ? window.AIFlags : {};
        const knowsMatchups = AIChoiceEngine._temFlag(flags, F.KnowsMatchups);
        for (const ef of efeitos) {
            const chance = Number(ef.chance);
            if (!Number.isFinite(chance) || chance <= 0) continue;
            if (ef.k === 'stage' && window.MOD_PARA_STAT && window.statStageEngine && typeof window.statStageEngine.obterEstagio === 'function') {
                const stat = window.MOD_PARA_STAT[ef.status];
                if (!stat) continue;
                const existente = Math.trunc(window.statStageEngine.obterEstagio(alvo, stat)) || 0;
                const stack = Number(ef.delta) || 0;
                const valor = AIChoiceEngine.calcularStatusStackWorth(ef.status, stack, existente, flags);
                total += Math.floor((valor * chance) / 100);
            } else if (ef.k === 'status') {
                const st = String(ef.status || '').toLowerCase();
                if (AIChoiceEngine._temStatus(alvo, st)) continue;
                let w = 100;
                if (st === 'in_love') {
                    const gA = ator && ator.genero, gT = alvo && alvo.genero;
                    if (gA && gT && (gA === 'genderless' || gT === 'genderless' || gA === gT)) w = 0;
                } else if (knowsMatchups && st === 'burn' && AIChoiceEngine._temElemento(alvo, 'FIRE')) w = 0;
                else if (knowsMatchups && st === 'freeze' && AIChoiceEngine._temElemento(alvo, 'ICE')) w = 0;
                else if (knowsMatchups && st === 'paralyze' && AIChoiceEngine._temElemento(alvo, 'ELECTRIC')) w = 0;
                else if (knowsMatchups && (st === 'poison' || st === 'poison_toxic')
                    && (AIChoiceEngine._temElemento(alvo, 'POISON') || AIChoiceEngine._temElemento(alvo, 'STEEL'))) w = 0;
                else if (knowsMatchups && st === 'immobilized' && AIChoiceEngine._temElemento(alvo, 'GHOST')) w = 0;
                else if (knowsMatchups && st === 'leech_seed' && (AIChoiceEngine._temElemento(alvo, 'GRASS') || AIChoiceEngine._temElemento(alvo, 'PLANTA'))) w = 0;
                else if (st === 'aqua_ring' || st === 'regeneration') {
                    const maxHp = (alvo && typeof alvo.obterVidaMaxima === 'function') ? Math.max(1, alvo.obterVidaMaxima()) : 1;
                    const hp = (alvo && alvo.hpAtual !== undefined) ? Math.max(0, alvo.hpAtual) : maxHp;
                    w = (hp <= Math.floor((maxHp * 3) / 4)) ? Math.floor(((maxHp - hp) * 100) / maxHp) : 0;
                } else if (st === 'disable') {
                    const temLast = alvo && (alvo._ultimoSlotUsado != null || alvo.last_used_move_slot != null || AIChoiceEngine._temStatus(alvo, 'last_used_move_slot'));
                    if (!temLast) w = 0;
                }
                if (w > 0) total += Math.floor((w * chance) / 100);
            }
        }
        return total;
    }

    static _direcaoParaAlvo(ator, alvo) {
        const sx = Math.sign(alvo.gridX - ator.gridX);
        const sy = Math.sign(alvo.gridY - ator.gridY);
        return { dx: sx, dy: sy };
    }

    static podeAtingirAgora(ator, alvo, ficha, id) {
        if (!ator || !alvo || !ficha) return false;
        const range = Math.max(1, Number(ficha.range) || 1);
        const dist = AIChoiceEngine.distancia(ator, alvo);
        const align = Number(ficha.targetAlignments) || 4;
        if ((align & 4) === 0) return true;
        if (dist > range) return false;
        const motor = (typeof window !== 'undefined') ? (window.hitboxEngine || window.attackArea) : null;
        if (motor && typeof motor.obterAlvosAfetados === 'function') {
            try {
                const atingidos = motor.obterAlvosAfetados(ator, alvo, ficha) || [];
                if (atingidos.indexOf(alvo) >= 0) return true;
                return false;
            } catch (_) { }
        }
        const tipo = String(ficha.hitboxType || '');
        const linear = (tipo === 'ProjectileAction' || tipo === 'DashAction' || tipo === 'WaveMotionAction' || tipo === 'ThrowAction' || tipo === 'AttackAction');
        if (linear) {
            const dx = Math.abs(alvo.gridX - ator.gridX);
            const dy = Math.abs(alvo.gridY - ator.gridY);
            return dx === 0 || dy === 0 || dx === dy;
        }
        return dist <= range;
    }

    static RANGES_HIPOTETICOS = Object.freeze({ attackRange: 0, statusRange: 0, selfStatusRange: 0 });

    // Monta os pools de candidatos como as listas do PMDC (AIPlan.cs)
    static _montarCandidatos(ator, alvo, ranges, abandon, apenasOfensivos, opts = null) {
        ranges = ranges || AIChoiceEngine.RANGES_HIPOTETICOS;
        const pools = {
            total: [],
            ofensivosAgora: [],
            statusTotal: [],
            statusAgora: [],
            naoStatusAgora: [],
            semBasicoTotal: [],
            semBasicoOfensivosAgora: [],
            semBasicoNaoStatusAgora: []
        };
        const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : [])
            .filter(e => e !== null && e !== undefined).map(Number);

        const registrar = (id, ficha, basico, forcarAgora) => {
            if (!ficha) return;
            const cat = AIChoiceEngine._catCode(ficha);
            const status = cat === AIChoiceEngine.CATEGORIA_STATUS || (Number(ficha.basePower) || 0) === 0;
            const statusEstrito = cat === AIChoiceEngine.CATEGORIA_STATUS;
            if (apenasOfensivos && status) return;
            const atingeAgora = !!forcarAgora || AIChoiceEngine.podeAtingirAgora(ator, alvo, ficha, id);
            let valor = atingeAgora
                ? AIChoiceEngine.valorMove(ator, alvo, ficha, ranges, abandon, id, opts) : 0;
            let imaginado = false;
            if (valor <= 0) {
                valor = AIChoiceEngine.valorMove(ator, alvo, ficha, AIChoiceEngine.RANGES_HIPOTETICOS, true, id, opts);
                imaginado = valor > 0;
            }
            if (valor <= 0) return;
            valor = AIChoiceEngine.aplicarIqAoValor(ator, valor);
            if (valor <= 0) return;
            const candidato = { id, ficha, valor, cat, basico: !!basico, imaginado };
            pools.total.push(candidato);
            if (!basico) pools.semBasicoTotal.push(candidato);
            if (statusEstrito || (status && cat === 0)) pools.statusTotal.push(candidato);
            if (!imaginado) {
                if (status) pools.statusAgora.push(candidato);
                else {
                    pools.naoStatusAgora.push(candidato);
                    if (!basico) pools.semBasicoNaoStatusAgora.push(candidato);
                }
            }
            if (!status && !imaginado) {
                pools.ofensivosAgora.push(candidato);
                if (!basico) pools.semBasicoOfensivosAgora.push(candidato);
            }
        };

        for (const id of equipadas) {
            if (AIChoiceEngine._bloqueadoPorVolatil(ator, id)) continue;
            const instIA = ator.skillInstances && ator.skillInstances[Number(id)];
            if (instIA && instIA.aiEnabled === false) continue;
            registrar(id, AIChoiceEngine._ficha(id), false, false);
        }

        // Ataque basico (id 0): entra em pools.total (StandardAttack / DumbAttack)
        const fichaAtk = AIChoiceEngine._ficha(0);
        const dist = AIChoiceEngine.distancia(ator, alvo);
        const basicoAgora = AIChoiceEngine.podeAtingirAgora(ator, alvo, fichaAtk, 0) || dist <= 1;
        registrar(0, fichaAtk, true, basicoAgora);

        if (typeof window !== 'undefined' && window.iqSkillsHooks
            && typeof window.iqSkillsHooks.aplicar === 'function') {
            const ctxCandidatos = { candidatos: pools.total };
            window.iqSkillsHooks.aplicar('candidatosAtaque', ator, ctxCandidatos);
            const filtrados = Array.isArray(ctxCandidatos.candidatos) ? ctxCandidatos.candidatos.slice() : [];
            const remover = cues => {
                for (let i = cues.length - 1; i >= 0; i--) {
                    if (filtrados.indexOf(cues[i]) < 0) cues.splice(i, 1);
                }
            };
            remover(pools.total);
            remover(pools.ofensivosAgora);
            remover(pools.statusTotal);
            remover(pools.statusAgora);
            remover(pools.naoStatusAgora);
            remover(pools.semBasicoTotal);
            remover(pools.semBasicoOfensivosAgora);
            remover(pools.semBasicoNaoStatusAgora);
        }
        return pools;
    }

    static _maiores(candidatos) {
        let maior = -Infinity;
        for (const c of candidatos) if (c.valor > maior) maior = c.valor;
        if (maior === -Infinity) return [];
        return candidatos.filter(c => c.valor === maior);
    }

    static _paraEscolha(c) {
        return { skillId: c.id, valor: c.valor };
    }

    // TrySleepAttackChoice / TryFreezeAttackChoice / TryForcedAttackChoice (AIPlan.cs:697-721, 1003-1126)
    static escolherPorCondicao(ator, alvo, flags, ranges, abandon, opts = null) {
        if (!ator || !alvo) return null;
        const equipadas = (Array.isArray(ator.equipadas) ? ator.equipadas : []).filter(e => e !== null && e !== undefined).map(Number);
        const F = (typeof window !== 'undefined' && window.AIFlags) ? window.AIFlags : {};
        const itemMaster = AIChoiceEngine._temFlag(flags, F.ItemMaster);
        const playerSense = AIChoiceEngine._temFlag(flags, F.PlayerSense);
        const dist = AIChoiceEngine.distancia(ator, alvo);
        const fichaAtk = AIChoiceEngine._ficha(0);
        const basicoAgora = AIChoiceEngine.podeAtingirAgora(ator, alvo, fichaAtk, 0) || dist <= 1;

        if (AIChoiceEngine._temStatus(ator, 'sleep')) {
            const cands = [];
            for (const id of equipadas) {
                if (AIChoiceEngine._bloqueadoPorVolatil(ator, id)) continue;
                const ficha = AIChoiceEngine._ficha(id);
                const iname = AIChoiceEngine._nomeInternoFicha(id, ficha);
                if (AIChoiceEngine.SLEEP_ONLY.has(id) || iname === 'sleep_talk' || iname === 'snore') {
                    if (AIChoiceEngine.podeAtingirAgora(ator, alvo, ficha, id)) {
                        const v = AIChoiceEngine.valorMove(ator, alvo, ficha, ranges, abandon, id, opts);
                        if (v > 0) cands.push({ tipo: 'ATTACK', skillId: id, alvo, valor: v });
                    }
                }
            }
            if (itemMaster && String(ator.equipadoItem || '') === 'berry_lum') {
                cands.push({ tipo: 'ITEM', itemId: 'berry_lum', alvo: ator, valor: 100 });
            }
            if (basicoAgora) cands.push({ tipo: 'ATTACK', skillId: 0, alvo, valor: 30 });
            if (cands.length > 0) return cands[Math.floor(Math.random() * cands.length)];
            return { tipo: 'ATTACK', skillId: 0, alvo };
        }

        if (AIChoiceEngine._temStatus(ator, 'freeze')) {
            const cands = [];
            for (const id of equipadas) {
                if (AIChoiceEngine._bloqueadoPorVolatil(ator, id)) continue;
                const ficha = AIChoiceEngine._ficha(id);
                if (ficha && String(ficha.element || '').toLowerCase() === 'fire' && AIChoiceEngine.podeAtingirAgora(ator, alvo, ficha, id)) {
                    const v = AIChoiceEngine.valorMove(ator, alvo, ficha, ranges, abandon, id, opts);
                    if (v > 0) cands.push({ tipo: 'ATTACK', skillId: id, alvo, valor: v });
                }
            }
            if (itemMaster && String(ator.equipadoItem || '') === 'berry_lum') {
                cands.push({ tipo: 'ITEM', itemId: 'berry_lum', alvo: ator, valor: 100 });
            }
            if (basicoAgora) cands.push({ tipo: 'ATTACK', skillId: 0, alvo, valor: 30 });
            if (cands.length > 0) return cands[Math.floor(Math.random() * cands.length)];
            return { tipo: 'ATTACK', skillId: 0, alvo };
        }

        if (AIChoiceEngine._cantInteract(ator)) {
            if (basicoAgora) return { tipo: 'ATTACK', skillId: 0, alvo };
            const cantWalk = !!(window.statusEngine && typeof window.statusEngine.naoPodeAndar === 'function' && window.statusEngine.naoPodeAndar(ator));
            return cantWalk ? { tipo: 'ATTACK', skillId: 0, alvo } : { tipo: 'WAIT' };
        }

        if (!playerSense && (AIChoiceEngine._temStatus(ator, 'flinch') || (Number.isFinite(Number(ator.belly)) && Number(ator.belly) <= 0))) {
            return { tipo: 'FORCE_PATTERN', pattern: 0 };
        }
        return null;
    }

    static escolher(pattern, ator, alvo, ranges, abandon, apenasOfensivos = false, opts = null) {
        const p = Number(pattern);
        const pools = AIChoiceEngine._montarCandidatos(ator, alvo, ranges, abandon, apenasOfensivos, opts);

        // StandardAttack: somente o ataque basico.
        if (p === 0) {
            const basico = pools.total.find(c => c.basico && !c.imaginado);
            return basico ? AIChoiceEngine._paraEscolha(basico) : null;
        }
        // DumbAttack: peso de todas as acoes (skill + basico x2).
        if (p === 1) {
            if (pools.total.length === 0) return null;
            const pesos = pools.total.map(c => c.basico ? c.valor * 2 : c.valor);
            const escolhido = AIChoiceEngine._sorteioPonderado(pesos, pools.total);
            return escolhido.imaginado ? null : AIChoiceEngine._paraEscolha(escolhido);
        }
        // RandomAttack: sorteia entre todas as skills (sem DefaultSkill); se cair em imaginado,
        // garante uma ofensiva nao-basica que acerta agora.
        if (p === 2) {
            const candTotal = pools.semBasicoTotal;
            if (candTotal.length === 0) return null;
            const pesos = candTotal.map(c => c.valor);
            const escolhido = AIChoiceEngine._sorteioPonderado(pesos, candTotal);
            if (!escolhido.imaginado) return AIChoiceEngine._paraEscolha(escolhido);
            const garantidas = pools.semBasicoOfensivosAgora;
            if (garantidas.length === 0) return null;
            const pesosGarantidos = garantidas.map(c => c.valor);
            return AIChoiceEngine._paraEscolha(
                AIChoiceEngine._sorteioPonderado(pesosGarantidos, garantidas));
        }
        // StatusAttack: somente status. Se nao houver status util, Wait.
        if (p === 3) {
            if (pools.statusTotal.length === 0) return null;
            const pesos = pools.statusTotal.map(c => c.valor);
            const escolhido = AIChoiceEngine._sorteioPonderado(pesos, pools.statusTotal);
            return escolhido.imaginado ? null : AIChoiceEngine._paraEscolha(escolhido);
        }
        // SmartAttack: melhor nao-status (sem DefaultSkill) e melhor status, sorteio uniforme entre a uniao.
        const uniao = AIChoiceEngine._maiores(pools.semBasicoNaoStatusAgora)
            .concat(AIChoiceEngine._maiores(pools.statusAgora));
        if (uniao.length === 0) return null;
        return AIChoiceEngine._paraEscolha(uniao[Math.floor(Math.random() * uniao.length)]);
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
