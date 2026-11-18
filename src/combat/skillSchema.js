// Camada de normalização de parâmetros de skills (Fase 0 - plano canônico)
// Fonte de dados atual: SkillDataBank (hardcoded), SKILLS_AUTO, SKILLS_EFFECTS, SKILLS_STATUSES,
// SKILLS_DASH, SKILLS_EMITTER_FX. Expõe um modelo interno único e compatível com o motor atual.
(function () {
  'use strict';

  const CATEGORIAS = { 0: 'None', 1: 'Physical', 2: 'Magical', 3: 'Status' };
  const CATEGORIA_POR_NOME = {
    none: 0, physical: 1, fisico: 1, físico: 1,
    magical: 2, special: 2, magico: 2, mágico: 2, especial: 2,
    status: 3
  };

  function toInt(v, def) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.trunc(n) : def;
  }

  function toCategoriaCode(v, def) {
    if (v == null || v === '') return def;
    if (typeof v === 'number' && Number.isFinite(v)) return Math.trunc(v);
    if (typeof v === 'string') {
      const s = v.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (CATEGORIA_POR_NOME.hasOwnProperty(s)) return CATEGORIA_POR_NOME[s];
      const n = Number(v);
      if (Number.isFinite(n)) return Math.trunc(n);
    }
    return def;
  }

  function toBool(v, def) {
    if (v === undefined || v === null) return def;
    if (typeof v === 'boolean') return v;
    return !!v;
  }

  function fonteAuto(id) {
    const key = String(id);
    const t = (typeof window !== 'undefined' && window.SKILLS_AUTO) ? window.SKILLS_AUTO[key] : null;
    return t && typeof t === 'object' ? t : null;
  }

  function fonteHardcoded(id) {
    const b = (typeof window !== 'undefined' && window.skillDataBank && window.skillDataBank.lista)
      ? window.skillDataBank.lista[id] : null;
    return b && typeof b === 'object' ? b : null;
  }

  function obterEfeitos(id) {
    const key = String(id);
    const fx = (typeof window !== 'undefined' && window.SKILLS_EFFECTS) ? window.SKILLS_EFFECTS[key] : null;
    return Array.isArray(fx) ? fx.slice() : [];
  }

  function obterStatusAplicado(id) {
    const key = String(id);
    const st = (typeof window !== 'undefined' && window.SKILLS_STATUSES) ? window.SKILLS_STATUSES[key] : null;
    return st && typeof st === 'object' ? { ...st } : null;
  }

  function obterDash(id) {
    const key = String(id);
    const d = (typeof window !== 'undefined' && window.SKILLS_DASH) ? window.SKILLS_DASH[key] : null;
    return d && typeof d === 'object' ? { ...d } : null;
  }

  function obterFxEmitter(id) {
    const key = String(id);
    const f = (typeof window !== 'undefined' && window.SKILLS_EMITTER_FX) ? window.SKILLS_EMITTER_FX[key] : null;
    return f && typeof f === 'object' ? { ...f } : null;
  }

  function categoriaInfo(v) {
    const n = toCategoriaCode(v, 0);
    return { code: n, name: CATEGORIAS[n] || String(v || 'None') };
  }

  function normalizar(id) {
    const numId = toInt(id, 0);
    if (!Number.isFinite(numId)) return null;
    const hard = fonteHardcoded(numId);
    const auto = fonteAuto(numId);
    if (!hard && !auto) return null;

    // Merge compatível com SkillDataBank.obterFichaTecnica (hard tem precedência, auto complementa)
    const base = hard ? (auto ? { ...auto, ...hard } : { ...hard }) : { ...auto };

    const baseCharges = toInt(base.charges != null ? base.charges : base.BaseCharges, 0);
    const strikes = Math.max(1, toInt(base.strikes, 1));
    const hitRate = toInt(base.hitRate, 100);
    const basePower = toInt(base.basePower, 0);
    const range = Math.max(0, toInt(base.range, 1));
    // Categoria: hard pode trazer string ("Magical") e auto código; preferir código numérico válido
    let catRaw = base.category;
    if ((typeof catRaw === 'string' || catRaw == null) && auto && auto.category != null) {
      catRaw = auto.category;
    } else if (hard && typeof hard.category === 'string' && auto && auto.category != null) {
      // manter nome não é necessário; usar código canônico do auto quando disponível
      catRaw = auto.category;
    }
    const category = categoriaInfo(catRaw);
    const targetAlignments = toInt(base.targetAlignments, 4);
    const hitboxType = base.hitboxType || (auto && auto.hitboxType) || 'AttackAction';
    const hitTiles = toBool(base.hitTiles, false);
    const coverage = toInt(base.coverage, 0);
    const animFrameType = base.animFrameType != null ? toInt(base.animFrameType, null) : (auto && auto.animFrameType != null ? toInt(auto.animFrameType, null) : null);
    const actionProcess = base.actionProcess != null ? base.actionProcess : (auto && auto.actionProcess != null ? auto.actionProcess : null);
    const isReleased = toBool(base.isReleased != null ? base.isReleased : (base.Released != null ? base.Released : (auto && auto.isReleased != null ? auto.isReleased : true)), true);
    const element = base.element || (auto && auto.element) || 'normal';

    const efeitos = obterEfeitos(numId);
    const statusAplicado = obterStatusAplicado(numId);
    const dash = obterDash(numId);
    const fx = obterFxEmitter(numId);

    // SkillStates básicos inferidos dos dados atuais (BasePowerState implícito em basePower;
    // SoundState pode ser indicado por efeitos/dados específicos; demais via efeitos/fx).
    const skillStates = [];
    if (basePower > 0) skillStates.push({ $type: 'RogueEssence.Dungeon.BasePowerState', Power: basePower });

    const hitbox = {
      type: hitboxType,
      range,
      hitTiles,
      targetAlignments,
      coverage,
      animFrameType,
      actionProcess,
      wideAngle: dash ? toInt(dash.wideAngle, null) : (base.wideAngle != null ? toInt(base.wideAngle, null) : null),
      speed: base.speed != null ? toInt(base.speed, null) : (fx && fx.speed != null ? toInt(fx.speed, null) : null),
      lagBehind: base.lagBehindTime != null ? toInt(base.lagBehindTime, 0) : (fx && fx.lagBehind != null ? toInt(fx.lagBehind, 0) : (dash ? toInt(dash.lagBehindTime, 0) : 0)),
      stopAtHit: dash ? toBool(dash.stopAtHit, null) : (base.stopAtHit != null ? toBool(base.stopAtHit, null) : null),
      stopAtWall: dash ? toBool(dash.stopAtWall, null) : (base.stopAtWall != null ? toBool(base.stopAtWall, null) : null),
      snapBack: dash ? toBool(dash.snapBack, null) : (base.snapBack != null ? toBool(base.snapBack, null) : null),
      boomerang: toBool(base.boomerang, false),
      rays: base.rays != null ? base.rays : null,
      hitArea: base.hitArea != null ? base.hitArea : null
    };

    // SKILLS_BATTLE_DATA: Passo extras do dump (wideAngle, hitArea, burstTiles) quando presente
    const full = (typeof window !== 'undefined' && window.SKILLS_HITBOX_FULL && window.SKILLS_HITBOX_FULL[String(numId)]) || null;
    if (full) {
      hitbox.wideAngle = hitbox.wideAngle != null ? hitbox.wideAngle : full.wideAngle;
      hitbox.hitArea = hitbox.hitArea != null ? hitbox.hitArea : full.hitArea;
      hitbox.burstTiles = full.burstTiles;
      hitbox.tileEmitter = full.hasTileEmitter;
      hitbox.preActionsCount = full.preActionsCount;
      hitbox.explosionTileEmitters = full.explosionTileEmitters;
      hitbox.actionFxSound = full.actionFxSound;
      hitbox.actionFxDelay = full.actionFxDelay;
      // LinearAction/ProjectileAction canonicos (Hitbox.cs): parada no alvo/parede,
      // raios (1/3/4/5/8 direcoes) e bumerangue. SKILLS_DASH tem precedencia no DashAction.
      if (hitbox.stopAtHit == null && full.stopAtHit != null) hitbox.stopAtHit = !!full.stopAtHit;
      if (hitbox.stopAtWall == null && full.stopAtWall != null) hitbox.stopAtWall = !!full.stopAtWall;
      if (hitbox.rays == null && full.rays != null) hitbox.rays = toInt(full.rays, null);
      if (full.boomerang != null) hitbox.boomerang = !!full.boomerang;
      hitbox.explosion = hitbox.explosion || (full.hasExplosion ? { hasExplosion: true } : null);
    }

    // Explosão: inferência conservadora (dados completos virão de dump canônico futuro)
    let explosion = base.explosion && typeof base.explosion === 'object' ? { ...base.explosion } : null;
    const fxExp = fx && fx.explosion && typeof fx.explosion === 'object' ? fx.explosion : null;
    if (!explosion && fxExp) {
      // Quando só há FX de explosão, cria estrutura mínima para consumo futuro (Fase 4)
      explosion = {
        targetAlignments,
        hitTiles: null,
        range: 0,
        speed: null,
        tileEmitter: null,
        emitter: Array.isArray(fxExp.emitters) ? fxExp.emitters.slice() : null,
        introFX: Array.isArray(fxExp.introFx) ? fxExp.introFx.slice() : [],
        explodeFX: {
          sound: fxExp.sound || null,
          anim: fxExp.anim || null,
          screenMovement: fxExp.screenMovement || null,
          areaFx: fxExp.areaFx || null,
          tileEmitters: Array.isArray(fxExp.tileEmitters) ? fxExp.tileEmitters.slice() : []
        },
        _fxOnly: true
      };
    } else if (explosion) {
      if (explosion.targetAlignments == null && explosion.TargetAlignments == null) {
        explosion.targetAlignments = targetAlignments;
      } else if (explosion.TargetAlignments != null && explosion.targetAlignments == null) {
        explosion.targetAlignments = toInt(explosion.TargetAlignments, targetAlignments);
      }
      if (explosion.hitTiles == null && explosion.HitTiles != null) explosion.hitTiles = toBool(explosion.HitTiles, null);
      if (explosion.range == null && explosion.Range != null) explosion.range = toInt(explosion.Range, 0);
      if (explosion.speed == null && explosion.Speed != null) explosion.speed = toInt(explosion.Speed, null);
      if (explosion.introFX == null && Array.isArray(explosion.introFx)) explosion.introFX = explosion.introFx.slice();
      if (explosion.explodeFX == null && explosion.ExplodeFX && typeof explosion.ExplodeFX === 'object') explosion.explodeFX = { ...explosion.ExplodeFX };
      if (!explosion.explodeFX && fxExp) {
        explosion.explodeFX = {
          sound: fxExp.sound || null,
          anim: fxExp.anim || null,
          screenMovement: fxExp.screenMovement || null,
          areaFx: fxExp.areaFx || null,
          tileEmitters: Array.isArray(fxExp.tileEmitters) ? fxExp.tileEmitters.slice() : []
        };
      }
    }

    // Data de batalha canonico (gerado por tools/export_battle_data.js a partir do dump)
    const battleCanon = (typeof window !== 'undefined' && window.SKILLS_BATTLE_DATA && typeof window.SKILLS_BATTLE_DATA === 'object')
      ? window.SKILLS_BATTLE_DATA[String(numId)]
      : null;
    const eventosCanon = battleCanon && battleCanon.data && battleCanon.data.events && typeof battleCanon.data.events === 'object'
      ? battleCanon.data.events
      : null;
    const FASES_CANON = ['beforeTryActions', 'beforeActions', 'onActions', 'beforeExplosions', 'beforeHits', 'onHits', 'onHitTiles', 'afterActions', 'elementEffects'];
    const eventosInicial = {};
    for (const fase of FASES_CANON) {
      eventosInicial[fase] = [];
      const fromCanon = eventosCanon && Array.isArray(eventosCanon[fase]) ? eventosCanon[fase] : null;
      const fromBase = (base.events && typeof base.events === 'object' && Array.isArray(base.events[fase])) ? base.events[fase] : null;
      if (fromCanon && fromCanon.length) eventosInicial[fase] = fromCanon.slice();
      else if (fromBase && fromBase.length) eventosInicial[fase] = fromBase.slice();
    }
    const battle = {
      element,
      category: category.code,
      categoryName: category.name,
      hitRate,
      skillStates,
      events: eventosInicial,
      introFX: Array.isArray(base.introFX) ? base.introFX.slice() : [],
      hitFX: base.hitFX && typeof base.hitFX === 'object' ? { ...base.hitFX } : null,
      hitCharAction: base.hitCharAction != null ? base.hitCharAction : null
    };

    const canon = {
      indexNum: numId,
      id: numId,
      name: { en: base.nome || base.name || '', pt: base.nomePt || '' },
      desc: { en: base.desc || base.description || '', pt: base.descPt || '' },
      internalName: base.internalName || null,
      released: isReleased,
      comment: base.comment || '',
      baseCharges,
      strikes,
      hitboxAction: { $type: hitboxType, ...hitbox },
      explosion,
      data: battle
    };

    // Objeto plano compatível com consumidores existentes + campos normalizados
    const plano = {
      ...base,
      id: numId,
      indexNum: numId,
      nome: base.nome || base.name || '',
      nomePt: base.nomePt || '',
      desc: base.desc || '',
      descPt: base.descPt || '',
      element,
      category: category.code,
      categoryName: category.name,
      hitRate,
      basePower,
      charges: baseCharges,
      strikes,
      range,
      hitTiles,
      hitboxType,
      targetAlignments,
      coverage,
      animFrameType,
      actionProcess,
      sound: base.sound || null,
      isReleased,
      internalName: base.internalName || null,
      efeitos,
      statusAplicado,
      dash,
      fxEmitter: fx,
      skillStates,
      hitbox,
      explosion,
      battle,
      canon
    };

    return plano;
  }

  function obter(id) {
    return normalizar(id);
  }

  function obterTargetAlignments(ficha) {
    if (!ficha) return 4;
    const v = (ficha.targetAlignments != null) ? ficha.targetAlignments
      : (ficha.hitbox && ficha.hitbox.targetAlignments != null ? ficha.hitbox.targetAlignments
      : (ficha.canon && ficha.canon.hitboxAction && ficha.canon.hitboxAction.targetAlignments != null ? ficha.canon.hitboxAction.targetAlignments : 4));
    const n = toInt(v, 4);
    return Number.isFinite(n) ? n : 4;
  }

  function alinhamentoPermite(alinhamento, flag) {
    const a = toInt(alinhamento, 0);
    const f = toInt(flag, 0);
    return (a & f) === f && f !== 0 ? true : (a & f) !== 0;
  }

  function skillUsavelPorFicha(ficha, cargasAtuais, instancia) {
    if (!ficha) return { ok: false, motivo: 'inexistente' };
    const inst = instancia && typeof instancia === 'object' ? instancia : null;
    const enabled = inst && inst.enabled != null ? inst.enabled : ficha.enabled;
    const sealed = inst && inst.sealed != null ? inst.sealed : ficha.sealed;
    const released = ficha.isReleased != null ? ficha.isReleased : ficha.Released;
    if (released === false) return { ok: false, motivo: 'nao_lancada' };
    if (enabled === false) return { ok: false, motivo: 'desabilitada' };
    if (sealed === true) return { ok: false, motivo: 'selada' };
    const max = toInt(ficha.charges != null ? ficha.charges : ficha.baseCharges, 0);
    const atuais = cargasAtuais != null ? toInt(cargasAtuais, 0)
      : (inst && inst.charges != null ? toInt(inst.charges, 0) : null);
    if (max > 0 && atuais != null && atuais <= 0) return { ok: false, motivo: 'sem_pp' };
    return { ok: true, maxCharges: max };
  }

  function skillUsavelPorAtacante(atacante, idSkill, opcoes) {
    const id = toInt(idSkill, 0);
    const ficha = obter(id);
    if (!ficha) return { ok: false, motivo: 'inexistente', ficha: null };
    const opts = opcoes && typeof opcoes === 'object' ? opcoes : {};
    // Metronome/teste e PP infinito: ignora consumo/cheque de PP
    const ignoraPP = !!opts.ignoraPP || (typeof window !== 'undefined' && window.useMetronome) || !!(atacante && atacante.ppInfinito);
    let atuais = null;
    if (!ignoraPP && atacante && atacante.skillCharges && typeof atacante.skillCharges === 'object') {
      if (atacante.skillCharges[id] !== undefined) atuais = atacante.skillCharges[id];
      else atuais = toInt(ficha.charges, 0); // ainda não inicializado => assume cheio
    }
    // Instância futura: atacante.skillInstances?.[id] ou similar
    const inst = (atacante && atacante.skillInstances && atacante.skillInstances[id]) ? atacante.skillInstances[id] : null;
    const res = skillUsavelPorFicha(ficha, ignoraPP ? null : atuais, inst);
    return { ...res, ficha, id, cargasAtuais: atuais };
  }

  function obterAlinhamentoExplosao(ficha) {
    if (!ficha) return 4;
    const exp = ficha.explosion || (ficha.canon && ficha.canon.explosion) || null;
    if (exp && exp.targetAlignments != null) return toInt(exp.targetAlignments, obterTargetAlignments(ficha));
    if (exp && exp.TargetAlignments != null) return toInt(exp.TargetAlignments, obterTargetAlignments(ficha));
    return obterTargetAlignments(ficha);
  }

  function normalizarExplosao(ficha) {
    if (!ficha) return null;
    const exp = ficha.explosion || null;
    if (!exp) return null;
    const ta = obterAlinhamentoExplosao(ficha);
    return {
      targetAlignments: ta,
      hitTiles: exp.hitTiles != null ? toBool(exp.hitTiles, null) : (exp.HitTiles != null ? toBool(exp.HitTiles, null) : null),
      range: exp.range != null ? toInt(exp.range, 0) : (exp.Range != null ? toInt(exp.Range, 0) : 0),
      speed: exp.speed != null ? toInt(exp.speed, null) : (exp.Speed != null ? toInt(exp.Speed, null) : null),
      tileEmitter: exp.tileEmitter || exp.TileEmitter || null,
      emitter: exp.emitter || exp.Emitter || null,
      introFX: Array.isArray(exp.introFX) ? exp.introFX.slice() : (Array.isArray(exp.introFx) ? exp.introFx.slice() : []),
      explodeFX: exp.explodeFX || exp.ExplodeFX || null,
      raw: exp
    };
  }

  window.skillSchema = {
    versao: 'fase5-2026-11-16',
    normalizar,
    obter,
    obterEfeitos,
    obterStatusAplicado,
    obterDash,
    obterFxEmitter,
    skillUsavelPorFicha,
    skillUsavelPorAtacante,
    categoriaInfo,
    obterTargetAlignments,
    alinhamentoPermite,
    obterAlinhamentoExplosao,
    normalizarExplosao
  };
})();