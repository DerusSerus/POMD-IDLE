// Pipeline de eventos de batalha por fase/prioridade (Fase 5)
 // Infraestrutura para despachar BattleData events ($type PMDC/RogueEssence) com fallback seguro.
 // Atualmente os dados normalizados expõem battle.events vazio na maioria dos casos; handlers podem
 // ser registrados progressivamente e o dispatcher é no-op quando não há eventos/handlers.
 (function () {
   'use strict';

   const FASES = Object.freeze({
     BEFORE_TRY_ACTIONS: 'beforeTryActions',
     BEFORE_ACTIONS: 'beforeActions',
     ON_ACTIONS: 'onActions',
     BEFORE_EXPLOSIONS: 'beforeExplosions',
     BEFORE_HITS: 'beforeHits',
     ON_HITS: 'onHits',
     ON_HIT_TILES: 'onHitTiles',
     AFTER_ACTIONS: 'afterActions',
     ELEMENT_EFFECTS: 'elementEffects'
   });

   const ORDEM_FASES = Object.freeze([
     FASES.BEFORE_TRY_ACTIONS,
     FASES.BEFORE_ACTIONS,
     FASES.ON_ACTIONS,
     FASES.BEFORE_EXPLOSIONS,
     FASES.BEFORE_HITS,
     FASES.ON_HITS,
     FASES.ON_HIT_TILES,
     FASES.AFTER_ACTIONS,
     FASES.ELEMENT_EFFECTS
   ]);

   // RogueElements.Priority: compara��o lexicogr�fica de ints (hier�rquica)
   function compararPrioridade(a, b) {
     const x = Array.isArray(a) ? a : (a && Array.isArray(a.__priority) ? a.__priority : [0]);
     const y = Array.isArray(b) ? b : (b && Array.isArray(b.__priority) ? b.__priority : [0]);
     const n = Math.max(x.length, y.length);
     for (let i = 0; i < n; i++) {
       const d = (x[i] ?? 0) - (y[i] ?? 0);
       if (d !== 0) return d;
     }
     return 0;
   }
   const handlers = Object.create(null); // $type -> fn(ctx, ev, meta)
   const stats = { despachados: 0, tratados: 0, semHandler: 0, erros: 0, aninhados: 0, semHandlerPorTipo: Object.create(null) };

   function normalizarTipo(ev) {
     if (!ev) return null;
     if (typeof ev === 'string') return ev;
     if (typeof ev.$type === 'string') return ev.$type;
     if (typeof ev.type === 'string') return ev.type;
     return null;
   }

   function registrarHandler(tipo, fn) {
     if (!tipo || typeof fn !== 'function') return false;
     handlers[String(tipo)] = fn;
     return true;
   }

   function obterHandler(tipo) {
     return tipo ? (handlers[String(tipo)] || null) : null;
   }

   function criarContexto(base) {
     const b = base && typeof base === 'object' ? base : {};
     return {
       fase: b.fase || null,
       atacante: b.atacante || null,
       alvo: b.alvo || null,
       alvos: Array.isArray(b.alvos) ? b.alvos.slice() : (b.alvo ? [b.alvo] : []),
       ficha: b.ficha || null,
       skillId: b.skillId != null ? b.skillId : (b.ficha && b.ficha.id != null ? b.ficha.id : null),
       strikeIndex: b.strikeIndex != null ? b.strikeIndex : 0,
       strikes: b.strikes != null ? b.strikes : (b.ficha && b.ficha.strikes != null ? b.ficha.strikes : 1),
       tile: b.tile || null,
       tiles: Array.isArray(b.tiles) ? b.tiles.slice() : [],
       explosao: !!b.explosao,
       dano: b.dano != null ? b.dano : 0,
       danosPorAlvo: Array.isArray(b.danosPorAlvo) ? b.danosPorAlvo.slice() : [],
       // Caches canonicos de contexto (PMDC GameEffects/ContextState):
       // DamageDealt = dano do strike no alvo; TotalDamageDealt = soma do golpe inteiro;
       // AttackHitTotal = hits que conectaram (mesmo com 0 de dano).
       danoTotal: b.danoTotal != null ? b.danoTotal : (b.dano != null ? b.dano : 0),
       // Campos de combate usados pelos multiplicadores de held itens (PMDO
       // MultiplyElement/MultiplyEffective/MultiplyCategory) e por OnAggression.
       tipoAtaque: b.tipoAtaque != null ? b.tipoAtaque : null,
       categoriaAtaque: b.categoriaAtaque != null ? b.categoriaAtaque : null,
       efetividade: b.efetividade != null ? b.efetividade : null,
       contato: !!b.contato,
       slotSkill: b.slotSkill != null ? b.slotSkill : null,
       acertos: b.acertos != null ? b.acertos : 0,
       acaoTipo: b.acaoTipo != null ? b.acaoTipo : null,
       cancelado: !!b.cancelado,
       // Sinal separado de cancelado: preserva o turno do ator mesmo quando a
       // acao de batalha e interrompida (PreserveTurnEvent/TurnCancel).
       preservarTurno: !!b.preservarTurno,
       flags: b.flags && typeof b.flags === 'object' ? { ...b.flags } : {},
       estado: b.estado && typeof b.estado === 'object' ? b.estado : Object.create(null),
       log: Array.isArray(b.log) ? b.log : []
     };
   }

   function _coletarAninhados(ev) {
     if (!ev || typeof ev !== 'object') return [];
     const chaves = ['BaseEvents', 'BaseEvent', 'Events', 'Event', 'HitEvents', 'HitEvent', 'BeforeEvents', 'BeforeEvent', 'AfterEvents', 'AfterEvent', 'OnHitEvents', 'OnHitEvent'];
     const saida = [];
     for (const k of chaves) {
       const v = ev[k];
       if (!v) continue;
       if (Array.isArray(v)) {
         for (const it of v) if (it && typeof it === 'object') saida.push(it);
       } else if (typeof v === 'object') {
         saida.push(v);
       }
     }
     return saida;
   }

   function despacharAninhados(ctx, ev, fase) {
     const filhos = _coletarAninhados(ev);
     if (!filhos.length) return null;
     const resultados = [];
     for (const filho of filhos) {
       if (ctx && ctx.cancelado) break;
       stats.aninhados++;
       resultados.push(despacharEvento(ctx, filho, fase));
     }
     return { handledNested: resultados.some(r => r && r.handled), resultados };
   }

   function despacharEvento(ctx, ev, fase) {
     stats.despachados++;
     const tipo = normalizarTipo(ev);
     const h = obterHandler(tipo);
     if (!h) {
       // fallback: tentar despachar eventos aninhados comuns
       const nested = despacharAninhados(ctx, ev, fase);
       if (nested && nested.handledNested) {
         stats.tratados++;
         return { handled: true, tipo, nested: true, nestedResult: nested };
       }
       if (tipo) {
         stats.semHandler++;
         // Fase 8: telemetria de fallback por $type, para priorizar as proximas ondas.
         stats.semHandlerPorTipo[tipo] = (stats.semHandlerPorTipo[tipo] || 0) + 1;
       }
       return { handled: false, tipo, fallback: true, nested: nested || null };
     }
     try {
       const meta = { fase: fase || (ctx && ctx.fase) || null, tipo };
       const ret = h(ctx, ev, meta);
       if (ret && ret.preservarTurno && ctx) ctx.preservarTurno = true;
       stats.tratados++;
       return { handled: true, tipo, result: ret };
     } catch (err) {
       stats.erros++;
       try { console.warn('[battleEventDispatcher] erro em handler', tipo, err); } catch (_) {}
       return { handled: false, tipo, error: String(err && err.message || err) };
     }
   }

   function _extrairEventosFonte(fonte, fase) {
     if (!fonte || typeof fonte !== 'object') return [];
     const evs = fonte.events && typeof fonte.events === 'object' ? fonte.events : null;
     if (!evs) return [];
     const lista = evs[fase];
     return Array.isArray(lista) ? lista : [];
   }

   function obterEventosDaFase(ficha, fase) {
     if (!ficha) return [];
     const fontes = [
       ficha.battle,
       ficha.canon && ficha.canon.battle,
       ficha.data && ficha.data.battle,
       ficha.raw && ficha.raw.battle
     ];
     const vistos = [];
     const saida = [];
     for (const fonte of fontes) {
       const lista = _extrairEventosFonte(fonte, fase);
       for (const ev of lista) {
         if (vistos.indexOf(ev) !== -1) continue;
         vistos.push(ev);
         saida.push(ev);
       }
     }
     return saida;
   }

   function despacharFase(fase, ctxBase) {
     const ctx = ctxBase && ctxBase.fase ? ctxBase : criarContexto({ ...(ctxBase || {}), fase });
     const ficha = ctx.ficha;
     const eventos = obterEventosDaFase(ficha, fase);
     if (!eventos.length) return { ctx, resultados: [], vazio: true };
     // Canonico: PriorityList e processada em ordem crescente de prioridade (menor primeiro)
     // (CHAVE=[-1]/DamageFormulaEvent processa antes das demais; [0] padrao; [x,-1] cascateia)
     eventos.sort((a, b) => compararPrioridade(a.__priority, b.__priority));
     const resultados = [];
     for (const ev of eventos) {
       if (ctx.cancelado) break;
       resultados.push(despacharEvento(ctx, ev, fase));
     }
     return { ctx, resultados, vazio: false };
   }

   function despacharFases(fases, ctxBase) {
     const ordem = Array.isArray(fases) ? fases : ORDEM_FASES;
     let ctx = criarContexto(ctxBase || {});
     const saida = [];
     for (const fase of ordem) {
       ctx.fase = fase;
       const r = despacharFase(fase, ctx);
       ctx = r.ctx || ctx;
       saida.push({ fase, ...r });
     }
     return { ctx, fases: saida };
   }

   function listarHandlers() {
     return Object.keys(handlers);
   }

   function registrarHandlersPadrao() {
     // Wrappers/containers puros: apenas agrupam/despacham eventos aninhados quando
     // presentes. AdditionalEvent/OnHitEvent/OnHitAnyEvent NAO entram aqui: possuem
     // condicoes canonicas proprias e sao registrados em battleEventHandlers.js.
     const containers = [
       'PMDC.Dungeon.MultiBattleEvent',
       'PMDC.Dungeon.GroupEvent',
       'PMDC.Dungeon.PriorityEvent'
     ];
     for (const tipo of containers) {
       if (obterHandler(tipo)) continue;
       registrarHandler(tipo, function (ctx, ev, meta) {
         const nested = despacharAninhados(ctx, ev, (meta && meta.fase) || (ctx && ctx.fase) || null);
         return { container: true, nested: nested || null };
       });
     }
     // Fase 8: wrappers condicionais com semântica mínima segura para evitar execução incondicional por fallback.
     if (!obterHandler('PMDC.Dungeon.WeatherNeededEvent')) {
       registrarHandler('PMDC.Dungeon.WeatherNeededEvent', function (ctx, ev, meta) {
         const weatherId = ev && (ev.WeatherID || ev.weatherID || ev.Weather || ev.weather);
         const atual = (typeof window !== 'undefined' && window.mapStatus && (window.mapStatus.id || window.mapStatus.ID)) || (typeof window !== 'undefined' && window.climaEngine && window.climaEngine.atual) || null;
         const ok = !weatherId || (atual && String(atual).toLowerCase() === String(weatherId).toLowerCase());
         if (!ok) return { ok: false, noop: true, motivo: 'weather_nao_ativo' };
         const nested = despacharAninhados(ctx, ev, (meta && meta.fase) || (ctx && ctx.fase) || null);
         return { ok: true, nested: nested || null, handledNested: !!(nested && nested.handledNested) };
       });
     }
   }

   // Fase 8: leitura/zeragem da telemetria de fallback sem expor o objeto vivo.
   function obterStats() {
     const copia = {};
     for (const k of Object.keys(stats)) {
       copia[k] = (k === 'semHandlerPorTipo') ? { ...stats[k] } : stats[k];
     }
     return copia;
   }

   function zerarStats() {
     stats.despachados = 0;
     stats.tratados = 0;
     stats.semHandler = 0;
     stats.erros = 0;
     stats.aninhados = 0;
     for (const k of Object.keys(stats.semHandlerPorTipo)) delete stats.semHandlerPorTipo[k];
   }

   registrarHandlersPadrao();

   window.battleEventDispatcher = {
     versao: 'fase8-telemetria-2026-11-18',
     FASES,
     ORDEM_FASES,
     registrarHandler,
     obterHandler,
     criarContexto,
     despacharEvento,
     obterEventosDaFase,
     despacharFase,
     despacharFases,
     listarHandlers,
     registrarHandlersPadrao,
     despacharAninhados,
     obterStats,
     zerarStats,
     relatorioCobertura() {
       const s = obterStats();
       const tipos = Object.entries(s.semHandlerPorTipo || {}).sort((a,b)=>b[1]-a[1]);
       return { ...s, topSemHandler: tipos.slice(0,30), totalTiposSemHandler: tipos.length };
     },
     _stats: stats
   };
 })();
