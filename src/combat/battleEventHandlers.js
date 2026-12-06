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
    // Textos canônicos de PMDO (Strings/stringsEx.pt.resx) usados por Msg.Key em
    // RemoveStateStatusBattleEvent. Quando o evento traz uma chave conhecida, a
    // mensagem genérica de remoção de status é suprimida e esta é exibida uma vez
    // por alvo. Antes disso a Aromatherapy (312) mostrava apenas "<nome> não está
    // mais <status>.", ignorando o MSG_CURE_ALL do dump.
    const MENSAGENS_CURA_STATUS = {
      MSG_CURE_ALL: '{0} foi curado de seus problemas de estado!',
      MSG_CURE_MAJOR: '{0} foi curado de seus problemas de estado graves!!',
      MSG_CURE_SELF: '{1} de {0} removeu seu problema de estado!'
    };

    function mensagemCuraStatus(ctx, ev, alvo) {
      const msg = pick(ev, ['Msg'], null);
      const chave = msg && (msg.Key || msg.key);
      if (!chave) return null;
      const modelo = MENSAGENS_CURA_STATUS[String(chave)];
      if (!modelo) return null;
      const nomeAlvo = (alvo && alvo.nome) ? alvo.nome : '';
      const nomeOutro = (ctx && ctx.atacante && ctx.atacante.nome) ? ctx.atacante.nome : '';
      return modelo.replace(/\{0\}/g, nomeAlvo).replace(/\{1\}/g, nomeOutro);
    }

    const POWDER_MOVES = new Set(['cotton_spore','magic_powder','poison_powder','powder','rage_powder','sleep_powder','spore','stun_spore']);
    function ehMovePowderCtx(ctx) {
      const id = Number(ctx && (ctx.skillId != null ? ctx.skillId : (ctx.ficha && ctx.ficha.id)));
      if (Number.isFinite(id) && window.SKILLS_AUTO && window.SKILLS_AUTO[String(id)]) {
        const s = window.SKILLS_AUTO[String(id)];
        const key = String(s.internalName || s.idName || s.name || s.nome || '').toLowerCase().replace(/[^a-z0-9_]/g,'_');
        if (POWDER_MOVES.has(key)) return true;
      }
      const f = ctx && ctx.ficha;
      const key2 = String((f && (f.internalName||f.idName||f.name||f.nome||f.id||''))||'').toLowerCase().replace(/[^a-z0-9_]/g,'_');
      if (POWDER_MOVES.has(key2)) return true;
      return false;
    }
    function alvoEhGrass(alvo) {
      const tipos = Array.isArray(alvo?.tiposElementais) ? alvo.tiposElementais : (Array.isArray(alvo?.tipos) ? alvo.tipos : []);
      return tipos.some(t => { const u=String(t||'').toUpperCase(); return u==='GRASS' || u==='GRAMA' || u==='PLANT'; });
    }
    function bloqueadoPorPowder(ctx, alvo) {
      return !!(alvo && ehMovePowderCtx(ctx) && alvoEhGrass(alvo));
    }

    function alvoPrincipal(ctx, ev) {
      const affectTarget = pick(ev, ['AffectTarget'], true);
      if (affectTarget === false) return (ev && ev.__heldOwner) ? ev.__heldOwner : (ctx && ctx.atacante ? ctx.atacante : null);
      return (ctx && ctx.alvo) ? ctx.alvo : (ctx && ctx.atacante ? ctx.atacante : null);
    }

   function alvosEvento(ctx, ev) {
     const affectTarget = pick(ev, ['AffectTarget'], true);
     if (affectTarget === false) { const dono = (ev && ev.__heldOwner) ? ev.__heldOwner : (ctx && ctx.atacante); return dono ? [dono] : []; }
     if (ctx && Array.isArray(ctx.alvos) && ctx.alvos.length) return ctx.alvos;
     if (ctx && ctx.alvo) return [ctx.alvo];
     return ctx && ctx.atacante ? [ctx.atacante] : [];
   }

   // ContextState da skill (PMDC ContextState): usado pelos status que dependem
   // do contexto do golpe, como Infiltrator (skills 498/533).
   function contextStateDaSkill(ctx) {
     const id = Number(ctx && (ctx.skillId != null ? ctx.skillId : (ctx.ficha && ctx.ficha.id)));
     if (!Number.isFinite(id)) return null;
     const mapa = (typeof window !== 'undefined' && window.CONTEXT_STATES) ? window.CONTEXT_STATES : null;
     return mapa ? (mapa[id] || null) : null;
   }

   // StatusBattleEvent: target = AffectTarget ? Target : User; origin =
   // AffectTarget ? User : Target; SelfInflicted forca origin = target. Os status
   // Targeted (chasing/destiny_bond) guardam o origin em TargetChar.
   function alvoEBondDoStatus(ctx, ev) {
     const affectTarget = pick(ev, ['AffectTarget'], true) !== false;
     const selfInflicted = pick(ev, ['SelfInflicted'], false) === true;
     const alvos = alvosEvento(ctx, ev);
     const target = alvos[0] || null;
     const originBase = affectTarget
       ? (ctx && ctx.atacante)
       : (ctx && (ctx.alvo || (Array.isArray(ctx.alvos) ? ctx.alvos[0] : null)));
     return { target, origin: selfInflicted ? target : originBase };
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

   function aplicarStatusEm(entidade, statusId, ev, extras) {
     if (!entidade || !statusId) return false;
     const se = (typeof window !== 'undefined') ? window.statusEngine : null;
     if (!se || typeof se.aplicarStatus !== 'function') return false;
     try {
       const op = {};
       // alguns eventos trazem duração/stack; statusEngine atual pode ignorar campos extras
       const stack = (extras && extras.stack != null)
         ? extras.stack
         : pick(ev, ['Stack', 'Stacks', 'StatusStack'], null);
       if (stack != null) op.stack = stack;
       // StatusStateBattleEvent: CountDownState.Counter injetado no status (Hyper Beam = 4)
       const counter = extras ? Number(extras.counter) : NaN;
       if (Number.isFinite(counter) && counter > 0) op.counter = counter;
       // Leech Seed guarda quem plantou (autor do dreno por turno).
       if (extras && extras.plantaSementeDe) op.plantaSementeDe = extras.plantaSementeDe;
       // Status Targeted (chasing/destiny_bond): TargetChar do PMDO.
       if (extras && extras.targeted) op.targeted = extras.targeted;
       // Infiltrator (ContextState): atravessa Safeguard.
       if (extras && extras.infiltrator) op.infiltrator = true;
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
       // Stockpile nao vive em statusAtual: o motor guarda os stacks em stockpileCount
       // (PMDC StatusStackBattleEvent). RemoveStatusBattleEvent do StackPair precisa
       // consumir todos os stacks ao disparar Spit Up/Swallow.
       if (id === 'stockpile') {
         if (typeof se.removerStockpile === 'function') {
           se.removerStockpile(entidade, { silencioso: true });
           return true;
         }
         return false;
       }
        // T3.3: RemoveStatusBattleEvent tambem solta vinculos (bind/wrap/
        // clamp/salt_cure), que vivem em contaVinculo e nao em statusAtual.
        if (id === 'bind' || id === 'wrap' || id === 'clamp' || id === 'salt_cure') {
          if (typeof se.removerVinculo === 'function') {
            se.removerVinculo(entidade, { silencioso: !!pick(ev, ['Silent', 'Msg', 'NoMsg'], false) });
            return true;
          }
          return false;
        }
       if (typeof se.removerStatus === 'function') {
         se.removerStatus(entidade, id, { silencioso: !!pick(ev, ['Silent', 'Msg', 'NoMsg'], false) && pick(ev, ['Msg'], true) === false });
         return true;
       }
     } catch (_) {}
     return false;
   }

   // RemoveStateStatusBattleEvent (PMDC StatusBattleEvent.cs): percorre os statuses
   // do alvo e remove os que contem um dos StatusStates listados em States.
   // No motor cada combatente tem um unico statusAtual, entao a remocao usa as
   // categorias canonicas de window.STATUS_STATE_TIPOS (bad / major).
   // StatChangeState nao e um status nominal: sao os estagios mod_* do statStageEngine.
   function removerStatusPorEstados(entidade, tipos, ev, opcoes = {}) {
     if (!entidade || !Array.isArray(tipos) || !tipos.length) return 0;
     const se = (typeof window !== 'undefined') ? window.statusEngine : null;
     const cat = (typeof window !== 'undefined') ? window.STATUS_STATE_TIPOS : null;
     let removidos = 0;
     if (tipos.indexOf('StatChangeState') >= 0 && typeof window !== 'undefined' && window.statStageEngine && typeof window.statStageEngine.redefinir === 'function') {
       const antes = entidade.statStages ? JSON.stringify(entidade.statStages) : '';
       window.statStageEngine.redefinir(entidade);
       const depois = entidade.statStages ? JSON.stringify(entidade.statStages) : '';
       if (antes !== depois) removidos++;
     }
     const atual = entidade.statusAtual ? String(entidade.statusAtual) : null;
     if (atual && se && typeof se.removerStatus === 'function') {
       const casaBad = tipos.indexOf('BadStatusState') >= 0 && cat && Array.isArray(cat.bad) && cat.bad.indexOf(atual) >= 0;
       const casaMajor = tipos.indexOf('MajorStatusState') >= 0 && cat && Array.isArray(cat.major) && cat.major.indexOf(atual) >= 0;
       if (casaBad || casaMajor) {
         se.removerStatus(entidade, atual, { silencioso: !!opcoes.silencioso });
         removidos++;
       }
     }
     // Fase 3: volateis (flinch/taunted/encore/disable/yawning/nightmare) sao
     // BadStatusState e vivem em entidade.volateis, fora do slot unico.
     if (se && entidade.volateis && tipos.indexOf('BadStatusState') >= 0) {
       for (const id of Object.keys(entidade.volateis)) {
         se.removerStatus(entidade, id, { silencioso: !!opcoes.silencioso });
         removidos++;
       }
     }
     return removidos;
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
     'PMDC.Dungeon.KillTrapEvent',              // futuro: quando traps existirem
          'PMDC.Dungeon.ChargeOrReleaseEvent',       // caminho de charge 2-turn j� tratado por pendenteOcultoCharge (SkillLogic)
     'PMDC.Dungeon.WatchOrStrikeEvent',         // ciclo de 2 turnos em SkillLogic (chargeInfo) + FollowUp em statusEngine
     // ElementEffectEvent (PMDC GameEffects/ElementEffectEvent.cs): modificadores
     // de eficacia de tipo aplicados por PreTypeEvent, NAO eventos de batalha.
     // O motor usa combate.TABELA_EFETIVIDADE; dispatchar como BattleEvent geraria
     // falso "semHandler" (ex.: NormalizeEvent no ElementEffects do Self-Destruct).
     'PMDC.Dungeon.PreTypeEvent',
     'PMDC.Dungeon.FamilyMatchupEvent',
     'PMDC.Dungeon.CharElementNeededElementEvent',
     'PMDC.Dungeon.RemoveTypeMatchupEvent',
     'PMDC.Dungeon.RemoveTypeWeaknessEvent',
     'PMDC.Dungeon.NoImmunityEvent',
     'PMDC.Dungeon.LessImmunityEvent',
     'PMDC.Dungeon.NoResistanceEvent',
     'PMDC.Dungeon.TypeImmuneEvent',
     'PMDC.Dungeon.TypeVulnerableEvent',
     'PMDC.Dungeon.ScrappyEvent',
     'PMDC.Dungeon.TypeSuperEvent',
     'PMDC.Dungeon.TypeAddEvent',
     'PMDC.Dungeon.NormalizeEvent',
     'PMDC.Dungeon.InverseEvent',
     'PMDC.Dungeon.ShareEquipElementEvent'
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
      // WeatherNeededEvent (PMDC): so aplica os BaseEvents quando o clima do
      // piso bate com WeatherID. Solar Beam usa quatro ramos de dano 2/3 e um
      // ramo sunny de charge, ja tratado por SkillLogic.
      d.registrarHandler('PMDC.Dungeon.WeatherNeededEvent', function (ctx, ev) {
        const esperado = pick(ev, ['WeatherID'], null);
        const clima = (typeof window !== 'undefined' && window.climaEngine && typeof window.climaEngine.get === 'function')
          ? String(window.climaEngine.get() || '') : '';
        if (!esperado || clima !== String(esperado)) {
          return { ok: false, motivo: 'clima', clima, esperado };
        }
        const base = Array.isArray(ev && ev.BaseEvents) ? ev.BaseEvents : [];
        if (!base.length) return { ok: false, noop: true, motivo: 'sem_baseevents' };
        if (d && typeof d.despacharAninhados === 'function') {
          try { d.despacharAninhados(base, ctx, ev); return { ok: true, clima, count: base.length }; } catch (_) {}
        }
        return { ok: false, noop: true, motivo: 'sem_dispatcher' };
      });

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
       const info = alvoEBondDoStatus(ctx, ev);
       const extras = {};
       if (String(statusId) === 'leech_seed' && ctx && ctx.atacante) extras.plantaSementeDe = ctx.atacante;
       // Status Targeted: PMDC grava origin em StatusEffect.TargetChar.
       if (info.origin) extras.targeted = info.origin;
       const cs = contextStateDaSkill(ctx);
       if (cs && cs.infiltrator) extras.infiltrator = true;
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) {
          if (bloqueadoPorPowder(ctx, alvo)) { window.hud?.enviarMensagemLog(` <b>${alvo.nome||'Alvo'}</b> é imune a golpes de pó!`); continue; }
          ok = aplicarStatusEm(alvo, statusId, ev, extras) || ok;
        }
       return { ok, statusId };
     });

     d.registrarHandler('PMDC.Dungeon.StatusStackBattleEvent', function (ctx, ev) {
       const statusId = pick(ev, ['StatusID', 'Status', 'ID'], null);
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) {
          if (bloqueadoPorPowder(ctx, alvo)) { window.hud?.enviarMensagemLog(` <b>${alvo.nome||'Alvo'}</b> é imune a golpes de pó!`); continue; }
          ok = aplicarStackEm(alvo, statusId, ev) || ok;
        }
       return { ok, statusId };
     });

     d.registrarHandler('PMDC.Dungeon.GiveStatusBattleEvent', function (ctx, ev) {
       const statusId = pick(ev, ['StatusID', 'Status', 'ID'], null);
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) {
          if (bloqueadoPorPowder(ctx, alvo)) { window.hud?.enviarMensagemLog(` <b>${alvo.nome||'Alvo'}</b> é imune a golpes de pó!`); continue; }
          ok = aplicarStackEm(alvo, statusId, ev) || ok;
        }
       return { ok, statusId };
     });

     // Status: remover
     d.registrarHandler('PMDC.Dungeon.RemoveStatusBattleEvent', function (ctx, ev) {
       const statusId = pick(ev, ['StatusID', 'Status', 'ID'], null);
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) ok = removerStatusEm(alvo, statusId, ev) || ok;
       return { ok, statusId };
     });

     // StatusStateBattleEvent (PMDC): aplica o status e injeta os StatusStates do
     // evento. O unico state com efeito no motor e CountDownState.Counter, que
     // define a duracao (Hyper Beam/Giga Impact/Roar of Time -> paused por 4).
     d.registrarHandler('PMDC.Dungeon.StatusStateBattleEvent', function (ctx, ev) {
       const statusId = pick(ev, ['StatusID', 'Status', 'ID'], null);
       const estados = toArray(pick(ev, ['States'], []));
       let counter = null;
       for (const st of estados) {
         const tipo = String((st && st.$type) || '');
         if (tipo.indexOf('CountDownState') >= 0) {
           const c = Number(pick(st, ['Counter'], NaN));
           if (Number.isFinite(c) && c > 0) counter = c;
         }
       }
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) {
          if (bloqueadoPorPowder(ctx, alvo)) { window.hud?.enviarMensagemLog(` <b>${alvo.nome||'Alvo'}</b> é imune a golpes de pó!`); continue; }
          ok = aplicarStatusEm(alvo, statusId, ev, { counter }) || ok;
        }
       return { ok, statusId, counter };
     });

     // DisableBattleEvent (PMDC StatusBattleEvent.cs:298-357): aplica o status
     // "disable" gravando no SlotState o slot do ultimo golpe do alvo
     // (LastSlotStatusID="last_used_move_slot"). Sem esse status, sorteia um slot
     // habilitado (RandomFallback e declarado UNUSED no C#, mas o sorteio acontece
     // sempre que nao ha slot anterior). Sem slot possivel: MSG_DISABLE_FAIL.
     d.registrarHandler('PMDC.Dungeon.DisableBattleEvent', function (ctx, ev) {
       const statusId = pick(ev, ['StatusID', 'Status', 'ID'], 'disable');
       const afetaAlvo = pick(ev, ['AffectTarget'], true) !== false;
       const alvos = afetaAlvo ? alvosEvento(ctx, ev) : [(ctx && ctx.atacante) || null];
       const se = (typeof window !== 'undefined') ? window.statusEngine : null;
       if (!se || typeof se.aplicarStatus !== 'function') return { ok: false, statusId };
       let aplicados = 0;
       for (const alvo of alvos) {
         if (!alvo || alvo.estaMorrendo) continue;
         let slot = Number.isFinite(Number(alvo._ultimoSlotUsado)) ? Number(alvo._ultimoSlotUsado) : null;
         if (slot === null) {
           const possiveis = [];
           const skills = Array.isArray(alvo.equipadas) ? alvo.equipadas : [];
           for (let i = 0; i < skills.length; i++) {
             const eq = skills[i];
             if (eq === null || eq === undefined) continue;
             if (typeof window !== 'undefined' && window.skillSchema
               && typeof window.skillSchema.skillUsavelPorAtacante === 'function'
               && !window.skillSchema.skillUsavelPorAtacante(alvo, eq).ok) continue;
             possiveis.push(i);
           }
           if (!possiveis.length) {
             if (typeof window !== 'undefined' && window.hud && typeof window.hud.enviarMensagemLog === 'function') {
               window.hud.enviarMensagemLog(` <b>${alvo.nome}</b> nao teve nenhum golpe desabilitado.`);
             }
             continue;
           }
           slot = possiveis[Math.floor(Math.random() * possiveis.length)];
         }
         const r = se.aplicarStatus(alvo, statusId, { slot });
         if (r && r.ok) aplicados++;
       }
       return { ok: aplicados > 0, statusId, aplicados };
     });

     d.registrarHandler('PMDC.Dungeon.RemoveStateStatusBattleEvent', function (ctx, ev) {
       const estados = toArray(pick(ev, ['States'], []));
       const tipos = estados.map(function (s) {
         const t = String((s && (s.type || s.$type)) || s || '');
         // O dump serializa "PMDC.Dungeon.BadStatusState"; aceita tambem a forma
         // com assembly ("..., PMDC") que alguns JSONs trazem apos virgula.
         return t.split(',')[0].split('.').pop().trim();
       });
       // Msg.Key canonico (Aromatherapy = MSG_CURE_ALL): substitui a mensagem
       // generica de remocao por uma unica mensagem de cura total por alvo.
       const temMsgCanonica = !!mensagemCuraStatus(ctx, ev, null);
       let removidos = 0;
       for (const alvo of alvosEvento(ctx, ev)) {
         const qtd = removerStatusPorEstados(alvo, tipos, ev, { silencioso: temMsgCanonica });
         if (qtd > 0) {
           removidos += qtd;
           if (temMsgCanonica) {
             const texto = mensagemCuraStatus(ctx, ev, alvo);
             if (texto && typeof window !== 'undefined' && window.hud && typeof window.hud.enviarMensagemLog === 'function') {
               window.hud.enviarMensagemLog(` ${texto}`);
             }
           }
         }
       }
       return { ok: removidos > 0, removidos, tipos };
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
         // PMDC StatusBattleEvent.cs: AffectHighestStatBattleEvent escolhe o maior
         // entre Atk/Def/SpAtk/SpDef do alvo e aplica Stack no status correspondente.
         if (t === 'PMDC.Dungeon.AffectHighestStatBattleEvent') {
           const sse = (typeof window !== 'undefined') ? window.statStageEngine : null;
           for (const alvo of alvosEvento(ctx, ev)) {
             if (!alvo) continue;
             const atk = Number(alvo.atkFisicoUsuario) || 0;
             const def = Number(alvo.defFisicaAlvo) || 0;
             const spAtk = Number(alvo.atkMagicoUsuario) || 0;
             const spDef = Number(alvo.defMagicaAlvo) || 0;
             const atkStat = String(pick(ev, ['AtkStat'], 'mod_attack') || 'mod_attack');
             const defStat = String(pick(ev, ['DefStat'], 'mod_defense') || 'mod_defense');
             const spAtkStat = String(pick(ev, ['SpAtkStat'], 'mod_special_attack') || 'mod_special_attack');
             const spDefStat = String(pick(ev, ['SpDefStat'], 'mod_special_defense') || 'mod_special_defense');
             const stack = Number(pick(ev, ['Stack', 'Delta', 'Stages'], 1)) || 1;
             let bestPhysId = atkStat; let bestPhysVal = atk;
             let bestSpecId = spAtkStat; let bestSpecVal = spAtk;
             if (def > atk) { bestPhysId = defStat; bestPhysVal = def; }
             if (spDef > spAtk) { bestSpecId = spDefStat; bestSpecVal = spDef; }
             let bestId = bestPhysId; let bestVal = bestPhysVal;
             if (bestSpecVal > bestPhysVal) { bestId = bestSpecId; bestVal = bestSpecVal; }
             if (sse && typeof sse.aplicarEstagio === 'function') {
               const st = (typeof MOD_PARA_STAT !== 'undefined' && MOD_PARA_STAT) ? MOD_PARA_STAT[String(bestId)] : null;
               if (st) { try { sse.aplicarEstagio(alvo, st, stack, {}); ok = true; } catch (_) {} }
               else { try { ok = alterarStages(alvo, { StatusID: bestId, Stack: stack }) || ok; } catch (_) {} }
             } else {
               ok = alterarStages(alvo, { StatusID: bestId, Stack: stack }) || ok;
             }
           }
           return { ok };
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

     // WeatherHPEvent (PMDC HealBattleEvent.cs): cura MaxHP * HPNum / HPDen, com
     // HPNum = HPDiv e HPDen = 12. O primeiro clima do WeatherPair presente no mapa
     // dobra o numerador (true) ou reduz a metade (false). Sem clima: valor base.
     d.registrarHandler('PMDC.Dungeon.WeatherHPEvent', function (ctx, ev) {
       const alvo = alvoPrincipal(ctx, ev) || (ctx && ctx.atacante);
       if (!alvo || alvo.estaMorrendo) return { ok: false, motivo: 'sem_alvo' };
       const max = (typeof alvo.obterVidaMaxima === 'function')
         ? alvo.obterVidaMaxima()
         : (alvo.vidaMaxima || alvo.hpMax || 0);
       const pares = pick(ev, ['WeatherPair'], {}) || {};
       let numerador = Number(pick(ev, ['HPNum', 'HPDiv'], 0)) || 0;
       const denominador = Number(pick(ev, ['HPDen', 'Denominator'], 12)) || 12;
       // Clima do andar: MapStatus (GiveMapStatusEvent/Defog) tem prioridade; o
       // climaEngine cobre o clima sorteado do andar quando nao ha MapStatus ativo.
       const clima = (typeof window !== 'undefined' && window.mapStatus && window.mapStatus.id)
         ? window.mapStatus.id
         : ((typeof window !== 'undefined' && window.climaEngine && typeof window.climaEngine.get === 'function')
           ? window.climaEngine.get()
           : null);
       let relacao = 'neutro';
       if (clima && Object.prototype.hasOwnProperty.call(pares, clima)) {
         if (pares[clima] === true) { numerador *= 2; relacao = 'favoravel'; }
         else { numerador = Math.floor(numerador / 2); relacao = 'desfavoravel'; }
       }
       const qtd = Math.floor((Number(max) || 0) * numerador / denominador);
       return { ok: qtd > 0 ? curar(alvo, qtd) : false, qtd, clima, relacao };
     });

     // Dreno/Recoil/Corte de HP (aplicação conservadora em HP do usuário/alvo conforme contexto)
     d.registrarHandler('PMDC.Dungeon.HPDrainEvent', function (ctx, ev) {
       // Canônico HPDrainEvent (PMDO): restaura ao atacante 1/DrainFraction do dano causado
       // (Absorb/Mega Drain/Giga Drain/Leech Life/Drain Punch/Horn Leech -> 2; Leech Life/Draining Kiss -> 1).
       // O dano acumulado em afterActions chega em ctx.dano (preenchido pelo golpe; miss acumula 0).
       const user = (ev && ev.__heldOwner) ? ev.__heldOwner : (ctx && ctx.atacante);
       const dano = Number(ctx && ctx.dano) || 0;
       const frac = Number(pick(ev, ['DrainFraction', 'Fraction', 'Divisor'], 0)) || 0;
       const qtd = (frac > 0 && dano > 0) ? Math.max(1, Math.floor(dano / frac)) : 0;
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

     // HPRecoilEvent (PMDC RecoilBattleEvent.cs): so age se TotalDamageDealt > 0.
     // MaxHP=true -> User.MaxHP / Fraction; false -> User.HP / Fraction.
     // NoRecoilState (Rock Head) e MagicGuardState bloqueiam o recuo.
     d.registrarHandler('PMDC.Dungeon.HPRecoilEvent', function (ctx, ev) {
       const user = ctx && ctx.atacante;
       if (!user) return { ok: false, motivo: 'sem_usuario' };
       if (danoTotalDoGolpe(ctx) <= 0) return { ok: false, motivo: 'sem_dano' };
       const intr = String(user.intrinsic || '').toLowerCase();
       if (intr.indexOf('rock_head') >= 0 || intr.indexOf('magic_guard') >= 0) {
         return { ok: false, motivo: 'imune_recoil', intrinsic: intr };
       }
       const frac = Math.max(1, Number(pick(ev, ['Fraction', 'HPFraction'], 0)) || 1);
       const maxHP = (typeof user.obterVidaMaxima === 'function')
         ? Number(user.obterVidaMaxima()) || 0
         : (Number(user.vidaMaxima || user.hpMax) || 0);
       const usaMax = pick(ev, ['MaxHP'], false) === true;
       const base = usaMax ? maxHP : (Number(user.hpAtual) || 0);
       const qtd = Math.max(1, Math.floor(base / frac));
       return { ok: causarDano(user, qtd), qtd, base: usaMax ? 'max' : 'atual', frac };
     });

     // DamageRecoilEvent (PMDC RecoilBattleEvent.cs:27-47):
     // recoil proporcional ao dano causado: Math.Max(1, damageDone / Fraction).
     // NoRecoilState (Rock Head) e MagicGuardState bloqueiam o recuo.
     d.registrarHandler('PMDC.Dungeon.DamageRecoilEvent', function (ctx, ev) {
       const user = ctx && ctx.atacante;
       if (!user) return { ok: false, motivo: 'sem_usuario' };
       const danoFeito = danoTotalDoGolpe(ctx);
       if (danoFeito <= 0) return { ok: false, motivo: 'sem_dano' };
       const intr = String(user.intrinsic || (window.abilities?.intrinsicOf?.(user)) || '').toLowerCase();
       if (intr.indexOf('rock_head') >= 0 || intr.indexOf('magic_guard') >= 0) {
         return { ok: false, motivo: 'imune_recoil', intrinsic: intr };
       }
       const frac = Math.max(1, Number(pick(ev, ['Fraction', 'DamageFraction'], 3)) || 3);
       const qtd = Math.max(1, Math.floor(danoFeito / frac));
       return { ok: causarDano(user, qtd), qtd, danoFeito, frac };
     });

     // CutHPDamageEvent (PMDC DirectDamageBattleEvent.cs): dano fixo igual a
     // Max(1, Target.HP * (HPFraction - 1) / HPFraction) - usado por Self-Destruct
     // e Explosion no OnHits. HPFraction inteiro (2 = metade, 3 = dois tercos).
     d.registrarHandler('PMDC.Dungeon.CutHPDamageEvent', function (ctx, ev) {
       const alvo = alvoPrincipal(ctx, ev);
       if (!alvo) return { ok: false, motivo: 'sem_alvo' };
       const frac = Math.max(1, Number(pick(ev, ['HPFraction', 'Fraction'], 2)) || 2);
       const hp = (typeof alvo.hpAtual === 'number') ? Number(alvo.hpAtual) || 0 : 0;
       const qtd = Math.max(1, Math.floor(hp * (frac - 1) / frac));
       return { ok: causarDano(alvo, qtd), qtd, hpFraction: frac };
     });

     // =====================================================================
     // DANO FIXO / CALCULADO (PMDC DirectDamageBattleEvent.cs)
     // Todos derivam de FixedDamageEvent: o dano calculado e aplicado ao ALVO
     // do contexto e zera quando o tipo do golpe e imune ao alvo.
     // =====================================================================
     function vidasDe(ent) {
       if (!ent) return { hp: 0, max: 0 };
       const hp = (typeof ent.hpAtual === 'number') ? Number(ent.hpAtual) || 0 : 0;
       const max = (typeof ent.obterVidaMaxima === 'function')
         ? Number(ent.obterVidaMaxima()) || 0
         : (Number(ent.vidaMaxima || ent.hpMax) || 0);
       return { hp, max };
     }

     function tiposDoCombatente(ent) {
       if (!ent) return [];
       if (Array.isArray(ent.tiposElementais) && ent.tiposElementais.length) {
         return ent.tiposElementais.map(t => String(t).toUpperCase()).filter(Boolean);
       }
       const lista = [String(ent.tipoElemental || 'NORMAL').toUpperCase()];
       const sec = ent.tipoElemental2 ? String(ent.tipoElemental2).toUpperCase() : 'NENHUM';
       if (sec && sec !== 'NENHUM') lista.push(sec);
       return lista;
     }

     // PreTypeEvent.GetDualEffectiveness resumido: multiplicador 0 = imune.
     function multiplicadorDeTipo(ctx, alvo) {
       try {
         const ficha = ctx && ctx.ficha;
         const elemento = ficha && ficha.battle ? ficha.battle.element : null;
         const pt = (typeof window.elementoSkillParaPt === 'function')
           ? window.elementoSkillParaPt(elemento)
           : String(elemento || 'NORMAL').toUpperCase();
         const tab = (window.combate && window.combate.TABELA_EFETIVIDADE)
           ? window.combate.TABELA_EFETIVIDADE[String(pt).toUpperCase()]
           : null;
         if (!tab) return 1;
         let m = 1;
         for (const t of tiposDoCombatente(alvo)) m *= (tab[t] !== undefined ? tab[t] : 1);
         return m;
       } catch (_) { return 1; }
     }

     // Calcula e aplica o dano fixo ao alvo; devolve o resultado do dispatcher.
     function danoFixoNoAlvo(ctx, ev, calcular, rotulo) {
       // FixedDamageEvent: o dano sempre cai em context.Target; AffectTarget
       // (quando existe) escolhe apenas a origem do calculo, nunca o alvo.
       const alvo = (ctx && ctx.alvo) || null;
       if (!alvo || alvo.estaMorrendo) return { ok: false, motivo: 'sem_alvo' };
       if (multiplicadorDeTipo(ctx, alvo) === 0) {
         return { ok: false, motivo: 'imune_tipo', tipo: rotulo };
       }
       const qtd = Math.max(0, Math.floor(Number(calcular(alvo)) || 0));
       if (qtd <= 0) return { ok: false, motivo: 'sem_dano', qtd: 0, tipo: rotulo };
       return { ok: causarDano(alvo, qtd), qtd, tipo: rotulo };
     }

     // MaxHPDamageEvent: Max(1, Target.MaxHP / HPFraction) - Belly Drum (custo),
     // Sonic Boom e Fling (dano no alvo).
     d.registrarHandler('PMDC.Dungeon.MaxHPDamageEvent', function (ctx, ev) {
       const frac = Math.max(1, Number(pick(ev, ['HPFraction', 'Fraction'], 4)) || 4);
       const max = vidasDe(ctx && ctx.alvo).max;
       return danoFixoNoAlvo(ctx, ev, () => Math.max(1, Math.floor(max / frac)), 'maxhp');
     });

     // LevelDamageEvent: nivel * Numerator / Denominator (AffectTarget escolhe
     // o nivel do alvo; false = nivel do usuario) - Night Shade/Seismic Toss.
     d.registrarHandler('PMDC.Dungeon.LevelDamageEvent', function (ctx, ev) {
       const afetaAlvo = pick(ev, ['AffectTarget'], false) === true;
       const num = Math.max(1, Number(pick(ev, ['Numerator'], 1)) || 1);
       const den = Math.max(1, Number(pick(ev, ['Denominator'], 1)) || 1);
       const alvo = (ctx && ctx.alvo) || null;
       const dono = (ctx && ctx.atacante) || null;
       const nivel = Math.max(1, Number(afetaAlvo ? (alvo && alvo.nivel) : (dono && dono.nivel)) || 1);
       return danoFixoNoAlvo(ctx, ev, () => Math.floor(nivel * num / den), 'nivel');
     });

     // UserHPDamageEvent: dano = HP atual do usuario; Reverse = HP perdido
     // (Dragon Rage usa Reverse=true para causar o HP que falta).
     d.registrarHandler('PMDC.Dungeon.UserHPDamageEvent', function (ctx, ev) {
       const reverso = pick(ev, ['Reverse'], false) === true;
       const dono = (ctx && ctx.atacante) || null;
       if (!dono) return { ok: false, motivo: 'sem_usuario' };
       const v = vidasDe(dono);
       const qtd = reverso ? Math.max(0, v.max - v.hp) : v.hp;
       return danoFixoNoAlvo(ctx, ev, () => qtd, 'user_hp');
     });

     // BasePowerDamageEvent: dano fixo igual ao poder base da ficha (Bide).
     d.registrarHandler('PMDC.Dungeon.BasePowerDamageEvent', function (ctx, ev) {
       const ficha = ctx && ctx.ficha;
       const base = (ficha && ficha.battle && Number(ficha.battle.basePower)) || 0;
       return danoFixoNoAlvo(ctx, ev, () => base, 'base_power');
     });

     // SpecificDamageEvent: valor explicito em Damage.
     d.registrarHandler('PMDC.Dungeon.SpecificDamageEvent', function (ctx, ev) {
       const qtd = Math.max(0, Number(pick(ev, ['Damage'], 0)) || 0);
       return danoFixoNoAlvo(ctx, ev, () => qtd, 'especifico');
     });

     // EndeavorEvent: Max(0, Target.HP - User.HP).
     d.registrarHandler('PMDC.Dungeon.EndeavorEvent', function (ctx, ev) {
       const alvo = alvoPrincipal(ctx, ev);
       const dono = (ctx && ctx.atacante) || null;
       const hpAlvo = vidasDe(alvo).hp;
       const hpDono = vidasDe(dono).hp;
       return danoFixoNoAlvo(ctx, ev, () => Math.max(0, hpAlvo - hpDono), 'endeavor');
     });

     // PsywaveDamageEvent: nivel * power / 2, com power ciclando pela distancia
     // (mod 4) entre alvo e usuario.
     d.registrarHandler('PMDC.Dungeon.PsywaveDamageEvent', function (ctx, ev) {
       const alvo = alvoPrincipal(ctx, ev);
       const dono = (ctx && ctx.atacante) || null;
       const nivel = Math.max(1, Number(dono && dono.nivel) || 1);
       let dist = 0;
       if (alvo && dono) {
         dist = Math.max(Math.abs((alvo.gridX || 0) - (dono.gridX || 0)),
           Math.abs((alvo.gridY || 0) - (dono.gridY || 0)));
       }
       const diff = dist % 4;
       const power = diff > 2 ? 1 : diff;
       return danoFixoNoAlvo(ctx, ev, () => Math.max(1, Math.floor(nivel * power / 2)), 'psywave');
     });

     // OHKODamageEvent: dano infinito (HP = 0) quando o tipo nao e imune.
     d.registrarHandler('PMDC.Dungeon.OHKODamageEvent', function (ctx, ev) {
       const alvo = (ctx && ctx.alvo) || null;
       if (!alvo || alvo.estaMorrendo) return { ok: false, motivo: 'sem_alvo' };
       if (multiplicadorDeTipo(ctx, alvo) === 0) {
         return { ok: false, motivo: 'imune_tipo', tipo: 'ohko' };
       }
       const hp = Math.max(1, vidasDe(alvo).hp);
       return { ok: causarDano(alvo, hp), qtd: hp, tipo: 'ohko' };
     });

     // GiveMapStatusEvent (PMDC MapStatusBattleEvent.cs): aplica o MapStatus.
     // Counter 0 usa o MapCountDownState padrao (50); quando o usuario possui
     // ExtendWeatherState (itens de clima) o counter e multiplicado por 5.
     d.registrarHandler('PMDC.Dungeon.GiveMapStatusEvent', function (ctx, ev) {
       const id = String(pick(ev, ['StatusID', 'Status'], '') || '');
       if (!id) return { ok: false, motivo: 'sem_id' };
       const ms = (typeof window !== 'undefined') ? window.mapStatus : null;
       if (!ms || typeof ms.aplicar !== 'function') return { ok: false, motivo: 'sem_mapstatus' };
       let counter = Number(pick(ev, ['Counter'], 0)) || 0;
       if (counter <= 0) counter = 50;
       const estados = toArray(pick(ev, ['States'], []));
       const usuario = ctx && ctx.atacante;
       let estendeu = false;
       if (usuario && estados.length) {
         const possuidos = Array.isArray(usuario.charStates) ? usuario.charStates
           : (Array.isArray(usuario.estados) ? usuario.estados : []);
         const nomes = possuidos.map(s => String((s && (s.type || s.nome || s.id)) || s || '').toLowerCase());
         const tem = estados.some(s => {
           const alvoNome = String((s && (s.type || s.nome || s.id)) || s || '').toLowerCase();
           const curto = alvoNome.split(',').map(p => p.trim()).filter(Boolean).pop() || alvoNome;
           return nomes.some(n => n === alvoNome || n === curto || n.indexOf(curto) >= 0);
         });
         if (tem) { counter *= 5; estendeu = true; }
       }
       const r = ms.aplicar(id, counter);
       return { ok: !!(r && r.ok), id, counter, estendeu };
     });

     // WeatherStackEvent (PMDC StatusBattleEvent.cs): Stack = 1, mais 1 quando
     // o MapStatus WeatherID esta ativo (Growth sob sol sobe +2 estagios).
     d.registrarHandler('PMDC.Dungeon.WeatherStackEvent', function (ctx, ev) {
       const statusId = String(pick(ev, ['StatusID', 'Status'], '') || '');
       if (!statusId) return { ok: false, motivo: 'sem_status' };
       const climaId = String(pick(ev, ['WeatherID'], '') || '');
       const ativo = (typeof window !== 'undefined' && window.mapStatus && window.mapStatus.id)
         ? String(window.mapStatus.id)
         : ((typeof window !== 'undefined' && window.climaEngine && typeof window.climaEngine.get === 'function')
           ? String(window.climaEngine.get() || '')
           : '');
       const stack = (climaId && ativo === climaId) ? 2 : 1;
       const map = (typeof window !== 'undefined' && window.MOD_PARA_STAT) ? window.MOD_PARA_STAT : null;
       const info = map ? map[statusId] : null;
       const sse = (typeof window !== 'undefined') ? window.statStageEngine : null;
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) {
         if (info && sse && typeof sse.aplicarEstagio === 'function') {
           try { sse.aplicarEstagio(alvo, info, stack, {}); ok = true; } catch (_) {}
         } else {
           ok = aplicarStatusEm(alvo, statusId, ev, { stack }) || ok;
         }
       }
       return { ok, statusId, stack, clima: ativo || null };
     });

     // GiveContinuousDamageEvent (PMDC StatusBattleEvent.cs): aplica o status
     // continuo (bind/clamp/wrap/salt_cure) com HPState = max(DamageDealt, 1).
     d.registrarHandler('PMDC.Dungeon.GiveContinuousDamageEvent', function (ctx, ev) {
       const statusId = String(pick(ev, ['StatusID', 'Status'], '') || '');
       if (!statusId) return { ok: false, motivo: 'sem_status' };
       const hpState = Math.max(1, Number(ctx && ctx.dano) || 0);
       const se = (typeof window !== 'undefined') ? window.statusEngine : null;
       let ok = false;
       for (const alvo of alvosEvento(ctx, ev)) {
         if (se && typeof se.aplicarVinculo === 'function') {
           const r = se.aplicarVinculo(alvo, statusId, { hpState });
           ok = !!(r && r.ok) || ok;
         } else if (se && typeof se.aplicarStatus === 'function') {
           const r = se.aplicarStatus(alvo, statusId, {});
           ok = !!(r && r.ok) || ok;
         }
       }
       return { ok, statusId, hpState };
     });

     // Movimento (PMDC DisplaceBattleEvent.cs): KnockBack/ThrowBack/Hop.
     function direcaoRadial(origem, alvo) {
       const sfe = (typeof window !== 'undefined') ? window.skillEffects : null;
       if (sfe && typeof sfe._direcaoRadial === 'function') return sfe._direcaoRadial(origem, alvo);
       const dx = Math.sign((alvo.gridX || 0) - (origem.gridX || 0));
       const dy = Math.sign((alvo.gridY || 0) - (origem.gridY || 0));
       return { dx: dx || 1, dy };
     }

     function moverAtor(ator, dx, dy, distancia) {
       const sfe = (typeof window !== 'undefined') ? window.skillEffects : null;
       if (sfe && typeof sfe._mover === 'function') {
         return Number(sfe._mover(ator, dx, dy, distancia)) || 0;
       }
       return 0;
     }

     function virarParaDirecao(ator, dx, dy) {
       const sfe = (typeof window !== 'undefined') ? window.skillEffects : null;
       if (sfe && typeof sfe._indiceLinhaDe === 'function') {
         const idx = sfe._indiceLinhaDe(dx, dy);
         if (idx !== null) ator.linha = (idx + 4) % 8;
       }
     }

     // KnockBackEvent: empurra o alvo na direcao radial por Distance SQM.
     d.registrarHandler('PMDC.Dungeon.KnockBackEvent', function (ctx, ev) {
       const alvo = alvoPrincipal(ctx, ev);
       const usuario = ctx && ctx.atacante;
       if (!alvo || alvo.estaMorrendo) return { ok: false, motivo: 'sem_alvo' };
       const distancia = Math.max(1, Number(pick(ev, ['Distance'], 4)) || 4);
       const dir = direcaoRadial(usuario, alvo);
       const movidos = moverAtor(alvo, dir.dx, dir.dy, distancia);
       if (movidos > 0) {
         virarParaDirecao(alvo, dir.dx, dir.dy);
         window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> foi empurrado!`);
       }
       return { ok: movidos > 0, movidos, distancia, dir };
     });

     // ThrowBackEvent: empurra e aplica o dano do HitEvent no alvo (o alvo
     // leva o dano ao ser arremessado). Fling/Seismic Toss/Circle Throw.
     d.registrarHandler('PMDC.Dungeon.ThrowBackEvent', function (ctx, ev) {
       const alvo = alvoPrincipal(ctx, ev);
       const usuario = ctx && ctx.atacante;
       if (!alvo || alvo.estaMorrendo) return { ok: false, motivo: 'sem_alvo' };
       const distancia = Math.max(1, Number(pick(ev, ['Distance'], 4)) || 4);
       const dir = direcaoRadial(usuario, alvo);
       const movidos = moverAtor(alvo, dir.dx, dir.dy, distancia);
       if (movidos > 0) virarParaDirecao(alvo, dir.dx, dir.dy);
       let dano = 0;
       const filho = pick(ev, ['HitEvent'], null);
       if (filho && typeof filho === 'object') {
         const d = getDisp();
         if (d && typeof d.despacharEvento === 'function') {
           const r = d.despacharEvento(Object.assign({}, ctx, { alvo: alvo, dano: 0 }), filho, 'onHits');
           // despacharEvento devolve { handled, tipo, result }; o dano calculado
           // pelo filho (LevelDamage/Specific/...) fica em r.result.qtd.
           const qtd = (r && r.result && r.result.qtd);
           if (Number.isFinite(Number(qtd))) dano = Number(qtd) || 0;
         }
       }
       return { ok: movidos > 0 || dano > 0, movidos, distancia, dano };
     });

     // HopEvent: salto na direcao do olhar (Reverse = para tras). Splash e
     // U-turn/Volt Switch/Flip Turn usam para sair depois do golpe.
     d.registrarHandler('PMDC.Dungeon.HopEvent', function (ctx, ev) {
       const alvo = pick(ev, ['AffectTarget'], false) === true
         ? alvoPrincipal(ctx, ev)
         : (ctx && ctx.atacante);
       if (!alvo || alvo.estaMorrendo) return { ok: false, motivo: 'sem_alvo' };
       const distancia = Math.max(1, Number(pick(ev, ['Distance'], 2)) || 2);
       const reverso = pick(ev, ['Reverse'], false) === true;
       let dx = 0, dy = 0;
       if (typeof window.vetorDoOlhar === 'function') {
         const v = window.vetorDoOlhar(alvo.linha);
         dx = v.dx; dy = v.dy;
       }
       if (reverso) { dx = -dx; dy = -dy; }
       const movidos = (dx || dy) ? moverAtor(alvo, dx, dy, distancia) : 0;
       if (movidos > 0) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> saltou ${movidos} SQM!`);
       return { ok: movidos > 0, movidos, distancia };
     });

     // HPTo1Event (PMDC HPModBattleEvent.cs): define o HP do personagem em 1.
     // Canonico: Character target = (AffectTarget ? context.Target : context.User); target.HP = 1;
     // Usado pelo AfterActions de Healing Wish (361) e Lunar Dance (461) no usuario (AffectTarget false).
     d.registrarHandler('PMDC.Dungeon.HPTo1Event', function (ctx, ev) {
       const alvo = alvoPrincipal(ctx, ev);
       if (!alvo) return { ok: false, motivo: 'sem_alvo' };
       const hpAtual = Number(alvo.hpAtual);
       if (alvo.estaMorrendo || (Number.isFinite(hpAtual) && hpAtual <= 0)) {
         return { ok: false, motivo: 'desmaiado' };
       }
       const sfe = (typeof window !== 'undefined') ? window.skillEffects : null;
       let ok = false;
       if (sfe && typeof sfe._setHP === 'function') {
         try { sfe._setHP(alvo, 1); ok = true; } catch (_) { ok = false; }
       }
       if (!ok) {
         try {
           if (typeof alvo._setHP === 'function') alvo._setHP(alvo, 1);
           else {
             alvo.hpAtual = 1;
             alvo.hp = 1;
             if (typeof window !== 'undefined' && alvo === window.player) window.heroiHP = 1;
           }
           ok = true;
         } catch (_) { ok = false; }
       }
       return { ok, hp: 1 };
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

     // Sub-ataque canonico (BattleContext aninhado): resolve os alvos do HitboxAction
     // do evento e despacha OnHits/AfterActions da NewData contra eles. Usado pelo
     // StatusStackDifferentEvent (StackPair) e pelo InvokeCustomBattleEvent.
     function executarSubAtaque(baseCtx, usuario, fichaChamada, alvoPreferido) {
       if (!usuario || !fichaChamada) return [];
       const fa = Number(fichaChamada.targetAlignments);
       let alvos = [];
       if (fa === 1) {
         alvos = [usuario];
       } else {
         try {
           if (typeof window !== 'undefined' && window.hitboxEngine && typeof window.hitboxEngine.obterAlvosAfetados === 'function') {
             alvos = window.hitboxEngine.obterAlvosAfetados(usuario, alvoPreferido || usuario, fichaChamada) || [];
           }
         } catch (_) { alvos = []; }
         alvos = (alvos || []).filter(function (a) { return a && !a.estaMorrendo; });
         if (!alvos.length) alvos = [usuario];
       }
       const skillId = baseCtx && baseCtx.skillId;
       for (const a of alvos) {
         const ctxHit = d.criarContexto({ atacante: usuario, alvo: a, alvos: [a], ficha: fichaChamada, skillId, strikes: 1, fase: 'onHits' });
         d.despacharFase(d.FASES.ON_HITS, ctxHit);
         const ctxAfter = d.criarContexto({ atacante: usuario, alvo: a, alvos: [a], ficha: fichaChamada, skillId, strikes: 1, fase: 'afterActions' });
         d.despacharFase(d.FASES.AFTER_ACTIONS, ctxAfter);
       }
       return alvos;
     }

     // StatusStackDifferentEvent (PMDC ReplaceEffectBattleEvent.cs): le o status StatusID
     // do usuario, pega o StackState e troca HitboxAction/Explosion/BattleData pelo par
     // StackPair[stack] (m_Item1/m_Item2/m_Item3). Spit Up (255) e Swallow (256) usam o
     // stockpile: a NewData traz a formula/cura daquele stack e o AfterActions remove o
     // status. O SkillLogic consome ctx.fichaSubstituta ate o fim do golpe.
     d.registrarHandler('PMDC.Dungeon.StatusStackDifferentEvent', function (ctx, ev) {
       const user = ctx && ctx.atacante;
       if (!user) return { ok: false, motivo: 'sem_usuario' };
       const statusId = String(pick(ev, ['StatusID'], '')) || '';
       const stack = (statusId === 'stockpile')
         ? Math.max(0, Math.floor(Number(user.stockpileCount) || 0))
         : Math.max(0, Math.floor(Number(user.statusStack != null ? user.statusStack : user.statusCount) || 0));
       const pares = pick(ev, ['StackPair'], null);
       const par = (pares && typeof pares === 'object') ? pares[String(stack)] : null;
       if (!par || typeof par !== 'object') return { ok: false, motivo: 'stack_nao_mapeado', stack, statusId };
       const nd = par.m_Item3 || par.Item3 || null;
       if (!nd || typeof nd !== 'object') return { ok: false, motivo: 'sem_newdata', stack };
       const ficha = fichaSubstitutaDe(ctx, nd);
       // HitboxAction/Explosion do par: o motor usa a ficha efetiva para a area e o dano.
       const hb = par.m_Item1 || par.Item1 || null;
       if (hb && typeof hb === 'object') {
         const tipo = String(hb.$type || '').split('.').pop();
         if (tipo) ficha.hitboxType = tipo;
         if (hb.Range != null) ficha.range = Math.max(1, Number(hb.Range) || ficha.range);
         if (hb.TargetAlignments != null) ficha.targetAlignments = Number(hb.TargetAlignments);
         if (hb.HitTiles != null) ficha.hitTiles = hb.HitTiles === true;
       }
       ctx.fichaSubstituta = ficha;
       ctx.substituirFicha = true;
       // Pre-acao (PMDC: OnActions roda antes de resolver alcance/area). O SelfAction do
       // Swallow cura/remove status no proprio usuario, entao roda ja (o efeito cai no
       // OnHits do par). O AreaAction do Spit Up apenas troca a ficha: o dano e o
       // consumo do stockpile seguem no fluxo normal do golpe, sem duplicar.
       const faStack = Number(ficha.targetAlignments);
       if (ctx && ctx.flags && ctx.flags.preAcaoStack === true) {
         if (faStack === 1) {
           const alvosSelf = executarSubAtaque(ctx, user, ficha, user);
           return { ok: true, stack, statusId, preAcao: true, alvos: alvosSelf.map(function (a) { return a && a.nome; }) };
         }
         return { ok: true, stack, statusId, preAcao: true };
       }
       // O sub-ataque do StackPair roda no proprio contexto (SelfAction -> alvo = usuario;
       // AreaAction do Spit Up -> alvos da area). E aqui que a cura/remocao de status
       // (OnHits) e o consumo do stockpile (AfterActions) acontecem.
       const alvosSub = executarSubAtaque(ctx, user, ficha, (ctx && ctx.alvo) || user);
       return { ok: true, stack, statusId, alvos: alvosSub.map(function (a) { return a && a.nome; }) };
     });

     // InvokeCustomBattleEvent (PMDC InvokeBattleEvent.cs): o evento executa um sub-ataque
     // proprio (HitboxAction/Explosion/NewData). AffectTarget=false -> User = usuario
     // original; AffectTarget=true -> User = alvo. Sparkly Swirl (740) usa AreaAction
     // Range 5 TargetAlignments 3 (Self+Friend) com NewData que remove BadStatusState.
     d.registrarHandler('PMDC.Dungeon.InvokeCustomBattleEvent', function (ctx, ev) {
       const usuBase = ctx && ctx.atacante;
       if (!usuBase) return { ok: false, motivo: 'sem_usuario' };
       const affectTarget = pick(ev, ['AffectTarget'], true) !== false;
       const usuario = affectTarget ? ((ctx && ctx.alvo) || usuBase) : usuBase;
       const nd = pick(ev, ['NewData'], null);
       const hb = pick(ev, ['HitboxAction'], null);
       if (!nd || typeof nd !== 'object' || !hb || typeof hb !== 'object') {
         return { ok: false, motivo: 'sem_dados' };
       }
       const tipo = String(hb.$type || '').split('.').pop();
       const fichaChamada = fichaSubstitutaDe(ctx, nd);
       if (tipo) fichaChamada.hitboxType = tipo;
       fichaChamada.range = Math.max(1, Number(hb.Range) || Number(fichaChamada.range) || 1);
       if (hb.TargetAlignments != null) fichaChamada.targetAlignments = Number(hb.TargetAlignments);
       fichaChamada.hitTiles = hb.HitTiles === true;
       const alvos = executarSubAtaque(ctx, usuario, fichaChamada, usuario);
       return { ok: true, tipo, alvos: alvos.map(function (a) { return a && a.nome; }) };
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
       // SetTrapEvent: TrapID deve nomear um tile registrado no DataManager;
       // no prototipo, o registro canonico e window.TRAPS_DATA.traps.
       const traps = (typeof window !== 'undefined' && window.TRAPS_DATA && window.TRAPS_DATA.traps) || null;
       if (!traps || !Object.prototype.hasOwnProperty.call(traps, id)) {
         return { ok: false, motivo: 'id_desconhecido' };
       }
       // GetTileOwner(context.User): aliados sao 'player', os demais 'enemy'.
       const usuario = (ctx && (ctx.usuario || ctx.atacante)) || null;
       const owner = (usuario && (usuario === window.player
         || (Array.isArray(window.listaAliados) && window.listaAliados.indexOf(usuario) >= 0)))
         ? 'player' : 'enemy';
       const ok = mapa.definirArmadilha(t.x, t.y, id, { owner });
        window.trapEngine?.sincronizarLista?.(mapa);
        return { ok, tile: t, armadilha: id, owner };
     });

     d.registrarHandler('PMDC.Dungeon.RemoveTrapEvent', function (ctx, ev) {
       const mapa = mapaDeJogo();
       const t = tileDeContexto(ctx);
       if (!mapa || !t) return { ok: false, motivo: 'sem_tile' };
       const arm = (typeof mapa.obterArmadilha === 'function') ? mapa.obterArmadilha(t.x, t.y) : null;
       if (!arm) return { ok: false, motivo: 'sem_armadilha' };
       const ok = mapa.removerArmadilha(t.x, t.y);
        window.trapEngine?.sincronizarLista?.(mapa);
        return { ok, tile: t, armadilha: arm.id };
     });

     d.registrarHandler('PMDC.Dungeon.RevealTrapEvent', function (ctx, ev) {
       const mapa = mapaDeJogo();
       const t = tileDeContexto(ctx);
       if (!mapa || !t) return { ok: false, motivo: 'sem_tile' };
       const ok = mapa.revelarArmadilha(t.x, t.y);
        window.trapEngine?.sincronizarLista?.(mapa);
        return { ok, tile: t };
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

     // =====================================================================
      // EVENTOS DE COMBATE DA FASE 3 (3a leva)
      // Rest / Crash Land / HPActionCheck / RandomGroupWarp. Os modificadores de
      // base power do dump (WeightBasePowerEvent, StatusPowerEvent,
      // MajorStatusPowerEvent, TipPowerEvent, DistanceDropEvent) NAO passam por
      // aqui: sao lidos em SkillLogic._modsDePoderDaSkill e aplicados dentro da
      // formula de dano, como o DamageFormulaEvent do PMDC.
      // =====================================================================

      function hpAtualDe(e) {
        if (!e) return 0;
        if (typeof e._hpAtualDe === 'function') return Math.max(0, Number(e._hpAtualDe(e)) || 0);
        return Math.max(0, Number(e.hpAtual != null ? e.hpAtual : e.hp) || 0);
      }

      function hpMaximoDe(e) {
        if (!e) return 0;
        if (typeof e.obterVidaMaxima === 'function') return Math.max(0, Number(e.obterVidaMaxima()) || 0);
        return Math.max(0, Number(e.vidaMaxima != null ? e.vidaMaxima : (e.hpMaximo != null ? e.hpMaximo : e.maxHp)) || 0);
      }

      function logarCombate(texto) {
        if (typeof window !== 'undefined' && window.hud && typeof window.hud.enviarMensagemLog === 'function') {
          window.hud.enviarMensagemLog(texto);
        }
      }

      // GetMatchup(character, target) == Alignment.Friend: mesma equipe do
      // personagem de referencia (nao "aliado do jogador", como alinhamentoDe).
      function mesmaFaccaoDe(origem, c) {
        if (!origem || !c) return false;
        if (c === origem) return true;
        const aliados = (typeof window !== 'undefined' && Array.isArray(window.listaAliados)) ? window.listaAliados : [];
        const inimigos = (typeof window !== 'undefined' && Array.isArray(window.listaInimigos)) ? window.listaInimigos : [];
        const ehDoTime = (e) => aliados.includes(e) || e === window.player || e === window.pika || e === window.parceiro;
        if (inimigos.includes(origem)) return inimigos.includes(c);
        if (ehDoTime(origem)) return ehDoTime(c);
        if (c.aliado === true || origem.aliado === true) return !!c.aliado === !!origem.aliado;
        return alinhamentoDe(origem, c) === 2;
      }

      // RestEvent (PMDC StatusBattleEvent.cs:1493): o status check roda ANTES de
      // qualquer remocao (RestStatusCheck), por isso o sleep entra primeiro de
      // forma silenciosa; se ele nao entra (safeguard/imunidade/sleepless),
      // nada mais acontece. O aplicarStatus ja troca o major anterior em
      // silencio (ReplaceMajorStatusEvent), como o loop RemoveStatusEffect(false).
      d.registrarHandler('PMDC.Dungeon.RestEvent', function (ctx, ev) {
        const se = (typeof window !== 'undefined') ? window.statusEngine : null;
        if (!se || typeof se.aplicarStatus !== 'function') return { ok: false, motivo: 'sem_status_engine' };
        const sleepId = String(pick(ev, ['SleepID', 'StatusID', 'Status'], 'sleep') || 'sleep');
        let aplicados = 0;
        for (const alvo of alvosEvento(ctx, ev)) {
          if (!alvo || alvo.estaMorrendo) continue;
          const r = se.aplicarStatus(alvo, sleepId, { silencioso: true });
          if (!r || !r.ok) continue;
          const max = hpMaximoDe(alvo);
          curar(alvo, max);
          // DamageHealedTarget: o contexto registra a cura para os eventos que
          // dependem dela (mesmo papel do ContextStates do PMDC).
          if (ctx) ctx.damageHealedTarget = max;
          logarCombate(` <b>${alvo.nome}</b> adormeceu e ficou saudavel!`);
          aplicados++;
        }
        return { ok: aplicados > 0, aplicados, sleepId };
      });

      // CrashLandEvent (PMDC RecoilBattleEvent.cs:120, AfterActions): so age se
      // nenhum hit conectou (AttackHitTotal == 0). NoRecoilState (Rock Head) e
      // MagicGuardState (Magic Guard) bloqueiam. Dano = max(1, MaxHP/HPFraction).
      d.registrarHandler('PMDC.Dungeon.CrashLandEvent', function (ctx, ev) {
        const user = ctx && ctx.atacante;
        if (!user || user.estaMorrendo) return { ok: false, motivo: 'sem_usuario' };
        const acertos = Math.max(0, Number(ctx && ctx.acertos) || 0);
        if (acertos > 0) return { ok: false, motivo: 'acertou', acertos };
        const intr = String(user.intrinsic || '').toLowerCase();
        if (intr.indexOf('rock_head') >= 0 || intr.indexOf('magic_guard') >= 0) {
          return { ok: false, motivo: 'imune_recoil', intrinsic: intr };
        }
        const frac = Math.max(1, Number(pick(ev, ['HPFraction', 'Fraction'], 1)) || 1);
        const qtd = Math.max(1, Math.floor(hpMaximoDe(user) / frac));
        const ok = causarDano(user, qtd);
        if (ok) logarCombate(` <b>${user.nome}</b> nao acertou ninguem e bateu!`);
        return { ok, qtd, acertos };
      });

      // HPActionCheckEvent (PMDC CancelBattleEvent.cs:351, OnActions): se
      // User.HP <= User.MaxHP / HPFraction, CancelState.Cancel = true. A acao
      // e cancelada mas o turno continua consumido.
      d.registrarHandler('PMDC.Dungeon.HPActionCheckEvent', function (ctx, ev) {
        const user = ctx && ctx.atacante;
        if (!user) return { ok: false, motivo: 'sem_usuario' };
        const frac = Math.max(1, Number(pick(ev, ['HPFraction', 'Fraction'], 1)) || 1);
        const max = hpMaximoDe(user);
        const hp = hpAtualDe(user);
        if (hp <= Math.floor(max / frac)) {
          logarCombate(` Mas <b>${user.nome}</b> nao possui PV suficiente!`);
          if (ctx) ctx.cancelado = true;
          return { ok: true, cancelado: true, hp, max, frac };
        }
        return { ok: false, motivo: 'hp_ok', hp, max, frac };
      });

      // RandomGroupWarpEvent (PMDC DisplaceBattleEvent.cs:315): warpa o alvo
      // (AffectTarget ? Target : User) para um SQM aleatorio CONECTADO dentro de
      // Distance (RandomWarp -> FindNearLocs), depois reposiciona os aliados do
      // quadrado 3x3 de origem perto do novo local (WarpNear). AnchorState
      // (ingrain) bloqueia tanto o alvo quanto os aliados.
      d.registrarHandler('PMDC.Dungeon.RandomGroupWarpEvent', function (ctx, ev) {
        const alvo = alvoPrincipal(ctx, ev);
        if (!alvo || alvo.estaMorrendo) return { ok: false, motivo: 'sem_alvo' };
        const mapa = mapaDeJogo();
        if (!mapa) return { ok: false, motivo: 'sem_mapa' };
        const se = (typeof window !== 'undefined') ? window.statusEngine : null;
        const ancorado = (e) => !!(se && typeof se.temVolatil === 'function' && se.temVolatil(e, 'ingrain'));
        if (ancorado(alvo)) {
          logarCombate(` <b>${alvo.nome}</b> esta firmemente ancorado ao solo!`);
          return { ok: false, motivo: 'ancorado' };
        }
        const inicio = { x: Number(alvo.gridX) || 0, y: Number(alvo.gridY) || 0 };
        const distancia = Math.max(1, Number(pick(ev, ['Distance'], 1)) || 1);
        const destino = sortearTileDeWarp(mapa, inicio, distancia, alvo);
        if (!destino) {
          logarCombate(` <b>${alvo.nome}</b> nao conseguiu se teletransportar!`);
          return { ok: false, motivo: 'sem_destino' };
        }
        // Warp canonico: reposicionamento INSTANTANEO (sem Walk e sem OnWalk).
        const teleportar = (ator, para) => {
          if (typeof ator.teleportarPara === 'function') return ator.teleportarPara(para.x, para.y, { semOnWalk: true });
          if (typeof ator.moverPara === 'function') return ator.moverPara(para.x, para.y, { forcar: true, semOnWalk: true });
          return false;
        };
        const ok = teleportar(alvo, destino);
        if (!ok) return { ok: false, motivo: 'warp_falhou' };

        // GetCharsInFillRect(startLoc, Rect.FromPointRadius(startLoc, 1)):
        // quadrado 3x3 de origem; so aliados vivos (Alignment.Friend).
        const aliados = [];
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const c = (typeof mapa.obterAtorEm === 'function') ? mapa.obterAtorEm(inicio.x + dx, inicio.y + dy) : null;
            if (!c || c === alvo || c.estaMorrendo) continue;
            if (mesmaFaccaoDe(alvo, c)) aliados.push(c);
          }
        }
        let extras = 0;
        for (const c of aliados) {
          if (ancorado(c)) {
            logarCombate(` <b>${c.nome}</b> esta firmemente ancorado ao solo!`);
            continue;
          }
          const perto = vizinhoLivreDeWarp(mapa, alvo.gridX, alvo.gridY, c);
          if (perto && teleportar(c, perto)) extras++;
        }
        return { ok: true, tile: destino, distancia, aliados: extras };
      });

      // RandomWarp canonico (DSceneMap.RandomWarp -> Map.FindNearLocs): a busca
      // atravessa paredes MAS so alcanca tiles conectados por mobilidade dentro
      // do quadrado de raio. BFS 8-direcoes a partir da origem.
      function sortearTileDeWarp(mapa, origem, distancia, ignorar) {
        const larg = Number(mapa.colunasGrid) || 0;
        const alt = Number(mapa.linhasGrid) || 0;
        if (!larg || !alt) return null;
        const livre = (x, y) => {
          if (x < 0 || y < 0 || x >= larg || y >= alt) return false;
          if (typeof mapa.ehEscada === 'function' && mapa.ehEscada(x, y)) return false;
          if (typeof mapa.verificarChaoCaminhavel === 'function') return mapa.verificarChaoCaminhavel(x, y, ignorar);
          return true;
        };
        const xMin = Math.max(0, origem.x - distancia);
        const xMax = Math.min(larg - 1, origem.x + distancia);
        const yMin = Math.max(0, origem.y - distancia);
        const yMax = Math.min(alt - 1, origem.y + distancia);
        const dentro = (x, y) => x >= xMin && x <= xMax && y >= yMin && y <= yMax;
        const vistos = new Set();
        const fila = [{ x: origem.x, y: origem.y }];
        const achados = [];
        vistos.add(origem.x + ',' + origem.y);
        const DIR = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
        while (fila.length) {
          const atual = fila.shift();
          for (const d of DIR) {
            const nx = atual.x + d[0];
            const ny = atual.y + d[1];
            const chave = nx + ',' + ny;
            if (vistos.has(chave) || !dentro(nx, ny) || !livre(nx, ny)) continue;
            vistos.add(chave);
            const no = { x: nx, y: ny };
            fila.push(no);
            achados.push(no);
          }
        }
        if (!achados.length) return null;
        return achados[Math.floor(Math.random() * achados.length)];
      }

      // WarpNear(character, target.CharLoc): primeiro SQM livre ao redor do
      // alvo, na ordem de direcoes do PMDO (GetClosestTileForChar).
      function vizinhoLivreDeWarp(mapa, x, y, ator) {
        const DIRECOES = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
        for (const d of DIRECOES) {
          const nx = x + d[0];
          const ny = y + d[1];
          if (typeof mapa.verificarChaoCaminhavel === 'function' && mapa.verificarChaoCaminhavel(nx, ny, ator)) {
            return { x: nx, y: ny };
          }
        }
        return null;
      }

            // =====================================================================
            // Fase 5 (parcial, baixo conflito): handlers faltantes de maior impacto
            // Implementacao canonica PMDC/RogueEssence com fallback seguro para o motor JS.
            // =====================================================================

            function basePowerAtual(ctx) {
              if (!ctx) return 0;
              if (ctx.basePower != null) return Number(ctx.basePower) || 0;
              const f = ctx.ficha || {};
              return Number(f.basePower != null ? f.basePower : (f.poderBase != null ? f.poderBase : 0)) || 0;
            }
            function definirBasePower(ctx, valor) {
              if (!ctx) return;
              const v = Math.max(0, Math.floor(Number(valor) || 0));
              ctx.basePower = v;
              if (ctx.ficha && typeof ctx.ficha === 'object') ctx.ficha.basePower = v;
            }
            function multiplicarBasePower(ctx, num, den) {
              const n = Math.max(1, Number(num) || 1);
              const d2 = Math.max(1, Number(den) || 1);
              definirBasePower(ctx, Math.max(1, Math.floor(basePowerAtual(ctx) * n / d2)));
            }
            function fontePorAffectTarget(ctx, ev) {
              const affectTarget = pick(ev, ['AffectTarget', 'FromTarget'], false) === true;
              return affectTarget ? (ctx && ctx.alvo) : (ctx && ctx.atacante);
            }
            function temStatusSimples(ent, statusId) {
              if (!ent || !statusId) return false;
              const id = String(statusId);
              if (id === 'was_hurt_last_turn') return ent.foiAlvejado === true;
              if (ent.statusAtual === id) return true;
              try {
                if (typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.temVolatil === 'function') {
                  return !!window.statusEngine.temVolatil(ent, id);
                }
              } catch (_) {}
              return false;
            }

            d.registrarHandler('PMDC.Dungeon.StatusNeededEvent', function (ctx, ev) {
              const statusId = pick(ev, ['StatusID', 'Status', 'ID'], null);
              const user = ctx && ctx.atacante;
              if (!user || !statusId) return { ok: false, motivo: 'sem_dados' };
              if (temStatusSimples(user, String(statusId))) return { ok: false, motivo: 'status_ok', statusId };
              if (ctx) ctx.cancelado = true;
              return { ok: true, cancelado: true, statusId };
            });

            d.registrarHandler('PMDC.Dungeon.WeatherRequiredEvent', function (ctx, ev) {
              const aceitos = toArray(pick(ev, ['AcceptedWeather', 'AcceptedWeathers', 'WeatherID'], [])).map(String);
              const mapa = (typeof window !== 'undefined') ? (window.mapaAtual || window.mapa) : null;
              const atual = String((mapa && (mapa.climaAtual || mapa.weather || mapa.mapWeather)) || '').toLowerCase();
              const okClima = !aceitos.length || aceitos.some(w => String(w).toLowerCase() === atual);
              if (okClima) return { ok: false, motivo: 'clima_ok', atual };
              if (ctx) ctx.cancelado = true;
              return { ok: true, cancelado: true, atual, aceitos };
            });

            d.registrarHandler('PMDC.Dungeon.FlipCategoryEvent', function (ctx) {
              if (!ctx) return { ok: false, motivo: 'sem_ctx' };
              const f = ctx.ficha || (ctx.ficha = {});
              const cat = Number(f.category != null ? f.category : (f.categoria != null ? f.categoria : 0));
              if (cat === 1) { f.category = 2; f.categoria = 2; ctx.categoryMudada = true; return { ok: true, de: 1, para: 2 }; }
              if (cat === 2) { f.category = 1; f.categoria = 1; ctx.categoryMudada = true; return { ok: true, de: 2, para: 1 }; }
              return { ok: false, motivo: 'categoria_nao_aplicavel', cat };
            });

            d.registrarHandler('PMDC.Dungeon.HiddenPowerEvent', function (ctx) {
              if (!ctx) return { ok: false, motivo: 'sem_ctx' };
              const user = ctx.atacante;
              const seed = (typeof window !== 'undefined' && window.mapaAtual && window.mapaAtual.seed) ? Number(window.mapaAtual.seed) : 0;
              const disc = Number(user && (user.discriminator != null ? user.discriminator : (user.idUnico != null ? user.idUnico : 0))) || 0;
              const tipos = ['fire','water','grass','electric','ice','fighting','poison','ground','flying','psychic','bug','rock','ghost','dragon','dark','steel'];
              const idx = Math.abs((seed ^ disc)) % tipos.length;
              const el = tipos[idx];
              ctx.elementoForcado = el;
              if (ctx.ficha && typeof ctx.ficha === 'object') ctx.ficha.element = el;
              return { ok: true, element: el };
            });

            d.registrarHandler('PMDC.Dungeon.DistanceOnlyEvent', function (ctx) {
              const a = ctx && ctx.atacante;
              const t = ctx && ctx.alvo;
              if (!a || !t) return { ok: false, motivo: 'sem_alvo' };
              const dx = Math.abs((Number(a.gridX) || 0) - (Number(t.gridX) || 0));
              const dy = Math.abs((Number(a.gridY) || 0) - (Number(t.gridY) || 0));
              if (Math.max(dx, dy) <= 1) { ctx.acertoForcado = 0; ctx.cancelarAcerto = true; return { ok: true, cancelado: true, motivo: 'adjacente' }; }
              return { ok: false, motivo: 'distancia_ok' };
            });

            d.registrarHandler('PMDC.Dungeon.StatusPowerEvent', function (ctx, ev) {
              if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const statusId = String(pick(ev, ['StatusID'], '') || '');
              if (!statusId) return { ok: false, motivo: 'sem_status' };
              const fonte = fontePorAffectTarget(ctx, ev);
              if (!temStatusSimples(fonte, statusId)) return { ok: false, motivo: 'sem_status_alvo' };
              multiplicarBasePower(ctx, 2, 1);
              return { ok: true, statusId };
            });

            d.registrarHandler('PMDC.Dungeon.MajorStatusPowerEvent', function (ctx, ev) {
              if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const fonte = fontePorAffectTarget(ctx, ev);
              const majors = (typeof window !== 'undefined' && window.STATUS_STATE_TIPOS) ? window.STATUS_STATE_TIPOS.major : null;
              const st = fonte && fonte.statusAtual;
              if (!fonte || !st || (majors && majors.indexOf(st) < 0)) return { ok: false, motivo: 'sem_major' };
              const num = Math.max(1, Number(pick(ev, ['Numerator'], 1)) || 1);
              const den = Math.max(1, Number(pick(ev, ['Denominator'], 1)) || 1);
              multiplicarBasePower(ctx, num, den);
              return { ok: true, status: st, num, den };
            });

            d.registrarHandler('PMDC.Dungeon.HPBasePowerEvent', function (ctx, ev) {
              if (ctx && ctx.flags && ctx.flags.hpBasePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const fonte = fontePorAffectTarget(ctx, ev);
              if (!fonte) return { ok: false, motivo: 'sem_fonte' };
              const maxPower = Math.max(0, Number(pick(ev, ['MaxPower'], 0)) || 0);
              const reverse = !!pick(ev, ['Reverse'], false);
              const maxHP = hpMaximoDe(fonte) || 1;
              const hp = hpAtualDe(fonte);
              const num = reverse ? Math.max(0, maxHP - hp) : Math.max(0, hp);
              definirBasePower(ctx, Math.max(0, Math.floor(maxPower * num / Math.max(1, maxHP))));
              return { ok: true, basePower: basePowerAtual(ctx) };
            });

            d.registrarHandler('PMDC.Dungeon.WeightBasePowerEvent', function (ctx) {
              if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const alvo = ctx && ctx.alvo;
              if (!alvo) return { ok: false, motivo: 'sem_alvo' };
              const peso = (typeof window !== 'undefined' && window.speciesData && typeof window.speciesData.pesoDeEspecie === 'function') ? window.speciesData.pesoDeEspecie(alvo.nome) : null;
              if (!Number.isFinite(peso)) return { ok: false, motivo: 'sem_peso' };
              const bp = peso > 200 ? 160 : peso > 100 ? 120 : peso > 50 ? 100 : peso > 25 ? 80 : peso > 10 ? 60 : 40;
              definirBasePower(ctx, bp);
              return { ok: true, peso, basePower: bp };
            });

            d.registrarHandler('PMDC.Dungeon.BrineEvent', function (ctx) {
              const alvo = ctx && ctx.alvo;
              if (!alvo) return { ok: false, motivo: 'sem_alvo' };
              const hp = hpAtualDe(alvo); const max = hpMaximoDe(alvo);
              if (max > 0 && hp * 2 < max) { multiplicarBasePower(ctx, 2, 1); return { ok: true, hp, max }; }
              return { ok: false, motivo: 'hp_alto' };
            });

            d.registrarHandler('PMDC.Dungeon.AcrobaticEvent', function (ctx) {
              const user = ctx && ctx.atacante;
              const item = user && (user.itemEquipado || user.equippedItem || user.item || null);
              const id = (item && typeof item === 'object') ? (item.id || item.ID || item.nome || '') : (item || '');
              if (String(id).trim()) return { ok: false, motivo: 'com_item' };
              multiplicarBasePower(ctx, 2, 1);
              return { ok: true };
            });

            d.registrarHandler('PMDC.Dungeon.RevengeEvent', function (ctx, ev) {
              const targetStatusId = String(pick(ev, ['TargetStatusID', 'StatusID'], 'last_targeted_by') || 'last_targeted_by');
              const fonte = fontePorAffectTarget(ctx, ev);
              if (!fonte) return { ok: false, motivo: 'sem_fonte' };
              const tem = temStatusSimples(fonte, targetStatusId) || (targetStatusId === 'last_targeted_by' && fonte.foiAlvejado === true);
              if (!tem) return { ok: false, motivo: 'sem_status' };
              const num = Math.max(1, Number(pick(ev, ['Numerator'], 1)) || 1);
              const den = Math.max(1, Number(pick(ev, ['Denominator'], 1)) || 1);
              multiplicarBasePower(ctx, num, den);
              return { ok: true, statusId: targetStatusId, num, den };
            });

            d.registrarHandler('PMDC.Dungeon.TipPowerEvent', function (ctx) {
              if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const a = ctx && ctx.atacante; const t = ctx && ctx.alvo;
              if (!a || !t) return { ok: false, motivo: 'sem_alvo' };
              const dist = Math.max(1, Math.max(Math.abs((a.gridX||0)-(t.gridX||0)), Math.abs((a.gridY||0)-(t.gridY||0))));
              definirBasePower(ctx, Math.max(1, Math.floor(basePowerAtual(ctx) * Math.pow(2, dist))));
              return { ok: true, dist };
            });

            d.registrarHandler('PMDC.Dungeon.DistanceDropEvent', function (ctx) {
              if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const a = ctx && ctx.atacante; const t = ctx && ctx.alvo;
              if (!a || !t) return { ok: false, motivo: 'sem_alvo' };
              const dist = Math.max(0, Math.max(Math.abs((a.gridX||0)-(t.gridX||0)), Math.abs((a.gridY||0)-(t.gridY||0))));
              definirBasePower(ctx, Math.max(1, Math.floor(basePowerAtual(ctx) / Math.pow(2, dist))));
              return { ok: true, dist, basePower: basePowerAtual(ctx) };
            });

            d.registrarHandler('PMDC.Dungeon.AllyBasePowerEvent', function (ctx, ev) {
              if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const user = ctx && ctx.atacante; if (!user) return { ok: false, motivo: 'sem_user' };
              const reverse = !!pick(ev, ['Reverse'], false);
              let aliados = 0;
              const lista = [window.player, ...(Array.isArray(window.listaAliados)?window.listaAliados:[]), ...(Array.isArray(window.listaInimigos)?window.listaInimigos:[])].filter(Boolean);
              for (const c of lista) {
                if (c.estaMorrendo) continue;
                const mesma = (c === user) || (typeof window.skillEffects?._ehAliado === 'function' ? window.skillEffects._ehAliado(c, user) : (c.aliado === user.aliado));
                if (!mesma) continue;
                const dx=Math.abs((c.gridX||0)-(user.gridX||0)), dy=Math.abs((c.gridY||0)-(user.gridY||0));
                if (Math.max(dx,dy) <= 1) aliados++;
              }
              if (aliados <= 0) aliados = 1;
              if (reverse) definirBasePower(ctx, Math.max(1, Math.floor(basePowerAtual(ctx) / aliados)));
              else definirBasePower(ctx, Math.max(1, basePowerAtual(ctx) * aliados));
              return { ok: true, aliados, reverse };
            });

            for (const tipo of ['PMDC.Dungeon.SpeedPowerEvent', 'PMDC.Dungeon.SpeedPowerEvent, PMDC']) {
              d.registrarHandler(tipo, function (ctx, ev) {
                if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
                const user = ctx && ctx.atacante; const alvo = ctx && ctx.alvo; if (!user || !alvo) return { ok: false, motivo: 'sem_alvo' };
                const reverse = !!pick(ev, ['Reverse'], false);
                // Velocidade efetiva de batalha (inclui estagios e itens), nao a da especie.
                const velDe = (ator) => {
                  if (typeof window !== 'undefined' && window.turnos
                      && typeof window.turnos.getMovementSpeed === 'function') {
                    const v = Number(window.turnos.getMovementSpeed(ator));
                    if (Number.isFinite(v)) return v;
                  }
                  return Number(ator && ator.velocidade) || 0;
                };
                let diff = velDe(user) - velDe(alvo);
                if (reverse) diff *= -1;
                if (diff > 0) definirBasePower(ctx, Math.max(1, basePowerAtual(ctx) * (1 + diff)));
                return { ok: true, diff };
              });
            }

            d.registrarHandler('PMDC.Dungeon.WeightCrushBasePowerEvent', function (ctx) {
              if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const user = ctx && ctx.atacante; const alvo = ctx && ctx.alvo; if (!user || !alvo) return { ok: false, motivo: 'sem_alvo' };
              const sd = (typeof window !== 'undefined' && window.speciesData) ? window.speciesData : null;
              const wu = sd && typeof sd.pesoDeEspecie === 'function' ? sd.pesoDeEspecie(user.nome) : null;
              const wt = sd && typeof sd.pesoDeEspecie === 'function' ? sd.pesoDeEspecie(alvo.nome) : null;
              if (!Number.isFinite(wu) || !Number.isFinite(wt) || wt <= 0) return { ok: false, motivo: 'sem_peso' };
              const ratio = Math.floor(wu / wt);
              const bp = ratio > 5 ? 160 : ratio > 4 ? 120 : ratio > 3 ? 80 : ratio > 2 ? 40 : 20;
              definirBasePower(ctx, bp);
              return { ok: true, ratio, basePower: bp };
            });

            d.registrarHandler('PMDC.Dungeon.BrineEvent', function (ctx) {
              // ja registrado acima; manter compat caso ordem mude
              const alvo = ctx && ctx.alvo; if (!alvo) return { ok: false, motivo: 'sem_alvo' };
              const hp = hpAtualDe(alvo); const max = hpMaximoDe(alvo);
              if (max > 0 && hp * 2 < max) { multiplicarBasePower(ctx, 2, 1); return { ok: true, hp, max }; }
              return { ok: false, motivo: 'hp_alto' };
            });

            d.registrarHandler('PMDC.Dungeon.ItemPowerEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante; if (!user) return { ok: false, motivo: 'sem_user' };
              const item = user.itemEquipado || user.equippedItem || user.item || null;
              const id = String((item && typeof item === 'object') ? (item.id || item.ID || '') : (item || '')).toLowerCase();
              const mapa = pick(ev, ['ItemPair', 'ItemMap', 'ItemElementMap'], null);
              let el = null;
              if (mapa && typeof mapa === 'object') {
                for (const [k,v] of Object.entries(mapa)) { if (String(k).toLowerCase() === id) { el = String(v); break; } }
              }
              if (!el) return { ok: false, motivo: 'sem_mapeamento', id };
              ctx.elementoForcado = el;
              if (ctx.ficha && typeof ctx.ficha === 'object') ctx.ficha.element = el;
              return { ok: true, element: el, id };
            });


            d.registrarHandler('PMDC.Dungeon.PPBasePowerEvent', function (ctx, ev) {
              if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const user = ctx && ctx.atacante; if (!user) return { ok: false, motivo: 'sem_user' };
              const maxPower = Math.max(0, Number(pick(ev,['MaxPower'],0))||0);
              const reverse = !!pick(ev,['Reverse'],false);
              const total = !!pick(ev,['Total'],false);
              const slots = Array.isArray(user.skillsEquipadas) ? user.skillsEquipadas : (Array.isArray(user.moves) ? user.moves : []);
              let pp=0, maxPP=0;
              if (total) {
                for (const s of slots) { if (!s) continue; pp += Number(s.ppAtual!=null?s.ppAtual:(s.charges!=null?s.charges:0))||0; maxPP += Number(s.ppMax!=null?s.ppMax:(s.baseCharges!=null?s.baseCharges:0))||0; }
              } else {
                const s = slots[Number(user.slotSkillAtivo)||0] || slots[0];
                if (s) { pp = Number(s.ppAtual!=null?s.ppAtual:(s.charges!=null?s.charges:0))||0; maxPP = Number(s.ppMax!=null?s.ppMax:(s.baseCharges!=null?s.baseCharges:0))||0; }
              }
              if (maxPP <= 0) { definirBasePower(ctx, maxPower); return { ok:true, basePower:maxPower }; }
              const num = reverse ? (maxPP - pp) : pp;
              definirBasePower(ctx, Math.max(0, Math.floor(maxPower * num / maxPP)));
              return { ok:true, pp, maxPP, basePower: basePowerAtual(ctx) };
            });

            d.registrarHandler('PMDC.Dungeon.StatBasePowerEvent', function (ctx, ev) {
              if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const fonte = fontePorAffectTarget(ctx, ev); if (!fonte) return { ok:false, motivo:'sem_fonte' };
              const added = Math.max(0, Number(pick(ev,['AddedPower'],0))||0);
              const ids = toArray(pick(ev,['StatChangeIDs','StatChangeID','StatIDs'],[])).map(String);
              let stacks = 0;
              const sse = (typeof window !== 'undefined') ? window.statStageEngine : null;
              for (const id of ids) {
                const map = (typeof window !== 'undefined' && window.MOD_PARA_STAT) ? window.MOD_PARA_STAT[id] : null;
                if (map && sse && typeof sse.obterEstagio === 'function') stacks += Math.max(0, Number(sse.obterEstagio(fonte, map))||0);
                else if (typeof fonte[id] === 'number') stacks += Math.max(0, Number(fonte[id])||0);
              }
              definirBasePower(ctx, Math.max(1, basePowerAtual(ctx) + added * stacks));
              return { ok:true, stacks, added };
            });

            d.registrarHandler('PMDC.Dungeon.PrevHitBasePowerEvent', function (ctx, ev) {
              if (ctx && ctx.flags && ctx.flags.basePowerInline) return { ok: false, motivo: 'inline_skilllogic' };
              const fonte = fontePorAffectTarget(ctx, ev); if (!fonte) return { ok:false, motivo:'sem_fonte' };
              const added = Math.max(0, Number(pick(ev,['AddedPower'],0))||0);
              const maxStack = Math.max(0, Number(pick(ev,['MaxStack'],99))||99);
              const prevId = String(pick(ev,['PrevHitID','StatusID'],'')||'');
              let times = 0;
              if (prevId && window.statusEngine && typeof window.statusEngine.obterStackVolatil === 'function') times = Number(window.statusEngine.obterStackVolatil(fonte, prevId)) || 0;
              if (!times && prevId && fonte.statusAtual === prevId) times = 1;
              times = Math.min(times, maxStack);
              definirBasePower(ctx, Math.max(1, basePowerAtual(ctx) + added * times));
              return { ok:true, times };
            });

            d.registrarHandler('PMDC.Dungeon.RepeatStrikeEvent', function (ctx) {
              // Fallback seguro: strikes ja sao tratados por SkillLogic/action; aqui apenas sinaliza.
              if (ctx) ctx.repeatStrikeHandled = true;
              return { ok:false, noop:true, motivo:'strikes_gerenciados_pelo_motor' };
            });

            d.registrarHandler('PMDC.Dungeon.IgnoreStatsEvent', function (ctx) {
              if (ctx) { ctx.ignorarStats = true; ctx.flags = ctx.flags || {}; ctx.flags.ignorarStats = true; }
              return { ok:true };
            });

            d.registrarHandler('PMDC.Dungeon.StatusHPBattleEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev); if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const frac = Math.max(1, Number(pick(ev,['HPFraction','Fraction','Denom'],2))||2);
              const max = hpMaximoDe(alvo); const hp = hpAtualDe(alvo);
              if (max > 0 && hp * frac <= max) return aplicarStatusEm(alvo, pick(ev,['StatusID','Status'],null), ev) ? {ok:true} : {ok:false};
              return { ok:false, motivo:'hp_alto' };
            });

            d.registrarHandler('PMDC.Dungeon.KnockOutCheckEvent', function (ctx, ev) {
              // Aproximação: conserva fluxo sem bloquear indevidamente; KO real depende de contexto de batalha.
              const alvo = alvoPrincipal(ctx, ev);
              const ok = !!(alvo && (alvo.estaMorrendo || (hpAtualDe(alvo) <= 0)));
              return { ok, noop: !ok, motivo: ok ? 'ko_ok' : 'ko_pendente' };
            });

            d.registrarHandler('PMDC.Dungeon.SwitcherEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev); const user = ctx && ctx.atacante;
              if (!alvo || !user || !alvo.gridX && alvo.gridX!==0) return { ok:false, motivo:'sem_alvo' };
              const ax=user.gridX, ay=user.gridY, bx=alvo.gridX, by=alvo.gridY;
              if (typeof user.moverPara === 'function' && typeof alvo.moverPara === 'function') {
                user.moverPara(bx,by,{forcar:true, semOnWalk:true}); alvo.moverPara(ax,ay,{forcar:true, semOnWalk:true});
                return { ok:true };
              }
              return { ok:false, motivo:'sem_movimento' };
            });

            d.registrarHandler('PMDC.Dungeon.SwapStatsEvent', function (ctx, ev) {
              const a = ctx && ctx.atacante; const b = ctx && ctx.alvo; if (!a||!b) return {ok:false,motivo:'sem_alvo'};
              const ids = toArray(pick(ev,['StatIDs','Stats'],[])).map(String);
              const sse = window.statStageEngine;
              if (sse && typeof sse.obterEstagio === 'function' && typeof sse.definirEstagio === 'function') {
                for (const id of ids) { const va=sse.obterEstagio(a,id)||0; const vb=sse.obterEstagio(b,id)||0; sse.definirEstagio(a,id,vb); sse.definirEstagio(b,id,va); }
                return {ok:true, ids};
              }
              return {ok:false, motivo:'sem_motor'};
            });
            d.registrarHandler('PMDC.Dungeon.StatSplitEvent', function (ctx, ev) {
              const a = ctx && ctx.atacante; const b = ctx && ctx.alvo; if (!a||!b) return {ok:false,motivo:'sem_alvo'};
              // fallback simples: media de atk/def se existir
              for (const k of ['atkFisicoUsuario','atkMagicoUsuario','defFisicaAlvo','defMagicaAlvo']) {
                const va=Number(a[k]); const vb=Number(b[k]); if(Number.isFinite(va)&&Number.isFinite(vb)){ const m=Math.floor((va+vb)/2); a[k]=m; b[k]=m; }
              }
              return {ok:true, noop:true, motivo:'aproximacao'};
            });
            d.registrarHandler('PMDC.Dungeon.SpeedSwapEvent', function (ctx) {
              const a = ctx && ctx.atacante; const b = ctx && ctx.alvo; if (!a||!b) return {ok:false,motivo:'sem_alvo'};
              const va=a.velocidade; a.velocidade=b.velocidade; b.velocidade=va; return {ok:true};
            });

            d.registrarHandler('PMDC.Dungeon.KnockOutNeededEvent', function (ctx, ev, meta) {
              // PMDC ConditionalBattleEvent.KnockOutNeededEvent: aplica BaseEvents N vezes por nocaute (TotalKnockouts).
              // Aproximação segura: sem contador confiável, não cancela; permite nested quando alvo foi nocauteado.
              const alvo = alvoPrincipal(ctx, ev);
              const koCtx = Number((ctx && (ctx.totalKnockouts ?? ctx.knockouts ?? (ctx.estado && ctx.estado.totalKnockouts))) || 0);
              const morto = !!(alvo && (alvo.estaMorrendo || hpAtualDe(alvo) <= 0));
              const n = koCtx > 0 ? koCtx : (morto ? 1 : 0);
              if (n <= 0) return { ok: false, noop: true, motivo: 'ko_sem_contexto' };
              const d = getDisp();
              let handled = false;
              for (let i = 0; i < n; i++) {
                const r = d && typeof d.despacharAninhados === 'function' ? d.despacharAninhados(ctx, ev, (meta && meta.fase) || (ctx && ctx.fase) || null) : null;
                handled = handled || !!(r && r.handledNested);
              }
              return { ok: true, knockouts: n, handledNested: handled };
            });

            d.registrarHandler('PMDC.Dungeon.RepeatHitEvent', function (ctx) {
              // Ja tratado inline em SkillLogic.calcularDanoDeStrike (REPEAT_HIT). No-op para evitar double-apply.
              return { ok:false, noop:true, motivo:'inline_skilllogic' };
            });

            d.registrarHandler('PMDC.Dungeon.RandomWarpEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              if (!alvo || alvo.estaMorrendo) return { ok:false, motivo:'sem_alvo' };
              const mapa = mapaDeJogo(); if (!mapa) return { ok:false, motivo:'sem_mapa' };
              const se = (typeof window !== 'undefined') ? window.statusEngine : null;
              if (se && typeof se.temVolatil === 'function' && se.temVolatil(alvo, 'ingrain')) return { ok:false, motivo:'ancorado' };
              const distancia = Math.max(1, Number(pick(ev,['Distance'],80)) || 80);
              const inicio = { x:Number(alvo.gridX)||0, y:Number(alvo.gridY)||0 };
              const destino = sortearTileDeWarp(mapa, inicio, distancia, alvo);
              if (!destino) return { ok:false, motivo:'sem_destino' };
              if (typeof alvo.teleportarPara === 'function') alvo.teleportarPara(destino.x, destino.y, { semOnWalk:true });
              else if (typeof alvo.moverPara === 'function') alvo.moverPara(destino.x, destino.y, { forcar:true, semOnWalk:true });
              else return { ok:false, motivo:'sem_movimento' };
              return { ok:true, tile:destino };
            });

            d.registrarHandler('PMDC.Dungeon.TransferStatusEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante; const alvo = ctx && ctx.alvo; if (!user||!alvo) return {ok:false,motivo:'sem_alvo'};
              const remove = !!pick(ev,['Remove'],true);
              const statusId = pick(ev,['StatusID','Status'],null);
              const se = (typeof window !== 'undefined') ? window.statusEngine : null; if (!se) return {ok:false,motivo:'sem_status_engine'};
              const transferir = (id) => {
                if (!id) return false;
                const tem = (user.statusAtual === id) || (typeof se.temVolatil === 'function' && se.temVolatil(user, id));
                if (!tem) return false;
                if (typeof se.aplicarStatus === 'function') se.aplicarStatus(alvo, String(id), {});
                if (remove && typeof se.removerStatus === 'function') se.removerStatus(user, String(id), { silencioso:true });
                return true;
              };
              if (statusId) return { ok: transferir(String(statusId)), statusId };
              // fallback: transfere status major atual
              const major = user.statusAtual;
              return { ok: transferir(major), statusId: major };
            });

            d.registrarHandler('PMDC.Dungeon.ReflectStatsEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev) || (ctx && ctx.alvo); const user = ctx && ctx.atacante;
              if (!alvo || !user) return {ok:false,motivo:'sem_alvo'};
              const sse = window.statStageEngine;
              if (!sse || typeof sse.obterEstagio !== 'function' || typeof sse.definirEstagio !== 'function') return {ok:false,motivo:'sem_motor'};
              const stats = ['atk','def','spAtk','spDef','accuracy','evasion','speed'];
              for (const st of stats) {
                const v = Number(sse.obterEstagio(user, st)) || 0;
                if (v < 0) sse.definirEstagio(alvo, st, Math.min(6, Math.max(-6, (Number(sse.obterEstagio(alvo,st))||0) + (-v))));
              }
              return { ok:true };
            });

            d.registrarHandler('PMDC.Dungeon.PowerTrickEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev) || (ctx && ctx.atacante);
              if (!alvo) return {ok:false,motivo:'sem_alvo'};
              const a = alvo.atkFisicoUsuario; alvo.atkFisicoUsuario = alvo.defFisicaAlvo; alvo.defFisicaAlvo = a;
              return { ok:true };
            });

            d.registrarHandler('PMDC.Dungeon.ChangeToAbilityEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev) || (ctx && ctx.alvo);
              const ability = pick(ev,['AbilityID','Ability','ID'],null);
              if (!alvo || !ability) return { ok:false, noop:true, motivo:'sem_alvo_ou_habilidade' };
              const a = String(ability);
              alvo.intrinsic = a; if ('ability' in alvo) alvo.ability = a; if ('habilidade' in alvo) alvo.habilidade = a;
              return { ok:true, ability:a, aproximacao:true };
            });

            d.registrarHandler('PMDC.Dungeon.ReflectAbilityEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante; const alvo = alvoPrincipal(ctx, ev) || (ctx && ctx.alvo);
              const a = alvo && (alvo.intrinsic ?? alvo.ability ?? alvo.habilidade);
              if (!user || !a) return { ok:false, noop:true, motivo:'habilidade_nao_suportada' };
              const s = String(a); user.intrinsic = s; if ('ability' in user) user.ability = s; if ('habilidade' in user) user.habilidade = s;
              return { ok:true, ability:s, aproximacao:true };
            });

            d.registrarHandler('PMDC.Dungeon.SwapAbilityEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante; const alvo = alvoPrincipal(ctx, ev) || (ctx && ctx.alvo);
              if (!user || !alvo) return { ok:false, noop:true, motivo:'habilidade_nao_suportada' };
              const a=user.intrinsic ?? user.ability ?? user.habilidade; const b=alvo.intrinsic ?? alvo.ability ?? alvo.habilidade;
              user.intrinsic=b; alvo.intrinsic=a;
              if ('ability' in user) user.ability=b; if ('ability' in alvo) alvo.ability=a;
              if ('habilidade' in user) user.habilidade=b; if ('habilidade' in alvo) alvo.habilidade=a;
              return { ok:true, aproximacao:true };
            });

            d.registrarHandler('PMDC.Dungeon.FutureAttackEvent', function (ctx, ev) {
              // Dano congelado no agendamento; executado no proximo turno do alvo.
              if (ctx) ctx.futureAttackPendente = { ev, skillId: ctx.skillId, atacante: ctx.atacante, alvo: ctx.alvo };
              const entrada = (window.futureAttacks && typeof window.futureAttacks.agendar === 'function')
                ? window.futureAttacks.agendar(ctx, ev) : null;
              return { ok: true, agendado: !!entrada };
            });

            d.registrarHandler('PMDC.Dungeon.SetAccuracyEvent', function (ctx, ev) {
              const acc = Math.max(-1, Number(pick(ev,['Accuracy'], -1)));
              if (ctx) { ctx.accuracy = acc; ctx.hitRate = acc; if (ctx.dadosGolpe) ctx.dadosGolpe.hitRate = acc; }
              return { ok:true, accuracy: acc };
            });
            d.registrarHandler('PMDC.Dungeon.SingleStrikeEvent', function (ctx) {
              const feitos = Number(ctx && (ctx.strikesFeitos ?? ctx.strikesMade ?? ctx.strikeIndex) || 0);
              if (feitos <= 0 && ctx) { ctx.strikes = 1; ctx.strikesTotal = 1; }
              return { ok:true, strikes: ctx ? ctx.strikes : undefined };
            });
            d.registrarHandler('PMDC.Dungeon.NoPierceEvent', function (ctx, ev) {
              const pierceEnemies = !!pick(ev,['PierceEnemies','StopAtHit'], true);
              const pierceWalls = !!pick(ev,['PierceWalls','StopAtWall'], true);
              if (ctx) {
                ctx.hitboxOverrides = ctx.hitboxOverrides && typeof ctx.hitboxOverrides === 'object' ? ctx.hitboxOverrides : {};
                if (pierceEnemies) { ctx.hitboxOverrides.stopAtHit = true; ctx.stopAtHit = true; }
                if (pierceWalls) { ctx.hitboxOverrides.stopAtWall = true; ctx.stopAtWall = true; }
              }
              return { ok:true, pierceEnemies, pierceWalls };
            });
            d.registrarHandler('PMDC.Dungeon.MultiplyDamageEvent', function (ctx, ev) {
              const num = Math.max(1, Number(pick(ev,['Numerator'],1)) || 1);
              const den = Math.max(1, Number(pick(ev,['Denominator'],1)) || 1);
              if (typeof multiplicarBasePower === 'function') multiplicarBasePower(ctx, num, den);
              else if (ctx) { ctx.danoMult = (Number(ctx.danoMult)||1) * num / den; }
              return { ok:true, num, den, multiplicador:num/den, aproximacao:'basePower_ou_danoMult' };
            });

            function _heldSystem(){ return (typeof window !== 'undefined') ? window.HeldSystem : null; }
            function _pegarItemEquipado(ent){
              const hs = _heldSystem();
              if (hs && typeof hs.getHeldId === 'function') return hs.getHeldId(ent);
              return ent && ent.equipadoItem ? String(ent.equipadoItem) : null;
            }
            function _itemSticky(ent){
              const hs = _heldSystem();
              if (hs && typeof hs.isHeldSticky === 'function') return hs.isHeldSticky(ent);
              const h = ent && ent.equipadoItem;
              return !!(ent && ((h && (h.cursed || h.Cursed)) || ent.itemSticky || (ent.statuses && ent.statuses.itemSticky)));
            }
            // HELD canonico: sticky/cursed bloqueiam remocao; motivo distingue cada regra (PMDC StickyHoldState).
            function _removerItemEquipadoResultado(ent, opts){
              const hs = _heldSystem();
              if (hs && typeof hs.removeHeld === 'function') {
                const r = hs.removeHeld(ent, {
                  ignoreSticky: !!(opts && opts.ignorarSticky),
                  ignoreCursed: !!(opts && opts.ignorarCursed)
                });
                if (!r.ok) return { ok:false, motivo: r.reason === 'sticky' ? 'item_sticky' : r.reason };
                return { ok:true, item: r.item && r.item.id ? r.item.id : r.item, objeto: r.item };
              }
              const id = _pegarItemEquipado(ent);
              if (!id) return { ok:false, motivo:'sem_item' };
              if (!(opts && opts.ignorarSticky) && _itemSticky(ent)) return { ok:false, motivo:'item_sticky' };
              ent.equipadoItem = null;
              if (ent.itemSticky) ent.itemSticky = false;
              return { ok:true, item:id, objeto:id };
            }
            function _removerItemEquipado(ent, opts){ const r = _removerItemEquipadoResultado(ent, opts); return r.ok ? r.item : null; }
            d.registrarHandler('PMDC.Dungeon.DropItemEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              const r = _removerItemEquipadoResultado(alvo);
              if (!r.ok) return { ok:false, motivo:r.motivo };
              const mgr=(typeof window!=='undefined')?window.itensChaoManager:null;
              if(mgr && typeof mgr.largarItemNoChao==='function') mgr.largarItemNoChao(alvo.gridX, alvo.gridY, r.item);
              return { ok:true, item:r.item };
            });
            d.registrarHandler('PMDC.Dungeon.KnockItemEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              const r = _removerItemEquipadoResultado(alvo);
              if (!r.ok) return { ok:false, motivo:r.motivo };
              const mgr=(typeof window!=='undefined')?window.itensChaoManager:null;
              if(mgr && typeof mgr.largarItemNoChao==='function') mgr.largarItemNoChao(alvo.gridX, alvo.gridY, r.item);
              return { ok:true, item:r.item };
            });
            d.registrarHandler('PMDC.Dungeon.StealItemEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev); const user = ctx && ctx.atacante;
              const r = _removerItemEquipadoResultado(alvo);
              if (!r.ok) return { ok:false, motivo:r.motivo };
              if (user && !_pegarItemEquipado(user)) {
                const hs = _heldSystem();
                if (hs && typeof hs.setHeld === 'function') hs.setHeld(user, r.objeto);
                else user.equipadoItem = r.item;
                return { ok:true, item:r.item, roubado:true };
              }
              const mgr=(typeof window!=='undefined')?window.itensChaoManager:null;
              if(mgr && typeof mgr.largarItemNoChao==='function') mgr.largarItemNoChao(alvo.gridX, alvo.gridY, r.item);
              return { ok:true, item:r.item, roubado:false };
            });
            d.registrarHandler('PMDC.Dungeon.DestroyItemEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              const r = _removerItemEquipadoResultado(alvo);
              if (!r.ok) return { ok:false, motivo:r.motivo };
              return { ok:true, item:r.item, destruido:true,  };
            });

            d.registrarHandler('PMDC.Dungeon.RemoveAbilityEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const antiga = alvo.intrinsic ?? alvo.ability ?? alvo.habilidade ?? null;
              alvo.intrinsic = null; if ('ability' in alvo) alvo.ability = null; if ('habilidade' in alvo) alvo.habilidade = null;
              return { ok: !!antiga, removida: antiga, aproximacao:true };
            });
            d.registrarHandler('PMDC.Dungeon.RemoveElementEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const el = String(pick(ev,['Element','Type'], '') || '').toUpperCase();
              if (Array.isArray(alvo.tiposElementais) && el) {
                const antes = alvo.tiposElementais.length;
                alvo.tiposElementais = alvo.tiposElementais.filter(t => String(t).toUpperCase() !== el);
                if (alvo.tiposElementais.length === 0) alvo.tiposElementais = ['NORMAL'];
                return { ok: alvo.tiposElementais.length !== antes, element: el };
              }
              return { ok:false, motivo:'sem_tipos' };
            });
            d.registrarHandler('PMDC.Dungeon.KnockMoneyEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              const mult = Math.max(0, Number(pick(ev,['Multiplier'], 1)) || 1);
              if (alvo && alvo.ehLider && typeof window !== 'undefined' && Number.isFinite(Number(window.ouro))) {
                const atual = Math.max(0, Number(window.ouro) || 0);
                const perda = Math.min(atual, Math.max(1, Math.floor(atual * 0.1 * mult)));
                window.ouro = atual - perda;
                if (window.hud && typeof window.hud.atualizarHUD === 'function') window.hud.atualizarHUD();
                return { ok: perda > 0, perda };
              }
              if (alvo && Number.isFinite(Number(alvo.ouro ?? alvo.dinheiro ?? alvo.money))) {
                const key = alvo.ouro != null ? 'ouro' : (alvo.dinheiro != null ? 'dinheiro' : 'money');
                const atual = Math.max(0, Number(alvo[key]) || 0);
                const perda = Math.min(atual, Math.max(1, Math.floor(atual * 0.1 * mult)));
                alvo[key] = atual - perda;
                return { ok: perda > 0, perda,  };
              }
              return { ok:false, noop:true, motivo:'sem_sistema_ouro_alvo' };
            });

            d.registrarHandler('PMDC.Dungeon.ChipDamageEvent', function (ctx, ev) {
              const self = ev && (ev.AffectTarget === false || ev.SelfInflicted === true || ev.__heldOwner);
              const alvo = self ? ((ev && ev.__heldOwner) || ctx && ctx.atacante) : alvoPrincipal(ctx, ev);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const frac = Math.max(1, Number(pick(ev,['HPFraction'], 8)) || 8);
              const max = (typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : (Number(alvo.hpMax)||Number(alvo.maxHP)||Number(alvo.hp)||1);
              const dano = Math.max(1, Math.floor(max / frac));
              if (typeof alvo.receberDano === 'function') { alvo.receberDano(dano, { ignorarEscudo:false, silencioso: !!pick(ev,['Silent'], false) }); }
              else if (typeof alvo.hpAtual === 'number') { alvo.hpAtual = Math.max(0, alvo.hpAtual - dano); }
              else if (typeof alvo.hp === 'number') { alvo.hp = Math.max(0, alvo.hp - dano); }
              return { ok:true, dano };
            });
            d.registrarHandler('PMDC.Dungeon.PainSplitEvent', function (ctx) {
              const user = ctx && ctx.atacante; const alvo = ctx && ctx.alvo;
              if (!user || !alvo) return { ok:false, motivo:'sem_alvo' };
              const hpU = Number(user.hpAtual)||0; const hpA = Number(alvo.hpAtual)||0;
              const maxU = (typeof user.obterVidaMaxima==='function')?user.obterVidaMaxima():(Number(user.hpMax)||1);
              const maxA = (typeof alvo.obterVidaMaxima==='function')?alvo.obterVidaMaxima():(Number(alvo.hpMax)||1);
              const media = Math.floor((hpU + hpA) / 2);
              user.hpAtual = Math.max(1, Math.min(maxU, media));
              alvo.hpAtual = Math.max(1, Math.min(maxA, media));
              return { ok:true, hp: media };
            });
            d.registrarHandler('PMDC.Dungeon.SpiteEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const pp = Math.max(1, Number(pick(ev,['PP'], 4)) || 4);
              const slotIdx = Number(alvo._ultimoSlotUsado);
              let idSkill = null;
              if (Number.isFinite(slotIdx) && slotIdx >= 0 && Array.isArray(alvo.equipadas)) idSkill = alvo.equipadas[slotIdx];
              if (idSkill == null) idSkill = alvo._ultimaSkillUsada;
              if (idSkill == null) return { ok:false, motivo:'sem_slot' };
              const ss = window.skillSchema;
              const slot = ss && typeof ss.obterSlotSkill === 'function' ? ss.obterSlotSkill(alvo, Number(idSkill)) : null;
              const atual = slot ? Number(slot.charges) : Number(alvo && alvo.skillCharges ? alvo.skillCharges[idSkill] : NaN);
              if (!Number.isFinite(atual)) return { ok:false, motivo:'sem_pp' };
              const novo = Math.max(0, atual - pp);
              if (ss && typeof ss.definirSlotSkill === 'function') ss.definirSlotSkill(alvo, Number(idSkill), { charges: novo });
              else { if (!alvo.skillCharges) alvo.skillCharges = {}; alvo.skillCharges[idSkill] = novo; }
              return { ok:true, idSkill, pp, novo };
            });

            function _elPt(el){
              const m={normal:'NORMAL',fire:'FOGO',water:'AGUA',grass:'PLANTA',electric:'ELETRICO',ice:'GELO',fighting:'LUTADOR',poison:'VENENOSO',ground:'TERRA',flying:'VOADOR',psychic:'PSIQUICO',bug:'INSETO',rock:'PEDRA',ghost:'FANTASMA',dragon:'DRAGAO',dark:'SOMBRIO',steel:'ACO',fairy:'FADA'};
              const k=String(el||'').toLowerCase(); return m[k] || String(el||'').toUpperCase();
            }
            d.registrarHandler('PMDC.Dungeon.AddElementEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const el = pick(ev,['TargetElement','Element'], null);
              if (!el) return { ok:false, motivo:'sem_elemento' };
              const elPt = _elPt(el);
              if (!Array.isArray(alvo.tiposElementais)) alvo.tiposElementais = [];
              const jaTem = alvo.tiposElementais.some(t => String(t).toUpperCase() === String(elPt).toUpperCase());
              if (jaTem) return { ok:false, motivo:'ja_tem_elemento', element: elPt };
              if (alvo.tiposElementais.length === 0) alvo.tiposElementais.push('NORMAL');
              alvo.tiposElementais.push(elPt);
              if (alvo.tiposElementais.length > 2) alvo.tiposElementais = alvo.tiposElementais.slice(0, 2);
              if (typeof window !== 'undefined' && window.hud && typeof window.hud.enviarMensagemLog === 'function') {
                try { window.hud.enviarMensagemLog(' <b>' + String(alvo.nome||'').toUpperCase() + '</b> ganhou o tipo ' + elPt + '!'); } catch(_) {}
              }
              return { ok:true, tipo: elPt };
            });
            d.registrarHandler('PMDC.Dungeon.ChangeToElementEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const el = pick(ev,['TargetElement','Element'], null);
              if (!el) return { ok:false, motivo:'sem_elemento' };
              alvo.tiposElementais = [_elPt(el)];
              return { ok:true, tipo: alvo.tiposElementais[0] };
            });
            d.registrarHandler('PMDC.Dungeon.SynchroTypeEvent', function (ctx) {
              const user = ctx && ctx.atacante; const alvo = ctx && ctx.alvo;
              if (!user || !alvo) return { ok:false, motivo:'sem_alvo' };
              const u = Array.isArray(user.tiposElementais)?user.tiposElementais.map(x=>String(x).toUpperCase()):[];
              const a = Array.isArray(alvo.tiposElementais)?alvo.tiposElementais.map(x=>String(x).toUpperCase()):[];
              const match = u.some(x => a.includes(x));
              if (!match) { if (ctx) { ctx.danoMult = (Number(ctx.danoMult)||1) * 0.25; ctx.syncedTypeMatch = false; } return { ok:true, match:false }; }
              if (ctx) ctx.syncedTypeMatch = true;
              return { ok:true, match:true };
            });
            d.registrarHandler('PMDC.Dungeon.WeatherDifferentEvent', function (ctx, ev) {
              const mapa = ev && ev.WeatherPair && typeof ev.WeatherPair === 'object' ? ev.WeatherPair : null;
              if (!mapa) return { ok:false, motivo:'sem_weatherpair' };
              const clima = (typeof window !== 'undefined' && window.mapStatus && window.mapStatus.id) ? String(window.mapStatus.id) : ((typeof window !== 'undefined' && window.climaEngine && typeof window.climaEngine.get==='function') ? String(window.climaEngine.get()||'') : '');
              const key = Object.keys(mapa).find(k => String(k).toLowerCase() === clima.toLowerCase() || clima.toLowerCase().includes(String(k).toLowerCase()));
              if (!key) return { ok:false, motivo:'clima_diferente' };
              const bd = mapa[key] || {};
              if (ctx && bd && typeof bd === 'object') {
                if (bd.Element) ctx.elemento = bd.Element;
                if (bd.HitRate != null) ctx.hitRate = bd.HitRate;
                if (bd.Category != null) ctx.categoria = bd.Category;
                // BasePower em SkillStates é complexo; fallback seguro: marca para revisão.
                ctx._weatherBattleData = bd;
              }
              return { ok:true, clima:key,  };
            });

            d.registrarHandler('PMDC.Dungeon.ItemRestoreEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const itemIndex = String(pick(ev,['ItemIndex','Item'], '') || '');
              const defaults = Array.isArray(ev && ev.DefaultItems) ? ev.DefaultItems : [];
              const heldOnly = !!pick(ev,['HeldOnly'], true);
              const eq = _pegarItemEquipado(alvo);
              if (itemIndex && eq && eq === itemIndex && defaults.length > 0) {
                const novo = String(defaults[Math.floor(Math.random()*defaults.length)]);
                const hs = _heldSystem();
                if (hs && typeof hs.setHeld === 'function') hs.setHeld(alvo, novo);
                else alvo.equipadoItem = novo;
                return { ok:true, de:itemIndex, para:novo };
              }
              if (!heldOnly && alvo.ehLider && Array.isArray(window.inventarioJogador) && itemIndex && defaults.length > 0) {
                let trocou = false;
                for (const slot of window.inventarioJogador) {
                  if (slot && String(slot.id) === itemIndex) { slot.id = String(defaults[Math.floor(Math.random()*defaults.length)]); trocou = true; }
                }
                if (trocou) return { ok:true, inventario:true };
              }
              return { ok:false, motivo:'sem_item_elegivel' };
            });

            d.registrarHandler('PMDC.Dungeon.BestowItemEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante; const alvo = alvoPrincipal(ctx, ev);
              if (!user || !alvo) return { ok:false, motivo:'sem_alvo' };
              if (_pegarItemEquipado(alvo)) return { ok:false, motivo:'alvo_ocupado' };
              const r = _removerItemEquipadoResultado(user);
              if (!r.ok) return { ok:false, motivo:r.motivo };
              const hs = _heldSystem();
              if (hs && typeof hs.setHeld === 'function') hs.setHeld(alvo, r.objeto);
              else alvo.equipadoItem = r.item;
              return { ok:true, item:r.item };
            });
            d.registrarHandler('PMDC.Dungeon.LandItemEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev) || (ctx && ctx.atacante);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const item = String(pick(ev,['ItemIndex','Item'], '') || '');
              if (!item) return { ok:false, motivo:'sem_item' };
              const mgr = (typeof window !== 'undefined') ? window.itensChaoManager : null;
              if (mgr && typeof mgr.largarItemNoChao === 'function') {
                mgr.largarItemNoChao(alvo.gridX, alvo.gridY, item);
                return { ok:true, item,  };
              }
              return { ok:false, motivo:'sem_manager' };
            });

            function _obterFichaSkill(id){
              const n=Number(id);
              if(!Number.isFinite(n)||n<=0) return null;
              if(window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica==='function') return window.skillDataBank.obterFichaTecnica(n);
              return null;
            }
            function _tentarInvocarMove(ctx, moveId){
              const id=Number(moveId);
              if(!Number.isFinite(id)||id<=0) return { ok:false, motivo:'move_invalido' };
              const ficha=_obterFichaSkill(id);
              if(ctx){ ctx.invokedMoveId=id; if(ficha) ctx.invokedFicha=ficha; }
              return { ok:true, invokedMove:id, aproximacao:true };
            }
            d.registrarHandler('PMDC.Dungeon.StrongestMoveEvent', function (ctx) {
              const alvo = ctx && ctx.alvo;
              const skills = Array.isArray(alvo && alvo.equipadas) ? alvo.equipadas : [];
              let best=null, bestPow=-999;
              for (const sid of skills){
                const f=_obterFichaSkill(sid); if(!f) continue;
                const cat=Number(f.category);
                const pow = (cat===3) ? -1 : (Number(f.basePower)||0);
                if(pow>bestPow){ bestPow=pow; best=Number(sid); }
              }
              if(best==null) return { ok:false, motivo:'sem_move' };
              return _tentarInvocarMove(ctx,best);
            });
            d.registrarHandler('PMDC.Dungeon.RandomMoveEvent', function (ctx) {
              const bank = (typeof window!=='undefined') ? window.skillDataBank : null;
              const lista = bank && (bank.lista || bank.skills || bank._lista);
              if(Array.isArray(lista) && lista.length){
                const ids = lista.map(s=>Number(s && (s.id??s.IndexNum))).filter(n=>Number.isFinite(n)&&n>0);
                if(ids.length) return _tentarInvocarMove(ctx, ids[Math.floor(Math.random()*ids.length)]);
              }
              // fallback: usa move aleatório do atacante
              const user=ctx&&ctx.atacante; const skills=Array.isArray(user&&user.equipadas)?user.equipadas.filter(x=>Number(x)>0):[];
              if(skills.length) return _tentarInvocarMove(ctx, skills[Math.floor(Math.random()*skills.length)]);
              return { ok:false, motivo:'sem_lista' };
            });
            d.registrarHandler('PMDC.Dungeon.MirrorMoveEvent', function (ctx, ev) {
              const alvo = ctx && ctx.alvo;
              const statusId = String(pick(ev,['MoveStatusID','StatusID'], '')||'');
              let moveId = null;
              if (alvo && window.statusEngine && typeof window.statusEngine.obterStatus === 'function' && statusId) {
                const st = window.statusEngine.obterStatus(alvo, statusId);
                const stId = st && (st.idSkill ?? st.moveId ?? st.id ?? st.ID);
                if (stId != null) moveId = stId;
              }
              if (moveId == null && alvo) moveId = alvo._ultimaSkillUsada ?? alvo._ultimoMovimento ?? null;
              if (moveId == null) return { ok:false, noop:true, motivo:'sem_last_move' };
              return _tentarInvocarMove(ctx, moveId);
            });

            d.registrarHandler('PMDC.Dungeon.UseFoeItemEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante; const alvo = alvoPrincipal(ctx, ev);
              if (!user || !alvo) return { ok:false, motivo:'sem_alvo' };
              const affectTarget = !!pick(ev,['AffectTarget'], true);
              const holder = affectTarget ? alvo : user;
              const actor = affectTarget ? user : alvo;
              const itemId = holder && holder.equipadoItem ? String(holder.equipadoItem) : null;
              if (!itemId) return { ok:false, noop:true, motivo:'sem_item' };
              if (_itemSticky(holder)) return { ok:false, motivo:'cursed' };
              const mgr = (typeof window !== 'undefined') ? window.itensChaoManager : null;
              if (mgr && typeof mgr.usarItemEquipado === 'function') {
                const prev = actor.equipadoItem;
                actor.equipadoItem = itemId;
                let ok = false;
                try { ok = !!mgr.usarItemEquipado(actor, itemId); } catch (_) { ok = false; }
                // se falhou, restaura; se consumiu, o manager pode ter limpado - respeita estado atual
                if (!ok) actor.equipadoItem = prev;
                else if (affectTarget && holder === alvo && alvo.equipadoItem === itemId) alvo.equipadoItem = null;
                return { ok, item:itemId, aproximacao:true };
              }
              return { ok:false, noop:true, motivo:'sem_manager' };
            });

            d.registrarHandler('PMDC.Dungeon.FoulPlayEvent', function (ctx) {
              if (ctx) ctx.foulPlay = true;
              if (ctx && ctx.atacante) ctx.atacante._foulPlayTemp = true;
              return { ok:true };
            });

            d.registrarHandler('PMDC.Dungeon.SwitchHeldItemEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante; const alvo = ctx && ctx.alvo;
              if (!user || !alvo) return { ok:false, motivo:'sem_alvo' };
              if (!_pegarItemEquipado(user) && !_pegarItemEquipado(alvo)) return { ok:false, motivo:'sem_itens' };
              const hs = _heldSystem();
              if (hs && typeof hs.swapHeld === 'function') {
                // HitCounterEvent (sticky barb) transfere o proprio item amaldicoado:
                // a troca disparada pelo efeito do held ignora o AutoCurse.
                const doHeld = !!(ev && ev.__heldOwner);
                const r = hs.swapHeld(user, alvo, { ignoreCursed: doHeld });
                if (!r.ok) return { ok:false, motivo: r.reason === 'sticky' ? 'item_sticky' : r.reason };
                return { ok:true,  };
              }
              if (_itemSticky(user) || _itemSticky(alvo)) return { ok:false, motivo:'cursed' };
              const a = user.equipadoItem;
              const b = alvo.equipadoItem;
              user.equipadoItem = b;
              alvo.equipadoItem = a;
              return { ok:true,  };
            });

            d.registrarHandler('PMDC.Dungeon.BegItemEvent', function (ctx) {
              const user = ctx && ctx.atacante; const alvo = ctx && ctx.alvo;
              if (!user || !alvo) return { ok:false, motivo:'sem_alvo' };
              const hsReview = _heldSystem();
              if (hsReview && typeof hsReview.isHeldSticky === 'function' &&
                  (hsReview.isHeldSticky(alvo) || hsReview.isHeldSticky(user))) return { ok:false, motivo:'cursed' };
              if (!_pegarItemEquipado(alvo)) return { ok:false, motivo:'sem_item' };
              const r = _removerItemEquipadoResultado(alvo);
              if (!r.ok) return { ok:false, motivo:r.motivo };
              const itemUser = _pegarItemEquipado(user);
              const hs = _heldSystem();
              if (hs && typeof hs.setHeld === 'function') hs.setHeld(user, r.objeto);
              else user.equipadoItem = r.item;
              if (itemUser) {
                const mgr = (typeof window !== 'undefined') ? window.itensChaoManager : null;
                if (mgr && typeof mgr.largarItemNoChao === 'function') mgr.largarItemNoChao(user.gridX, user.gridY, itemUser);
              }
              return { ok:true, roubado:r.item,  };
            });

            d.registrarHandler('PMDC.Dungeon.WarpAlliesInEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante;
              if (!user) return { ok:false, motivo:'sem_user' };
              const dist = Math.max(1, Number(pick(ev,['Distance'], 80)) || 80);
              const amount = Math.max(1, Number(pick(ev,['Amount'], 4)) || 4);
              const allies = (Array.isArray(window.listaAliados) && window.listaAliados.includes(user)) ? window.listaAliados : (Array.isArray(window.listaInimigos) ? window.listaInimigos : []);
              const cand = allies.filter(a => a && a !== user && !a.estaMorrendo && Math.max(Math.abs(a.gridX-user.gridX), Math.abs(a.gridY-user.gridY)) <= dist);
              const mapa = window.mapaAtual;
              let moved = 0;
              for (const a of cand.slice(0, amount)) {
                let placed = false;
                for (let r=1; r<=4 && !placed; r++) {
                  for (let dy=-r; dy<=r && !placed; dy++) for (let dx=-r; dx<=r && !placed; dx++) {
                    if (Math.max(Math.abs(dx),Math.abs(dy))!==r) continue;
                    const nx=user.gridX+dx, ny=user.gridY+dy;
                    if (!Array.isArray(mapa)||ny<0||nx<0||ny>=mapa.length||nx>=((mapa[0]||[]).length)) continue;
                    const tile=mapa[ny][nx]; if(tile===1||tile===2) continue;
                    const ocupado = allies.some(o=>o&&o!==a&&!o.estaMorrendo&&o.gridX===nx&&o.gridY===ny);
                    if (ocupado) continue;
                    if (typeof a.setGridPos==='function') a.setGridPos(nx,ny); else { a.gridX=nx; a.gridY=ny; }
                    if (a.pos){ a.pos.x=nx*32; a.pos.y=ny*32; }
                    placed=true; moved++;
                  }
                }
              }
              return { ok:moved>0, moved };
            });

            d.registrarHandler('PMDC.Dungeon.CounterDisableBattleEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              let idSkill = null;
              const slot = Number(alvo._ultimoSlotUsado);
              if (Number.isFinite(slot) && slot >= 0 && Array.isArray(alvo.equipadas)) idSkill = alvo.equipadas[slot];
              if (idSkill == null) idSkill = alvo._ultimaSkillUsada;
              if (idSkill == null) return { ok:false, noop:true, motivo:'sem_slot' };
              // Tenta statusEngine disable (canônico) quando disponível; fallback para instância.
              const se = (typeof window !== 'undefined') ? window.statusEngine : null;
              const statusId = pick(ev, ['StatusID','Status','ID'], 'disable');
              if (se && typeof se.aplicarStatus === 'function' && Number.isFinite(slot) && slot >= 0) {
                const r = se.aplicarStatus(alvo, statusId, { slot });
                if (r && r.ok) return { ok:true, idSkill, slot, statusId,  };
              }
              if (!alvo.skillInstances || typeof alvo.skillInstances !== 'object') alvo.skillInstances = {};
              alvo.skillInstances[idSkill] = { ...(alvo.skillInstances[idSkill]||{}), disabled: true, enabled: false };
              return { ok:true, idSkill };
            });

            d.registrarHandler('PMDC.Dungeon.MapOutRadiusEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante;
              if (!user) return { ok:false, motivo:'sem_user' };
              const radius = Math.max(1, Math.min(80, Number(pick(ev,['Radius'], 10)) || 10));
              const mm = (typeof window !== 'undefined') ? (window.minimap || window.miniMap) : null;
              // TileMetaBattleEvent.cs:478-521 -- MapOutRadiusEvent marca Hinted.
              const revelar = mm && typeof mm.hintarTile === 'function' ? mm.hintarTile : (mm && mm.revelarTile);
              if (typeof revelar !== 'function') return { ok:false, noop:true, motivo:'sem_minimap' };
              let n=0;
              for (let dy=-radius; dy<=radius; dy++) for (let dx=-radius; dx<=radius; dx++) {
                if (dx*dx+dy*dy > radius*radius) continue;
                if (revelar.call(mm, (Number(user.gridX)||0)+dx, (Number(user.gridY)||0)+dy) !== false) n++;
              }
              return { ok:true, revelados:n,  };
            });

            d.registrarHandler('PMDC.Dungeon.SetItemStickyEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const sticky = !!pick(ev,['Sticky','SetSticky'], true);
              const hs = _heldSystem();
              const atual = hs && typeof hs.getHeld === 'function' ? hs.getHeld(alvo) : null;
              if (!atual) {
                alvo.itemSticky = false;
                return { ok:false, noop:true, motivo:'sem_item' };
              }
              // Canonical PMDO: sticky e AutoCurse gravam o mesmo InvItem.Cursed.
              if (hs && typeof hs.setHeld === 'function') {
                hs.setHeld(alvo, Object.assign({}, atual, { cursed: sticky }), { semOnEquip: true });
              } else if (typeof alvo.equipadoItem === 'object' && alvo.equipadoItem) {
                alvo.equipadoItem.cursed = sticky;
              }
              if (alvo.itemSticky) alvo.itemSticky = false;
              if (alvo.statuses && alvo.statuses.itemSticky) delete alvo.statuses.itemSticky;
              return { ok:true, sticky, cursed:sticky };
            });

            d.registrarHandler('PMDC.Dungeon.ElementDifferentUseEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante;
              if (!user) return { ok:false, motivo:'sem_user' };
              const elRaw = String(pick(ev,['Element'], '')||'');
              const elUp = elRaw.toUpperCase();
              const map={NORMAL:'NORMAL',FIRE:'FOGO',WATER:'AGUA',GRASS:'PLANTA',ELECTRIC:'ELETRICO',ICE:'GELO',FIGHTING:'LUTADOR',POISON:'VENENOSO',GROUND:'TERRA',FLYING:'VOADOR',PSYCHIC:'PSIQUICO',BUG:'INSETO',ROCK:'PEDRA',GHOST:'FANTASMA',DRAGON:'DRAGAO',DARK:'SOMBRIO',STEEL:'ACO',FAIRY:'FADA'};
              const elPt = map[elUp] || elUp;
              const tipos = Array.isArray(user.tiposElementais) ? user.tiposElementais.map(x=>String(x).toUpperCase()) : [];
              if (!elUp || (!tipos.includes(elUp) && !tipos.includes(elPt))) return { ok:false, motivo:'tipo_diferente' };
              const nd = ev && ev.NewData && typeof ev.NewData==='object' ? ev.NewData : null;
              if (ctx && nd) {
                if (nd.Element) ctx.elemento = nd.Element;
                if (nd.HitRate != null) ctx.hitRate = nd.HitRate;
                if (nd.Category != null) ctx.categoria = nd.Category;
                ctx._elementDifferentData = nd;
              }
              if (ctx && ev && ev.HitboxAction) ctx._elementDifferentHitbox = ev.HitboxAction;
              if (ctx && ev && ev.Explosion) ctx._elementDifferentExplosion = ev.Explosion;
              return { ok:true,  };
            });

            d.registrarHandler('PMDC.Dungeon.BideOrReleaseEvent', function (ctx) {
              const user = ctx && ctx.atacante;
              if (!user) return { ok:false, motivo:'sem_user' };
              if (!user.acumulaBiding) {
                user.acumulaBiding = { hp: 0, restante: 2 };
                if (ctx) { ctx.bideCharging = true; }
                return { ok:true, charging:true, aproximacao:true };
              }
              // já acumulando - release é tratado pelo fluxo especial de Bide/SkillLogic
              if (ctx) ctx.bideRelease = true;
              return { ok:true, release:true, aproximacao:true };
            });

            d.registrarHandler('PMDC.Dungeon.PrepareJudgmentEvent', function (ctx, ev) {
              // Aproximação melhorada: lê TypePair e escaneia equipado + inventário por placas.
              if (!ctx) return { ok:false, motivo:'sem_ctx' };
              const pair = ev && ev.TypePair && typeof ev.TypePair === 'object' ? ev.TypePair : {};
              const map={normal:'NORMAL',fire:'FOGO',water:'AGUA',grass:'PLANTA',electric:'ELETRICO',ice:'GELO',fighting:'LUTADOR',poison:'VENENOSO',ground:'TERRA',flying:'VOADOR',psychic:'PSIQUICO',bug:'INSETO',rock:'PEDRA',ghost:'FANTASMA',dragon:'DRAGAO',dark:'SOMBRIO',steel:'ACO',fairy:'FADA'};
              const norm = (el)=>{ const k=String(el||'normal').toLowerCase(); return map[k]||String(el||'NORMAL').toUpperCase(); };
              const heldId = ctx.atacante && ctx.atacante.equipadoItem ? String(ctx.atacante.equipadoItem) : '';
              let heldEl = norm(pair[heldId] || 'normal');
              const elems = [heldEl];
              const inv = (typeof window !== 'undefined' && Array.isArray(window.inventarioJogador)) ? window.inventarioJogador : [];
              for (const it of inv) {
                const id = it && it.id ? String(it.id) : '';
                if (!id || !Object.prototype.hasOwnProperty.call(pair, id)) continue;
                const el = norm(pair[id]);
                if (!elems.includes(el)) elems.push(el);
              }
              ctx.judgmentElements = elems;
              ctx.judgmentPrepared = true;
              if (typeof ctx.strikes === 'number' || ctx.strikes == null) ctx.strikes = Math.max(1, elems.length);
              return { ok:true, elementos: elems.slice(), strikes: ctx.strikes, aproximacao:true };
            });
            d.registrarHandler('PMDC.Dungeon.PassJudgmentEvent', function (ctx) {
              const j = ctx && (ctx.judgmentElements || ctx._judgmentElements);
              const idx = Math.max(0, Number(ctx && (ctx.strikesFeitos ?? ctx.strikeIndex ?? 0)) || 0);
              if (Array.isArray(j) && j.length) {
                const el = j[Math.min(idx, j.length - 1)];
                if (ctx) ctx.elemento = el;
                return { ok:true, elemento: el, aproximacao:true };
              }
              return { ok:false, noop:true, motivo:'sem_judgment_context' };
            });

            d.registrarHandler('PMDC.Dungeon.ReflectElementEvent', function (ctx) {
              const user = ctx && ctx.atacante; const alvo = ctx && ctx.alvo;
              if (!user || !alvo) return { ok:false, motivo:'sem_alvo' };
              const tipos = Array.isArray(alvo.tiposElementais) ? alvo.tiposElementais.slice() : null;
              if (!tipos || !tipos.length) return { ok:false, motivo:'sem_tipos' };
              user.tiposElementais = tipos;
              return { ok:true, tipos,  };
            });

            d.registrarHandler('PMDC.Dungeon.NatureElementEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante;
              if (!user) return { ok:false, motivo:'sem_user' };
              const pair = ev && ev.TerrainPair && typeof ev.TerrainPair === 'object' ? ev.TerrainPair : null;
              if (!pair) return { ok:false, motivo:'sem_terrainpair' };
              const clima = (typeof window !== 'undefined' && window.mapStatus && window.mapStatus.id) ? String(window.mapStatus.id) : ((typeof window !== 'undefined' && window.climaEngine && typeof window.climaEngine.get==='function') ? String(window.climaEngine.get()||'') : '');
              const key = Object.keys(pair).find(k => String(k).toLowerCase() === clima.toLowerCase() || (clima && clima.toLowerCase().includes(String(k).toLowerCase())));
              if (!key) return { ok:false, motivo:'sem_clima' };
              const map={NORMAL:'NORMAL',FIRE:'FOGO',WATER:'AGUA',GRASS:'PLANTA',ELECTRIC:'ELETRICO',ICE:'GELO',FIGHTING:'LUTADOR',POISON:'VENENOSO',GROUND:'TERRA',FLYING:'VOADOR',PSYCHIC:'PSIQUICO',BUG:'INSETO',ROCK:'PEDRA',GHOST:'FANTASMA',DRAGON:'DRAGAO',DARK:'SOMBRIO',STEEL:'ACO',FAIRY:'FADA'};
              const elRaw = String(pair[key]||'').toUpperCase();
              user.tiposElementais = [map[elRaw] || elRaw || 'NORMAL'];
              return { ok:true, tipo:user.tiposElementais[0],  };
            });

            d.registrarHandler('PMDC.Dungeon.NatureSpecialEvent', function (ctx, ev, meta) {
              const pair = ev && ev.TerrainPair && typeof ev.TerrainPair === 'object' ? ev.TerrainPair : null;
              const nature = ev && ev.NaturePair && typeof ev.NaturePair === 'object' ? ev.NaturePair : null;
              const clima = (typeof window !== 'undefined' && window.mapStatus && window.mapStatus.id) ? String(window.mapStatus.id) : ((typeof window !== 'undefined' && window.climaEngine && typeof window.climaEngine.get==='function') ? String(window.climaEngine.get()||'') : '');
              if (pair) {
                const key = Object.keys(pair).find(k => String(k).toLowerCase() === clima.toLowerCase() || (clima && clima.toLowerCase().includes(String(k).toLowerCase())));
                if (key && pair[key]) return aplicarUmEvento(ctx, { ...ev, BaseEvents: [pair[key]] }, meta);
              }
              if (nature) {
                const user = ctx && ctx.atacante;
                const tipos = Array.isArray(user && user.tiposElementais) ? user.tiposElementais : [];
                for (const k of Object.keys(nature)) {
                  if (tipos.some(tp => String(tp).toUpperCase() === String(k).toUpperCase())) return aplicarUmEvento(ctx, { ...ev, BaseEvents: [nature[k]] }, meta);
                }
              }
              return { ok:false, noop:true, motivo:'sem_match_nature' };
            });

            d.registrarHandler('PMDC.Dungeon.NatureMoveEvent', function (ctx, ev) {
              const pair = ev && ev.TerrainPair && typeof ev.TerrainPair === 'object' ? ev.TerrainPair : null;
              const nature = ev && ev.NaturePair && typeof ev.NaturePair === 'object' ? ev.NaturePair : null;
              const clima = (typeof window !== 'undefined' && window.mapStatus && window.mapStatus.id) ? String(window.mapStatus.id) : ((typeof window !== 'undefined' && window.climaEngine && typeof window.climaEngine.get==='function') ? String(window.climaEngine.get()||'') : '');
              if (pair) {
                const key = Object.keys(pair).find(k => String(k).toLowerCase() === clima.toLowerCase() || (clima && clima.toLowerCase().includes(String(k).toLowerCase())));
                if (key && pair[key]) return typeof _tentarInvocarMove === 'function' ? _tentarInvocarMove(ctx, pair[key]) : { ok:false, noop:true };
              }
              if (nature) {
                const user = ctx && ctx.atacante;
                const tipos = Array.isArray(user && user.tiposElementais) ? user.tiposElementais : [];
                for (const k of Object.keys(nature)) {
                  if (tipos.some(tp => String(tp).toUpperCase() === String(k).toUpperCase())) return typeof _tentarInvocarMove === 'function' ? _tentarInvocarMove(ctx, nature[k]) : { ok:false, noop:true };
                }
              }
              return { ok:false, noop:true, motivo:'sem_match_nature' };
            });

            d.registrarHandler('PMDC.Dungeon.HeldItemMoveEvent', function (ctx) {
              const user = ctx && ctx.atacante;
              if (!_pegarItemEquipado(user)) return { ok:false, noop:true, motivo:'sem_item' };
              const r = _removerItemEquipadoResultado(user);
              if (!r.ok) return { ok:false, motivo:r.motivo };
              if (ctx) ctx.item = r.item;
              return { ok:true, item:r.item };
            });

            // ---------- HELD MVP: handlers dos eventos serializados em Data/Item/held_*.json ----------
            // __heldOwner e um marcador local (nao canonico) injetado pelo HeldSystem para
            // identificar o portador do held quando o evento vem do catalogo.
            function _donoHeld(ctx, ev, preferirAlvo) {
              if (ev && ev.__heldOwner) return ev.__heldOwner;
              return preferirAlvo ? (ctx && (ctx.alvo || ctx.atacante)) : (ctx && ctx.atacante);
            }
            function _multEvento(ev) {
              const num = Math.max(1, Number(pick(ev, ['Numerator'], 1)) || 1);
              const den = Math.max(1, Number(pick(ev, ['Denominator'], 1)) || 1);
              return num / den;
            }
            function _filhosComDono(ev, ent) {
              const copia = Object.assign({}, ev);
              for (const k of ['BaseEvents', 'BaseEvent', 'Events', 'Event', 'HitEvents', 'HitEvent']) {
                const v = copia[k];
                if (Array.isArray(v)) copia[k] = v.map(x => (x && typeof x === 'object') ? Object.assign({ __heldOwner: ent }, x, {
                    $type: String(x.$type || '').split(',')[0].trim()
                }) : x);
                else if (v && typeof v === 'object') copia[k] = Object.assign({ __heldOwner: ent }, v, {
                    $type: String(v.$type || '').split(',')[0].trim()
                });
              }
              return copia;
            }

            d.registrarHandler('PMDC.Dungeon.AutoCurseItemEvent', function (ctx, ev) {
              const ent = _donoHeld(ctx, ev, false);
              const hs = _heldSystem();
              if (!ent || !hs || typeof hs.getHeld !== 'function') return { ok:false, motivo:'sem_held_system' };
              const h = hs.getHeld(ent);
              if (!h) return { ok:false, noop:true, motivo:'sem_item' };
              h.cursed = true;
              ent.equipadoItem = h;
              return { ok:true, cursed:true };
            });

            d.registrarHandler('PMDC.Dungeon.MoveLockEvent', function (ctx, ev) {
              const ent = _donoHeld(ctx, ev, false);
              if (!ent) return { ok:false, motivo:'sem_user' };
              const slot = ctx && ctx.slotSkill != null ? ctx.slotSkill : (ctx && ctx.slot != null ? ctx.slot : null);
              ent.heldMoveLock = {
                statusId: String(pick(ev, ['LastSlotStatusID'], 'last_used_move_slot')),
                slot,
                lockOthers: pick(ev, ['LockOthers'], true) !== false
              };
              return { ok:true, lock:ent.heldMoveLock };
            });

            d.registrarHandler('PMDC.Dungeon.AddSpeedEvent', function (ctx, ev) {
              const ent = _donoHeld(ctx, ev, false);
              if (!ent) return { ok:false, motivo:'sem_user' };
              const valor = Number(pick(ev, ['Speed'], 0)) || 0;
              ent.heldSpeedBonus = (Number(ent.heldSpeedBonus) || 0) + valor;
              return { ok:true, speed:valor, total:ent.heldSpeedBonus };
            });

            d.registrarHandler('PMDC.Dungeon.TauntEvent', function (ctx, ev) {
              const ent = _donoHeld(ctx, ev, false);
              if (!ent) return { ok:false, motivo:'sem_user' };
              // Limitacao documentada: o motor nao tem categoria-3 lock por status;
              // o MVP registra a flag para o motor de moves consultar.
              ent.tauntAtivo = true;
              return { ok:true, taunt:true };
            });

            d.registrarHandler('PMDC.Dungeon.MultiplyElementEvent', function (ctx, ev) {
              const cru = String(pick(ev, ['MultElement', 'Element'], '') || '').toUpperCase();
              const hs = _heldSystem();
              const mapa = (hs && hs.ELEMENTOS) || {};
              const esperado = mapa[cru] || cru;
              const atual = String(pick(ctx, ['tipoAtaque', 'tipo', 'elemento'], '') || '').toUpperCase();
              const aplicavel = !cru || atual === cru || atual === esperado;
              const mult = aplicavel ? _multEvento(ev) : 1;
              return { ok:true, aplicavel, multiplicador:mult, elemento:cru };
            });

            d.registrarHandler('PMDC.Dungeon.MultiplyEffectiveEvent', function (ctx, ev) {
              const reverse = pick(ev, ['Reverse'], false) === true;
              const ef = Number(pick(ctx, ['efetividade', 'multiplicadorEfetividade', 'M'], 1));
              const aplicavel = Number.isFinite(ef) && (reverse ? (ef > 0 && ef < 1) : ef > 1);
              return { ok:true, aplicavel, multiplicador:aplicavel ? _multEvento(ev) : 1, reverse };
            });

            d.registrarHandler('PMDC.Dungeon.MultiplyCategoryEvent', function (ctx, ev) {
              const cat = Number(pick(ev, ['Category'], -1));
              const atual = Number(pick(ctx, ['categoriaAtaque', 'categoria'], -1));
              const aplicavel = cat === atual;
              return { ok:true, aplicavel, multiplicador:aplicavel ? _multEvento(ev) : 1, categoria:cat };
            });

            d.registrarHandler('PMDC.Dungeon.OnAggressionEvent', function (ctx, ev, meta) {
              const dano = Number(ctx && (ctx.danoTotal != null ? ctx.danoTotal : ctx.dano)) || 0;
              if (dano <= 0) return { ok:false, noop:true, motivo:'sem_agressao' };
              const ent = _donoHeld(ctx, ev, false);
              const filhos = _filhosComDono(ev, ent);
              const r = d.despacharAninhados(ctx, filhos, meta && meta.fase);
              return Object.assign({ ok:!!(r && r.handledNested), dano }, r || {});
            });

            d.registrarHandler('PMDC.Dungeon.HitCounterEvent', function (ctx, ev, meta) {
              const ent = _donoHeld(ctx, ev, false);
              const alvo = ctx && ctx.alvo;
              if (!ent || !alvo) return { ok:false, motivo:'sem_alvo' };
              if (pick(ev, ['RequireDamage'], false) === true && !(Number(ctx && ctx.dano) || 0)) return { ok:false, noop:true, motivo:'sem_dano' };
              if (pick(ev, ['RequireContact'], false) === true && !(ctx && (ctx.contato || ctx.contact || ev.contato))) return { ok:false, noop:true, motivo:'sem_contato' };
              if (pick(ev, ['RequireSurvive'], false) === true && (Number(ent.hpAtual) || 0) <= 0) return { ok:false, noop:true, motivo:'nao_sobreviveu' };
              const chance = Number(pick(ev, ['Chance'], 100));
              if (Number.isFinite(chance) && chance < 100 && Math.random() * 100 >= chance) return { ok:false, noop:true, motivo:'chance' };
              const ctxTroca = typeof d.criarContexto === 'function'
                ? d.criarContexto(Object.assign({}, ctx, { atacante: alvo, alvo: ent, alvos: [ent] }))
                : Object.assign({}, ctx, { atacante: alvo, alvo: ent, alvos: [ent] });
              const filhos = _filhosComDono(ev, ent);
              const r = d.despacharAninhados(ctxTroca, filhos, meta && meta.fase);
              return Object.assign({ ok:!!(r && r.handledNested) }, r || {});
            });

            d.registrarHandler('PMDC.Dungeon.SkyDropStatusBattleEvent', function (ctx, ev) {
              const alvo = alvoPrincipal(ctx, ev);
              if (!alvo) return { ok:false, motivo:'sem_alvo' };
              const statusId = pick(ev,['StatusID','Status'], null);
              const alt = pick(ev,['AltStatusID','AltStatus'], null);
              let ok = false;
              if (statusId) ok = aplicarStatusEm(alvo, statusId, ev) || ok;
              if (ok && alt) ok = aplicarStatusEm(alvo, alt, ev) || ok;
              return { ok, statusId, alt };
            });

            d.registrarHandler('PMDC.Dungeon.MimicBattleEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante; const alvo = ctx && ctx.alvo;
              if (!user || !alvo) return { ok:false, motivo:'sem_alvo' };
              const moveId = alvo._ultimaSkillUsada ?? alvo._ultimoMovimento ?? null;
              if (moveId == null) return { ok:false, noop:true, motivo:'sem_last_move' };
              const slot = Number(user._ultimoSlotUsado);
              if (Number.isFinite(slot) && slot >= 0 && Array.isArray(user.equipadas)) {
                user.equipadas[slot] = Number(moveId);
                const ficha = (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica==='function') ? window.skillDataBank.obterFichaTecnica(Number(moveId)) : null;
                const maxPP = ficha ? (Number(ficha.charges)||0) : 0;
                if (window.skillSchema && typeof window.skillSchema.definirSlotSkill === 'function') window.skillSchema.definirSlotSkill(user, Number(moveId), { charges: maxPP, enabled: true, sealed: false });
                if (!user.skillInstances) user.skillInstances = {};
                user.skillInstances[Number(moveId)] = { ...(user.skillInstances[Number(moveId)]||{}), mimicked:true };
                return { ok:true, moveId:Number(moveId), slot, aproximacao:true };
              }
              return { ok:false, noop:true, motivo:'sem_slot' };
            });

            d.registrarHandler('PMDC.Dungeon.SketchBattleEvent', function (ctx, ev) {
              const user = ctx && ctx.atacante; const alvo = ctx && ctx.alvo;
              if (!user || !alvo) return { ok:false, motivo:'sem_alvo' };
              const moveId = alvo._ultimaSkillUsada ?? alvo._ultimoMovimento ?? null;
              if (moveId == null) return { ok:false, noop:true, motivo:'sem_last_move' };
              const slot = Number(user._ultimoSlotUsado);
              if (Number.isFinite(slot) && slot >= 0 && Array.isArray(user.equipadas)) {
                user.equipadas[slot] = Number(moveId);
                const ficha = (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica==='function') ? window.skillDataBank.obterFichaTecnica(Number(moveId)) : null;
                const maxPP = ficha ? (Number(ficha.charges)||0) : 0;
                if (window.skillSchema && typeof window.skillSchema.definirSlotSkill === 'function') window.skillSchema.definirSlotSkill(user, Number(moveId), { charges: maxPP, enabled: true, sealed: false });
                if (!user.skillInstances) user.skillInstances = {};
                user.skillInstances[Number(moveId)] = { ...(user.skillInstances[Number(moveId)]||{}), sketched:true };
                return { ok:true, moveId:Number(moveId), slot, aproximacao:true };
              }
              return { ok:false, noop:true, motivo:'sem_slot' };
            });

            d.registrarHandler('PMDC.Dungeon.TransformEvent', function (ctx, ev) {
              const affectTarget = !!pick(ev,['AffectTarget'], false);
              const target = affectTarget ? (ctx && ctx.alvo) : (ctx && ctx.atacante);
              const source = affectTarget ? (ctx && ctx.atacante) : (ctx && ctx.alvo);
              if (!target || !source) return { ok:false, motivo:'sem_alvo' };
              if (Array.isArray(source.tiposElementais)) target.tiposElementais = source.tiposElementais.slice();
              target.transformadoDe = source.nome || source.speciesId || true;
              if (source.spritePath) target.spriteTransformado = source.spritePath;
              return { ok:true, aproximacao:true };
            });

            d.registrarHandler('PMDC.Dungeon.ChargeCustomEvent', function (ctx, ev) {
              // Aproximação: aplica dados alternativos de carga no contexto quando presentes.
              if (ctx && ev) {
                if (ev.NewData) ctx._chargeCustomData = ev.NewData;
                if (ev.HitboxAction) ctx._chargeCustomHitbox = ev.HitboxAction;
                if (ev.Explosion) ctx._chargeCustomExplosion = ev.Explosion;
              }
              return { ok:true };
            });
            d.registrarHandler('PMDC.Dungeon.GroupEvent', function (ctx, ev) {
              const base = Array.isArray(ev && ev.BaseEvents) ? ev.BaseEvents : [];
              if (!base.length) return { ok:false, noop:true, motivo:'sem_baseevents' };
              if (d && typeof d.despacharAninhados === 'function') {
                try { d.despacharAninhados(base, ctx, ev); return { ok:true, count: base.length }; } catch (_) {}
              }
              return { ok:false, noop:true, motivo:'sem_dispatcher' };
            });

            // PreserveTurnEvent/TurnCancel: interrompem a acao, mas devolvem o
            // turno ao ator. O sinal e propagado pelo dispatcher via ret.
            for (const tipo of [
              'PMDC.Dungeon.PreserveTurnEvent',
              'PMDC.Dungeon.PreserveTurnEvent, PMDC',
              'PMDC.Dungeon.TurnCancel',
              'PMDC.Dungeon.TurnCancel, PMDC'
            ]) {
              d.registrarHandler(tipo, function (ctx, ev) {
                return { ok: true, preservarTurno: true };
              });
            }

            const NOOP_SEGURO = [];
            for (const tipo of NOOP_SEGURO) {
              if (!d._handlers || !d._handlers[tipo]) {
                d.registrarHandler(tipo, function (ctx, ev) {
                  return { ok: false, noop: true, tipo: String((ev && ev.$type) || tipo), motivo: 'fallback_seguro_pendente' };
                });
              }
            }

            registrarCondicionais(d);

     // Fallback seguro para eventos ainda nao implementados explicitamente: tenta despachar aninhados.
     // (nao registra handlers "noop" destrutivos; tipos desconhecidos continuam como semHandler/fallback)
   }

   registrar();
 })();
