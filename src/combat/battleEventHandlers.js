// Handlers incrementais de eventos de batalha ($type PMDC/RogueEssence) para o battleEventDispatcher (Fase 5)
 // Implementação progressiva e tolerante: aplica efeitos quando há informação suficiente, com fallback seguro.
 (function () {
   'use strict';

   function getDisp() {
     return (typeof window !== 'undefined') ? window.battleEventDispatcher : null;
   }

   function toArray(v) {
     if (Array.isArray(v)) return v;
     if (v == null) return [];
     return [v];
   }

   function pick(ev, keys, fallback) {
     if (!ev || typeof ev !== 'object') return fallback;
     for (const k of keys) {
       if (ev[k] !== undefined) return ev[k];
     }
     return fallback;
   }

      // Canonico (PMDC/RogueEssence): AffectTarget=true -> contexto.Target (o alvo); false -> contexto.User (o atacante).
   function alvoPrincipal(ctx, ev) {
     const affectTarget = pick(ev, ['AffectTarget'], true);
     if (affectTarget === false) return ctx && ctx.atacante ? ctx.atacante : null;
     return (ctx && ctx.alvo) ? ctx.alvo : (ctx && ctx.atacante ? ctx.atacante : null);
   }

   function alvosEvento(ctx, ev) {
     const affectTarget = pick(ev, ['AffectTarget'], true);
     if (affectTarget === false) return ctx && ctx.atacante ? [ctx.atacante] : [];
     if (ctx && Array.isArray(ctx.alvos) && ctx.alvos.length) return ctx.alvos;
     if (ctx && ctx.alvo) return [ctx.alvo];
     return ctx && ctx.atacante ? [ctx.atacante] : [];
   }

   // mod_* = est�gios do PMDO (mod_attack, mod_special_defense etc.) - tratar como statStage DEmais coisas como status
   function aplicarStackEm(entidade, statusId, ev) {
     if (!entidade || !statusId) return false;
     const map = (typeof window !== 'undefined' && window.MOD_PARA_STAT) ? window.MOD_PARA_STAT : null;
     const stackInfo = map ? map[String(statusId)] : null;
     if (stackInfo) {
       const sse = (typeof window !== 'undefined') ? window.statStageEngine : null;
       if (!sse || typeof sse.aplicarEstagio !== 'function') return false;
       const delta = Number(pick(ev, ['Stack', 'Stacks', 'Delta', 'Amount', 'StatusValue'], -1));
       try { sse.aplicarEstagio(entidade, stackInfo, Number.isFinite(delta) && delta !== 0 ? delta : -1, {}); return true; } catch (_) { return false; }
     }
     return aplicarStatusEm(entidade, statusId, ev);
   }

   function aplicarStatusEm(entidade, statusId, ev) {
     if (!entidade || !statusId) return false;
     const se = (typeof window !== 'undefined') ? window.statusEngine : null;
     if (!se || typeof se.aplicarStatus !== 'function') return false;
     try {
       const op = {};
       // alguns eventos trazem duração/stack; statusEngine atual pode ignorar campos extras
       const stack = pick(ev, ['Stack', 'Stacks', 'StatusStack'], null);
       if (stack != null) op.stack = stack;
       se.aplicarStatus(entidade, String(statusId), op);
       return true;
     } catch (_) { return false; }
   }

   function removerStatusEm(entidade, statusId, ev) {
     if (!entidade) return false;
     const se = (typeof window !== 'undefined') ? window.statusEngine : null;
     if (!se) return false;
     try {
       const id = statusId != null ? String(statusId) : (entidade.statusAtual ? String(entidade.statusAtual) : null);
       if (typeof se.removerStatus === 'function') {
         se.removerStatus(entidade, id, { silencioso: !!pick(ev, ['Silent', 'Msg', 'NoMsg'], false) && pick(ev, ['Msg'], true) === false });
         return true;
       }
     } catch (_) {}
     return false;
   }

   function alterarStages(entidade, ev) {
     if (!entidade) return false;
     const sse = (typeof window !== 'undefined') ? window.statStageEngine : null;
     if (!sse || typeof sse.aplicarEstagio !== 'function') return false;
     let ok = false;
     // Formatos comuns: { StatusID/Stat, Stack/Delta } ou { States: [...] }
     const stat = pick(ev, ['Stat', 'StatusID', 'Status', 'StatID'], null);
     const delta = pick(ev, ['Stack', 'Delta', 'Stages', 'Amount'], null);
     if (stat != null && delta != null) {
       try { sse.aplicarEstagio(entidade, String(stat), Number(delta) || 0, {}); ok = true; } catch (_) {}
     }
     const mods = pick(ev, ['Modifiers', 'Stats', 'StatChanges'], null);
     if (mods && typeof mods === 'object' && !Array.isArray(mods)) {
       for (const k of Object.keys(mods)) {
         try { sse.aplicarEstagio(entidade, String(k), Number(mods[k]) || 0, {}); ok = true; } catch (_) {}
       }
     }
     return ok;
   }

   function curar(entidade, quantidade) {
     if (!entidade) return false;
     const q = Number(quantidade) || 0;
     if (q <= 0) return false;
     try {
       if (typeof entidade.curar === 'function') { entidade.curar(q); return true; }
       if (typeof entidade.hpAtual === 'number') {
         const max = (typeof entidade.obterVidaMaxima === 'function') ? entidade.obterVidaMaxima() : (entidade.vidaMaxima || entidade.hpMax || entidade.hpAtual);
         entidade.hpAtual = Math.min(Number(max) || entidade.hpAtual, entidade.hpAtual + q);
         return true;
       }
     } catch (_) {}
     return false;
   }

   function causarDano(entidade, quantidade) {
     if (!entidade) return false;
     const q = Number(quantidade) || 0;
     if (q <= 0) return false;
     try {
       if (typeof entidade.receberDano === 'function') { entidade.receberDano(q); return true; }
       if (typeof entidade.hpAtual === 'number') { entidade.hpAtual = Math.max(0, entidade.hpAtual - q); return true; }
     } catch (_) {}
     return false;
   }

   // AlignmentDifferentEvent (PMDC): GetMatchup devolve UM alinhamento
   // (Self=1 quando alvo==usuario, Friend=2 para aliados, Foe=4 para inimigos).
   function alinhamentoDe(usuario, alvo) {
     if (!usuario || !alvo) return 4;
     if (alvo === usuario) return 1;
     const ehAliado = (typeof window !== 'undefined' && window.skillEffects
       && typeof window.skillEffects._ehAliado === 'function')
       ? window.skillEffects._ehAliado(alvo, usuario)
       : (alvo.aliado === true || (Array.isArray(window.listaAliados) && window.listaAliados.includes(alvo)));
     return ehAliado ? 2 : 4;
   }

   // Converte o SkillData bruto do dump (chaves PascalCase com pares Key/Value)
   // para o formato do dispatcher (ficha.battle.events[<fase>]).
   function eventosDeSkillDataBruto(nd) {
     const mapa = {
       BeforeTryActions: 'beforeTryActions',
       BeforeActions: 'beforeActions',
       OnActions: 'onActions',
       BeforeExplosions: 'beforeExplosions',
       BeforeHits: 'beforeHits',
       OnHits: 'onHits',
       OnHitTiles: 'onHitTiles',
       AfterActions: 'afterActions',
       ElementEffects: 'elementEffects'
     };
     const out = {};
     for (const bruto of Object.keys(mapa)) {
       const lista = (nd && Array.isArray(nd[bruto])) ? nd[bruto] : [];
       out[mapa[bruto]] = lista
         .map(item => (item && item.Value) ? item.Value : item)
         .filter(item => item && typeof item === 'object');
     }
     return out;
   }

   function fichaSubstitutaDe(ctx, nd) {
     const base = (ctx && ctx.ficha) ? ctx.ficha : {};
     const novoBattle = Object.assign({}, base.battle || {}, {
       element: nd && nd.Element != null ? nd.Element : (base.battle && base.battle.element),
       category: nd && nd.Category != null ? Number(nd.Category) : (base.battle && base.battle.category),
       hitRate: nd && nd.HitRate != null ? Number(nd.HitRate) : (base.battle && base.battle.hitRate),
       events: eventosDeSkillDataBruto(nd)
     });
     return Object.assign({}, base, {
       category: novoBattle.category,
       hitRate: novoBattle.hitRate,
       battle: novoBattle
     });
   }

   // Handlers no-op seguros (infra ainda ausente no motor, mas o tipo precisa ser reconhecido para observabilidade)
   const NOOP_TYPES_SKIPPED = [
     'PMDC.Dungeon.TriggerTrapEvent',
     'PMDC.Dungeon.CounterTrapEvent',
     'PMDC.Dungeon.GiveMapStatusEvent',         // requer mapeamento/compreens�o completa de MapStatus (adiado)
     'PMDC.Dungeon.OHKODamageEvent',            // OHKO j� resolvido pelas skills_effects_data (case ohko)
     'PMDC.Dungeon.KillTrapEvent',              // futuro: quando traps existirem
     'PMDC.Dungeon.WeatherNeededEvent',         // requer state de clima no contexto (adiado)
     'PMDC.Dungeon.ChargeOrReleaseEvent',       // caminho de charge 2-turn j� tratado por pendenteOcultoCharge (SkillLogic)
     'PMDC.Dungeon.WatchOrStrikeEvent',         // ciclo de 2 turnos em SkillLogic (chargeInfo) + FollowUp em statusEngine
     'PMDC.Dungeon.AddElementEvent'             // requer ElementsState com AddElement Eventy neste ponto (adiado)
   ];
   for (const tipo of NOOP_TYPES_SKIPPED) {
     if (typeof getDisp === 'function') {
       const d = getDisp();
       if (d && typeof d.registrarHandler === 'function') {
         if (!d._noopStats) d._noopStats = Object.create(null);
         d.registrarHandler(tipo, function (ctx, ev, meta) {
           d._noopStats[String(tipo)] = (d._noopStats[String(tipo)] || 0) + 1;
           return { ok: false, noop: true, motivo: 'infra_adiada' };
         });
       }
     }
   }

   // =====================================================================
   // Condicionais canonicos (PMDC/Dungeon/GameEffects/BattleEvent/
   // ConditionalBattleEvent.cs). Cada container avalia sua condicao e aplica
   // UM dos BaseEvents sorteado uniformemente (Rand.Next(BaseEvents.Count)).
   // =====================================================================

   // Rand.Next(100) do PMDC: inteiro uniforme em [0, 99].
   function rolar100() {
     return Math.floor(Math.random() * 100);
   }

   function filhosDoEvento(ev) {
     const bruto = ev && (ev.BaseEvents || ev.BaseEvent);
     if (Array.isArray(bruto)) return bruto.filter(e => e && typeof e === 'object');
     return (bruto && typeof bruto === 'object') ? [bruto] : [];
   }

   function aplicarUmEvento(ctx, ev, meta) {
     const filhos = filhosDoEvento(ev);
     if (!filhos.length) return { ok: false, motivo: 'sem_eventos' };
     const escolhido = filhos[Math.floor(Math.random() * filhos.length)];
     const d = getDisp();
     const fase = (meta && meta.fase) || (ctx && ctx.fase) || null;
     const r = (d && typeof d.despacharEvento === 'function')
       ? d.despacharEvento(ctx, escolhido, fase)
       : null;
     return { ok: !!(r && r.handled), tipoFilho: r && r.tipo, resultado: r };
   }

   // AdditionalEffectState.EffectChance (ficha canonica via skillSchema; fallback plano).
   function chanceAdicional(ctx) {
     const f = ctx && ctx.ficha;
     if (!f) return 0;
     let v = null;
     if (f.estados && f.estados.chanceAdicional != null) v = f.estados.chanceAdicional;
     else if (f.additionalEffectChance != null) v = f.additionalEffectChance;
     else if (f.EffectChance != null) v = f.EffectChance;
     if (v == null) return 0;
     const n = Number(v);
     if (!Number.isFinite(n)) return 0;
     return Math.max(0, Math.min(100, Math.trunc(n)));
   }

   // ContactState da skill (SkillStates canonicos) ou flag explicita no contexto.
   function skillTemContato(ctx) {
     const f = ctx && ctx.ficha;
     if (f && f.estados && typeof f.estados.contato === 'boolean') return f.estados.contato;
     if (ctx && ctx.flags && typeof ctx.flags.contato === 'boolean') return ctx.flags.contato;
     return false;
   }

   // DungeonScene.GetMatchup(user, target) == Alignment.Foe
   function ehInimigoDoAtacante(ctx) {
     const a = ctx && ctx.atacante;
     const t = ctx && ctx.alvo;
     if (!a || !t || t === a) return false;
     try {
       if (typeof window !== 'undefined' && window.skillEffects
         && typeof window.skillEffects._ehAliado === 'function') {
         return !window.skillEffects._ehAliado(t, a);
       }
     } catch (_) {}
     if (typeof t.aliado === 'boolean') return !t.aliado;
     return true;
   }

   // BattleActionType.Trap: armadilhas nao disparam OnHitEvent no PMDO.
   function ehAcaoTrap(ctx) {
     const tipo = String((ctx && (ctx.acaoTipo || (ctx.flags && ctx.flags.acaoTipo))) || '').toLowerCase();
     return tipo === 'trap' || tipo === 'armadilha';
   }

   function danoDealtDoStrike(ctx) {
     return Math.max(0, Number(ctx && ctx.dano) || 0);
   }

   function danoTotalDoGolpe(ctx) {
     if (!ctx) return 0;
     const v = (ctx.danoTotal != null) ? ctx.danoTotal : ctx.dano;
     return Math.max(0, Number(v) || 0);
   }

   function registrarCondicionais(d) {
     // AdditionalEvent (OnHits): DamageDealt > 0 e Rand.Next(100) < EffectChance.
     d.registrarHandler('PMDC.Dungeon.AdditionalEvent', function (ctx, ev, meta) {
       if (danoDealtDoStrike(ctx) <= 0) return { ok: false, motivo: 'sem_dano' };
       const chance = chanceAdicional(ctx);
       if (rolar100() >= chance) return { ok: false, motivo: 'chance', chance };
       return aplicarUmEvento(ctx, ev, meta);
     });

     // AdditionalEndEvent (AfterActions): TotalDamageDealt > 0 e a mesma chance.
     d.registrarHandler('PMDC.Dungeon.AdditionalEndEvent', function (ctx, ev, meta) {
       if (danoTotalDoGolpe(ctx) <= 0) return { ok: false, motivo: 'sem_dano' };
       const chance = chanceAdicional(ctx);
       if (rolar100() >= chance) return { ok: false, motivo: 'chance', chance };
       return aplicarUmEvento(ctx, ev, meta);
     });

     // OnHitEvent (OnHits): ActionType != Trap; RequireDamage/RequireContact e
     // Rand.Next(100) <= Chance (inclusivo). Nota canonica: com RequireDamage=true
     // o alinhamento do alvo nao e exigido; com false exige GetMatchup == Foe.
     d.registrarHandler('PMDC.Dungeon.OnHitEvent', function (ctx, ev, meta) {
       if (ehAcaoTrap(ctx)) return { ok: false, motivo: 'trap' };
       const requireDamage = !!pick(ev, ['RequireDamage'], false);
       const requireContact = !!pick(ev, ['RequireContact'], false);
       const chance = Math.max(0, Number(pick(ev, ['Chance'], 0)) || 0);
       if (requireDamage && danoDealtDoStrike(ctx) <= 0) return { ok: false, motivo: 'sem_dano' };
       if (!requireDamage && !ehInimigoDoAtacante(ctx)) return { ok: false, motivo: 'nao_inimigo' };
       if (requireContact && !skillTemContato(ctx)) return { ok: false, motivo: 'sem_contato' };
       if (rolar100() > chance) return { ok: false, motivo: 'chance', chance };
       return aplicarUmEvento(ctx, ev, meta);
     });

     // OnHitAnyEvent (AfterActions): AttackHitTotal > 0 (hits que conectaram) e,
     // se RequireDamage, TotalDamageDealt > 0. Rand.Next(100) <= Chance.
     d.registrarHandler('PMDC.Dungeon.OnHitAnyEvent', function (ctx, ev, meta) {
       const requireDamage = !!pick(ev, ['RequireDamage'], false);
       const chance = Math.max(0, Number(pick(ev, ['Chance'], 0)) || 0);
       const acertos = Math.max(0, Number(ctx && ctx.acertos) || 0);
       if (acertos <= 0) return { ok: false, motivo: 'sem_acerto' };
       if (requireDamage && danoTotalDoGolpe(ctx) <= 0) return { ok: false, motivo: 'sem_dano' };
       if (rolar100() > chance) return { ok: false, motivo: 'chance', chance };
       return aplicarUmEvento(ctx, ev, meta);
     });
   }

   function registrar() {
     const d = getDisp();
     if (!d || typeof d.registrarHandler !== 'function') return;

     // Status: aplicar
     d.registrarHandler('PMDC.Dungeon.StatusBattleEvent', function (ctx, ev) {
       const statusId = pick(ev, ['StatusID', 'Status', 'ID'], null);
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) ok = aplicarStatusEm(alvo, statusId, ev) || ok;
       return { ok, statusId };
     });

     d.registrarHandler('PMDC.Dungeon.StatusStackBattleEvent', function (ctx, ev) {
       const statusId = pick(ev, ['StatusID', 'Status', 'ID'], null);
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) ok = aplicarStackEm(alvo, statusId, ev) || ok;
       return { ok, statusId };
     });

     d.registrarHandler('PMDC.Dungeon.GiveStatusBattleEvent', function (ctx, ev) {
       const statusId = pick(ev, ['StatusID', 'Status', 'ID'], null);
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) ok = aplicarStackEm(alvo, statusId, ev) || ok;
       return { ok, statusId };
     });

     // Status: remover
     d.registrarHandler('PMDC.Dungeon.RemoveStatusBattleEvent', function (ctx, ev) {
       const statusId = pick(ev, ['StatusID', 'Status', 'ID'], null);
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) ok = removerStatusEm(alvo, statusId, ev) || ok;
       return { ok, statusId };
     });

     d.registrarHandler('PMDC.Dungeon.RemoveStateStatusBattleEvent', function (ctx, ev) {
       const statusId = pick(ev, ['StatusID', 'Status', 'ID', 'StateID'], null);
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) ok = removerStatusEm(alvo, statusId, ev) || ok;
       return { ok, statusId };
     });

     // Dano canonico: calculado em SkillLogic.calcularDanoDeStrike (DamageFormulaEvent).
     // Registrado como tratado para a telemetria de fallback nao contar a formula
     // como lacuna — ela roda fora do dispatcher, sobre o mesmo contexto de batalha.
     d.registrarHandler('PMDC.Dungeon.DamageFormulaEvent', function () {
       return { external: true, handler: 'SkillLogic.calcularDanoDeStrike' };
     });

     // Estágios de stats
     const stageTypes = [
       'PMDC.Dungeon.StatChangeEvent',
       'PMDC.Dungeon.StatusStackStateBattleEvent',
       'PMDC.Dungeon.AffectHighestStatBattleEvent',
       'PMDC.Dungeon.BoostCriticalEvent'
     ];
     for (const t of stageTypes) {
       d.registrarHandler(t, function (ctx, ev) {
         let ok = false;
         // PMDC AdditionalEffectBattleEvent.cs: AddCrit soma no CritLevel do
         // contexto de batalha; nao aplica status no alvo.
         if (t === 'PMDC.Dungeon.BoostCriticalEvent') {
           const add = Number(pick(ev, ['AddCrit', 'CritLevel'], 0)) || 0;
           if (!ctx.estado || typeof ctx.estado !== 'object') ctx.estado = Object.create(null);
           ctx.estado.CritLevel = (Number(ctx.estado.CritLevel) || 0) + add;
           return { ok: true, critLevel: ctx.estado.CritLevel };
         }
         for (const alvo of alvosEvento(ctx, ev)) ok = alterarStages(alvo, ev) || ok;
         return { ok };
       });
     }

     // Estados de contexto (BideAccum / MoveCharge / DamageDealt / etc.)
     d.registrarHandler('PMDC.Dungeon.AddContextStateEvent', function (ctx, ev) {
       const estado = pick(ev, ['AddedState', 'State', 'ContextState', 'Added'], null);
       const global = !!pick(ev, ['Global', 'GlobalContextState', 'GlobalState'], false);
       if (!estado || typeof estado !== 'object') return { ok: false, motivo: 'sem_estado' };
       const nome = String(estado.$type || estado.name || 'State').split('.').map(s => s.split(',')[0]).filter(Boolean).pop() || 'State';
       if (!ctx.estado || typeof ctx.estado !== 'object') ctx.estado = Object.create(null);
       if (global) {
         if (!ctx.estadoGlobal || typeof ctx.estadoGlobal !== 'object') ctx.estadoGlobal = Object.create(null);
         ctx.estadoGlobal[nome] = estado;
       } else {
         ctx.estado[nome] = estado;
       }
       return { ok: true, state: nome, global };
     });

     // Cura
     d.registrarHandler('PMDC.Dungeon.RestoreHPEvent', function (ctx, ev) {
       const alvo = alvoPrincipal(ctx, ev) || (ctx && ctx.atacante);
       const max = alvo && (typeof alvo.obterVidaMaxima === 'function' ? alvo.obterVidaMaxima() : (alvo.vidaMaxima || alvo.hpMax || 0));
       let qtd = Number(pick(ev, ['HPNum', 'HP', 'Amount'], 0)) || 0;
       const frac = Number(pick(ev, ['HPFraction', 'Fraction', 'Numerator'], 0)) || 0;
       const denom = Number(pick(ev, ['Denominator'], 0)) || 0;
       if (qtd <= 0 && frac > 0) {
         const f = denom > 0 ? (frac / denom) : frac; // se Fraction já for fração, denom pode ser 0
         qtd = Math.max(1, Math.floor((Number(max) || 0) * (f > 1 ? 1 : f)));
       }
       return { ok: curar(alvo, qtd), qtd };
     });

     // Dreno/Recoil/Corte de HP (aplicação conservadora em HP do usuário/alvo conforme contexto)
     d.registrarHandler('PMDC.Dungeon.HPDrainEvent', function (ctx, ev) {
       // Canônico HPDrainEvent (PMDO): restaura ao atacante 1/DrainFraction do dano causado
       // (Absorb/Mega Drain/Giga Drain/Leech Life/Drain Punch/Horn Leech -> 2; Leech Life/Draining Kiss -> 1).
       // O dano acumulado em afterActions chega em ctx.dano (preenchido pelo golpe; miss acumula 0).
       const user = ctx && ctx.atacante;
       const dano = Number(ctx && ctx.dano) || 0;
       const frac = Number(pick(ev, ['DrainFraction', 'Fraction', 'Divisor'], 0)) || 0;
       const qtd = (frac > 0) ? Math.floor(dano / frac) : 0;
       if (qtd > 0) {
         return { ok: curar(user, qtd), qtd, fonte: 'drain' };
       }
       // fallback: valor explícito no evento (se existir em algum ponto do dump)
       const explicita = Number(pick(ev, ['DrainHP', 'HP', 'Amount'], 0)) || 0;
       if (explicita > 0) {
         const alvo = alvoPrincipal(ctx, ev);
         let ok = false;
         ok = causarDano(alvo, explicita) || ok;
         ok = curar(user, explicita) || ok;
         return { ok, qtd: explicita, fonte: 'explicito' };
       }
       return { ok: false, qtd: 0 };
     });

     d.registrarHandler('PMDC.Dungeon.HPRecoilEvent', function (ctx, ev) {
       const user = ctx && ctx.atacante;
       const frac = Number(pick(ev, ['Fraction', 'HPFraction'], 0)) || 0;
       const denom = Number(pick(ev, ['Denominator'], 0)) || 0;
       const danoRef = Number((ctx && ctx.dano) || pick(ev, ['Damage', 'HP'], 0)) || 0;
       let qtd = Number(pick(ev, ['HP', 'Amount'], 0)) || 0;
       if (qtd <= 0 && frac > 0) {
         const f = denom > 0 ? (frac / denom) : frac;
         qtd = Math.max(1, Math.floor(danoRef * (f > 1 ? 1 : f)));
       }
       return { ok: causarDano(user, qtd), qtd };
     });

     d.registrarHandler('PMDC.Dungeon.CutHPDamageEvent', function (ctx, ev) {
       const alvo = alvoPrincipal(ctx, ev);
       const frac = Number(pick(ev, ['Fraction', 'HPFraction'], 0.5)) || 0.5;
       const denom = Number(pick(ev, ['Denominator'], 0)) || 0;
       const f = denom > 0 ? (frac / denom) : frac;
       const hp = alvo && (typeof alvo.hpAtual === 'number' ? alvo.hpAtual : 0);
       const qtd = Math.max(1, Math.floor(hp * (f > 1 ? 1 : f)));
       return { ok: causarDano(alvo, qtd), qtd };
     });

     // AlignmentDifferentEvent (PMDC): se o alvo pertence ao alinhamento listado
     // (Self=1, Friend=2, Foe=4), o contexto troca de SkillData pelos eventos de
     // NewData para o restante do hit. Usado por Present (cura 1/3), Uproar,
     // Smelling Salts, Wake-Up Slap, Sparkling Aria, Pollen Puff e Freezy Frost
     // quando o alvo e um aliado, e por Self-Destruct/Explosion quando o alvo e
     // o proprio usuario. O hardcode de SkillLogic.calcularDanoDeStrike cobre o
     // "nao causar dano em aliado"; aqui a ficha efetiva passa a ser a NewData.
     d.registrarHandler('PMDC.Dungeon.AlignmentDifferentEvent', function (ctx, ev) {
       const usuario = ctx && ctx.atacante;
       const alvo = ctx && ctx.alvo;
       if (!usuario || !alvo) return { ok: false, motivo: 'sem_alvo' };
       const aceitos = Number(pick(ev, ['Alignments', 'AcceptedTargets'], 0)) || 0;
       const matchup = alinhamentoDe(usuario, alvo);
       if (!(aceitos & matchup)) return { ok: false, motivo: 'alinhamento_diferente', matchup, aceitos };
       const nd = pick(ev, ['NewData'], null);
       if (!nd || typeof nd !== 'object') return { ok: false, motivo: 'sem_newdata' };
       ctx.fichaSubstituta = fichaSubstitutaDe(ctx, nd);
       ctx.substituirFicha = true;
       // A NewData nao carrega a formula de dano separada do motor; o dano dela
       // vem dos OnHits (CutHPDamageEvent/RestoreHPEvent/StatusBattleEvent).
       ctx.suprimirDano = true;
       ctx.sempreAcerta = Number(nd.HitRate) < 0;
       return { ok: true, matchup };
     });

     // ExplorerImmuneEvent (PMDC DamageModBattleEvent): golpe que causa dano zero se o alvo
     // pertence a equipe do jogador (ExplorerTeam). Canonico: DmgMult -1, sem cancelar os
     // demais eventos do hit. O ctx de beforeHits e descartado, entao a marca fica no alvo
     // com a chave skillId+strike e e consumida por entidades.js ao aplicar o dano.
     d.registrarHandler('PMDC.Dungeon.ExplorerImmuneEvent', function (ctx, ev) {
       const alvo = ctx && ctx.alvo;
       if (!alvo) return { ok: false, motivo: 'sem_alvo' };
       const ehExplorador = !!(window.skillEffects && typeof window.skillEffects._ehTimeExplorador === 'function'
         && window.skillEffects._ehTimeExplorador(alvo));
       if (!ehExplorador) return { ok: false, motivo: 'nao_explorador' };
       if (!ctx.flags || typeof ctx.flags !== 'object') ctx.flags = Object.create(null);
       ctx.flags.imuneDano = true;
       alvo._imunidadeExplorador = {
         skillId: Number(ctx.skillId) || 0,
         strikeIndex: Number(ctx.strikeIndex) || 0,
         em: Date.now()
       };
       return { ok: true, imune: true, alvo: alvo.nome || null };
     });

     // =====================================================================
     // EVENTOS DE TILE (PMDC TileMetaBattleEvent / MapItemBattleEvent)
     // Fase ON_HIT_TILES: ctx.tile = { x, y } equivale ao BattleContext.TargetTile
     // entregue por Character.HitTile (ProcessHitLoc/ProcessHitTile).
     // =====================================================================
     function mapaDeJogo() {
       return (typeof window !== 'undefined') ? window.dungeon : null;
     }

     function tileDeContexto(ctx) {
       const t = ctx && ctx.tile;
       if (!t || typeof t !== 'object') return null;
       const x = Number(t.x != null ? t.x : t.X);
       const y = Number(t.y != null ? t.y : t.Y);
       if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
       return { x, y };
     }

     function tipoDoTile(mapa, x, y) {
       if (mapa && typeof mapa.terrenoTipo === 'function') return mapa.terrenoTipo(x, y);
       return null;
     }

     function estadosDoTile(mapa, x, y) {
       if (mapa && typeof mapa.terrenoEstados === 'function') return mapa.terrenoEstados(x, y) || [];
       return [];
     }

     function mudarTerreno(mapa, x, y, destino) {
       if (!mapa || typeof mapa.alterarTerreno !== 'function') return false;
       return mapa.alterarTerreno(x, y, destino) === true;
     }

     // RemoveTerrainBaseEvent/ShatterTerrainEvent: som/VFX apenas quando o tile
     // nao contem personagem (context.Target == null no PMDO).
     function tocarSomDeTile(ctx, ev) {
       if (ctx && ctx.alvo) return;
       const som = pick(ev, ['RemoveSound', 'Sound'], '');
       if (som && typeof window !== 'undefined' && window.audio && typeof window.audio.tocarSFX === 'function') {
         try { window.audio.tocarSFX(String(som)); } catch (_) {}
       }
     }

     // Lista de terrenos (TileTypes/States) normalizada para o ID curto
     // ("wall", "FoliageTerrainState"), aceitando string ou FlagType serializado.
     function nomesDeTerreno(valor) {
       const lista = toArray(valor);
       const out = [];
       for (const item of lista) {
         if (item == null) continue;
         let nome = '';
         if (typeof item === 'string') nome = item;
         else nome = String(item.type || item.fullType || item.FullType || item.ID || item.id || '');
         nome = nome.split('.').pop();
         if (nome) out.push(nome);
       }
       return out;
     }

     d.registrarHandler('PMDC.Dungeon.RemoveTerrainStateEvent', function (ctx, ev) {
       const mapa = mapaDeJogo();
       const t = tileDeContexto(ctx);
       if (!mapa || !t) return { ok: false, motivo: 'sem_tile' };
       const estados = estadosDoTile(mapa, t.x, t.y);
       const alvoEstados = nomesDeTerreno(pick(ev, ['States', 'states'], []));
       const bate = alvoEstados.some(s => estados.indexOf(s) >= 0);
       if (!bate) return { ok: false, motivo: 'estado_ausente', estados, alvoEstados };
       tocarSomDeTile(ctx, ev);
       return { ok: mudarTerreno(mapa, t.x, t.y, 'floor'), tile: t, terreno: 'floor' };
     });

     d.registrarHandler('PMDC.Dungeon.RemoveTerrainEvent', function (ctx, ev) {
       const mapa = mapaDeJogo();
       const t = tileDeContexto(ctx);
       if (!mapa || !t) return { ok: false, motivo: 'sem_tile' };
       const tipo = tipoDoTile(mapa, t.x, t.y);
       const tipos = nomesDeTerreno(pick(ev, ['TileTypes', 'tileTypes'], []));
       if (!tipo || tipos.indexOf(tipo) < 0) return { ok: false, motivo: 'terreno_nao_listado', tipo, tipos };
       tocarSomDeTile(ctx, ev);
       return { ok: mudarTerreno(mapa, t.x, t.y, 'floor'), tile: t, terreno: 'floor' };
     });

     d.registrarHandler('PMDC.Dungeon.ChangeTerrainEvent', function (ctx, ev) {
       const mapa = mapaDeJogo();
       const t = tileDeContexto(ctx);
       if (!mapa || !t) return { ok: false, motivo: 'sem_tile' };
       const tipo = tipoDoTile(mapa, t.x, t.y);
       const de = String(pick(ev, ['TerrainFrom'], '') || '').split('.').pop();
       const para = String(pick(ev, ['TerrainTo'], '') || '').split('.').pop();
       if (!tipo || tipo !== de) return { ok: false, motivo: 'terreno_diferente', tipo, de };
       const destino = (para === 'wall') ? 'wall' : 'floor';
       return { ok: mudarTerreno(mapa, t.x, t.y, destino), tile: t, terreno: destino };
     });

     d.registrarHandler('PMDC.Dungeon.ShatterTerrainEvent', function (ctx, ev) {
       const mapa = mapaDeJogo();
       const t = tileDeContexto(ctx);
       if (!mapa || !t) return { ok: false, motivo: 'sem_tile' };
       const tipo = tipoDoTile(mapa, t.x, t.y);
       const tipos = nomesDeTerreno(pick(ev, ['TileTypes', 'tileTypes'], []));
       if (!tipo || tipos.indexOf(tipo) < 0) return { ok: false, motivo: 'terreno_nao_listado', tipo, tipos };
       tocarSomDeTile(ctx, ev);
       const principal = mudarTerreno(mapa, t.x, t.y, 'floor');
       // ShatterTerrainEvent: destroi tambem os 4 vizinhos cardeais do mesmo tipo.
       const vizinhos = [{ x: t.x, y: t.y - 1 }, { x: t.x, y: t.y + 1 }, { x: t.x - 1, y: t.y }, { x: t.x + 1, y: t.y }];
       let extras = 0;
       for (const v of vizinhos) {
         const tv = tipoDoTile(mapa, v.x, v.y);
         if (tv && tipos.indexOf(tv) >= 0 && mudarTerreno(mapa, v.x, v.y, 'floor')) extras++;
       }
       return { ok: principal || extras > 0, tile: t, vizinhos: extras };
     });

     d.registrarHandler('PMDC.Dungeon.SetTrapEvent', function (ctx, ev) {
       const mapa = mapaDeJogo();
       const t = tileDeContexto(ctx);
       if (!mapa || !t || typeof mapa.definirArmadilha !== 'function') return { ok: false, motivo: 'sem_tile' };
       // Requer TerrainData.Mobility.Passable e EffectTile vazio.
       if (tipoDoTile(mapa, t.x, t.y) !== 'floor') return { ok: false, motivo: 'tile_bloqueado' };
       if (typeof mapa.obterArmadilha === 'function' && mapa.obterArmadilha(t.x, t.y)) {
         return { ok: false, motivo: 'ja_tem_armadilha' };
       }
       const id = String(pick(ev, ['TrapID', 'TrapId', 'Trap'], '') || '');
       if (!id) return { ok: false, motivo: 'sem_id' };
       return { ok: mapa.definirArmadilha(t.x, t.y, id), tile: t, armadilha: id };
     });

     d.registrarHandler('PMDC.Dungeon.RemoveTrapEvent', function (ctx, ev) {
       const mapa = mapaDeJogo();
       const t = tileDeContexto(ctx);
       if (!mapa || !t) return { ok: false, motivo: 'sem_tile' };
       const arm = (typeof mapa.obterArmadilha === 'function') ? mapa.obterArmadilha(t.x, t.y) : null;
       if (!arm) return { ok: false, motivo: 'sem_armadilha' };
       return { ok: mapa.removerArmadilha(t.x, t.y), tile: t, armadilha: arm.id };
     });

     d.registrarHandler('PMDC.Dungeon.RevealTrapEvent', function (ctx, ev) {
       const mapa = mapaDeJogo();
       const t = tileDeContexto(ctx);
       if (!mapa || !t) return { ok: false, motivo: 'sem_tile' };
       return { ok: mapa.revelarArmadilha(t.x, t.y), tile: t };
     });

     d.registrarHandler('PMDC.Dungeon.RemoveItemEvent', function (ctx, ev) {
       const mapa = mapaDeJogo();
       const t = tileDeContexto(ctx);
       if (!mapa || !t) return { ok: false, motivo: 'sem_tile' };
       const bloqueadoPorTerreno = pick(ev, ['BlockedByTerrain'], false) === true;
       const tipo = tipoDoTile(mapa, t.x, t.y);
       if (bloqueadoPorTerreno && tipo !== 'floor') {
         return { ok: false, motivo: 'terreno_bloqueia', tipo };
       }
       const gerenciador = (typeof window !== 'undefined') ? window.itensChaoManager : null;
       const lista = (typeof window !== 'undefined' && Array.isArray(window.itensNoChao)) ? window.itensNoChao : null;
       if (!gerenciador || !lista) return { ok: false, motivo: 'sem_itens_chao' };
       const dbItens = (typeof window !== 'undefined' && window.ITENS_PMDO) ? window.ITENS_PMDO : null;
       const removidos = [];
       const protegidos = [];
       for (const item of lista.slice()) {
         if (!item || item.x !== t.x || item.y !== t.y) continue;
         // RemoveItemEvent canonico (MapItemBattleEvent): dinheiro sempre sai;
         // item com CannotDrop no dataset permanece no chao.
         const ehDinheiro = item.isMoney === true || item.money === true || String(item.id || '') === 'money';
         const def = (!ehDinheiro && dbItens) ? dbItens[String(item.id || '')] : null;
         if (def && def.cannotDrop === true) { protegidos.push(item.id); continue; }
         if (typeof gerenciador.removerDoChao === 'function') {
           if (gerenciador.removerDoChao(item)) removidos.push(item.id);
         } else {
           const idx = lista.indexOf(item);
           if (idx >= 0) { lista.splice(idx, 1); removidos.push(item.id); }
         }
       }
       return { ok: removidos.length > 0, removidos, protegidos, tile: t };
     });

     registrarCondicionais(d);

     // Fallback seguro para eventos ainda não implementados explicitamente: tenta despachar aninhados.
     // (não registra handlers "noop" destrutivos; tipos desconhecidos continuam como semHandler/fallback)
   }

   registrar();
 })();
