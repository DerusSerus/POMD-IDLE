// ============================================================================
// HABILIDADES (Intrinsic do PMDO) - motor data-driven completo (Gen 1-9)
// Fonte canonica: third_party/PMDOSetup/PMDO/Data/Intrinsic/*.json (PMDO 0.8.12)
// Dados compactados: data/gen1_intrinsics_data.js (298 intrinsics + SkillStates)
// Mapeamento especie->intrinsic: data/gen1_species_intrinsics.js (1010 especies)
//
// Interpreta arvore de hooks canonicos (OnActions, BeforeHittings,
// BeforeBeingHits, AfterHittings, AfterBeingHits, AfterActions,
// BeforeStatusAdds, BeforeStatusAddings, OnStatusAdds, OnTurnStarts,
// OnTurnEnds, OnMapStarts, OnDeaths, OnRefresh, TargetElementEffects,
// UserElementEffects) e auras de ProximityEvent (rad + TargetAlignments).
// Mantem fallbacks seguros para testes unitarios sem catalogo carregado.
// ============================================================================
window.abilities = (() => {
  const DATA = () => (typeof window !== 'undefined' && (window.GEN1_INTRINSIC_DATA || window.INTRINSICS_PMDO))
    ? (window.GEN1_INTRINSIC_DATA || window.INTRINSICS_PMDO)
    : {};
  const SPECIES = () => (typeof window !== 'undefined' && (window.GEN1_SPECIES_INTRINSICS || window.SPECIES_INTRINSICS_PMDO))
    ? (window.GEN1_SPECIES_INTRINSICS || window.SPECIES_INTRINSICS_PMDO)
    : {};
  const EL_PT = {
    FOGO: 'fire', AGUA: 'water', 'ÁGUA': 'water', PLANTA: 'grass',
    ELETRICO: 'electric', 'ELÉTRICO': 'electric', GELO: 'ice', LUTADOR: 'fighting',
    VENENOSO: 'poison', TERRA: 'ground', VOADOR: 'flying', PSIQUICO: 'psychic',
    'PSÍQUICO': 'psychic', INSETO: 'bug', PEDRA: 'rock', FANTASMA: 'ghost',
    DRAGAO: 'dragon', 'DRAGÃO': 'dragon', SOMBRIO: 'dark', METAL: 'steel',
    FADA: 'fairy', NORMAL: 'normal'
  };
  const CANON_TO_PT = {
    fire: 'FOGO', water: 'ÁGUA', grass: 'PLANTA', electric: 'ELÉTRICO',
    ice: 'GELO', fighting: 'LUTADOR', poison: 'VENENOSO', ground: 'TERRA',
    flying: 'VOADOR', psychic: 'PSIQUICO', bug: 'INSETO', rock: 'PEDRA',
    ghost: 'FANTASMA', dragon: 'DRAGAO', dark: 'SOMBRIO', steel: 'METAL',
    fairy: 'FADA', normal: 'NORMAL'
  };
  const CANON_TO_PT_ASCII = {
    fire: 'FOGO', water: 'AGUA', grass: 'PLANTA', electric: 'ELETRICO',
    ice: 'GELO', fighting: 'LUTADOR', poison: 'VENENOSO', ground: 'TERRA',
    flying: 'VOADOR', psychic: 'PSIQUICO', bug: 'INSETO', rock: 'PEDRA',
    ghost: 'FANTASMA', dragon: 'DRAGAO', dark: 'SOMBRIO', steel: 'METAL',
    fairy: 'FADA', normal: 'NORMAL'
  };
  const MOD_TO_STAT = {
    mod_attack: 'atk', mod_defense: 'def',
    mod_special_attack: 'spAtk', mod_special_defense: 'spDef',
    mod_speed: 'spd', mod_accuracy: 'acc', mod_evasion: 'eva'
  };
  const STAT_ENUM_TO_KEY = {
    1: 'atk', 2: 'def', 3: 'spAtk', 4: 'spDef', 5: 'spd', 6: 'acc', 7: 'eva'
  };
  const MAJOR_STATUSES = new Set(['burn', 'freeze', 'frozen', 'paralyze', 'poison', 'poison_toxic', 'sleep']);
  const MOLD_BREAKER_PROTECTED = new Set(['full_metal_body', 'shadow_shield', 'prism_armor']);
  const PICKUP_POOL = ['berry_oran', 'berry_pecha', 'berry_rawst', 'berry_cheri', 'food_apple', 'seed_sleep', 'ammo_gravelerock'];

  let _skillStateSets = null;
  let _skillStateRef = null;
  function getSkillStateSet(stateName) {
    const raw = (typeof window !== 'undefined' && window.SKILL_STATES_PMDO) ? window.SKILL_STATES_PMDO : null;
    if (!raw) return null;
    if (_skillStateRef !== raw) {
      _skillStateRef = raw;
      _skillStateSets = {};
      for (const [k, arr] of Object.entries(raw)) {
        _skillStateSets[k] = new Set(Array.isArray(arr) ? arr.map(Number) : []);
      }
    }
    return _skillStateSets[stateName] || null;
  }

  function normId(x) { return String(x || '').toLowerCase().trim().replace(/[^a-z0-9_]/g, ''); }

  function speciesIntrinsics(nomeOuActor) {
    const raw = (typeof nomeOuActor === 'object' && nomeOuActor)
      ? (nomeOuActor.nome || nomeOuActor.species || nomeOuActor.especie || '')
      : nomeOuActor;
    const key = normId(raw);
    if (!key) return null;
    const sp = SPECIES();
    return sp[key] || sp[key.replace(/_/g, '')] || null;
  }

  function intrinsicOf(actor) {
    if (!actor) return null;
    const id = normId(actor.intrinsic || actor.ability || actor.habilidade || '');
    if (id && id !== 'none') return id;
    if (actor.intrinsic === null || actor.intrinsic === 'none') return null;
    const sp = speciesIntrinsics(actor);
    if (sp && sp.i1) {
      actor.intrinsic = sp.i1;
      return sp.i1;
    }
    return null;
  }

  function has(actor, id) { return intrinsicOf(actor) === normId(id); }

  function dataOf(actorOrId) {
    const id = (typeof actorOrId === 'string') ? normId(actorOrId) : intrinsicOf(actorOrId);
    return id ? (DATA()[id] || null) : null;
  }

  function description(actorOrId) {
    const d = dataOf(actorOrId);
    return (d && typeof d.desc === 'string') ? d.desc : '';
  }

  function eventsOf(actor, hook, type) {
    const d = dataOf(actor);
    if (!d || !Array.isArray(d.ev)) return [];
    return d.ev.filter(e => (!hook || e.h === hook) && (!type || e.t === type));
  }

  function hookEvents(actor, hookName) {
    const d = dataOf(actor);
    if (!d) return [];
    if (d.hooks && typeof d.hooks === 'object') {
      return Array.isArray(d.hooks[hookName]) ? d.hooks[hookName] : [];
    }
    if (Array.isArray(d.ev)) {
      return d.ev.filter(e => e.h === hookName);
    }
    return [];
  }

  function hasDataHook(actor, hookName) {
    const d = dataOf(actor);
    if (!d) return false;
    if (d.hooks && Array.isArray(d.hooks[hookName]) && d.hooks[hookName].length > 0) return true;
    if (!d.hooks && Array.isArray(d.ev) && d.ev.some(e => e.h === hookName)) return true;
    return false;
  }

  function hpAtual(actor) {
    if (!actor) return 0;
    if (actor === window.player && typeof window.heroiHP === 'number') return Math.max(0, Number(window.heroiHP) || 0);
    if (typeof actor._hpAtualDe === 'function') return Math.max(0, Number(actor._hpAtualDe(actor)) || 0);
    if (typeof actor.hpAtual === 'number') return Math.max(0, Number(actor.hpAtual) || 0);
    if (typeof actor.hp === 'number') return Math.max(0, Number(actor.hp) || 0);
    return 0;
  }

  function hpMax(actor) {
    if (!actor) return 1;
    if (typeof actor.obterVidaMaxima === 'function') return Math.max(1, Number(actor.obterVidaMaxima()) || 1);
    return Math.max(1, Number(actor.vidaMaximaBase || actor.hpMaximo || actor.maxHp || 1) || 1);
  }

  function hpFrac(actor) { const m = hpMax(actor); return m > 0 ? hpAtual(actor) / m : 1; }

  function setHp(actor, v) {
    const max = hpMax(actor);
    const nv = Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
    if (actor === window.player) {
      window.heroiHP = nv;
      if (window.player) window.player.hpAtual = nv;
    } else if (typeof actor._setHP === 'function') {
      actor._setHP(actor, nv);
    } else {
      actor.hpAtual = nv;
    }
    try { window.hud?.atualizarHPDisplay?.(); } catch (_) {}
  }

  function heal(actor, amount, silent) {
    const before = hpAtual(actor), max = hpMax(actor);
    if (before <= 0 || before >= max) return 0;
    const a = Math.max(0, Math.floor(Number(amount) || 0));
    setHp(actor, before + a);
    const done = hpAtual(actor) - before;
    if (!silent && done > 0) log(`<b>${nome(actor)}</b> recuperou HP com ${label(intrinsicOf(actor))}!`);
    return done;
  }

  function damage(actor, amount, fonte) {
    const before = hpAtual(actor);
    if (before <= 0) return 0;
    if (hasCharState(actor, 'MagicGuardState')) return 0;
    const a = Math.max(0, Math.floor(Number(amount) || 0));
    if (a <= 0) return 0;
    if (typeof actor.receberDano === 'function') {
      actor.receberDano(a, { atacante: fonte, contact: false, intrinsicDamage: true });
    } else {
      setHp(actor, before - a);
    }
    return Math.max(0, before - hpAtual(actor));
  }

  function nome(a) { return String(a?.nome || a?.species || 'Pokemon').toUpperCase(); }
  function label(id) {
    const k = normId(id);
    const d = k ? DATA()[k] : null;
    if (d && d.name) return d.name;
    return String(id || '').replace(/_/g, ' ').replace(/\b\w/g, m => m.toUpperCase());
  }
  function log(msg) { try { window.hud?.enviarMensagemLog?.(msg); } catch (_) {} }
  function randChance(pct) {
    const p = Number(pct);
    if (!Number.isFinite(p)) return false;
    if (p >= 100) return true;
    if (p <= 0) return false;
    return Math.random() * 100 < p;
  }

  function tipoCanon(tipoPtOrCanon) {
    const s = String(tipoPtOrCanon || '').trim();
    if (!s) return '';
    const up = s.toUpperCase();
    if (EL_PT[up]) return EL_PT[up];
    const semAcento = up.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (EL_PT[semAcento]) return EL_PT[semAcento];
    return s.toLowerCase();
  }

  function tipoPt(tipoCanonId, ascii = false) {
    const k = String(tipoCanonId || '').toLowerCase();
    if (ascii) return CANON_TO_PT_ASCII[k] || k.toUpperCase();
    return CANON_TO_PT[k] || k.toUpperCase();
  }

  function moveCategory(dados) { return Number(dados?.category ?? dados?.categoria ?? 0); }

  function moveElementCanon(dados, fallbackPt) {
    if (fallbackPt) return tipoCanon(fallbackPt);
    const el = String(dados?.element || dados?.tipo || '').trim();
    if (el) return tipoCanon(el);
    return '';
  }

  function skillIdOf(dados) {
    if (!dados || typeof dados !== 'object') return null;
    const raw = dados.id ?? dados.idGolpe ?? dados.skillId;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }

  function skillHasState(dadosGolpe, stateName) {
    if (!dadosGolpe || !stateName) return false;
    const id = skillIdOf(dadosGolpe);
    if (id !== null) {
      const set = getSkillStateSet(stateName);
      if (set && set.has(id)) return true;
    }
    const flags = dadosGolpe.flags || dadosGolpe.Flags || {};
    if (stateName === 'FistState' && (flags.punch || flags.fist)) return true;
    if (stateName === 'SoundState' && (flags.sound || dadosGolpe.soundBased)) return true;
    if (stateName === 'ContactState' && (flags.contact === true || flags.make_contact === true)) return true;
    if (stateName === 'JawState' && (flags.bite || flags.jaw)) return true;
    if (stateName === 'PulseState' && (flags.pulse || flags.aura)) return true;
    if (stateName === 'BladeState' && (flags.blade || flags.slicing)) return true;
    if (stateName === 'RecoilState' && (flags.recoil || dadosGolpe.recoil)) return true;
    if (stateName === 'AdditionalEffectState' && (flags.additionalEffect || dadosGolpe.additionalEffect)) return true;
    if (stateName === 'HealState' && flags.heal) return true;
    return false;
  }

  function isContact(dados, opcoes, atacante) {
    const atk = atacante || opcoes?.atacante;
    if (atk && has(atk, 'long_reach')) return false;
    if (opcoes && opcoes.contact === false) return false;
    if (opcoes && opcoes.contact === true) return true;
    if (skillHasState(dados, 'ContactState')) return true;
    const flags = dados?.flags || dados?.Flags || {};
    if (flags.contact === false || flags.make_contact === false) return false;
    const cat = moveCategory(dados);
    const range = Number(dados?.range ?? dados?.alcance ?? 1);
    return cat === 1 && range <= 1;
  }

  function applyStatus(target, id, opts = {}) {
    if (!target || target.estaMorrendo) return false;
    const se = window.statusEngine;
    if (!se || typeof se.aplicarStatus !== 'function') return false;
    try {
      const r = se.aplicarStatus(target, id, opts);
      return !!(r && r.ok !== false);
    } catch (_) { return false; }
  }

  function hasStatus(target, id) {
    if (!target) return false;
    const sid = String(id || '').toLowerCase();
    if (!sid) return false;
    if (String(target.statusAtual || '').toLowerCase() === sid) return true;
    if (target.volateis && target.volateis[sid]) return true;
    if (target.statusSecundarios && target.statusSecundarios[sid]) return true;
    return false;
  }

  function applyStage(target, stat, delta, silent = false, extraOpts = {}) {
    const se = window.statStageEngine;
    if (!se || typeof se.aplicarEstagio !== 'function') return false;
    try {
      const r = se.aplicarEstagio(target, stat, delta, { ...extraOpts, silencioso: !!silent });
      return !!(r && r.ok !== false && r.mudou !== false);
    } catch (_) { return false; }
  }

  function allActors(extraActors) {
    const out = [];
    const seen = new Set();
    const list = [
      window.player,
      ...(Array.isArray(window.listaAliados) ? window.listaAliados : []),
      ...(Array.isArray(window.listaInimigos) ? window.listaInimigos : []),
      ...(Array.isArray(extraActors) ? extraActors : [])
    ];
    for (const a of list) {
      if (!a || seen.has(a)) continue;
      seen.add(a);
      out.push(a);
    }
    return out;
  }

  function isPlayerSide(actor) {
    if (!actor) return false;
    if (actor === window.player) return true;
    if (Array.isArray(window.listaAliados) && window.listaAliados.includes(actor)) return true;
    if (actor.ehAliado === true || actor.isAlly === true) return true;
    return false;
  }

  function foesOf(actor, extraActors) {
    if (!actor) return [];
    const side = isPlayerSide(actor);
    return allActors(extraActors).filter(a => a && a !== actor && !a.estaMorrendo && hpAtual(a) > 0 && isPlayerSide(a) !== side);
  }

  function alliesOf(actor, extraActors) {
    if (!actor) return [];
    const side = isPlayerSide(actor);
    return allActors(extraActors).filter(a => a && a !== actor && !a.estaMorrendo && hpAtual(a) > 0 && isPlayerSide(a) === side);
  }

  function alignmentMask(origem, alvo) {
    if (!origem || !alvo) return 0;
    if (origem === alvo) return 1; // Self
    return (isPlayerSide(origem) === isPlayerSide(alvo)) ? 2 : 4; // 2=Ally, 4=Foe
  }

  function distChebyshev(a, b) {
    if (!a || !b) return Infinity;
    if (a === b) return 0;
    const ax = Number(a.gridX), ay = Number(a.gridY);
    const bx = Number(b.gridX), by = Number(b.gridY);
    if (Number.isFinite(ax) && Number.isFinite(ay) && Number.isFinite(bx) && Number.isFinite(by)) {
      return Math.max(Math.abs(ax - bx), Math.abs(ay - by));
    }
    return 1;
  }

  function hasFoeInRange(actor, range) {
    for (const f of foesOf(actor)) {
      if (distChebyshev(actor, f) <= range) return true;
    }
    return false;
  }

  function proximityEventsFor(alvo, hookName, extraActors) {
    if (!alvo || !hookName) return [];
    const out = [];
    for (const src of allActors(extraActors)) {
      if (!src || src.estaMorrendo) continue;
      if (src !== alvo && hpAtual(src) <= 0 && (typeof src.hpAtual === 'number' || src === window.player)) continue;
      const d = dataOf(src);
      if (!d || !d.prox || !d.prox.hooks || !Array.isArray(d.prox.hooks[hookName])) continue;
      const rad = Number(d.prox.rad ?? 0);
      const ta = Number(d.prox.ta ?? 0);
      const mask = alignmentMask(src, alvo);
      if ((ta & mask) === 0) continue;
      if (distChebyshev(src, alvo) > rad) continue;
      out.push({ source: src, sourceId: intrinsicOf(src), events: d.prox.hooks[hookName] });
    }
    return out;
  }

  function weatherSuppressed(extraActors) {
    for (const a of allActors(extraActors)) {
      if (!a || a.estaMorrendo) continue;
      if (typeof a.hpAtual === 'number' && hpAtual(a) <= 0) continue;
      const id = intrinsicOf(a);
      if (id === 'cloud_nine' || id === 'air_lock') return true;
    }
    return false;
  }

  function weatherId() {
    try {
      if (window.mapStatus && typeof window.mapStatus.obterClima === 'function') {
        const c = window.mapStatus.obterClima();
        if (c) return c;
      }
      return window.climaEngine?.get?.() || window.mapStatus?.id || null;
    } catch (_) { return null; }
  }

  function isWeather(ids, ignoreSuppression = false) {
    if (!ignoreSuppression && weatherSuppressed()) return false;
    const w = String(weatherId() || '').toLowerCase();
    const ativos = (typeof window !== 'undefined' && window.mapStatus && typeof window.mapStatus.isStatusAtivo === 'function')
      ? (x) => window.mapStatus.isStatusAtivo(x)
      : () => false;
    const arr = Array.isArray(ids) ? ids : [ids];
    return arr.some(x => {
      const s = String(x || '').toLowerCase();
      if (!s) return false;
      if (s === w || ativos(s)) return true;
      if (s === 'sunny' && (w === 'sun' || w === 'sunny' || w === 'harsh_sun' || ativos('sunny') || ativos('harsh_sun'))) return true;
      if (s === 'rain' && (w === 'rain' || w === 'rainy' || w === 'heavy_rain' || ativos('rain') || ativos('heavy_rain'))) return true;
      if (s === 'sandstorm' && (w === 'sandstorm' || ativos('sandstorm'))) return true;
      if ((s === 'hail' || s === 'snow') && (w === 'hail' || w === 'snow' || ativos('hail') || ativos('snow'))) return true;
      return false;
    });
  }

  // ========== Consultas de CharState / ContextState / Mobilidade ==========
  function hasCharState(actor, stateName) {
    if (!actor || !stateName) return false;
    for (const e of hookEvents(actor, 'OnRefresh')) {
      if (e && e.t === 'MiscEvent' && e.Effect && e.Effect.t === stateName) return true;
    }
    const id = intrinsicOf(actor);
    if (stateName === 'MagicGuardState' && id === 'magic_guard') return true;
    if (stateName === 'NoRecoilState' && id === 'rock_head') return true;
    if (stateName === 'SnipeState' && id === 'sniper') return true;
    if (stateName === 'PoisonHealState' && id === 'poison_heal') return true;
    if (stateName === 'HeatproofState' && id === 'heatproof') return true;
    if (stateName === 'DrainDamageState' && id === 'liquid_ooze') return true;
    if (stateName === 'StickyHoldState' && id === 'sticky_hold') return true;
    if (stateName === 'AnchorState' && id === 'suction_cups') return true;
    if (stateName === 'SandState' && (id === 'sand_veil' || id === 'sand_rush' || id === 'sand_force' || id === 'overcoat')) return true;
    if (stateName === 'HailState' && (id === 'snow_cloak' || id === 'slush_rush' || id === 'ice_body' || id === 'overcoat')) return true;
    return false;
  }

  function extraMobility(actor) {
    const out = [];
    for (const e of hookEvents(actor, 'OnRefresh')) {
      if (e && e.t === 'AddMobilityEvent' && e.Mobility != null) out.push(Number(e.Mobility));
    }
    if (out.length === 0 && has(actor, 'levitate')) return [1, 2, 4];
    return out;
  }

  function hasMoldBreaker(atacante) {
    const id = intrinsicOf(atacante);
    return id === 'mold_breaker' || id === 'teravolt' || id === 'turboblaze';
  }

  function defensorIgnoravelPorMoldBreaker(defensor, atacante) {
    if (!hasMoldBreaker(atacante)) return false;
    const defId = intrinsicOf(defensor);
    if (!defId) return false;
    return !MOLD_BREAKER_PROTECTED.has(defId);
  }

  function hasInfiltrator(atacante) {
    if (!atacante) return false;
    if (has(atacante, 'infiltrator')) return true;
    for (const e of hookEvents(atacante, 'OnActions')) {
      if (e && e.t === 'AddContextStateEvent' && e.AddedState?.t === 'Infiltrator') return true;
    }
    return false;
  }

  function hasCorrosion(atacante) {
    if (!atacante) return false;
    if (has(atacante, 'corrosion')) return true;
    for (const e of hookEvents(atacante, 'BeforeStatusAddings')) {
      if (e && e.t === 'AddStatusContextStateEvent' && e.AddedState?.t === 'Corrosion') return true;
    }
    return false;
  }

  function isUnaware(actor) {
    if (!actor) return false;
    if (has(actor, 'unaware')) return true;
    return hookEvents(actor, 'BeforeHittings').some(e => e && e.t === 'IgnoreStatsEvent');
  }

  function isDampActive(alvo, extraActors) {
    if (!alvo) return false;
    const hits = proximityEventsFor(alvo, 'BeforeExplosions', extraActors);
    return hits.some(h => h.events.some(e => e && e.t === 'DampEvent'));
  }

  // ========== API existente / compatibilidade ==========
  function pinchGolpe(atacante, tipoGolpePt) {
    const pinches = eventsOf(atacante, 'OnActions', 'PinchEvent');
    for (const e of pinches) {
      const el = tipoCanon(e.PinchElement || e.Element);
      if (el && tipoCanon(tipoGolpePt) === el && hpFrac(atacante) <= (1 / 3)) return 2;
    }
    return 1;
  }

  function noGuard(atacante, alvo) {
    return has(atacante, 'no_guard') || has(alvo, 'no_guard');
  }

  function sturdySegura(alvo, hpAntes, dano) {
    if (!has(alvo, 'sturdy')) return false;
    return Number(hpAntes) > 0 && Number(dano) >= Number(hpAntes);
  }

  // ========== Conversao de Elemento e Matchup (OnActions / UserElementEffects) ==========
  function modifyMoveElement(atacante, dadosGolpe, tipoAtualPt) {
    if (!atacante) return tipoAtualPt;
    const elAtual = tipoCanon(tipoAtualPt || dadosGolpe?.element || dadosGolpe?.tipo);
    let resultado = tipoAtualPt;

    function walk(list) {
      if (!Array.isArray(list)) return;
      for (const e of list) {
        if (!e || !e.t) continue;
        if (e.t === 'ChangeMoveElementEvent') {
          const from = tipoCanon(e.ElementFrom);
          const to = tipoCanon(e.ElementTo);
          if (to && (!from || from === 'none' || from === elAtual)) {
            resultado = tipoPt(to);
          }
        } else if (e.t === 'MoveStateNeededEvent') {
          const states = Array.isArray(e.States) ? e.States : [];
          if (states.some(st => skillHasState(dadosGolpe, st))) {
            walk(e.BaseEvents);
          }
        }
      }
    }
    const evs = hookEvents(atacante, 'OnActions');
    if (evs.length > 0) {
      walk(evs);
    } else {
      const id = intrinsicOf(atacante);
      if (id === 'galvanize' && elAtual === 'normal') return tipoPt('electric');
      if (id === 'aerilate' && elAtual === 'normal') return tipoPt('flying');
      if (id === 'pixilate' && elAtual === 'normal') return tipoPt('fairy');
      if (id === 'refrigerate' && elAtual === 'normal') return tipoPt('ice');
      if (id === 'normalize') return tipoPt('normal');
      if (id === 'liquid_voice' && skillHasState(dadosGolpe, 'SoundState')) return tipoPt('water');
    }
    return resultado;
  }

  function modifyMatchup(atacante, alvo, tipoAtaquePt, M) {
    if (Number(M) !== 0 || !atacante) return M;
    const el = tipoCanon(tipoAtaquePt);
    const evs = hookEvents(atacante, 'UserElementEffects');
    for (const e of evs) {
      if (e && e.t === 'ScrappyEvent') {
        const e1 = tipoCanon(e.Element1);
        const e2 = tipoCanon(e.Element2);
        if ((e1 && el === e1) || (e2 && el === e2)) return 1.0;
      }
    }
    const id = intrinsicOf(atacante);
    if ((id === 'scrappy' || id === 'mind_s_eye') && (el === 'normal' || el === 'fighting')) {
      return 1.0;
    }
    return M;
  }

  function critBoostBonus(atacante, alvo) {
    let bonus = 0;
    if (!atacante) return 0;
    const evs = hookEvents(atacante, 'OnActions');
    for (const e of evs) {
      if (e && e.t === 'BoostCriticalEvent') bonus += Number(e.AddCrit || 1);
    }
    const id = intrinsicOf(atacante);
    if (evs.length === 0 && id === 'super_luck') bonus += 1;
    if (id === 'merciless' && alvo && (hasStatus(alvo, 'poison') || hasStatus(alvo, 'poison_toxic'))) {
      bonus += 4;
    }
    return bonus;
  }

  function modifySecondaryChance(atacante, alvo, dadosGolpe, chance) {
    let c = Number(chance);
    if (!Number.isFinite(c) || c <= 0) return 0;
    const atkId = intrinsicOf(atacante);
    const defId = intrinsicOf(alvo);
    if (atkId === 'sheer_force' && skillHasState(dadosGolpe, 'AdditionalEffectState')) {
      return 0;
    }
    if (defId === 'shield_dust' && !hasInfiltrator(atacante) && !defensorIgnoravelPorMoldBreaker(alvo, atacante)) {
      return 0;
    }
    if (atkId === 'serene_grace' || hookEvents(atacante, 'OnActions').some(e => e && e.t === 'BoostAdditionalEvent')) {
      c = Math.min(100, c * 2);
    }
    return c;
  }

  function moveRangeBonus(atacante, dadosGolpe, extraActors) {
    if (!atacante) return 0;
    const cat = moveCategory(dadosGolpe);
    let bonus = 0;
    const processar = (list) => {
      for (const e of (list || [])) {
        if (!e || !e.t) continue;
        if (e.t === 'AddRangeEvent') bonus += Number(e.Range || 0);
        else if (e.t === 'CategoryAddRangeEvent' && Number(e.Category) === cat) bonus += Number(e.Range || 0);
      }
    };
    const evs = hookEvents(atacante, 'OnActions');
    if (evs.length > 0) processar(evs);
    else {
      const id = intrinsicOf(atacante);
      if (id === 'prankster' && cat === 3) bonus += 2;
      if (id === 'compound_eyes') bonus += 1;
      if (id === 'hustle') bonus -= 1;
    }
    for (const p of proximityEventsFor(atacante, 'OnActions', extraActors)) {
      processar(p.events);
    }
    return bonus;
  }

  function statusRangeBonus(actor) { return has(actor, 'prankster') ? 2 : 0; }

  // ========== BeforeStatusAdds / imunidades (proprio + auras ProximityEvent) ==========
  function statusMatchesCheck(blocked, sid) {
    if (!blocked || !sid) return false;
    if (blocked === sid) return true;
    if ((blocked === 'taunt' || blocked === 'taunted') && (sid === 'taunt' || sid === 'taunted')) return true;
    if ((blocked === 'freeze' || blocked === 'frozen') && (sid === 'freeze' || sid === 'frozen')) return true;
    return false;
  }

  function onBeforeStatusAdd(alvo, statusId, ctx = {}) {
    if (!alvo) return { block: false };
    const sid = String(statusId || '').toLowerCase();
    const id = intrinsicOf(alvo);
    const ignoraPropria = defensorIgnoravelPorMoldBreaker(alvo, ctx.atacante);

    const avaliarLista = (list, reasonId) => {
      for (const e of (list || [])) {
        if (!e || !e.t) continue;
        if (e.t === 'PreventStatusCheck') {
          const blocked = String(e.StatusID || '').toLowerCase();
          if (statusMatchesCheck(blocked, sid)) {
            if (!ctx.silencioso) log(`<b>${nome(alvo)}</b>: ${label(reasonId)} impediu ${sid}!`);
            return { block: true, reason: reasonId };
          }
        } else if (e.t === 'StateStatusCheck') {
          const states = Array.isArray(e.States) ? e.States : [];
          if (states.includes('MajorStatusState') && MAJOR_STATUSES.has(sid)) {
            if (!ctx.silencioso) log(`<b>${nome(alvo)}</b>: ${label(reasonId)} protegeu contra ${sid}!`);
            return { block: true, reason: reasonId };
          }
        }
      }
      return null;
    };

    if (id && !ignoraPropria) {
      const own = hookEvents(alvo, 'BeforeStatusAdds');
      const rOwn = avaliarLista(own, id);
      if (rOwn) return rOwn;

      // Fallbacks para testes sem catalogo + Unreleased
      if (id === 'immunity' && (sid === 'poison' || sid === 'poison_toxic')) return { block: true, reason: id };
      if (id === 'limber' && sid === 'paralyze') return { block: true, reason: id };
      if ((id === 'insomnia' || id === 'vital_spirit') && (sid === 'sleep' || sid === 'yawning')) return { block: true, reason: id };
      if ((id === 'water_veil' || id === 'water_bubble' || id === 'thermal_exchange') && sid === 'burn') return { block: true, reason: id };
      if (id === 'magma_armor' && (sid === 'freeze' || sid === 'frozen')) return { block: true, reason: id };
      if (id === 'own_tempo' && sid === 'confuse') return { block: true, reason: id };
      if (id === 'oblivious' && (sid === 'in_love' || sid === 'taunt' || sid === 'taunted')) return { block: true, reason: id };
      if (id === 'inner_focus' && sid === 'flinch') return { block: true, reason: id };
      if ((id === 'purifying_salt' || id === 'comatose') && MAJOR_STATUSES.has(sid)) return { block: true, reason: id };
      if (id === 'pastel_veil' && (sid === 'poison' || sid === 'poison_toxic')) return { block: true, reason: id };
      if (id === 'good_as_gold' && ctx.atacante && ctx.atacante !== alvo) return { block: true, reason: id };
    }

    // Auras de proximidade (aroma_veil, sweet_veil, pastel_veil, flower_veil)
    for (const p of proximityEventsFor(alvo, 'BeforeStatusAdds', ctx.actors)) {
      if (p.source !== alvo && defensorIgnoravelPorMoldBreaker(p.source, ctx.atacante)) continue;
      const rProx = avaliarLista(p.events, p.sourceId);
      if (rProx) return rProx;
    }

    return { block: false };
  }

  // ========== OnStatusAdds (Synchronize, Steadfast) ==========
  function onStatusAdded(alvo, statusId, ctx = {}) {
    if (!alvo || alvo.estaMorrendo) return;
    const sid = String(statusId || '').toLowerCase();
    const id = intrinsicOf(alvo);
    if (!id) return;

    const evs = hookEvents(alvo, 'OnStatusAdds');
    let tratou = false;
    for (const e of evs) {
      if (!e || !e.t) continue;
      if (e.t === 'StateStatusShareEvent' && !ctx._fromSync) {
        const states = Array.isArray(e.States) ? e.States : [];
        if (states.includes('MajorStatusState') && MAJOR_STATUSES.has(sid)) {
          tratou = true;
          const range = Number(e.Range || 3);
          for (const foe of foesOf(alvo, ctx.actors)) {
            if (distChebyshev(alvo, foe) <= range) {
              applyStatus(foe, sid, { atacante: alvo, _fromSync: true, silencioso: false });
            }
          }
        }
      } else if (e.t === 'StatusResponseEvent') {
        if (String(e.StatusID || '').toLowerCase() === sid && e.BaseEvent && e.BaseEvent.t === 'GiveStatusEvent') {
          tratou = true;
          const statKey = MOD_TO_STAT[String(e.BaseEvent.StatusID || '').toLowerCase()];
          const stack = Number(e.BaseEvent.States?.find?.(s => s.t === 'StackState')?.Stack ?? 1);
          if (statKey) applyStage(alvo, statKey, stack, false);
        }
      }
    }
    if (!tratou && evs.length === 0) {
      if (id === 'synchronize' && !ctx._fromSync && MAJOR_STATUSES.has(sid)) {
        for (const foe of foesOf(alvo, ctx.actors)) {
          if (distChebyshev(alvo, foe) <= 3) applyStatus(foe, sid, { atacante: alvo, _fromSync: true, silencioso: false });
        }
      } else if (id === 'steadfast' && sid === 'flinch') {
        applyStage(alvo, 'spd', 1, false);
      }
    }
  }

  // ========== Dano recebido (BeforeBeingHits / TargetElementEffects + auras) ==========
  function executarEfeitosAbsorcao(defensor, baseEvents) {
    for (const be of (baseEvents || [])) {
      if (!be || !be.t) continue;
      if (be.t === 'RestoreHPEvent') {
        const n = Number(be.Numerator || 1), d = Number(be.Denominator || 4);
        heal(defensor, Math.max(1, Math.floor(hpMax(defensor) * n / Math.max(1, d))));
      } else if (be.t === 'StatusStackBattleEvent') {
        const statKey = MOD_TO_STAT[String(be.StatusID || '').toLowerCase()];
        if (statKey) applyStage(defensor, statKey, Number(be.Stack || 1), true);
      } else if (be.t === 'StatusElementBattleEvent') {
        if (String(be.Element || '').toLowerCase() === 'fire') defensor.boostTipoFire = true;
      }
    }
  }

  function modifyDamageTaken(defensor, atacante, dadosGolpe, tipoAtaquePt, dano, ctx = {}) {
    if (!defensor) return { dano, absorbed: false, immune: false, msg: null };
    const id = intrinsicOf(defensor);
    const precheck = !!ctx.precheck;
    const el = moveElementCanon(dadosGolpe, tipoAtaquePt);
    const cat = moveCategory(dadosGolpe);
    const ef = Number(ctx.efetividade);
    const ignoraPropria = defensorIgnoravelPorMoldBreaker(defensor, atacante);

    let mult = 1;
    let immuneRet = null;
    let danoFixo = null;

    const processarDefesa = (list, origemId, isOwn) => {
      if (!Array.isArray(list)) return;
      for (const e of list) {
        if (!e || !e.t || immuneRet) continue;
        if (e.t === 'WeatherNeededEvent') {
          if (isWeather(e.WeatherID)) processarDefesa(e.BaseEvents, origemId, isOwn);
          continue;
        }
        if (e.t === 'CategoryNeededEvent') {
          if (Number(e.NeededCategory) === cat) processarDefesa(e.BaseEvents, origemId, isOwn);
          continue;
        }
        if (e.t === 'ElementNeededEvent') {
          const ne = String(e.NeededElement || '').toLowerCase();
          if ((ne === 'none' && (!el || Number(dadosGolpe?.idGolpe) === 0)) || (ne && ne === el)) {
            processarDefesa(e.BaseEvents, origemId, isOwn);
          }
          continue;
        }
        if (e.t === 'RegularAttackNeededEvent') {
          if (Number(dadosGolpe?.idGolpe) === 0 && e.BaseEvent) processarDefesa([e.BaseEvent], origemId, isOwn);
          continue;
        }
        if (e.t === 'SetDamageEvent') {
          if (e.BaseEvent) processarDefesa([e.BaseEvent], origemId, isOwn);
          continue;
        }
        if (e.t === 'SpecificDamageEvent') {
          if (!precheck) danoFixo = Number(e.Damage ?? 1);
          continue;
        }
        if (e.t === 'TypeImmuneEvent') {
          const eEl = tipoCanon(e.Element || e.ElementID);
          if (eEl && eEl === el) {
            if (ctx.gravidade && eEl === 'ground' && origemId === 'levitate') continue;
            immuneRet = { dano: 0, absorbed: false, immune: true, msg: `${nome(defensor)} e imune (${label(origemId)})!` };
            return;
          }
          continue;
        }
        if (e.t === 'AbsorbElementEvent') {
          const eEl = tipoCanon(e.AbsorbElement || e.Element || e.ElementID);
          if (eEl && eEl === el) {
            if (!precheck) {
              if (Array.isArray(e.BaseEvents) && e.BaseEvents.length > 0) executarEfeitosAbsorcao(defensor, e.BaseEvents);
              else heal(defensor, Math.max(1, Math.floor(hpMax(defensor) / 4)));
            }
            immuneRet = { dano: 0, absorbed: true, immune: true, msg: `${nome(defensor)} absorveu o golpe com ${label(origemId)}!` };
            return;
          }
          continue;
        }
        if (e.t === 'EvadeMoveStateEvent') {
          const states = Array.isArray(e.States) ? e.States : [];
          if (states.some(st => skillHasState(dadosGolpe, st))) {
            immuneRet = { dano: 0, absorbed: false, immune: true, msg: `${nome(defensor)} bloqueou o golpe com ${label(origemId)}!` };
            return;
          }
          continue;
        }
        if (e.t === 'DistantGuardEvent') {
          const dist = distChebyshev(atacante, defensor);
          if (atacante && Number.isFinite(dist) && dist >= Number(e.Distance || 3)) {
            immuneRet = { dano: 0, absorbed: false, immune: true, msg: `${nome(defensor)} bloqueou o ataque a distancia com ${label(origemId)}!` };
            return;
          }
          continue;
        }
        if (e.t === 'WonderGuardEvent') {
          if (!precheck && cat !== 3 && Number(dadosGolpe?.idGolpe) !== 0 && el && el !== 'none') {
            if (Number.isFinite(ef) && ef <= 1) {
              immuneRet = { dano: 0, absorbed: false, immune: true, msg: `${nome(defensor)}: Wonder Guard bloqueou o golpe!` };
              return;
            }
          }
          continue;
        }
        if (precheck) continue;
        if (e.t === 'MultiplyElementEvent') {
          const eEl = tipoCanon(e.MultElement || e.Element);
          if (eEl && eEl === el) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyCategoryEvent') {
          const ec = Number(e.Category || 0);
          if (ec === 0 || ec === cat) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyCategoryInMajorStatusEvent') {
          const ec = Number(e.Category || 0);
          if ((ec === 0 || ec === cat) && defensor.statusAtual) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyCategoryInWeatherEvent') {
          const ec = Number(e.Category || 0);
          if ((ec === 0 || ec === cat) && isWeather(e.WeatherID)) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyEffectiveEvent') {
          if (Number.isFinite(ef)) {
            const bate = e.Reverse ? (ef > 0 && ef < 1) : (ef > 1);
            if (bate) {
              const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
              if (d) mult *= n / d;
            }
          }
        } else if (e.t === 'MultiScaleEvent') {
          if (hpAtual(defensor) >= hpMax(defensor)) mult *= 0.5;
        } else if (e.t === 'MultiplyDamageEvent') {
          const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
          if (d) mult *= n / d;
        }
      }
    };

    if (id && !ignoraPropria) {
      const ownTarget = hookEvents(defensor, 'TargetElementEffects');
      const ownBefore = hookEvents(defensor, 'BeforeBeingHits');
      if (ownTarget.length > 0 || ownBefore.length > 0) {
        processarDefesa(ownTarget, id, true);
        if (!immuneRet) processarDefesa(ownBefore, id, true);
      } else {
        // Fallbacks para testes sem catalogo + Unreleased
        if (id === 'levitate' && el === 'ground' && !ctx.gravidade) immuneRet = { dano: 0, absorbed: false, immune: true, msg: `${nome(defensor)} levita!` };
        else if (id === 'flash_fire' && el === 'fire') { if (!precheck) defensor.boostTipoFire = true; immuneRet = { dano: 0, absorbed: true, immune: true, msg: `${nome(defensor)} absorveu o fogo!` }; }
        else if ((id === 'water_absorb' || id === 'dry_skin') && el === 'water') { if (!precheck) heal(defensor, Math.max(1, Math.floor(hpMax(defensor) / 4))); immuneRet = { dano: 0, absorbed: true, immune: true, msg: `${nome(defensor)} absorveu a agua!` }; }
        else if (id === 'volt_absorb' && el === 'electric') { if (!precheck) heal(defensor, Math.max(1, Math.floor(hpMax(defensor) / 4))); immuneRet = { dano: 0, absorbed: true, immune: true, msg: `${nome(defensor)} absorveu eletricidade!` }; }
        else if (id === 'lightning_rod' && el === 'electric') { if (!precheck) applyStage(defensor, 'spAtk', 1, true); immuneRet = { dano: 0, absorbed: true, immune: true, msg: `${nome(defensor)} atraiu o raio!` }; }
        else if (id === 'storm_drain' && el === 'water') { if (!precheck) applyStage(defensor, 'spAtk', 1, true); immuneRet = { dano: 0, absorbed: true, immune: true, msg: `${nome(defensor)} drenou a agua!` }; }
        else if (id === 'sap_sipper' && el === 'grass') { if (!precheck) applyStage(defensor, 'atk', 1, true); immuneRet = { dano: 0, absorbed: true, immune: true, msg: `${nome(defensor)} absorveu o golpe de planta!` }; }
        else if (id === 'motor_drive' && el === 'electric') { if (!precheck) applyStage(defensor, 'spd', 1, true); immuneRet = { dano: 0, absorbed: true, immune: true, msg: `${nome(defensor)} acelerou!` }; }
        else if (id === 'earth_eater' && el === 'ground') { if (!precheck) heal(defensor, Math.max(1, Math.floor(hpMax(defensor) / 4))); immuneRet = { dano: 0, absorbed: true, immune: true, msg: `${nome(defensor)} absorveu o golpe de terra!` }; }
        else if (id === 'well_baked_body' && el === 'fire') { if (!precheck) applyStage(defensor, 'def', 2, true); immuneRet = { dano: 0, absorbed: true, immune: true, msg: `${nome(defensor)} fortaleceu a defesa com o fogo!` }; }
        else if (id === 'good_as_gold' && cat === 3) immuneRet = { dano: 0, absorbed: false, immune: true, msg: `${nome(defensor)} bloqueou o golpe de status!` };
        else if (id === 'soundproof' && skillHasState(dadosGolpe, 'SoundState')) immuneRet = { dano: 0, absorbed: false, immune: true, msg: `${nome(defensor)} bloqueou o som!` };
        else if (id === 'wonder_guard' && !precheck && cat !== 3 && Number(dadosGolpe?.idGolpe) !== 0 && Number.isFinite(ef) && ef <= 1) immuneRet = { dano: 0, absorbed: false, immune: true, msg: `${nome(defensor)}: Wonder Guard bloqueou o golpe!` };

        if (!precheck && !immuneRet) {
          if (id === 'dry_skin' && el === 'fire') mult *= 1.5;
          if (id === 'thick_fat' && (el === 'fire' || el === 'ice')) mult *= 0.5;
          if (id === 'heatproof' && el === 'fire') mult *= 0.25;
          if ((id === 'filter' || id === 'solid_rock' || id === 'prism_armor') && ef > 1) mult *= 2 / 3;
          if ((id === 'multiscale' || id === 'shadow_shield') && hpAtual(defensor) >= hpMax(defensor)) mult *= 0.5;
          if (id === 'fur_coat' && cat === 1) mult *= 0.5;
          if (id === 'ice_scales' && cat === 2) mult *= 0.5;
          if (id === 'marvel_scale' && cat === 1 && defensor.statusAtual) mult *= 2 / 3;
          if (id === 'purifying_salt' && el === 'ghost') mult *= 0.5;
          if (id === 'water_bubble' && el === 'fire') mult *= 0.5;
          if (id === 'punk_rock' && skillHasState(dadosGolpe, 'SoundState')) mult *= 0.5;
          if (id === 'fluffy') {
            if (isContact(dadosGolpe, ctx, atacante)) mult *= 0.5;
            if (el === 'fire') mult *= 2;
          }
        }
      }
      if (immuneRet) return immuneRet;
    }

    if (precheck) return { dano, absorbed: false, immune: false, msg: null };

    // Auras defensivas de proximidade (friend_guard, sword_of_ruin, beads_of_ruin, flower_gift)
    for (const p of proximityEventsFor(defensor, 'BeforeBeingHits', ctx.actors)) {
      if (p.source !== defensor && defensorIgnoravelPorMoldBreaker(p.source, atacante)) continue;
      processarDefesa(p.events, p.sourceId, false);
      if (immuneRet) return immuneRet;
    }

    if (danoFixo !== null) return { dano: danoFixo, absorbed: false, immune: false, msg: null };
    if (dano <= 0) return { dano, absorbed: false, immune: false, msg: null };

    if (mult !== 1) {
      const ehBasico = Number(dadosGolpe && dadosGolpe.idGolpe) === 0;
      dano = ehBasico ? Math.floor(dano * mult) : Math.max(1, Math.floor(dano * mult));
    }
    return { dano, absorbed: false, immune: false, msg: null };
  }

  // ========== Dano causado (OnActions / BeforeHittings + auras ProximityEvent) ==========
  function modifyDamageDealt(atacante, defensor, dadosGolpe, tipoAtaquePt, dano, ctx = {}) {
    if (!atacante || dano <= 0) return { dano };
    const id = intrinsicOf(atacante);
    const el = moveElementCanon(dadosGolpe, tipoAtaquePt);
    const cat = moveCategory(dadosGolpe);
    const ef = Number(ctx.efetividade);
    let mult = 1;

    const processarAtaque = (list, origemId) => {
      if (!Array.isArray(list)) return;
      for (const e of list) {
        if (!e || !e.t) continue;
        if (e.t === 'WeatherNeededEvent') {
          if (isWeather(e.WeatherID)) processarAtaque(e.BaseEvents, origemId);
        } else if (e.t === 'PinchNeededEvent') {
          const den = Math.max(1, Number(e.Denominator || 2));
          const alvoCheck = e.AffectTarget ? defensor : atacante;
          if (alvoCheck && hpFrac(alvoCheck) <= (1 / den)) processarAtaque(e.BaseEvents, origemId);
        } else if (e.t === 'MoveStateNeededEvent') {
          const states = Array.isArray(e.States) ? e.States : [];
          if (states.some(st => skillHasState(dadosGolpe, st))) processarAtaque(e.BaseEvents, origemId);
        } else if (e.t === 'PinchEvent') {
          const eEl = tipoCanon(e.PinchElement || e.Element);
          if (eEl && eEl === el && hpFrac(atacante) <= (1 / 3)) mult *= 2;
        } else if (e.t === 'MultiplyCategoryEvent') {
          if (origemId === 'hustle' && ctx.hustleAplicado) continue;
          const ec = Number(e.Category || 0);
          if (ec === 0 || ec === cat) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyCategoryInMajorStatusEvent') {
          const ec = Number(e.Category || 0);
          const alvoCheck = e.AffectTarget ? defensor : atacante;
          if ((ec === 0 || ec === cat) && alvoCheck && alvoCheck.statusAtual) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyCategoryInStatusEvent') {
          const ec = Number(e.Category || 0);
          const alvoCheck = e.AffectTarget ? defensor : atacante;
          if ((ec === 0 || ec === cat) && hasStatus(alvoCheck, e.StatusID)) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyCategoryWithoutStatusEvent') {
          const ec = Number(e.Category || 0);
          const alvoCheck = e.AffectTarget ? defensor : atacante;
          if ((ec === 0 || ec === cat) && alvoCheck && !hasStatus(alvoCheck, e.StatusID) && !alvoCheck._agiuNesteAndar) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyCategoryInWeatherEvent') {
          const ec = Number(e.Category || 0);
          if ((ec === 0 || ec === cat) && isWeather(e.WeatherID)) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyElementEvent') {
          const eEl = tipoCanon(e.MultElement || e.Element);
          if (eEl && eEl === el) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyMoveStateEvent') {
          const states = Array.isArray(e.States) ? e.States : [];
          if (states.some(st => skillHasState(dadosGolpe, st))) {
            const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'MultiplyRecklessEvent') {
          if (ctx.recoil || skillHasState(dadosGolpe, 'RecoilState')) {
            const n = Number(e.Numerator || 5), d = Number(e.Denominator || 4);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'TechnicianEvent') {
          const bp = Number(dadosGolpe?.basePower ?? dadosGolpe?.poder ?? 0);
          if (cat !== 3 && bp > 0 && bp <= 60) mult *= 1.5;
        } else if (e.t === 'AdaptabilityEvent') {
          if (Number(ctx.stab) > 1) mult *= 5 / 4;
        } else if (e.t === 'SheerForceEvent') {
          if (skillHasState(dadosGolpe, 'AdditionalEffectState')) mult *= 4 / 3;
        } else if (e.t === 'MultiplyEffectiveEvent') {
          if (Number.isFinite(ef)) {
            const bate = e.Reverse ? (ef > 0 && ef < 1) : (ef > 1);
            if (bate) {
              const n = Number(e.Numerator || 1), d = Number(e.Denominator || 1);
              if (d) mult *= n / d;
            }
          }
        } else if (e.t === 'RevengeEvent') {
          if (defensor && atacante._ultimoAtacante === defensor) {
            const n = Number(e.Numerator || 5), d = Number(e.Denominator || 4);
            if (d) mult *= n / d;
          }
        } else if (e.t === 'SupportAbilityEvent') {
          const req = String(e.AbilityID || '').toLowerCase();
          if (cat === 2 && (intrinsicOf(atacante) === req || intrinsicOf(atacante) === 'plus' || intrinsicOf(atacante) === 'minus')) {
            mult *= 3 / 2;
          }
        } else if (e.t === 'MultiplyFromFallenEvent') {
          const caidos = Number(atacante._aliadosCaidosNoAndar || 0);
          if (caidos > 0) mult *= (1 + 0.1 * Math.min(5, caidos));
        }
      }
    };

    if (id) {
      const ownOn = hookEvents(atacante, 'OnActions');
      const ownBefore = hookEvents(atacante, 'BeforeHittings');
      if (ownOn.length > 0 || ownBefore.length > 0) {
        processarAtaque(ownOn, id);
        processarAtaque(ownBefore, id);
      } else {
        // Fallbacks para testes unitarios sem catalogo + Unreleased
        if ((id === 'huge_power' || id === 'pure_power') && cat === 1) mult *= 1.5;
        if (id === 'guts' && cat === 1 && atacante.statusAtual) mult *= 1.5;
        if (id === 'hustle' && cat === 1 && !ctx.hustleAplicado) mult *= 4 / 3;
        if (id === 'technician' && cat !== 3 && (Number(dadosGolpe?.basePower) || 0) <= 60) mult *= 1.5;
        if (id === 'tinted_lens' && ef > 0 && ef < 1) mult *= 1.5;
        if (id === 'neuroforce' && ef > 1) mult *= 5 / 4;
        if (id === 'reckless' && (ctx.recoil || skillHasState(dadosGolpe, 'RecoilState'))) mult *= 5 / 4;
        if (id === 'iron_fist' && skillHasState(dadosGolpe, 'FistState')) mult *= 5 / 4;
        if (id === 'tough_claws' && skillHasState(dadosGolpe, 'ContactState')) mult *= 5 / 4;
        if (id === 'strong_jaw' && skillHasState(dadosGolpe, 'JawState')) mult *= 5 / 4;
        if (id === 'mega_launcher' && skillHasState(dadosGolpe, 'PulseState')) mult *= 5 / 4;
        if (id === 'sharpness' && skillHasState(dadosGolpe, 'BladeState')) mult *= 5 / 4;
        if (id === 'sheer_force' && skillHasState(dadosGolpe, 'AdditionalEffectState')) mult *= 4 / 3;
        if (id === 'adaptability' && Number(ctx.stab) > 1) mult *= 5 / 4;
        if (id === 'water_bubble' && el === 'water') mult *= 2;
        if (id === 'punk_rock' && skillHasState(dadosGolpe, 'SoundState')) mult *= 1.3;
        if (id === 'rocky_payload' && el === 'rock') mult *= 1.5;
        if (id === 'steelworker' && el === 'steel') mult *= 4 / 3;
        if (id === 'transistor' && el === 'electric') mult *= 6 / 5;
        if (id === 'dragons_maw' && el === 'dragon') mult *= 6 / 5;
      }
    }

    if (atacante.boostTipoFire && el === 'fire') mult *= 1.5;

    // Auras ofensivas de proximidade (intimidate, battery, dark_aura, fairy_aura, tablets_of_ruin, vessel_of_ruin, flower_gift, plus/minus)
    for (const p of proximityEventsFor(atacante, 'OnActions', ctx.actors)) {
      processarAtaque(p.events, p.sourceId);
    }

    if (mult !== 1) {
      const ehBasico = Number(dadosGolpe && dadosGolpe.idGolpe) === 0;
      dano = ehBasico ? Math.floor(dano * mult) : Math.max(1, Math.floor(dano * mult));
    }
    return { dano };
  }

  // ========== Precisao / evasao ==========
  function modifyAccuracy(atacante, alvo, dadosGolpe, acc) {
    let a = Number(acc);
    if (!Number.isFinite(a)) a = 100;
    if (has(atacante, 'no_guard') || has(alvo, 'no_guard')) return 100;
    if (has(atacante, 'compound_eyes')) a = Math.floor(a * 1.3);
    if (!defensorIgnoravelPorMoldBreaker(alvo, atacante)) {
      if (has(alvo, 'sand_veil') && isWeather('sandstorm')) a = Math.floor(a * 0.8);
      if (has(alvo, 'snow_cloak') && (isWeather('hail') || isWeather('snow'))) a = Math.floor(a * 0.8);
      if (has(alvo, 'tangled_feet') && hasStatus(alvo, 'confuse')) a = Math.floor(a * 0.5);
    }
    return Math.max(1, a);
  }

  function canHit(atacante, alvo, dadosGolpe, tipoAtaquePt, ctx = {}) {
    if (!alvo) return { ok: true };
    const defId = intrinsicOf(alvo);
    const el = moveElementCanon(dadosGolpe, tipoAtaquePt);
    const cat = moveCategory(dadosGolpe);
    const ignoraDef = defensorIgnoravelPorMoldBreaker(alvo, atacante);

    if (!ignoraDef) {
      if (defId === 'soundproof' && skillHasState(dadosGolpe, 'SoundState')) {
        return { ok: false, msg: `${nome(alvo)} bloqueou o som!` };
      }
      if (defId === 'good_as_gold' && cat === 3) {
        return { ok: false, msg: `${nome(alvo)} bloqueou o golpe de status!` };
      }
      if (defId === 'leaf_guard' && cat === 3 && isWeather('sunny')) {
        return { ok: false, msg: `${nome(alvo)} evitou com Leaf Guard!` };
      }
      if (defId === 'wonder_skin' && cat === 3 && (Number(dadosGolpe?.hitRate) || 100) < 100) {
        if (Math.random() < 0.5) return { ok: false, msg: `${nome(alvo)} evitou com Wonder Skin!` };
      }
      for (const e of eventsOf(alvo, 'TargetElementEffects', 'TypeImmuneEvent')) {
        const eEl = tipoCanon(e.Element || e.ElementID);
        if (eEl && eEl === el && !(ctx.gravidade && eEl === 'ground' && defId === 'levitate')) {
          return { ok: false, msg: `${nome(alvo)} e imune!` };
        }
      }
    }
    return { ok: true };
  }

  // ========== Reacao ao receber golpe (AfterBeingHits) ==========
  function aplicarMapaStatusDeAbility(statusId, counter) {
    const sid = String(statusId || '').toLowerCase();
    if (!sid) return false;
    try {
      if (window.mapStatus && typeof window.mapStatus.definir === 'function') {
        window.mapStatus.definir(sid, Number(counter) > 0 ? Number(counter) : 10);
        return true;
      }
      if (window.climaEngine && typeof window.climaEngine.definir === 'function') {
        window.climaEngine.definir(sid, Number(counter) > 0 ? Number(counter) : 10);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function drenarPPGolpe(atacante, dadosGolpe, amount) {
    if (!atacante) return false;
    const qtd = Math.max(1, Number(amount || 1));
    const gid = skillIdOf(dadosGolpe);
    const lista = Array.isArray(atacante.golpes) ? atacante.golpes : (Array.isArray(atacante.skills) ? atacante.skills : null);
    if (lista && gid !== null) {
      const slot = lista.find(g => g && Number(g.id ?? g.skillId) === gid);
      if (slot && typeof slot.pp === 'number') {
        slot.pp = Math.max(0, slot.pp - qtd);
        return true;
      }
    }
    if (dadosGolpe && typeof dadosGolpe.pp === 'number') {
      dadosGolpe.pp = Math.max(0, dadosGolpe.pp - qtd);
      return true;
    }
    return false;
  }

  function afterBeingHit(alvo, atacante, opcoes = {}) {
    if (!alvo || !atacante || opcoes.intrinsicDamage) return;
    const id = intrinsicOf(alvo);
    if (!id || id === 'none') return;
    const dados = opcoes.dadosGolpe || {};
    const contact = isContact(dados, opcoes, atacante);
    const dano = Number(opcoes.dano ?? 1);
    const sobreviveu = !alvo.estaMorrendo && hpAtual(alvo) > 0;
    const el = moveElementCanon(dados, opcoes.tipoAtaquePt);
    const cat = moveCategory(dados);
    const critico = !!opcoes.critico;
    const maskAtk = alignmentMask(alvo, atacante);

    const executarLista = (list) => {
      if (!Array.isArray(list)) return;
      for (const e of list) {
        if (!e || !e.t) continue;
        if (e.t === 'OnMoveUseEvent') {
          executarLista(e.BaseEvents);
        } else if (e.t === 'HitCounterEvent') {
          if (e.RequireContact && !contact) continue;
          if (e.RequireDamage && !(dano > 0)) continue;
          if (e.RequireSurvive && !sobreviveu) continue;
          if (e.Targets && (Number(e.Targets) & maskAtk) === 0) continue;
          if (e.Chance != null && !randChance(e.Chance)) continue;
          // Effect Spore tem 3 StatusBattleEvent na mesma lista: escolhe 1 deles (30% total)
          if (id === 'effect_spore' && Array.isArray(e.BaseEvents) && e.BaseEvents.length > 1) {
            if (randChance(30)) {
              const pick = e.BaseEvents[Math.floor(Math.random() * e.BaseEvents.length)];
              executarLista([pick]);
            }
            continue;
          }
          executarLista(e.BaseEvents);
        } else if (e.t === 'CritNeededEvent') {
          if (critico) executarLista(e.BaseEvents);
        } else if (e.t === 'ElementNeededEvent') {
          const ne = tipoCanon(e.NeededElement);
          if (ne && ne === el) executarLista(e.BaseEvents);
        } else if (e.t === 'CategoryNeededEvent') {
          if (Number(e.NeededCategory) === cat) executarLista(e.BaseEvents);
        } else if (e.t === 'CheckImmunityBattleEvent') {
          // Arena Trap: nao prende voadores ou levitate
          const tiposAtk = Array.isArray(atacante.tiposElementais) ? atacante.tiposElementais.map(tipoCanon) : [];
          if (tipoCanon(e.Element) === 'ground' && (tiposAtk.includes('flying') || has(atacante, 'levitate'))) continue;
          executarLista(e.BaseEvents);
        } else if (e.t === 'StatusBattleEvent') {
          const dest = e.AffectTarget ? alvo : atacante;
          applyStatus(dest, String(e.StatusID || '').toLowerCase(), { atacante: alvo, silencioso: false });
        } else if (e.t === 'StatusStackBattleEvent') {
          const dest = e.AffectTarget ? alvo : atacante;
          const statKey = MOD_TO_STAT[String(e.StatusID || '').toLowerCase()];
          if (statKey) applyStage(dest, statKey, Number(e.Stack || 1), !!e.SilentCheck, { atacante: alvo });
        } else if (e.t === 'RaiseOneLowerOneEvent') {
          // Weak Armor: -1 Def, +2 Spd
          applyStage(alvo, 'def', -1, true);
          applyStage(alvo, 'spd', 2, true);
        } else if (e.t === 'ChipDamageEvent') {
          const frac = Math.max(1, Number(e.HPFraction || 8));
          damage(atacante, Math.max(1, Math.floor(hpMax(atacante) / frac)), alvo);
        } else if (e.t === 'PressureEvent') {
          if (drenarPPGolpe(atacante, dados, e.Amount || 1)) {
            log(`<b>${nome(alvo)}</b>: Pressure drenou PP extra de <b>${nome(atacante)}</b>!`);
          }
        } else if (e.t === 'CounterDisableBattleEvent') {
          const gid = skillIdOf(dados);
          if (gid != null) {
            atacante.disabledSkillId = gid;
            atacante.disabledSkillTurns = 4;
            log(`<b>${nome(alvo)}</b>: ${label(id)} desabilitou um golpe!`);
          }
        } else if (e.t === 'ConversionEvent') {
          if (el) alvo.tiposElementais = [tipoPt(el)];
        } else if (e.t === 'DownloadEvent') {
          const defF = Number(atacante.defesaFisica ?? atacante.def ?? 10);
          const defM = Number(atacante.defesaMagica ?? atacante.spDef ?? 10);
          applyStage(alvo, defF <= defM ? 'atk' : 'spAtk', 1, false);
        } else if (e.t === 'StealItemEvent') {
          if (!alvo.equipadoItem && atacante.equipadoItem && !atacante.itemSticky && !hasCharState(atacante, 'StickyHoldState')) {
            const item = atacante.equipadoItem;
            atacante.equipadoItem = null;
            alvo.equipadoItem = item;
            log(`<b>${nome(alvo)}</b> roubou ${item} de <b>${nome(atacante)}</b>!`);
          }
        } else if (e.t === 'ReflectAbilityEvent') {
          if (id === 'mummy' || id === 'lingering_aroma') {
            atacante.intrinsic = id;
            log(`<b>${nome(atacante)}</b> adquiriu ${label(id)}!`);
          } else if (id === 'trace' && intrinsicOf(atacante)) {
            alvo.intrinsic = intrinsicOf(atacante);
            log(`<b>${nome(alvo)}</b> copiou ${label(alvo.intrinsic)}!`);
          }
        } else if (e.t === 'GiveMapStatusEvent') {
          aplicarMapaStatusDeAbility(e.StatusID, e.Counter);
        }
      }
    };

    const evs = hookEvents(alvo, 'AfterBeingHits');
    if (evs.length > 0) {
      executarLista(evs);
      return;
    }

    // Fallbacks para testes sem catalogo + Unreleased
    if (id === 'stamina' && dano > 0 && sobreviveu) { applyStage(alvo, 'def', 1, false); return; }
    if (id === 'water_compaction' && el === 'water' && sobreviveu) { applyStage(alvo, 'def', 2, false); return; }
    if (id === 'thermal_exchange' && el === 'fire' && sobreviveu) { applyStage(alvo, 'atk', 1, false); return; }
    if (id === 'sand_spit' && dano > 0) { aplicarMapaStatusDeAbility('sandstorm', 10); return; }
    if (id === 'seed_sower' && dano > 0) { aplicarMapaStatusDeAbility('grassy_terrain', 10); return; }
    if (id === 'cotton_down' && dano > 0) {
      for (const f of foesOf(alvo, opcoes.actors)) {
        if (distChebyshev(alvo, f) <= 3) applyStage(f, 'spd', -1, false, { atacante: alvo });
      }
      return;
    }
    if (id === 'pressure') { drenarPPGolpe(atacante, dados, 1); return; }
    if (id === 'anger_point' && critico && sobreviveu) { applyStage(alvo, 'atk', 6, false); return; }
    if (id === 'justified' && el === 'dark' && sobreviveu) { applyStage(alvo, 'atk', 1, false); return; }
    if (id === 'rattled' && ['dark', 'ghost', 'bug'].includes(el) && sobreviveu) { applyStage(alvo, 'spd', 1, true); return; }
    if (id === 'color_change' && el && sobreviveu) { alvo.tiposElementais = [tipoPt(el)]; return; }

    if (!contact) return;
    if (id === 'static' && randChance(30)) { applyStatus(atacante, 'paralyze', { silencioso: false }); return; }
    if (id === 'poison_point' && randChance(30)) { applyStatus(atacante, 'poison', { silencioso: false }); return; }
    if (id === 'flame_body' && randChance(30)) { applyStatus(atacante, 'burn', { silencioso: false }); return; }
    if (id === 'effect_spore' && randChance(30)) {
      const r = Math.random();
      applyStatus(atacante, r < 1 / 3 ? 'poison' : (r < 2 / 3 ? 'sleep' : 'paralyze'), { silencioso: false });
      return;
    }
    if (id === 'cute_charm' && randChance(30)) { applyStatus(atacante, 'in_love', { silencioso: false }); return; }
    if (id === 'rough_skin' || id === 'iron_barbs') { damage(atacante, Math.max(1, Math.floor(hpMax(atacante) / 8)), alvo); return; }
    if (id === 'cursed_body' && randChance(30) && skillIdOf(dados) != null) {
      atacante.disabledSkillId = skillIdOf(dados);
      atacante.disabledSkillTurns = 4;
      log(`<b>${nome(alvo)}</b>: Cursed Body desabilitou um golpe!`);
      return;
    }
    if ((id === 'tangling_hair' || id === 'gooey') && randChance(30)) { applyStage(atacante, 'spd', -1, false); return; }
    if (id === 'weak_armor' && cat === 1) { applyStage(alvo, 'def', -1, true); applyStage(alvo, 'spd', 2, true); return; }
    if (id === 'pickpocket' && !alvo.equipadoItem && atacante.equipadoItem && !atacante.itemSticky) {
      const item = atacante.equipadoItem;
      atacante.equipadoItem = null;
      alvo.equipadoItem = item;
      log(`<b>${nome(alvo)}</b> roubou ${item} de <b>${nome(atacante)}</b>!`);
    }
  }

  // ========== AfterActions (Clima/Terreno por golpe, Healer, Solar Power, etc.) ==========
  function afterAction(atacante, dadosGolpe, ctx = {}) {
    if (!atacante || atacante.estaMorrendo) return;
    const id = intrinsicOf(atacante);
    if (!id) return;
    const cat = moveCategory(dadosGolpe);
    const evs = hookEvents(atacante, 'AfterActions');

    const walk = (list) => {
      if (!Array.isArray(list)) return;
      for (const e of list) {
        if (!e || !e.t) continue;
        if (e.t === 'OnMoveUseEvent') {
          walk(e.BaseEvents);
        } else if (e.t === 'WeatherNeededEvent') {
          if (isWeather(e.WeatherID)) walk(e.BaseEvents);
        } else if (e.t === 'OnAggressionEvent') {
          if (cat === 1 || cat === 2) walk(e.BaseEvents);
        } else if (e.t === 'GiveMapStatusEvent') {
          if (aplicarMapaStatusDeAbility(e.StatusID, e.Counter)) {
            log(`<b>${nome(atacante)}</b> ativou ${label(id)} (${e.StatusID})!`);
          }
        } else if (e.t === 'HealSurroundingsEvent') {
          for (const ally of alliesOf(atacante, ctx.actors)) {
            if (distChebyshev(atacante, ally) <= 1 && ally.statusAtual) {
              try { window.statusEngine?.removerStatus?.(ally, ally.statusAtual, { silencioso: false }); } catch (_) {}
            }
          }
        } else if (e.t === 'RestoreHPEvent') {
          const n = Number(e.Numerator || 1), d = Number(e.Denominator || 8);
          heal(atacante, Math.max(1, Math.floor(hpMax(atacante) * n / Math.max(1, d))), true);
        } else if (e.t === 'ChipDamageEvent') {
          const frac = Math.max(1, Number(e.HPFraction || 12));
          damage(atacante, Math.max(1, Math.floor(hpMax(atacante) / frac)), null);
        }
      }
    };

    if (evs.length > 0) {
      walk(evs);
      return;
    }

    // Fallbacks sem catalogo
    const climaMap = {
      drought: 'sunny', drizzle: 'rain', sand_stream: 'sandstorm', snow_warning: 'hail',
      electric_surge: 'electric_terrain', grassy_surge: 'grassy_terrain',
      misty_surge: 'misty_terrain', psychic_surge: 'psychic_terrain',
      cloud_nine: 'clear', air_lock: 'clear'
    };
    if (climaMap[id]) {
      aplicarMapaStatusDeAbility(climaMap[id], 10);
    } else if (id === 'healer') {
      for (const ally of alliesOf(atacante, ctx.actors)) {
        if (distChebyshev(atacante, ally) <= 1 && ally.statusAtual) {
          try { window.statusEngine?.removerStatus?.(ally, ally.statusAtual, { silencioso: false }); } catch (_) {}
        }
      }
    }
  }

  // ========== Turnos (OnTurnEnds / OnTurnStarts + auras ProximityEvent) ==========
  function tickEndTurn(actor) {
    const id = intrinsicOf(actor);
    if (!id || !actor || actor.estaMorrendo) return;
    if (id === 'speed_boost') applyStage(actor, 'spd', 1, true);
    if (id === 'shed_skin' && actor.statusAtual && randChance(33)) {
      try { window.statusEngine?.removerStatus?.(actor, actor.statusAtual, { silencioso: false }); } catch (_) {}
    }
    if (id === 'hydration' && isWeather('rain') && actor.statusAtual) {
      try { window.statusEngine?.removerStatus?.(actor, actor.statusAtual, { silencioso: false }); } catch (_) {}
    }
    if (id === 'rain_dish' && isWeather('rain')) heal(actor, Math.max(1, Math.floor(hpMax(actor) / 16)), true);
    if (id === 'ice_body' && (isWeather('hail') || isWeather('snow'))) heal(actor, Math.max(1, Math.floor(hpMax(actor) / 16)), true);
    if (id === 'dry_skin' && isWeather('rain')) heal(actor, Math.max(1, Math.floor(hpMax(actor) / 8)), true);
    if (id === 'dry_skin' && isWeather('sunny')) damage(actor, Math.max(1, Math.floor(hpMax(actor) / 8)), null);
    if (id === 'solar_power' && isWeather('sunny')) damage(actor, Math.max(1, Math.floor(hpMax(actor) / 8)), null);
    if (id === 'slush_rush' && (isWeather('hail') || isWeather('snow'))) applyStage(actor, 'spd', 1, true);
    if (id === 'early_bird' && actor.statusAtual === 'sleep' && typeof actor.statusTurnos === 'number' && actor.statusTurnos > 0) {
      actor.statusTurnos = Math.max(0, actor.statusTurnos - 1);
      if (actor.statusTurnos <= 0) {
        try { window.statusEngine?.removerStatus?.(actor, 'sleep', { silencioso: false }); } catch (_) {}
      }
    }
    if (id === 'moody' && window.statStageEngine && typeof window.statStageEngine.aplicarEstagio === 'function') {
      const stats = ['atk', 'def', 'spAtk', 'spDef'];
      const up = stats[Math.floor(Math.random() * stats.length)];
      const outras = stats.filter(s => s !== up);
      const down = outras[Math.floor(Math.random() * outras.length)];
      window.statStageEngine.aplicarEstagio(actor, up, 2, {});
      window.statStageEngine.aplicarEstagio(actor, down, -1, {});
    }
  }

  function tickRegenerator(alvo) {
    if (!alvo || alvo.estaMorrendo) return;
    if (!has(alvo, 'regenerator')) return;
    const max = hpMax(alvo), hp = hpAtual(alvo);
    if (hp <= 0 || hp >= max) return;
    if (hasFoeInRange(alvo, 5)) return;
    heal(alvo, Math.max(1, Math.floor(max / 16)), false);
  }

  function tickNaturalCure(alvo) {
    if (!alvo || alvo.estaMorrendo) return;
    if (!has(alvo, 'natural_cure')) return;
    const max = hpMax(alvo), hp = hpAtual(alvo);
    if (hp < max) return;
    if (alvo.statusAtual && window.statusEngine?.removerStatus) {
      window.statusEngine.removerStatus(alvo, alvo.statusAtual, { silencioso: false });
    }
  }

  function onTurnEnds(actor, ctx = {}) {
    if (!actor || actor.estaMorrendo) return;
    tickEndTurn(actor);
    tickRegenerator(actor);
    // Auras de fim de turno (ex.: bad_dreams -> NightmareEvent 1/8 MaxHP se dormindo)
    for (const p of proximityEventsFor(actor, 'OnTurnEnds', ctx.actors)) {
      for (const e of p.events) {
        if (e && e.t === 'NightmareEvent') {
          const sleepId = String(e.SleepID || 'sleep').toLowerCase();
          if (hasStatus(actor, sleepId)) {
            const den = Math.max(1, Number(e.Denominator || 8));
            const dmg = Math.max(1, Math.floor(hpMax(actor) / den));
            damage(actor, dmg, p.source);
            log(`<b>${nome(actor)}</b> sofreu com ${label(p.sourceId)}!`);
          }
        }
      }
    }
  }

  function onTurnStarts(actor, ctx = {}) {
    if (!actor || actor.estaMorrendo) return;
    tickNaturalCure(actor);
  }

  // ========== Pos-hit do atacante (AfterHittings / onMoveUsed) ==========
  function onMoveUsed(atacante, dadosGolpe, alvo, opcoes = {}) {
    const id = intrinsicOf(atacante);
    if (!id) return;
    if (alvo && !alvo.estaMorrendo) {
      if (id === 'poison_touch' && randChance(30) && isContact(dadosGolpe, opcoes, atacante)) {
        applyStatus(alvo, 'poison', { atacante, silencioso: false });
      }
      if (id === 'stench' && randChance(10) && moveCategory(dadosGolpe) !== 3) {
        applyStatus(alvo, 'flinch', { atacante, silencioso: false });
      }
      if (id === 'frisk' && alvo.equipadoItem && !alvo.itemSticky && !hasCharState(alvo, 'StickyHoldState') && moveCategory(dadosGolpe) !== 3) {
        const drop = alvo.equipadoItem;
        alvo.equipadoItem = null;
        log(`<b>${nome(atacante)}</b> derrubou ${drop} de <b>${nome(alvo)}</b> com Frisk!`);
      }
      if (id === 'magician' && !atacante.equipadoItem && alvo.equipadoItem && !alvo.itemSticky && !hasCharState(alvo, 'StickyHoldState') && moveCategory(dadosGolpe) !== 3) {
        const item = alvo.equipadoItem;
        alvo.equipadoItem = null;
        atacante.equipadoItem = item;
        log(`<b>${nome(atacante)}</b> roubou ${item} de <b>${nome(alvo)}</b> com Magician!`);
      }
    }
  }

  // ========== Nocaute e Morte (onFoeFainted / onDeath) ==========
  function maiorStatDe(actor) {
    const mapa = [
      ['atk', Number(actor?.ataqueFisico ?? actor?.atk ?? 10)],
      ['def', Number(actor?.defesaFisica ?? actor?.def ?? 10)],
      ['spAtk', Number(actor?.ataqueMagico ?? actor?.spAtk ?? 10)],
      ['spDef', Number(actor?.defesaMagica ?? actor?.spDef ?? 10)]
    ];
    mapa.sort((a, b) => b[1] - a[1]);
    return mapa[0][0];
  }

  function onFoeFainted(atacante, alvo, ctx = {}) {
    if (atacante && !atacante.estaMorrendo) {
      const id = intrinsicOf(atacante);
      if (id === 'moxie' || id === 'chilling_neigh') applyStage(atacante, 'atk', 1, false);
      else if (id === 'grim_neigh') applyStage(atacante, 'spAtk', 1, false);
      else if (id === 'beast_boost') applyStage(atacante, maiorStatDe(atacante), 1, true);
    }
    // Soul-Heart: qualquer Pokemon vivo no raio 5 ganha +1 SpAtk quando alguem cai
    if (alvo) {
      for (const a of allActors(ctx.actors)) {
        if (!a || a === alvo || a.estaMorrendo || hpAtual(a) <= 0) continue;
        if (has(a, 'soul_heart') && distChebyshev(a, alvo) <= 5) {
          applyStage(a, 'spAtk', 1, false);
        }
      }
    }
  }

  function onDeath(morto, atacante, ctx = {}) {
    if (!morto) return;
    const id = intrinsicOf(morto);
    if (!id) return;
    if (id === 'aftermath') {
      if (isDampActive(morto, ctx.actors)) {
        log(`<b>${nome(morto)}</b>: Aftermath foi impedido por Damp!`);
        return;
      }
      const danoExplosao = Math.max(1, Math.floor(hpMax(morto) / 4));
      for (const foe of foesOf(morto, ctx.actors)) {
        if (distChebyshev(morto, foe) <= 2) {
          damage(foe, danoExplosao, morto);
          log(`<b>${nome(morto)}</b> explodiu com Aftermath em <b>${nome(foe)}</b>!`);
        }
      }
    } else if (id === 'innards_out') {
      const ultimo = Math.max(0, Math.floor(Number(ctx.ultimoDano ?? morto._ultimoDanoRecebido ?? 0)));
      if (ultimo > 0 && atacante && !atacante.estaMorrendo && hpAtual(atacante) > 0) {
        damage(atacante, ultimo, morto);
        log(`<b>${nome(morto)}</b> devolveu ${ultimo} de dano com Innards Out!`);
      }
    }
  }

  // ========== Inicio de Andar (OnMapStarts: Pickup, Honey Gather) ==========
  function entregarItemColetado(ator, itemId) {
    if (!ator || !itemId) return false;
    try {
      if (ator === window.player && window.itensChao && typeof window.itensChao.adicionarNaBolsa === 'function') {
        return !!window.itensChao.adicionarNaBolsa(itemId, 1);
      }
      if (ator === window.player && Array.isArray(window.bolsaItens)) {
        window.bolsaItens.push({ id: itemId, quantidade: 1 });
        return true;
      }
      if (!ator.equipadoItem) {
        ator.equipadoItem = itemId;
        return true;
      }
    } catch (_) {}
    return false;
  }

  function onMapStart(ator, ctx = {}) {
    if (!ator || ator.estaMorrendo) return null;
    const id = intrinsicOf(ator);
    if (!id) return null;
    const evs = hookEvents(ator, 'OnMapStarts');
    for (const e of evs) {
      if (!e || !e.t) continue;
      if (e.t === 'PickupEvent' && randChance(ctx.forcarChance ? 100 : (e.Chance ?? 50))) {
        const item = PICKUP_POOL[Math.floor(Math.random() * PICKUP_POOL.length)];
        if (entregarItemColetado(ator, item)) {
          log(`<b>${nome(ator)}</b> encontrou ${item} com Pickup!`);
          return item;
        }
      } else if (e.t === 'GatherEvent' && randChance(ctx.forcarChance ? 100 : (e.Chance ?? 50))) {
        const pool = Array.isArray(e.GatherItems) && e.GatherItems.length ? e.GatherItems : ['boost_nectar'];
        const item = pool[Math.floor(Math.random() * pool.length)];
        if (entregarItemColetado(ator, item)) {
          log(`<b>${nome(ator)}</b> coletou ${item} com ${label(id)}!`);
          return item;
        }
      }
    }
    if (evs.length === 0) {
      if (id === 'pickup' && randChance(ctx.forcarChance ? 100 : 50)) {
        const item = PICKUP_POOL[Math.floor(Math.random() * PICKUP_POOL.length)];
        if (entregarItemColetado(ator, item)) return item;
      } else if (id === 'honey_gather' && randChance(ctx.forcarChance ? 100 : 50)) {
        if (entregarItemColetado(ator, 'boost_nectar')) return 'boost_nectar';
      }
    }
    return null;
  }

  // ========== Estagios de Stat (Contrary, Simple, Mirror Armor, Clear Body, etc.) ==========
  function onBeforeStatStage(alvo, stat, delta, ctx = {}) {
    const id = intrinsicOf(alvo);
    if (!id) return { block: false, mult: 1 };
    const ignora = defensorIgnoravelPorMoldBreaker(alvo, ctx.atacante);
    if (ignora) return { block: false, mult: 1 };

    // Contrary (-1) e Simple (2) aplicam-se a buffs e debuffs
    let mult = 1;
    const evs = hookEvents(alvo, 'BeforeStatusAdds');
    for (const e of evs) {
      if (e && e.t === 'StatusStackMod' && Number.isFinite(Number(e.Mod))) {
        mult *= Number(e.Mod);
      }
    }
    if (evs.length === 0) {
      if (id === 'contrary') mult = -1;
      else if (id === 'simple') mult = 2;
    }

    const deltaEfetivo = Number(delta) * mult;
    if (deltaEfetivo < 0) {
      // Mirror Armor: reflete queda para o atacante
      const temReflect = evs.some(e => e && e.t === 'StatChangeReflect') || id === 'mirror_armor';
      if (temReflect && ctx.atacante && ctx.atacante !== alvo && !ctx._fromMirrorArmor) {
        applyStage(ctx.atacante, stat, deltaEfetivo, !!ctx.silencioso, { _fromMirrorArmor: true, atacante: alvo });
        return { block: true, reason: id, reflected: true };
      }
      if (id === 'keen_eye' && String(stat) === 'acc') return { block: true, reason: id };
      if (id === 'hyper_cutter' && String(stat) === 'atk') return { block: true, reason: id };
      if (id === 'big_pecks' && String(stat) === 'def') return { block: true, reason: id };
      if (id === 'clear_body' || id === 'white_smoke' || id === 'full_metal_body') return { block: true, reason: id };
      for (const e of evs) {
        if (e && e.t === 'StatChangeCheck' && e.Drop !== false && e.Boost === false) {
          if (e.IncludeSelf === false && ctx.atacante && ctx.atacante === alvo) continue;
          if (!Array.isArray(e.Stats) || e.Stats.length === 0) return { block: true, reason: id };
          const statsBloq = e.Stats.map(n => STAT_ENUM_TO_KEY[Number(n)]).filter(Boolean);
          if (statsBloq.includes(String(stat))) return { block: true, reason: id };
        }
      }
    }
    return { block: false, mult };
  }

  function onStatStageChanged(alvo, stat, delta, antes, depois, ctx = {}) {
    const id = intrinsicOf(alvo);
    if (!id) return;
    if (delta < 0 && !ctx._fromStatDropResponse) {
      if (id === 'defiant') applyStage(alvo, 'atk', 2, !!ctx.silencioso, { _fromStatDropResponse: true });
      if (id === 'competitive') applyStage(alvo, 'spAtk', 2, !!ctx.silencioso, { _fromStatDropResponse: true });
    }
  }

  // ========== Utilidades de Critico / Recuo / Clima / Velocidade ==========
  function preventsCrit(alvo) {
    const id = intrinsicOf(alvo);
    return id === 'battle_armor' || id === 'shell_armor';
  }
  function isImmuneToCrit(alvo) { return preventsCrit(alvo); }
  function blocksRecoil(atacante) {
    return hasCharState(atacante, 'NoRecoilState') || hasCharState(atacante, 'MagicGuardState');
  }
  function ignoresWeatherDamage(actor, climaId) {
    if (hasCharState(actor, 'MagicGuardState') || has(actor, 'overcoat')) return true;
    const c = String(climaId || '').toLowerCase();
    if (!c) return false;
    if (c === 'sandstorm' && hasCharState(actor, 'SandState')) return true;
    if ((c === 'hail' || c === 'snow') && hasCharState(actor, 'HailState')) return true;
    return false;
  }

  function speedMultiplier(actor) {
    const id = intrinsicOf(actor);
    let m = 1;
    if (id === 'swift_swim' && isWeather('rain')) m *= 2;
    if (id === 'chlorophyll' && isWeather('sunny')) m *= 2;
    if (id === 'sand_rush' && isWeather('sandstorm')) m *= 2;
    if (id === 'slush_rush' && (isWeather('hail') || isWeather('snow'))) m *= 2;
    if (id === 'unburden' && actor._unburdenActive) m *= 2;
    if (id === 'quick_feet' && actor.statusAtual) m *= 1.5;
    if (id === 'surge_surfer' && isWeather('electric_terrain', true)) m *= 2;
    return m;
  }

  return {
    intrinsicOf, has, dataOf, eventsOf, label, description, speciesIntrinsics,
    skillHasState, hasCharState, extraMobility,
    hasMoldBreaker, hasInfiltrator, hasCorrosion, isUnaware, weatherSuppressed, isDampActive,
    pinchGolpe, noGuard, sturdySegura,
    modifyMoveElement, modifyMatchup, critBoostBonus, modifySecondaryChance, moveRangeBonus,
    onBeforeStatusAdd, onStatusAdded,
    modifyDamageTaken, modifyDamageDealt, modifyAccuracy, canHit,
    afterBeingHit, afterAction,
    tickEndTurn, tickRegenerator, tickNaturalCure,
    onTurnEnds, onTurnStarts,
    onMoveUsed, onFoeFainted, onDeath, onMapStart,
    onBeforeStatStage, onStatStageChanged,
    preventsCrit, isImmuneToCrit, blocksRecoil, ignoresWeatherDamage, speedMultiplier,
    statusRangeBonus
  };
})();
