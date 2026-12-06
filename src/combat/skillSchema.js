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

  // SKILLS_BATTLE_DATA (dump canonico): skillStates completos por skill.
  // BasePowerState/ContactState/SoundState/AdditionalEffectState etc. vivem aqui.
  function battleCanonica(id) {
    const t = (typeof window !== 'undefined' && window.SKILLS_BATTLE_DATA && typeof window.SKILLS_BATTLE_DATA === 'object')
      ? window.SKILLS_BATTLE_DATA[String(id)]
      : null;
    return t && typeof t === 'object' ? t : null;
  }

  // AppearanceMod canônico (DashAction/DashAppearance): variante visual da investida.
  // Ordem de preferencia: ficha normalizada, hitbox bruta, eventos com HitboxAction.
  // Valores fora de 0..4 sao ignorados (fallback para o comportamento atual).
  function obterAppearanceMod(id, base) {
    const candidatos = [];
    if (base && base.appearanceMod != null) candidatos.push(base.appearanceMod);
    const t = battleCanonica(id);
    if (t && t.data && t.data.hitbox && t.data.hitbox.AppearanceMod != null) {
      candidatos.push(t.data.hitbox.AppearanceMod);
    }
    const ev = t && t.data && t.data.events;
    if (ev && typeof ev === 'object') {
      for (const fase of Object.keys(ev)) {
        const lista = ev[fase];
        if (!Array.isArray(lista)) continue;
        for (const e of lista) {
          const hb = e && e.HitboxAction;
          if (hb && hb.AppearanceMod != null) candidatos.push(hb.AppearanceMod);
        }
      }
    }
    for (const v of candidatos) {
      const n = toInt(v, null);
      if (n !== null && n >= 0 && n <= 4) return n;
    }
    return null;
  }

  function nomeState(state) {
    return String((state && state.$type) || '').split(',')[0].split('.').pop();
  }

  function temSkillState(skillStates, nome) {
    if (!Array.isArray(skillStates)) return false;
    return skillStates.some(s => nomeState(s) === nome);
  }

  function valorSkillState(skillStates, nome, campo, def) {
    if (!Array.isArray(skillStates)) return def;
    for (const s of skillStates) {
      if (nomeState(s) === nome) {
        const v = s && s[campo];
        return v === undefined ? def : v;
      }
    }
    return def;
  }

  function obterSkillState(skillStates, nome) {
    if (!Array.isArray(skillStates)) return null;
    for (const s of skillStates) {
      if (nomeState(s) === nome) return s;
    }
    return null;
  }

  function listarSkillStates(skillStates) {
    return Array.isArray(skillStates) ? skillStates.slice() : [];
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
    const battleCanon = battleCanonica(numId);
    const appearanceMod = obterAppearanceMod(numId, base);

    // SkillStates canonicos do dump (Contact/Sound/Heal/Blade/Fist/Jaw/Pulse/
    // AdditionalEffect/BasePower etc.). Fallback: BasePowerState inferido do basePower
    // (compatibilidade com fichas hardcoded antigas).
    const statesCanon = (battleCanon && battleCanon.data && Array.isArray(battleCanon.data.skillStates))
      ? battleCanon.data.skillStates
      : null;
    const skillStates = statesCanon ? statesCanon.slice() : [];
    if (!statesCanon && basePower > 0) skillStates.push({ $type: 'RogueEssence.Dungeon.BasePowerState', Power: basePower });

    const hitbox = {
      type: hitboxType,
      range,
      hitTiles,
      targetAlignments,
      coverage,
      animFrameType,
      actionProcess,
      appearanceMod,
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
      const btRaw = full.burstTiles;
      const btNorm = (btRaw === true) ? 2 : (Number.isFinite(Number(btRaw)) ? Math.max(0, Math.min(2, Math.trunc(Number(btRaw)))) : (String(btRaw).toLowerCase() === 'wall' ? 1 : String(btRaw).toLowerCase() === 'any' ? 2 : 0));
      hitbox.burstTiles = btNorm;
      hitbox.burstTilesRaw = full.burstTiles;
      hitbox.tileEmitter = full.hasTileEmitter;
      hitbox.preActionsCount = full.preActionsCount;
      hitbox.explosionTileEmitters = full.explosionTileEmitters;
      hitbox.actionFxSound = full.actionFxSound;
      hitbox.actionFxDelay = full.actionFxDelay;
      if (full.linger != null && hitbox.linger == null) hitbox.linger = toInt(full.linger, 0);
      if (full.wide != null && hitbox.wide == null) hitbox.wide = !!full.wide;
      // LinearAction/ProjectileAction canonicos (Hitbox.cs): parada no alvo/parede,
      // raios (1/3/4/5/8 direcoes) e bumerangue. SKILLS_DASH tem precedencia no DashAction.
      if (hitbox.stopAtHit == null && full.stopAtHit != null) hitbox.stopAtHit = !!full.stopAtHit;
      if (hitbox.stopAtWall == null && full.stopAtWall != null) hitbox.stopAtWall = !!full.stopAtWall;
      if (hitbox.rays == null && full.rays != null) hitbox.rays = toInt(full.rays, null);
      if (full.boomerang != null) hitbox.boomerang = !!full.boomerang;
      if (full.wide != null) hitbox.wide = !!full.wide;
      if (full.linger != null) hitbox.linger = toInt(full.linger, null);
      if (full.hitOffset != null) hitbox.hitOffset = full.hitOffset;
      if (full.snapBack != null) hitbox.snapBack = !!full.snapBack;
      hitbox.explosion = hitbox.explosion || (full.hasExplosion ? { hasExplosion: true } : null);
    }

    // Explosao (Fase 4): dados logicos canonicos de ExplosionData (TargetAlignments,
    // HitTiles, Range, Speed) + FX (skills_emitter_fx.explosion). Range=0 significa
    // que a skill nao tem splash; nesse caso nada e expandido.
    const expLogica = (full && full.explosion && typeof full.explosion === 'object') ? full.explosion : null;
    let explosion = base.explosion && typeof base.explosion === 'object' ? { ...base.explosion } : null;
    const fxExp = fx && fx.explosion && typeof fx.explosion === 'object' ? fx.explosion : null;
    if (!explosion) {
      explosion = {
        targetAlignments: (expLogica && expLogica.targetAlignments != null)
          ? toInt(expLogica.targetAlignments, targetAlignments)
          : targetAlignments,
        hitTiles: expLogica && expLogica.hitTiles != null ? !!expLogica.hitTiles : null,
        range: expLogica && expLogica.range != null ? toInt(expLogica.range, 0) : 0,
        speed: expLogica && expLogica.speed != null ? toInt(expLogica.speed, null) : null,
        tileEmitter: null,
        emitter: (fxExp && Array.isArray(fxExp.emitters)) ? fxExp.emitters.slice() : null,
        introFX: (fxExp && Array.isArray(fxExp.introFx)) ? fxExp.introFx.slice() : [],
        explodeFX: fxExp ? {
          sound: fxExp.sound || null,
          anim: fxExp.anim || null,
          screenMovement: fxExp.screenMovement || null,
          areaFx: fxExp.areaFx || null,
          tileEmitters: Array.isArray(fxExp.tileEmitters) ? fxExp.tileEmitters.slice() : []
        } : null,
        _fxOnly: !expLogica
      };
    } else {
      if (explosion.targetAlignments == null && explosion.TargetAlignments == null) {
        explosion.targetAlignments = (expLogica && expLogica.targetAlignments != null)
          ? toInt(expLogica.targetAlignments, targetAlignments) : targetAlignments;
      } else if (explosion.TargetAlignments != null && explosion.targetAlignments == null) {
        explosion.targetAlignments = toInt(explosion.TargetAlignments, targetAlignments);
      }
      if (explosion.hitTiles == null && explosion.HitTiles != null) explosion.hitTiles = toBool(explosion.HitTiles, null);
      if (explosion.hitTiles == null && expLogica && expLogica.hitTiles != null) explosion.hitTiles = !!expLogica.hitTiles;
      if (explosion.range == null && explosion.Range != null) explosion.range = toInt(explosion.Range, 0);
      if (explosion.range == null && expLogica && expLogica.range != null) explosion.range = toInt(expLogica.range, 0);
      if (explosion.speed == null && explosion.Speed != null) explosion.speed = toInt(explosion.Speed, null);
      if (explosion.speed == null && expLogica && expLogica.speed != null) explosion.speed = toInt(expLogica.speed, null);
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
    // Normalizacao final dos campos logicos consumidos pelo motor (sempre presentes).
    if (explosion) {
      explosion.targetAlignments = toInt(explosion.targetAlignments, targetAlignments);
      explosion.range = Math.max(0, toInt(explosion.range, 0));
      explosion.speed = explosion.speed == null ? null : toInt(explosion.speed, 0);
      explosion.hitTiles = explosion.hitTiles == null ? null : !!explosion.hitTiles;
      // Metadados adicionais (quando presentes no futuro): preservados sem quebrar shape atual.
      if (explosion.burstOnWall == null && explosion.BurstOnWall != null) explosion.burstOnWall = !!explosion.BurstOnWall;
      if (explosion.tileEmitter == null && explosion.TileEmitter != null) explosion.tileEmitter = explosion.TileEmitter;
      if (explosion.emitter == null && explosion.Emitter != null) explosion.emitter = explosion.Emitter;
      explosion.temSplash = explosion.range > 0;
    }

    // Data de batalha canonico (gerado por tools/export_battle_data.js a partir do dump)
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
      // Flags canonicas derivadas dos SkillStates (Fase 1/5). Nomes internos em pt-BR
      // para nao colidir com `sound` (som de FX) da ficha plana.
      estados: {
        contato: temSkillState(skillStates, 'ContactState'),
        som: temSkillState(skillStates, 'SoundState'),
        cura: temSkillState(skillStates, 'HealState'),
        lamina: temSkillState(skillStates, 'BladeState'),
        punho: temSkillState(skillStates, 'FistState'),
        mandibula: temSkillState(skillStates, 'JawState'),
        pulso: temSkillState(skillStates, 'PulseState'),
        efeitoAdicional: temSkillState(skillStates, 'AdditionalEffectState'),
        chanceAdicional: Math.max(0, toInt(valorSkillState(skillStates, 'AdditionalEffectState', 'EffectChance', 0), 0)),
        basePower: toInt(valorSkillState(skillStates, 'BasePowerState', 'Power', basePower), basePower)
      },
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
      appearanceMod,
      sound: base.sound || null,
      isReleased,
      internalName: base.internalName || null,
      efeitos,
      statusAplicado,
      dash,
      fxEmitter: fx,
      skillStates,
      estados: battle.estados,
      additionalEffectChance: battle.estados.chanceAdicional,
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
    if (!ficha) return { ok: false, pode: false, motivo: 'inexistente', ficha: null };
    const opts = opcoes && typeof opcoes === 'object' ? opcoes : {};
    const ignoraPP = !!opts.ignoraPP || (typeof window !== 'undefined' && window.useMetronome) || !!(atacante && atacante.ppInfinito);
    const slot = obterSlotSkill(atacante, id);
    const atuais = ignoraPP ? null : slot.charges;
    const res = skillUsavelPorFicha(ficha, atuais, slot.instance || { enabled: slot.enabled, sealed: slot.sealed, charges: slot.charges });
    // Canônico PMDO: Enabled controla se a IA pode escolher a skill (Switch).
    // Não bloqueia uso manual do jogador. Em POMD, usamos aiEnabled separado.
    if (res.ok && opts.paraIA) {
      const inst = slot.instance || (atacante && atacante.skillInstances && atacante.skillInstances[id]);
      if (inst && inst.aiEnabled === false) return { ...res, ok: false, pode: false, motivo: 'ia_desabilitada', ficha, id, cargasAtuais: atuais, slot };
    }
    return { ...res, pode: !!res.ok, ficha, id, cargasAtuais: atuais, slot };
  }

  // Fase 1: regra unica de usabilidade (schema + statusEngine/volateis).
  function podeUsarSkill(atacante, idSkill, opcoes) {
    const opts = opcoes && typeof opcoes === 'object' ? opcoes : {};
    const id = toInt(idSkill, 0);
    const forcado = !!(opts.forcado || opts.ignorarRestricoes);
    const base = skillUsavelPorAtacante(atacante, id, opts);
    if (!base.ok) {
      // Fluxos forcados/item (Fase 1): podem ignorar restricoes de slot/instancia,
      // mas nunca usam skill inexistente/nao liberada.
      if (!(forcado && base.motivo !== 'inexistente' && base.motivo !== 'nao_lancada')) return base;
    }
    if (!opts.ignorarStatus && !forcado && typeof window !== 'undefined' && window.statusEngine && typeof window.statusEngine.podeUsarSkill === 'function') {
      try {
        const st = window.statusEngine.podeUsarSkill(atacante, id) || {};
        if (st.pode === false) return { ...base, ok: false, pode: false, motivo: st.motivo || 'status' };
      } catch (_) {}
    }
    return { ...base, ok: true, pode: true, forcado: forcado || undefined };
  }

  // Fase 1/8: modelo runtime de slot (SkillNum/Charges/Enabled/Sealed) como fonte única.
  // Compatibilidade: espelha charges em atacante.skillCharges e metadados em atacante.skillInstances.
  function _garantirContainersSkill(atacante) {
    if (!atacante || typeof atacante !== 'object') return;
    if (!atacante.skillCharges || typeof atacante.skillCharges !== 'object') atacante.skillCharges = {};
    if (!atacante.skillInstances || typeof atacante.skillInstances !== 'object') atacante.skillInstances = {};
    if (!atacante.skillMaxCharges || typeof atacante.skillMaxCharges !== 'object') atacante.skillMaxCharges = {};
  }

  function obterSlotSkill(atacante, idSkill) {
    const id = toInt(idSkill, 0);
    const ficha = obter(id);
    const inst = (atacante && atacante.skillInstances && atacante.skillInstances[id] && typeof atacante.skillInstances[id] === 'object')
      ? atacante.skillInstances[id] : null;
    let maxFicha = ficha ? toInt(ficha.charges != null ? ficha.charges : ficha.baseCharges, 0) : 0;
    // multitalent aumenta o teto de cargas da ficha; o valor ja gravado no ator prevalece.
    if (atacante && typeof window !== 'undefined' && window.iqSkillsHooks
      && typeof window.iqSkillsHooks.aplicar === 'function') {
      const ctxSlot = { maxCharges: maxFicha };
      window.iqSkillsHooks.aplicar('slotSkill', atacante, ctxSlot);
      maxFicha = Math.max(0, Number(ctxSlot.maxCharges) || 0);
    }
    const max = (atacante && atacante.skillMaxCharges && atacante.skillMaxCharges[id] !== undefined)
      ? Math.max(0, toInt(atacante.skillMaxCharges[id], maxFicha))
      : maxFicha;
    const chargesRaw = (atacante && atacante.skillCharges && atacante.skillCharges[id] !== undefined)
      ? atacante.skillCharges[id]
      : (inst && inst.charges !== undefined ? inst.charges : max);
    const charges = Math.max(0, toInt(chargesRaw, max));
    return {
      skillNum: id,
      charges,
      maxCharges: max,
      enabled: inst && inst.enabled !== undefined ? !!inst.enabled : (ficha ? ficha.enabled !== false : true),
      sealed: inst && inst.sealed !== undefined ? !!inst.sealed : (ficha ? ficha.sealed === true : false),
      released: ficha ? (ficha.isReleased !== false) : false,
      instance: inst
    };
  }

  function definirSlotSkill(atacante, idSkill, patch) {
    const id = toInt(idSkill, 0);
    if (!atacante || !id) return null;
    _garantirContainersSkill(atacante);
    const atual = (atacante.skillInstances[id] && typeof atacante.skillInstances[id] === 'object') ? atacante.skillInstances[id] : {};
    const p = patch && typeof patch === 'object' ? patch : {};
    const next = { ...atual };
    if (p.enabled !== undefined) next.enabled = !!p.enabled;
    if (p.sealed !== undefined) next.sealed = !!p.sealed;
    if (p.maxCharges !== undefined) {
      const m = Math.max(0, toInt(p.maxCharges, 0));
      atacante.skillMaxCharges[id] = m;
      next.maxCharges = m;
    }
    if (p.charges !== undefined) {
      const maxRef = p.maxCharges !== undefined
        ? Math.max(0, toInt(p.maxCharges, 0))
        : (atacante.skillMaxCharges[id] !== undefined ? Math.max(0, toInt(atacante.skillMaxCharges[id], 0)) : obterSlotSkill(atacante, id).maxCharges);
      const c = Math.max(0, Math.min(maxRef > 0 ? maxRef : Number.MAX_SAFE_INTEGER, toInt(p.charges, 0)));
      next.charges = c;
      atacante.skillCharges[id] = c;
    }
    atacante.skillInstances[id] = next;
    // mantém espelho de charges/max para consumidores legados
    if (atacante.skillMaxCharges[id] === undefined) {
      const slot = obterSlotSkill(atacante, id);
      if (slot.maxCharges > 0) atacante.skillMaxCharges[id] = slot.maxCharges;
    }
    if (atacante.skillCharges[id] === undefined) atacante.skillCharges[id] = obterSlotSkill(atacante, id).charges;
    return obterSlotSkill(atacante, id);
  }

  function garantirSlotSkill(atacante, idSkill) {
    const id = toInt(idSkill, 0);
    if (!atacante || !id) return null;
    _garantirContainersSkill(atacante);
    const slot = obterSlotSkill(atacante, id);
    if (slot.maxCharges > 0) atacante.skillMaxCharges[id] = slot.maxCharges;
    atacante.skillCharges[id] = slot.charges;
    atacante.skillInstances[id] = { ...(slot.instance || {}), charges: slot.charges, enabled: slot.enabled, sealed: slot.sealed, maxCharges: slot.maxCharges };
    return obterSlotSkill(atacante, id);
  }

  function consumirCargaSkill(atacante, idSkill, quantidade) {
    const id = toInt(idSkill, 0);
    const slot = garantirSlotSkill(atacante, id);
    if (!slot) return { ok: false, motivo: 'invalido' };
    const qtd = Math.max(0, toInt(quantidade, 1));
    if (qtd === 0) return { ok: true, semCusto: true, slot };
    if (slot.maxCharges <= 0) return { ok: true, ilimitada: true, slot };
    if (slot.charges < qtd) return { ok: false, motivo: 'sem_pp', slot };
    const novo = slot.charges - qtd;
    definirSlotSkill(atacante, id, { charges: novo, maxCharges: slot.maxCharges });
    return { ok: true, charges: novo, slot: obterSlotSkill(atacante, id) };
  }

  function restaurarCargaSkill(atacante, idSkill, quantidade) {
    const id = toInt(idSkill, 0);
    const slot = garantirSlotSkill(atacante, id);
    if (!slot) return { ok: false, motivo: 'invalido' };
    if (slot.maxCharges <= 0) return { ok: false, motivo: 'ilimitada', slot };
    const qtd = Math.max(0, toInt(quantidade, 0));
    const novo = Math.min(slot.maxCharges, slot.charges + qtd);
    definirSlotSkill(atacante, id, { charges: novo, maxCharges: slot.maxCharges });
    return { ok: true, charges: novo, restaurado: Math.max(0, novo - slot.charges), slot: obterSlotSkill(atacante, id) };
  }

  function restaurarTodasCargasSkill(atacante, opcoes) {
    const opts = opcoes && typeof opcoes === 'object' ? opcoes : {};
    if (!atacante) return { ok: false, restauradas: 0 };
    const ids = Array.isArray(opts.ids) ? opts.ids : (Array.isArray(atacante.learnedSkillIds) ? atacante.learnedSkillIds : Object.keys((atacante.skillCharges || {})));
    let restauradas = 0;
    for (const raw of ids) {
      const id = toInt(raw, 0);
      const slot = garantirSlotSkill(atacante, id);
      if (!slot || slot.maxCharges <= 0) continue;
      if (slot.charges < slot.maxCharges) { definirSlotSkill(atacante, id, { charges: slot.maxCharges, maxCharges: slot.maxCharges }); restauradas++; }
    }
    return { ok: true, restauradas };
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
    versao: 'fase8-2026-11-22',
    normalizar,
    obter,
    obterEfeitos,
    obterStatusAplicado,
    obterDash,
    obterFxEmitter,
    obterAppearanceMod,
    skillUsavelPorFicha,
    skillUsavelPorAtacante,
    podeUsarSkill,
    obterSlotSkill,
    definirSlotSkill,
    garantirSlotSkill,
    consumirCargaSkill,
    restaurarCargaSkill,
    restaurarTodasCargasSkill,
    categoriaInfo,
    obterTargetAlignments,
    alinhamentoPermite,
    obterAlinhamentoExplosao,
    normalizarExplosao,
    temSkillState,
    valorSkillState,
    obterSkillState,
    listarSkillStates,
    nomeState
  };
})();