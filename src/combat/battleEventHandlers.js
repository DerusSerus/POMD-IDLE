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

   // Handlers no-op seguros (infra ainda ausente no motor, mas o tipo precisa ser reconhecido para observabilidade)
   const NOOP_TYPES_SKIPPED = [
     'PMDC.Dungeon.RemoveTerrainStateEvent',   // requer mapeamento de tiles/terreno romp�vel (adiado)
     'PMDC.Dungeon.RemoveTerrainEvent',
     'PMDC.Dungeon.ChangeTerrainEvent',
     'PMDC.Dungeon.ShatterTerrainEvent',
     'PMDC.Dungeon.SetTrapEvent',               // requer armadilhas no mapa (adiado)
     'PMDC.Dungeon.RemoveTrapEvent',
     'PMDC.Dungeon.TriggerTrapEvent',
     'PMDC.Dungeon.CounterTrapEvent',
     'PMDC.Dungeon.RevealTrapEvent',
     'PMDC.Dungeon.GiveMapStatusEvent',         // requer mapeamento/compreens�o completa de MapStatus (adiado)
     'PMDC.Dungeon.RemoveItemEvent',            // hold items no ch�o/invent�rio de aliados (infra adiada)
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
         // BoostCriticalEvent pode ser tratado como stage/status em algumas implementações; tentativa conservadora
         if (t === 'PMDC.Dungeon.BoostCriticalEvent') {
           for (const alvo of alvosEvento(ctx, ev)) ok = aplicarStatusEm(alvo, pick(ev, ['StatusID', 'Status'], 'focus_energy'), ev) || ok;
           return { ok, criticalBoost: true };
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

     // Fallback seguro para eventos ainda não implementados explicitamente: tenta despachar aninhados.
     // (não registra handlers "noop" destrutivos; tipos desconhecidos continuam como semHandler/fallback)
   }

   registrar();
 })();
