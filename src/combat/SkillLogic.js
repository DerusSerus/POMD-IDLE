// --- MOTOR DE MATEMÃTICA E LÃ“GICA TÃTICA DE COMBATE PMD (SKILLLOGICJS) ---
 // RepeatHitEvent (canon PMDC, DamageModBattleEvent): antes do hit, o dano do
 // movimento e multiplicado por min(Maximum, Denominator + repeticoes) / Denominator.
 // repeticoes = usos consecutivos do MESMO golpe (Attack basico quebra a cadeia).
 const REPEAT_HIT = {
   210: { max: 10, denominator: 1, everyTurn: false }, // Fury Cutter
   497: { max: 5, denominator: 1, everyTurn: true } // Echoed Voice
 };

 // Fase 3 (3a leva): modificadores canonicos de base power/dano declarados no
 // dump como eventos. Cache por id de skill porque calcularDanoDeStrike roda
 // a cada strike; os dados de SKILLS_BATTLE_DATA sao estaticos.
 //   - WeightBasePowerEvent   (Low Kick 67, Grass Knot 447): base power pelo peso do alvo
 //   - StatusPowerEvent       (Venoshock 474, Barb Barrage 839, Dream Eater 138,
 //                             Smelling Salts 265, Wake-Up Slap 358, Avalanche 419)
 //   - MajorStatusPowerEvent  (Facade 263, Hex 506, Infernal Parade 844)
 //   - TipPowerEvent          (Rollout 205, Ice Ball 301): dano x2 por SQM de distancia
 //   - DistanceDropEvent      (Magnitude 222): dano /2 por SQM de distancia
 const POWER_MODS_CACHE = new Map();

 // Atraso do dano pelo actionFx MoveTo: quando a aÃ§Ã£o visual cai sobre o alvo,
 // o golpe atinge no fim do trajeto (lingerStart + moveTime) ou, sem MoveTo, no fim do LagBehindTime (ex.: Healing Wish 30t).
 function _atrasoMoveToDe(idSkill) {
 if (typeof window === 'undefined' || !window.SKILLS_EMITTER_FX) return 0;
 const fx = window.SKILLS_EMITTER_FX[String(idSkill)];
 const mover = fx && Array.isArray(fx.actionFx && fx.actionFx.emitters)
 ? fx.actionFx.emitters.find(e => e && e.emitterType === 'MoveTo') : null;
 const linger = mover ? Math.max(0, (Number(mover.lingerStart) || 0) + (Number(mover.moveTime) || 0)) : 0;
 const lagBehind = fx && Number.isFinite(Number(fx.lagBehind)) ? Number(fx.lagBehind) : 0;
 return Math.max(linger, lagBehind);
 }

 // Tempo canonico do impacto (RogueEssence Character.PerformBattleAction):
 //   OnIntro (PreActions) -> ActionPassed da pose -> ReleaseHitboxes (LagBehindTime)
 //   -> expansao por Speed (tiles/s) -> ExplodeFX.Delay (pouso da explosao).
 // Devolve os ticks relativos ao INICIO da acao. No motor a pose comeca no mesmo
 // instante da chamada, entao a fila de strikes (que so anda apos ActionPassed)
 // precisa somar o OnIntro (introTicks) para que o hit caia no instante canonico.
 // delayExplosao: ExplodeFX.Delay do dump â€” tempo entre o inicio da explosao
 // (projetil comecando a cair) e o hit real dos OnHits (Healing Wish = 24).
 function _tempoCanonicoDeSkill(idSkill, dadosGolpe) {
  const fx = (typeof window !== 'undefined' && window.SKILLS_EMITTER_FX)
   ? window.SKILLS_EMITTER_FX[String(idSkill)] : null;
  // Duas fontes: a ficha do SkillDataBank (campos camelCase, sem o Delay do
  // ExplodeFX) e o dump SKILLS_EMITTER_FX (com emittersDelay e MoveTo). Combina
  // as duas para nao perder o pouso da explosao quando a ficha nao traz o campo.
  const expFicha = (dadosGolpe && dadosGolpe.explosion) ? dadosGolpe.explosion : null;
  const expFx = (fx && fx.explosion) ? fx.explosion : null;
  const speed = Math.max(0, Number(expFicha && expFicha.speed) || Number(expFx && expFx.speed)
   || Number(fx && fx.speed) || 0);
  const lagBehind = Math.max(0,
    Number(fx && fx.lagBehind) || 0,
    Number(dadosGolpe && dadosGolpe.hitbox && dadosGolpe.hitbox.lagBehind) || 0,
    Number(dadosGolpe && dadosGolpe.hitbox && dadosGolpe.hitbox.LagBehindTime) || 0);
  const preTicks = (fx && Array.isArray(fx.preActions))
   ? fx.preActions.reduce((s, p) => s + Math.max(0, Number(p && p.delay) || 0), 0)
   : 0;
  const actionFxDelay = Math.max(0,
    Number(fx && fx.actionFxDelay) || 0,
    Number(dadosGolpe && dadosGolpe.hitbox && dadosGolpe.hitbox.actionFxDelay) || 0,
    Number(dadosGolpe && dadosGolpe.actionFxDelay) || 0);
  const linger = Math.max(0,
    Number(dadosGolpe && dadosGolpe.hitbox && dadosGolpe.hitbox.linger) || 0,
    Number(dadosGolpe && dadosGolpe.hitbox && dadosGolpe.hitbox.Linger) || 0,
    Number(fx && fx.linger) || 0);
  const introTicks = preTicks + actionFxDelay;
  // Emitters da explosao: ficha usa `emitter` (array) e `explodeFX.anim`;
  // o dump usa `emitters` e `anim`.
  const emittersExp = [];
  for (const exp of [expFicha, expFx]) {
   if (!exp) continue;
   if (Array.isArray(exp.emitters)) emittersExp.push(...exp.emitters);
   if (Array.isArray(exp.emitter)) emittersExp.push(...exp.emitter);
   if (exp.anim) emittersExp.push(exp.anim);
  }
  let delayExplosao = 0;
  const temQueda = emittersExp.some(m => m && m.emitterType === 'MoveTo'
   && Number(m.heightStart) > Number(m.heightEnd));
  if (temQueda) {
   const t2 = Math.max(0, Number(expFx && expFx.emittersDelay)
    || Number(expFicha && expFicha.emittersDelay) || 0);
   const queda = emittersExp.reduce((s, m) => Math.max(s, Math.max(0, Number(m && m.moveTime) || 0)), 0);
   delayExplosao = t2 > 0 ? t2 : queda;
  }
  return { introTicks, lagBehind, speed, delayExplosao, actionFxDelay, linger };

 }

 // HPBasePowerEvent (canon PMDC, BasePowerBattleEvent.cs - HPBasePowerEvent):
 // o base power do movimento e funcao do HP de quem LANCA ou do ALVO:
 //   Power = MaxPower * (Reverse ? MaxHP - HP : HP) / MaxHP   (divisao inteira)
 // Eruption (284) / Water Spout (323): user, 100 de teto - quanto maior o HP do
 //   usuario, maior o power. Flail (175) / Reversal (179, 150): user, reverso -
 //   quanto MENOR o HP do usuario, maior o power.
 // Crush Grip (462, 150) / Wring Out (378, 100): FromTarget=true (rodado em
 //   BeforeHits, recalcula a cada strike) - quanto maior o HP do alvo, maior o power.
 const HP_BASE_POWER = {
   284: { maxPower: 100, reverse: false, fromTarget: false }, // Eruption
   323: { maxPower: 100, reverse: false, fromTarget: false }, // Water Spout
   175: { maxPower: 100, reverse: true,  fromTarget: false }, // Flail
   179: { maxPower: 150, reverse: true,  fromTarget: false }, // Reversal
   462: { maxPower: 150, reverse: false, fromTarget: true },  // Crush Grip
   378: { maxPower: 100, reverse: false, fromTarget: true }   // Wring Out
 };

 // AddContextStateEvent (ContextState.cs): estado de contexto adicionado durante
 // a acao. SleepAttack/CureAttack dispensam o bloqueio de acao sob sono/congelado;
 // AttackEndure impede decisao de nocaute (False Swipe / Hold Back).
 const CONTEXT_STATES = {
   76: { moveCharge: true },
   173: { sleepAttack: true },
   214: { sleepAttack: true },
   215: { cureAttack: true },
   287: { cureAttack: true },
   312: { cureAttack: true },
   361: { cureAttack: true },
   461: { cureAttack: true },
   206: { attackEndure: true },
   610: { attackEndure: true },
   498: { infiltrator: true },
   533: { infiltrator: true },
   229: { boundAttack: true },
   866: { boundAttack: true }
 };

 // ForceMoveEvent (canonico PMDC): o usuario esta travado na release - a proxima acao DEVE ser o charge.
 // Mesmo que ele tente usar outra skill, o motor substitui pela skill do charge.
 const CHARGE_FORCE = {
   charging_razor_wind: 13,
   flying: 19,
   charging_solar_beam: 76,
   digging: 91,
   charging_skull_bash: 130,
   charging_sky_attack: 143,
   charging_focus_punch: 264,
   diving: 291,
   bouncing: 340,
   shadow_force: 467,
   phantom_force: 566,
   biding: 117,
 };

class SkillLogicEngine {
 constructor() {
 console.log(" [SKILL LOGIC] Motor matemÃ¡tico de combate inicializado com sucesso.");
 }

 // PP canonico (RogueEssence Character.cs, LoseSkillCharges): desconta 1 carga
 // por uso do golpe (id != 0) de QUALQUER combatente - lider, aliado ou inimigo.
 // UNICO limitador de uso permitido no projeto: sem PP, a skill nao dispara.
 // Modo METRONOME (teste) e PP infinito de ferramenta de auditoria nao consomem.
 _cobrarCargas(atacante, idSkill, dadosGolpe) {
  if (!atacante) return { esgotada: false };
  if (typeof window !== "undefined" && window.useMetronome) return { esgotada: false };
  if (atacante.ppInfinito) return { esgotada: false };
  const id = Number(idSkill) || 0;
  if (id === 0) return { esgotada: false };
  const ficha = dadosGolpe || (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === "function"
    ? window.skillDataBank.obterFichaTecnica(id) : null);
  const ss = (typeof window !== 'undefined') ? window.skillSchema : null;
  if (ss && typeof ss.consumirCargaSkill === 'function') {
    ss.garantirSlotSkill?.(atacante, id);
    let custo = 1;
    const ctxCusto = {
      quantidade: 1,
      idSkill: id,
      ehCarga: !!(typeof window !== 'undefined' && window.SKILLS_EMITTER_FX
        && window.SKILLS_EMITTER_FX[String(id)] && window.SKILLS_EMITTER_FX[String(id)].charge)
    };
    if (typeof window !== 'undefined' && window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
      window.iqSkillsHooks.aplicar('custoPP', atacante, ctxCusto);
      custo = Math.max(0, Number(ctxCusto.quantidade) || 0);
    }
    if (custo === 0) return { esgotada: false };
    const r = ss.consumirCargaSkill(atacante, id, custo);
    if (r && r.ok) return { esgotada: false, slot: r.slot };
    if (r && r.motivo === 'sem_pp') {
      const nome = (ficha && (window.idiomaItens === "en" ? ficha.nome : ficha.nomePt)) || ("#" + id);
      window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> esta sem cargas de <span style="color:#ff8888">${String(nome).toUpperCase()}</span>!`);
      return { bloqueada: true, esgotada: true };
    }
    return { esgotada: false };
  }
  const maxima = ficha ? Number(ficha.charges != null ? ficha.charges : ficha.baseCharges) || 0 : 0;
  if (maxima === 0) return { esgotada: false };
  if (!atacante.skillCharges || typeof atacante.skillCharges !== "object") atacante.skillCharges = {};
  if (atacante.skillCharges[id] === undefined) atacante.skillCharges[id] = maxima;
  if (atacante.skillCharges[id] <= 0) return { bloqueada: true, esgotada: true };
  atacante.skillCharges[id]--;
  return { esgotada: false };
 }

 // Pose canÃ´nica de CharAnimProcess (poses de processo sem ActionType):
 // Process=0 ? Charge | Process=1 ? Swing | Process=2 ? Hop.
 // Fallback: CharAnimFrameType normal do golpe.
 _definirAnimacaoDeGolpe(atacante, dadosGolpe) {
 if (!atacante || !dadosGolpe) return false;
 // DashAppearance/AppearanceMod: variantes visuais mapeadas para poses ja existentes.
 // 0 Normal = sem override | 1 DropDown = Sink | 2 Invisible = fallback atual
 // 3 Kidnap = Hop | 4 Leap = LeapForth
 if (dadosGolpe.appearanceMod !== undefined && dadosGolpe.appearanceMod !== null) {
   const posesMod = { 1: 'Sink', 3: 'Hop', 4: 'LeapForth' };
   const poseMod = posesMod[Number(dadosGolpe.appearanceMod)] || null;
   if (poseMod && typeof atacante.definirAnimacao === 'function') {
     const iniciou = atacante.definirAnimacao(poseMod, { loop: false });
     if (iniciou) return true;
   }
 }
 const proc = dadosGolpe.actionProcess;
 if (proc !== undefined && proc !== null) {
 const pose = String(proc) === '0' ? 'Charge'
 : String(proc) === '1' ? 'Swing'
 : String(proc) === '2' ? 'Hop'
 : null;
 if (pose && typeof atacante.definirAnimacao === 'function') {
 const iniciou = atacante.definirAnimacao(pose, { loop: false });
 if (iniciou) return true;
 }
 }
 if (typeof atacante.definirAnimacaoParaGolpe === 'function') {
 return atacante.definirAnimacaoParaGolpe(dadosGolpe.animFrameType);
 }
 return false;
 }

 // =========================================================================
 // MODIFICADORES DE PODER DECLARADOS NO DUMP (Fase 3, 3a leva)
 // Le SKILLS_BATTLE_DATA via battleEventDispatcher nas fases em que o PMDC os
 // executa (beforeHits/onActions) e devolve uma descricao pronta para o
 // calcularDanoDeStrike. Cache por id: a ficha e recriada pela SkillDataBank,
 // mas o conjunto de eventos de um id e sempre o mesmo.
 // =========================================================================
 _modsDePoderDaSkill(ficha) {
  const id = Number(ficha && ficha.id);
  if (!Number.isFinite(id) || id < 0) return null;
  if (POWER_MODS_CACHE.has(id)) return POWER_MODS_CACHE.get(id);
  const mods = { weight: false, majorStatus: null, statusChecks: [], tipPower: false, distanceDrop: false };
  // Fontes na ordem do dispatcher (ficha.battle -> canon -> data -> raw). Le
  // direto da ficha para funcionar mesmo antes do battleEventDispatcher carregar.
  const eventosDaFase = (fase) => {
   const d = (typeof window !== 'undefined') ? window.battleEventDispatcher : null;
   if (d && typeof d.obterEventosDaFase === 'function') {
    try {
     const lista = d.obterEventosDaFase(ficha, fase);
     if (lista && lista.length) return lista;
    } catch (_) { /* cai no leitor local */ }
   }
   const fontes = [ficha.battle, ficha.canon && ficha.canon.battle, ficha.data && ficha.data.battle, ficha.raw && ficha.raw.battle];
   const saida = [];
   for (const fonte of fontes) {
    const evs = fonte && fonte.events;
    const lista = (evs && Array.isArray(evs[fase])) ? evs[fase] : null;
    if (!lista) continue;
    for (const ev of lista) if (saida.indexOf(ev) < 0) saida.push(ev);
   }
   return saida;
  };
  for (const fase of ['beforeHits', 'onActions']) {
   for (const ev of eventosDaFase(fase)) {
    const tipo = String((ev && ev.$type) || '').split(',')[0].split('.').pop().trim();
    if (!tipo) continue;
    if (tipo === 'WeightBasePowerEvent') {
     mods.weight = true;
    } else if (tipo === 'MajorStatusPowerEvent') {
     mods.majorStatus = {
      affectTarget: !!ev.AffectTarget,
      numerator: Math.max(1, Number(ev.Numerator) || 1),
      denominator: Math.max(1, Number(ev.Denominator) || 1)
     };
    } else if (tipo === 'StatusPowerEvent') {
     const statusId = String(ev.StatusID || '').trim();
     if (statusId) mods.statusChecks.push({ statusId, affectTarget: !!ev.AffectTarget });
    } else if (tipo === 'TipPowerEvent') {
     mods.tipPower = true;
    } else if (tipo === 'DistanceDropEvent') {
     mods.distanceDrop = true;
    }
   }
  }
  POWER_MODS_CACHE.set(id, mods);
  return mods;
 }

 // =========================================================================
 // DANO CANÃ”NICO DE UM GOLPE CONTRA UM ALVO
 // (PMDO: DirectDamageBattleEvent / DamageFormulaEvent)
 // Usado na montagem do action e recalculado a cada strike de um
 // golpe multi-hit â€” cada golpe tem sua prÃ³pria rolagem (90..100) e seu
 // prÃ³prio multiplicador de efetividade.
 // =========================================================================
 calcularDanoDeStrike(atacante, dadosGolpe, alvo, opcoes = {}) {
  // Biding (Bide): se quem ataca tem o acumulado, injeta na ficha para este strike
  if (atacante && typeof atacante._bideDinamico === 'number' && atacante._bideDinamico > 0
      && String(dadosGolpe && dadosGolpe.internalName || '').toLowerCase() === 'bide') {
   dadosGolpe = { ...dadosGolpe, basePower: Math.max(1, atacante._bideDinamico * 2), ehBideDinamico: atacante._bideDinamico };
  }
 // HPBasePowerEvent (canon PMDC): recalcula o base power de acordo com o HP
 // do user (Eruption/Water Spout/Flail/Reversal) ou do alvo (Crush Grip/Wring Out,
 // BeforeHits - por strike, ja reduzido pelo que o alvo perdeu nos hits anteriores).
  const hpbpId = Number((dadosGolpe && dadosGolpe.id != null) ? dadosGolpe.id : -1);
  const hpbp = (hpbpId >= 0) ? HP_BASE_POWER[hpbpId] : null;
  if (hpbp) {
   const fonte = hpbp.fromTarget ? alvo : atacante;
   const ehLiderFonte = (typeof window !== 'undefined') && fonte === (window.player || window.pika);
   const maxHP = (fonte && typeof fonte.obterVidaMaxima === 'function') ? fonte.obterVidaMaxima()
     : (fonte && (fonte.hpMaximo || fonte.maxHp)) || (ehLiderFonte && typeof window.heroiHP === 'number' ? window.heroiHP : 1);
   const hpAtual = (ehLiderFonte && typeof window.heroiHP === 'number') ? Math.max(0, Number(window.heroiHP) || 0)
     : Math.max(0, Number(fonte && fonte.hp) || 0);
   if (maxHP > 0) {
    const num = hpbp.reverse ? (maxHP - hpAtual) : hpAtual;
    dadosGolpe = { ...dadosGolpe, basePower: Math.max(0, Math.floor(hpbp.maxPower * num / maxHP)) };
   }
  }
  // Eventos canonicos de base power (PMDC BasePowerBattleEvent.cs) declarados
  // no dump para a skill. Sao lidos uma unica vez por id e aplicados antes da
  // guarda de basePower 0 â€” Low Kick/Grass Knot tem Power 0 no dump e o
  // WeightBasePowerEvent define o poder efetivo.
  const powerMods = this._modsDePoderDaSkill(dadosGolpe);
  if (powerMods) {
   const fonteDoEvento = (afetaAlvo) => (afetaAlvo ? alvo : atacante);
   // WeightBasePowerEvent: faixas canonicas de peso do ALVO.
   // LightWeightState/HeavyWeightState nao existem no motor (sem habilidade
   // correspondente no recorte), entao o peso entra puro.
   if (powerMods.weight && alvo) {
    const peso = (typeof window !== 'undefined' && window.speciesData && typeof window.speciesData.pesoDeEspecie === 'function')
      ? window.speciesData.pesoDeEspecie(alvo.nome) : null;
    if (Number.isFinite(peso)) {
     const novoPoder = peso > 200 ? 160
       : peso > 100 ? 120
       : peso > 50 ? 100
       : peso > 25 ? 80
       : peso > 10 ? 60
       : 40;
     dadosGolpe = { ...dadosGolpe, basePower: novoPoder };
    }
   }
   // MajorStatusPowerEvent: se a fonte tem QUALQUER MajorStatusState, o base
   // power e multiplicado uma unica vez (break no primeiro status encontrado).
   if (powerMods.majorStatus) {
    const fonte = fonteDoEvento(powerMods.majorStatus.affectTarget);
    const majors = (typeof window !== 'undefined' && window.STATUS_STATE_TIPOS)
      ? window.STATUS_STATE_TIPOS.major : null;
    const st = fonte && fonte.statusAtual;
    if (fonte && st && (!majors || majors.indexOf(st) >= 0)) {
     const num = Math.max(1, Number(powerMods.majorStatus.numerator) || 1);
     const den = Math.max(1, Number(powerMods.majorStatus.denominator) || 1);
     dadosGolpe = { ...dadosGolpe, basePower: Math.max(1, Math.floor(Number(dadosGolpe.basePower || 0) * num / den)) };
    }
   }
   // StatusPowerEvent: base power x2 se a fonte tem o status referenciado.
   // was_hurt_last_turn (Avalanche 419) e um marcador do BattleContext, nao um
   // StatusEffect: o motor usa a flag foiAlvejado do combatente.
   for (const check of powerMods.statusChecks) {
    const fonte = fonteDoEvento(check.affectTarget);
    if (!fonte) continue;
    const tem = (check.statusId === 'was_hurt_last_turn')
      ? fonte.foiAlvejado === true
      : (fonte.statusAtual === check.statusId
      || (typeof window !== 'undefined' && window.statusEngine
        && typeof window.statusEngine.temVolatil === 'function'
        && window.statusEngine.temVolatil(fonte, check.statusId)));
    if (tem) {
     dadosGolpe = { ...dadosGolpe, basePower: Math.max(1, Number(dadosGolpe.basePower || 0) * 2) };
     break;
    }
   }
  }

 if (!atacante || !dadosGolpe || !alvo) return 0;
 // Imunidade canônica: tipos Planta/Grass são imunes a golpes de pó/sporo.
 try {
  const _powderMoves = new Set(['cotton_spore','magic_powder','poison_powder','powder','rage_powder','sleep_powder','spore','stun_spore']);
  const _sid = Number(dadosGolpe && dadosGolpe.id != null ? dadosGolpe.id : -1);
  let _skey = '';
  if (Number.isFinite(_sid) && window.SKILLS_AUTO && window.SKILLS_AUTO[String(_sid)]) {
   const _s = window.SKILLS_AUTO[String(_sid)];
   _skey = String(_s.internalName || _s.idName || _s.name || _s.nome || '').toLowerCase().replace(/[^a-z0-9_]/g,'_');
  }
  if (!_skey) _skey = String(dadosGolpe.internalName || dadosGolpe.idName || dadosGolpe.name || dadosGolpe.nome || '').toLowerCase().replace(/[^a-z0-9_]/g,'_');
  if (_powderMoves.has(_skey)) {
   const _tipos = Array.isArray(alvo.tiposElementais) ? alvo.tiposElementais : (Array.isArray(alvo.tipos) ? alvo.tipos : []);
   const _grass = _tipos.some(t => { const u=String(t||'').toUpperCase(); return u==='GRASS'||u==='GRAMA'||u==='PLANT'; });
   if (_grass) {
    window.ultimoMultiplicadorCombate = 0;
    window.ultimoCriticoCombate = false;
    if (window.hud?.enviarMensagemLog) window.hud.enviarMensagemLog(` <b>${alvo.nome||'Alvo'}</b> é imune a golpes de pó!`);
    return 0;
   }
  }
 } catch (_) {}
 // Canônico (PMDC DirectDamageBattleEvent): o dano da fórmula só existe quando
 // a skill tem DamageFormulaEvent. Skills de dano fixo (Sonic Boom/Night Shade/
 // OHKO/Endeavor...) têm basePower 0 no dump e entregam o dano por um evento
 // direto no OnHits; sem esta guarda o pipeline somaria 1 de dano mínimo e
 // duplicaria o efeito. Bide dinâmico passa basePower > 0, então segue normal.
 if ((Number(dadosGolpe.basePower) || 0) <= 0) {
  window.ultimoMultiplicadorCombate = 1.0;
  window.ultimoCriticoCombate = false;
  return 0;
 }
 // AlignmentDifferentEvent (canonico PMDC): skills com o evento nao causam dano
 // em aliados (bit 1|2, self+amigos) - a versao alternativa da habilidade (Status/RestoreHP) so applies no aliado.
 const idAlign = Number(dadosGolpe && dadosGolpe.id != null ? dadosGolpe.id : -1);
 const ALIGNMENT_DIFFERENT_EVENT = { 217:1, 676:1, 253:1, 265:1, 358:1, 664:1, 739:1 };
 if (ALIGNMENT_DIFFERENT_EVENT[idAlign]) {
  const ehAliadoAlvo = (alvo === atacante) || (typeof alvo.aliado === 'boolean' && alvo.aliado === true) || (Array.isArray(window.listaAliados) && window.listaAliados.includes(alvo));
  if (ehAliadoAlvo) return 0;
 }
 if (!window.combate || typeof window.combate.calcularDanoFinal !== "function") return 1;
 const elementoPt = (typeof window.elementoSkillParaPt === "function") ? window.elementoSkillParaPt(dadosGolpe.element) : "NORMAL";
 // elementEffects do dump (SKILLS_BATTLE_DATA): TypeAddEvent adiciona elementos ao
 // cÃ¡lculo de efetividade; TypeSuperEvent trata elementos como super-efetivos (Ã—2)
 const eeArray = (dadosGolpe && dadosGolpe.battle && dadosGolpe.battle.events && Array.isArray(dadosGolpe.battle.events.elementEffects))
  ? dadosGolpe.battle.events.elementEffects : [];
 const tipoExtraAtaque = eeArray
  .filter(ev => ev && typeof ev.$type === 'string' && ev.$type.indexOf('TypeAddEvent') >= 0 && ev.Element)
  .map(ev => window.elementoSkillParaPt(ev.Element)).filter(t => t && t !== 'NORMAL');
 const superEfetivoExtra = eeArray
  .filter(ev => ev && typeof ev.$type === 'string' && ev.$type.indexOf('TypeSuperEvent') >= 0 && ev.Element)
  .map(ev => window.elementoSkillParaPt(ev.Element)).filter(t => t && t !== 'NORMAL');
 const dadosId = Number((dadosGolpe && dadosGolpe.id != null) ? dadosGolpe.id : -1);
 const pack = {
 nivelAtacante: atacante.nivel || 1,
 nivelDefensor: (alvo && alvo.nivel) || 1,
 poderMagia: Number(dadosGolpe.basePower) || 0,
 idGolpe: dadosId,
 ehBideDinamico: Number(dadosGolpe.ehBideDinamico) || 0,
 tipoAtaque: elementoPt,
 categoriaAtaque: Number(dadosGolpe.category) || 1,
 queimado: atacante.statusAtual === "burn",
 atkFisicoUsuario: atacante.atkFisicoUsuario,
 atkMagicoUsuario: atacante.atkMagicoUsuario,
 tiposAtacante: this._tiposDoCombatente(atacante),
 intrinsicAtacante: String(atacante && atacante.intrinsic || '').toLowerCase(),
 intrinsicDefensor: String(alvo && alvo.intrinsic || '').toLowerCase(),
 alvoRef: alvo,
 atacanteRef: atacante,
 // exposed.json (NoImmunityEvent + NoResistanceEvent) e ingrain.json
 // (TypeVulnerableEvent ground): consumidos por combate.calcularDanoFinal.
 alvoExpuesto: !!(alvo && alvo.volateis && alvo.volateis.exposed),
 alvoEnraizado: !!(alvo && alvo.volateis && alvo.volateis.ingrain),
 attackRange: Number((dadosGolpe && dadosGolpe.range) || 1) || 1,
 estagioAtk: window.statStageEngine ? window.statStageEngine.obterEstagio(atacante, 'atk') : 0,
 estagioSpAtk: window.statStageEngine ? window.statStageEngine.obterEstagio(atacante, 'spAtk') : 0,
 tipo1Alvo: this._tipoPrincipal(alvo),
 tipo2Alvo: this._tipoSecundario(alvo),
 tipoExtraAtaque,
 superEfetivoExtra,
 defFisicaAlvo: (alvo && Number.isFinite(alvo.defFisicaAlvo)) ? alvo.defFisicaAlvo : 15,
 defMagicaAlvo: (alvo && Number.isFinite(alvo.defMagicaAlvo)) ? alvo.defMagicaAlvo : 14,
 estagioDef: window.statStageEngine ? window.statStageEngine.obterEstagio(alvo, 'def') : 0,
 estagioSpDef: window.statStageEngine ? window.statStageEngine.obterEstagio(alvo, 'spDef') : 0
 };
  // BoostCriticalEvent: cada AddCrit dobra a chance critica (Slash, Razor Leaf...).

  // CutHPDamageEvent (Self-Destruct 120, Explosion 153, Super Fang 162): o FX
  // aplica o dano como metade da vida atual do alvo â€” nÃ£o usa a fÃ³rmula de dano comum.
  if (dadosId === 120 || dadosId === 153 || dadosId === 162) {
  window.ultimoMultiplicadorCombate = 1.0;
  window.ultimoCriticoCombate = false;
  return 0;
  }
  if (dadosId >= 0 && typeof window !== 'undefined' && window.SKILLS_EMITTER_FX) {
  const fx = window.SKILLS_EMITTER_FX[String(dadosId)];
  if (fx && fx.critBoost) pack.critBoost = fx.critBoost;
  }
  // Focus Energy (id 116): aplica +2 de critBoost enquanto o status esta ativo (canon PMDC).
  if (atacante && (atacante.statusAtual === 'focus_energy' || window.statusEngine?.temStatus?.(atacante, 'focus_energy'))) {
  pack.critBoost = (pack.critBoost || 0) + 2;
  }
  // Super Luck (canonico: BoostCriticalEvent AddCrit=1): dobra a chance critica.
  // Normalize (ChangeMoveElementEvent none->normal) ja e coberto por elementoSkillParaPt.
  if (atacante && String(atacante.intrinsic || '').toLowerCase() === 'super_luck') {
  pack.critBoost = (pack.critBoost || 0) + 1;
  }
  const resultado = window.combate.calcularDanoFinal(pack);
  if (atacante) atacante._foulPlayTemp = false;
 // RepeatHitEvent: dano *= min(max, denom + repeticoes) / denom.
 let repeatMult = 1;
 const repCfg = REPEAT_HIT[dadosId];
 if (repCfg && atacante && Number.isFinite(atacante._repeticaoSkill)) {
 const repeticoes = Number(atacante._repeticaoSkill) || 0;
 repeatMult = Math.min(repCfg.max, repCfg.denominator + repeticoes) / repCfg.denominator;
 }
 // TipPowerEvent / DistanceDropEvent (PMDC DamageModBattleEvent.cs): o dano e
 // multiplicado/dividido por 2 para cada SQM de distancia (GetClosestDist8),
 // a partir do 2o SQM (loop ii=1; ii<diff). A medida usa o StrikeStartTile
 // canonico â€” o tile do usuario no INICIO da acao (DSceneAction.PreProcessAction),
 // antes do corpo se deslocar no DashAction (Rollout/Ice Ball). Medi-la depois
 // do rush zerava o multiplicador (atacante ja colado no alvo).
 let distMult = 1;
 if (powerMods && atacante && alvo && (powerMods.tipPower || powerMods.distanceDrop)) {
  const origem = (opcoes && opcoes.origem) ? opcoes.origem : atacante;
  const origemX = Number(origem.gridX != null ? origem.gridX : origem.x);
  const origemY = Number(origem.gridY != null ? origem.gridY : origem.y);
  const dx = Math.abs((Number.isFinite(origemX) ? origemX : 0) - (Number(alvo.gridX) || 0));
  const dy = Math.abs((Number.isFinite(origemY) ? origemY : 0) - (Number(alvo.gridY) || 0));
  const diff = Math.max(1, Math.max(dx, dy));
  const passo = powerMods.tipPower ? 2 : 0.5;
  for (let i = 1; i < diff; i++) distMult *= passo;
 }
 // Cor do dano flutuante / som de hit usam o multiplicador deste strike.
 window.ultimoMultiplicadorCombate = resultado.multiplicador;
 window.ultimoCriticoCombate = !!resultado.critico;
 const valorBase = Math.max(0, resultado.valorDano);
 const fatorFinal = repeatMult * distMult;
 if (fatorFinal === 1) return valorBase;
 return valorBase > 0 ? Math.max(1, Math.floor(valorBase * fatorFinal)) : 0;
 }

 // =====================================================================
 // PRECISÃƒO DE UM STRIKE (motor de acerto â€” 2026-11-14)
 // Base: HitRate da ficha (do dump). Blizzard/Hurricane/Thunder (SetAccuracyEvent):
 // o clima do andar sobrescreve (WeatherNeededEvent canÃ´nico):
 // - sob o clima certo o acerto Ã© certo; sob Sol cai para 50%.
 //
 // Retorna 1..100 (ou >100 para "acerto certo", sempre passa na rolagem).
 // =====================================================================
 calcularPrecisaoEfetiva(atacante, alvo, ficha) {
 const id = Number((ficha && ficha.id) != null ? ficha.id : -1);
 if (typeof window !== 'undefined' && window.abilities) {
  try {
   if (typeof window.abilities.noGuard === 'function' && window.abilities.noGuard(atacante, alvo)) return 101;
   if (typeof window.abilities.canHit === 'function') {
    const tipoPt = (typeof window.elementoSkillParaPt === 'function') ? window.elementoSkillParaPt(ficha && ficha.element) : null;
    const ch = window.abilities.canHit(atacante, alvo, ficha || {}, tipoPt, {});
    if (ch && ch.ok === false) return 0;
   }
  } catch (_) {}
 }
 if (atacante && String(atacante.intrinsic || '') === 'skill_link' && Number(ficha && ficha.strikes) > 1) return 101;
 if (id >= 0 && typeof window !== 'undefined' && window.climaEngine && typeof window.climaEngine.modificadorAccuracy === 'function') {
  const clima = window.climaEngine.modificadorAccuracy(id);
  if (clima === -1) return 101;
  if (typeof clima === 'number') return clima;
 }
 if (alvo && alvo.volateis && alvo.volateis.exposed) return 101;
 // SureShotEvent (Data/Status/sure_shot.json): o portador nunca erra.
 if (atacante && atacante.volateis && atacante.volateis.sure_shot) return 101;
 // SystemBattleEvent.cs:211 — HitRate -1 sempre acerta (inclusive o ataque basico).
 if (Number(ficha && ficha.hitRate) === -1) return 101;
 let h = Number(ficha && ficha.hitRate);
 h = Number.isFinite(h) && h > 0 ? h : 100;
 // HitRateLevelTableState (DataInfo.cs:71-73): neutral = 420 nos dois lados.
 const ACC = [105, 120, 140, 168, 210, 280, 420, 630, 840, 1050, 1260, 1470, 1680];
 const EVA = ACC.slice().reverse();
 const indice = (estagio) => Math.max(0, Math.min(12, (Number(estagio) || 0) + 6));
 let accStage = 0;
 let evaStage = 0;
 if (window.statStageEngine && typeof window.statStageEngine.obterEstagio === 'function') {
  try {
   accStage = window.statStageEngine.obterEstagio(atacante, 'acc');
   evaStage = window.statStageEngine.obterEstagio(alvo, 'eva');
  } catch (_) {}
 }
 h = Math.trunc(h * ACC[indice(accStage)] / 420);
 h = Math.trunc(h * EVA[indice(evaStage)] / 420);
 const velocidade = (ator) => {
  let v = 1;
  try { if (window.turnos && typeof window.turnos.getMovementSpeed === 'function') v = window.turnos.getMovementSpeed(ator); } catch (_) {}
  return Number.isFinite(v) && v > 0 ? v : 1;
 };
 h = Math.trunc(h * velocidade(atacante) / velocidade(alvo));
 // Gravity (Data/MapStatus/gravity.json): aumenta precisao (5/3).
 if (typeof window !== 'undefined' && window.mapStatus && typeof window.mapStatus.temGravidade === 'function' && window.mapStatus.temGravidade()) {
  h = Math.trunc(h * 5 / 3);
 }
 // Fog (Data/MapStatus/fog.json): reduz precisao (2/3) quando nao e HitRate -1.
 if (typeof window !== 'undefined' && window.mapStatus && typeof window.mapStatus.temFog === 'function' && window.mapStatus.temFog()) {
  h = Math.max(1, Math.trunc(h * 2 / 3));
 }
 if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.modifyAccuracy === 'function') {
  try { h = window.abilities.modifyAccuracy(atacante, alvo, ficha || {}, h); } catch (_) {}
  // IQ Skills de acerto ajustam a precisao final calculada pelo motor.
  if (typeof window !== 'undefined' && window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
   const ctxPrecisao = { h, idSkill: id, atacante, alvo };
   window.iqSkillsHooks.aplicar('precisao', atacante, ctxPrecisao);
   h = Math.max(0, Number(ctxPrecisao.h) || 0);
  }
 }
 return h;
 }

 // Multi-hit: reaplica a pose de ataque no inÃ­cio de cada strike (2..N),
 // mantendo o atacante travado e dando o ritmo contÃ­nuo do golpe.
 // ProjÃ©til comum: o VFX Ã© disparado Ã  parte por `dispararVfxDeStrike`, no
 // inÃ­cio de TODOS os strikes (inclusive o primeiro), para o tempo de voo ser
 // igual. Arremesso (ThrowAction): do 2o strike em diante o prÃ³prio reapply
 // roda a pose Rotate e rearma o arco; o 1o strike sai por dispararVfxDeStrike.
 reaplicarPoseDeStrike(atacante, idSkill, alvo = null) {
 if (!atacante || atacante.estaMorrendo) return false;
  // ForceMoveEvent: se o usuario tem um charge aberto, a proxima acao E a do charge;
  // o jogador nao consegue escolher outra skill enquanto o charge estiver ativo.
  if (atacante.statusAtual && typeof CHARGE_FORCE !== 'undefined' && CHARGE_FORCE[atacante.statusAtual] != null) {
    idSkill = CHARGE_FORCE[atacante.statusAtual];
  }
 let dadosGolpe = null;
 if (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === "function") {
 dadosGolpe = window.skillDataBank.obterFichaTecnica(Number(idSkill));
 }
 if (!dadosGolpe) return false;
 const strikes = Math.max(1, Number(dadosGolpe.strikes) || 1);
 const ehArremesso = String(dadosGolpe.hitboxType || '') === 'ThrowAction';
 // Arremesso multi-hit (Bone Rush, Barrage): a cada strike o corpo roda na
 // pose Rotate (42) e o objeto Ã© rearmado em arco atÃ© o alvo. O dano e o
 // HitFX continuam esperando a aterrissagem (Fase B de entidades.js), que
 // mede o voo com ticksDeArremesso â€” o disparo daqui nÃ£o aplica dano.
 if (ehArremesso && strikes > 1) {
 let iniciou = false;
 if (typeof atacante.definirAnimacao === 'function') {
 iniciou = atacante.definirAnimacao('Rotate', { loop: false }) === true;
 }
 if (!iniciou) iniciou = this._definirAnimacaoDeGolpe(atacante, dadosGolpe);
 const arremesso = this._dispararArremessoDeGolpe(idSkill, atacante, alvo, dadosGolpe);
 if (iniciou) atacante.travadoNoAtaque = true;
 return Boolean(iniciou || arremesso);
 }
 const iniciou = this._definirAnimacaoDeGolpe(atacante, dadosGolpe);
 if (iniciou) atacante.travadoNoAtaque = true;
 return iniciou;
 }

 // ProjÃ©til multi-hit (Bullet Seed, Pin Missile, Spike Cannon, Rock Blast,
 // Icicle Spear): dispara a rajada do atacante no inÃ­cio do strike. O dano
 // fica para a chegada do projÃ©til (Fase B em entidades.js), entÃ£o todas as
 // rajadas tÃªm o mesmo tempo natural de voo e impacto.
 // ThrowAction (Barrage): cada strike dispara o prÃ³prio arremesso em arco.
 dispararVfxDeStrike(atacante, idSkill, alvo = null) {
 if (!atacante || atacante.estaMorrendo) return false;
 if (!alvo || alvo.estaMorrendo) return false;
 let dadosGolpe = null;
 if (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === "function") {
 dadosGolpe = window.skillDataBank.obterFichaTecnica(Number(idSkill));
 }
 if (!dadosGolpe) return false;
 const tipoHitbox = String(dadosGolpe.hitboxType);
 if (tipoHitbox !== "ProjectileAction" && tipoHitbox !== "ThrowAction") return false;
 // Arremesso: projÃ©til em arco atÃ© o alvo (o dano da Fase B espera a aterrissagem)
 if (tipoHitbox === "ThrowAction") {
 const arremesso = this._dispararArremessoDeGolpe(idSkill, atacante, alvo, dadosGolpe);
 if (window.effectManager && typeof window.effectManager.playSkillVfx === "function") {
 // Som do arremesso: o VFX parabÃ³lico jÃ¡ foi disparado acima, entÃ£o o stream
 // reto Ã© pulado para nÃ£o duplicar o projÃ©til na tela.
 window.effectManager.playSkillVfx(Number(idSkill), atacante, alvo, { somenteStream: true, pularStream: true });
 }
 return Boolean(arremesso);
 }
 if (window.effectManager && typeof window.effectManager.playSkillVfx === "function") {
 // Somente a rajada: pose/PreActions jÃ¡ rodaram no inÃ­cio da aÃ§Ã£o, e repetir
 // a explosÃ£o/preActions a cada strike poluiria a tela e o Ã¡udio.
 window.effectManager.playSkillVfx(Number(idSkill), atacante, alvo, { somenteStream: true });
 }
 return true;
 }

 // =========================================================================
 // ARREMESSO CANÃ”NICO (ThrowAction / arremesso de item)
 // O objeto sai do caster, descreve o arco parabÃ³lico e sÃ³ entrega o dano,
 // o HitFX e os efeitos de status no instante da aterrissagem (onLanding).
 // Este Ã© o mesmo motor que o arremesso de itens usarÃ¡ no futuro.
 // =========================================================================
 _cfgProjetilArremesso(idSkill, dadosGolpe) {
 const id = Number(idSkill) || 0;
 // Sprite de item declarado na prÃ³pria ficha (futuro arremesso de itens / skills que
 // lanÃ§am uma sprite de assets/itens sem partÃ­cula equivalente).
 const spriteFicha = dadosGolpe && (dadosGolpe.spriteItem || dadosGolpe.arremessoSprite || dadosGolpe.itemSprite);
 if (spriteFicha) return { spriteItem: String(spriteFicha) };
 // Objeto arremessado por skill: o dump do PMDO nÃ£o carrega o sprite do item no
 // ThrowAction (ele vem do GraphicsParams do item no jogo original), entÃ£o as
 // skills de dano tÃªm o projÃ©til canÃ´nico mapeado aqui.
 const curados = {
 73: "Seed_RSE",             // Leech Seed
 84: "Light_Ball_Yellow",   // Thunder Shock
 87: "Light_Ball_Yellow",   // Thunder
 88: "Rock_Pieces",         // Rock Throw
 92: "Acid_Purple",         // Toxic
 102: "Emote_Notice",       // Mimic
 121: "Egg_Bomb_Egg",       // Egg Bomb
 124: "Acid_Green",         // Sludge
 135: "Emote_Happy",        // Soft-Boiled
 138: "Shadow_Ball",        // Dream Eater
 140: "Barrage",            // Barrage (multi-hit)
 144: "Sparkle_RSE",        // Transform
 164: "Emote_Notice",       // Substitute
 166: "Emote_Notice",       // Sketch
 180: "Shadow_Ball",        // Spite
 188: "Mud_Bomb_Ball",      // Sludge Bomb
 198: "Bonemarang",          // Bone Rush (arremessa o osso em arco atÃ© o alvo)
 207: "Emote_Angry",        // Swagger
 213: "Captivate_Heart",    // Attract
 217: "Egg_Bomb_Egg",       // Present
 220: "Emote_Notice",       // Pain Split
 227: "Music_Notes",        // Encore
 228: "Shadow_Ball",        // Pursuit
 244: "Emote_Notice",       // Psych Up
 248: "Sparkle_RSE",        // Future Sight
 259: "Emote_Angry",        // Torment
 260: "Flatter_Confetti",   // Flatter
 269: "Emote_Angry",        // Taunt
 272: "Emote_Notice",       // Role Play
 281: "Sleep_Z",            // Yawn
 311: "Weather_Ball",       // Weather Ball
 326: "Sparkle_RSE",        // Extrasensory
 343: "Captivate_Heart",    // Covet
 353: "Flash_Cannon_Sparkle", // Doom Desire
 375: "Heart_Swap",         // Psycho Shift
 380: "Acid_Green",         // Gastro Acid
 382: "Emote_Exclaim",      // Me First
 383: "Emote_Notice",       // Copycat
 388: "Worry_Seed_Seed",    // Worry Seed
 391: "Heart_Swap",         // Heart Swap
 402: "Seed_Bomb_Blast",    // Seed Bomb
 426: "Mud_Bomb_Ball",      // Mud Bomb
 443: "Magnet_Bomb",        // Magnet Bomb
 445: "Captivate_Heart",    // Captivate
 446: "Rock_Pieces",        // Stealth Rock
 463: "Fire_Spin_Fireball", // Magma Storm
 470: "Sparkle_RSE",        // Guard Split
 471: "Sparkle_RSE",        // Power Split
 477: "Sparkle_RSE",        // Telekinesis
 487: "Light_Ball_Blue",    // Soak
 491: "Acid_Green",         // Acid Spray
 494: "Emote_Notice",       // Entrainment
 513: "Sparkle_RSE",        // Reflect Type
 516: "Emote_Happy",        // Bestow
 556: "Icicle_Spear",       // Icicle Crash
 589: "Emote_Happy",        // Play Nice
 670: "Razor_Leaf",         // Leafage
 676: "Puff_Yellow",        // Pollen Puff
 777: "Flatter_Confetti",   // Decorate
 788: "Apple",              // Grav Apple
 870: "Flower_Trick_Bomb"   // Flower Trick
 };
 if (curados[id]) return { animIndex: curados[id], girar: id === 443 ? false : true };
 // Dados de FX da skill (stream/emissor de aÃ§Ã£o ou explosÃ£o) quando existirem
 const tabela = (typeof window !== "undefined" && window.SKILLS_EMITTER_FX) ? window.SKILLS_EMITTER_FX : null;
 const fx = tabela ? tabela[String(id)] : null;
 if (fx) {
 const candidatos = [];
 if (fx.stream && fx.stream.animIndex) candidatos.push({ animIndex: fx.stream.animIndex, frameTime: fx.stream.frameTime });
 if (fx.actionFx && Array.isArray(fx.actionFx.emitters)) {
 for (const em of fx.actionFx.emitters) candidatos.push(em);
 }
 if (fx.explosion && Array.isArray(fx.explosion.emitters)) {
 for (const em of fx.explosion.emitters) candidatos.push(em);
 }
 for (const em of candidatos) {
 if (!em || !em.animIndex) continue;
 // NÃ£o usa o estalo de impacto (HitFX) como objeto arremessado
 if (/(^|_)Hit($|_)/i.test(String(em.animIndex))) continue;
 return { animIndex: String(em.animIndex), frameTime: em.frameTime };
 }
 }
 // Fallback por elemento do golpe (partÃ­culas do projeto)
 const porElemento = {
 rock: "Rock_Pieces",
 ground: "Mud_Bomb_Ball",
 fire: "Fire_Spin_Fireball",
 electric: "Light_Ball_Yellow",
 grass: "Seed_RSE",
 poison: "Acid_Purple",
 ice: "Icicle_Spear",
 steel: "Magnet_Bomb",
 psychic: "Shadow_Ball",
 ghost: "Shadow_Ball",
 dark: "Shadow_Ball",
 fairy: "Light_Ball_Pink",
 bug: "Seed_RSE",
 water: "Light_Ball_Blue"
 };
 const elemento = String((dadosGolpe && dadosGolpe.element) || "").toLowerCase();
 if (porElemento[elemento]) return { animIndex: porElemento[elemento] };
 // Golpes de status sem projÃ©til prÃ³prio: usa o brilho genÃ©rico em vez de uma pedra.
 if (Number(dadosGolpe && dadosGolpe.category) === 3) return { animIndex: "Sparkle_RSE" };
 return { animIndex: "Rock_Pieces" };
 }

 // Dispara o arremesso até o alvo (ou até o fim do Range na direção do olhar,
 // quando não há alvo) e devolve a instância criada no effectManager.
 _dispararArremessoDeGolpe(idSkill, atacante, alvo, dadosGolpe, opcoes = {}) {
  if (!window.effectManager || typeof window.effectManager.dispararArremesso !== "function") return null;
  if (!atacante || atacante.estaMorrendo) return null;
  const cfg = this._cfgProjetilArremesso(idSkill, dadosGolpe);
  const ax = Number.isFinite(atacante.pixelX) ? atacante.pixelX + 12 : 12;
  const ay = Number.isFinite(atacante.pixelY) ? atacante.pixelY + 12 : 12;
  let tx, ty;
  if (alvo && Number.isFinite(alvo.pixelX) && Number.isFinite(alvo.pixelY)) {
   tx = alvo.pixelX + 12;
   ty = alvo.pixelY + 12;
  } else {
   const range = Math.max(1, Number(dadosGolpe && dadosGolpe.range) || 1);
   const veter = (typeof window.vetorDoOlhar === "function")
    ? window.vetorDoOlhar(atacante.linha)
    : { dx: 1, dy: 0 };
   const gx = atacante.gridX + (Number(veter.dx) || 0) * range;
   const gy = atacante.gridY + (Number(veter.dy) || 0) * range;
   tx = gx * 24 + 12;
   ty = gy * 24 + 12;
  }
  // Magnet Bomb (443): o objeto nasce E termina no target (canonico do PMDO).
  // Demais arremessos saem da frente do corpo (6 px na direção do alvo), como o SetupEmit do PMDO.
  let origem;
  if (Number(idSkill) === 443) {
   origem = { x: tx, y: ty };
  } else {
   const angulo = Math.atan2(ty - ay, tx - ax);
   origem = { x: ax + Math.cos(angulo) * 6, y: ay + Math.sin(angulo) * 6 };
  }
  const onLandingOriginal = (typeof opcoes.onLanding === "function") ? opcoes.onLanding : null;
  const podeRastrear = !!(atacante && typeof atacante.iniciarResolucaoAcaoPendente === "function" && typeof atacante.concluirResolucaoAcaoPendente === "function");
  let pendenciaRegistrada = false;
  const onLandingRastreado = () => {
   try {
    if (onLandingOriginal) onLandingOriginal();
   } finally {
    if (pendenciaRegistrada) atacante.concluirResolucaoAcaoPendente();
   }
  };
  if (podeRastrear) {
   atacante.iniciarResolucaoAcaoPendente();
   pendenciaRegistrada = true;
  }
  const arremesso = window.effectManager.dispararArremesso(origem, { x: tx, y: ty }, {
   animIndex: cfg.animIndex,
   spriteItem: cfg.spriteItem || null,
   arcHeight: (cfg.arcHeight != null) ? cfg.arcHeight : 32,
   girar: cfg.girar !== false,
   frameTime: cfg.frameTime,
   onLanding: onLandingRastreado
  });
  if (!arremesso && pendenciaRegistrada) {
   atacante.concluirResolucaoAcaoPendente();
  }
  return arremesso;
 }

 // StatusStackDifferentEvent (PMDC ReplaceEffectBattleEvent.cs): le o StackPair do
 // StatusID atual (stockpile) e devolve a ficha efetiva do golpe antes de resolver
 // alvo/alcance. A execucao real dos OnHits/AfterActions continua no fluxo normal.
 _aplicarStackPairPreAcao(atacante, dadosGolpe) {
  if (!dadosGolpe) return dadosGolpe;
  const d = (typeof window !== 'undefined') ? window.battleEventDispatcher : null;
  if (!d || typeof d.obterEventosDaFase !== 'function' || typeof d.criarContexto !== 'function') return dadosGolpe;
  let eventos = [];
  try { eventos = d.obterEventosDaFase(dadosGolpe, d.FASES.ON_ACTIONS) || []; } catch (_) { eventos = []; }
  const temStack = eventos.some(ev => String((ev && ev.$type) || '').indexOf('StatusStackDifferentEvent') >= 0);
  if (!temStack) return dadosGolpe;
  const ctx = d.criarContexto({ atacante, ficha: dadosGolpe, flags: { preAcaoStack: true } });
  const r = d.despacharFase(d.FASES.ON_ACTIONS, ctx);
  // despacharFase clona o contexto quando o base ainda nao tem `fase`; as mutacoes
  // do handler (fichaSubstituta) vivem no ctx devolvido.
  const efetivo = (r && r.ctx) ? r.ctx : ctx;
  return (efetivo && efetivo.fichaSubstituta) ? efetivo.fichaSubstituta : dadosGolpe;
 }

 // Instancia a CombatAction canonica (CharAction.cs) para o golpe - fabrica
 // do CombatAction.js; fallback minimo se ele ainda nao estiver carregado.
 _criarActionDeGolpe(dadosGolpe, idSkill) {
 if (typeof window !== 'undefined' && window.criarCombatAction) {
 return window.criarCombatAction(dadosGolpe || {}, Number(idSkill));
 }
 const f = dadosGolpe || {};
 return {
 ficha: f, hitboxType: String(f.hitboxType || 'AttackAction'), idSkill: Number(idSkill),
 alvo: null, alvos: [], dano: 0, danosPorAlvo: [], statusExtra: null,
 elementoSkill: f.element || null, strikes: Math.max(1, Number(f.strikes) || 1),
 _acertos: 0, _danosTotais: 0, aplicado: false, _fila: [], _filaIndex: 0,
 _filaIniciada: false, _ticksDecorridos: 0, atrasoDanoTicks: 0, atrasoPorAlvo: []
 };
 }

 // Arremesso de acerto Ãºnico: agenda o dano/HitFX/status para a aterrissagem.
 // O atrasoDanoTicks fica como fallback caso o callback nÃ£o seja executado.
 // dispararExplosaoNoImpacto=true: aciona playSkillExplosao no momento da aterrissagem,
 // sincronizndo a explosao visual com o objeto chegar no alvo (ThrowAction canonico).
 _prepararArremessoPendente(idSkill, atacante, alvo, dadosGolpe, action, dispararExplosaoNoImpacto = false) {
 if (!atacante || atacante.estaMorrendo) return null;
 const arremesso = this._dispararArremessoDeGolpe(idSkill, atacante, alvo, dadosGolpe, {
 onLanding: () => {
 if (!atacante || atacante.estaMorrendo) return;
 if (atacante.action && !atacante.action.aplicado) {
 atacante._aplicarDanoAction();
 }
 // Explosao visual dispara apos o objeto aterrissar (ThrowAction canonico)
 if (dispararExplosaoNoImpacto && window.effectManager && typeof window.effectManager.playSkillExplosao === 'function') {
 window.effectManager.playSkillExplosao(Number(idSkill), alvo, atacante);
 }
 }
 });
 if (arremesso && action) {
 action.atrasoDanoTicks = Math.max(Number(action.atrasoDanoTicks) || 0, arremesso.totalTicks);
 }
 return arremesso;
 }

 // Multi-hit: mensagem final da sequÃªncia no HUD (somente se houve 2+ acertos).
 registrarFimMultiStrike(atacante, acertos) {
 const total = Math.max(0, Number(acertos) || 0);
 if (!atacante || total <= 1) return;
 const nome = String(atacante.nome || "").toUpperCase();
 window.hud?.enviarMensagemLog(`<b>${nome}</b>: Atingiu ${total} vezes!`);
 }

 // =========================================================================
 // Helpers de tipo (STAB / matchup): unificam os dois formatos de combatente
 // Jogador: tiposElementais: ["PLANTA","VENENOSO"] (PT maiÃºsculo)
 // Inimigo: tipoElemental / tipoElemental2 ("NENHUM" quando nÃ£o hÃ¡ segundo)
 // =========================================================================
 _tiposDoCombatente(e) {
 if (!e) return [];
 if (Array.isArray(e.tiposElementais) && e.tiposElementais.length) {
 return e.tiposElementais.map(t => String(t).toUpperCase()).filter(Boolean);
 }
 const secundario = (!e.tipoElemental2 || String(e.tipoElemental2).toUpperCase() === "NENHUM") ? null : String(e.tipoElemental2).toUpperCase();
 return [e.tipoElemental ? String(e.tipoElemental).toUpperCase() : "NORMAL", ...(secundario ? [secundario] : [])];
 }

 _tipoPrincipal(e) {
 return this._tiposDoCombatente(e)[0] || "NORMAL";
 }

 _tipoSecundario(e) {
 return this._tiposDoCombatente(e)[1] || "NENHUM";
 }

 // Aliado vivo (mesma facÃ§Ã£o do ator) Ã  frente dele na direÃ§Ã£o de olhar.
 // Retorna null quando nÃ£o hÃ¡ nenhum (ou apenas o prÃ³prio ator).
 _aliadoNaVisao(ator) {
 if (!ator) return null;
 const veter = (typeof window.vetorDoOlhar === 'function') ? window.vetorDoOlhar(ator.linha) : { dx: 0, dy: 1 };
 const dx = veter.dx, dy = veter.dy;
 if (dx === 0 && dy === 0) return null;
 const fac = (Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator)) ? 'inimigo' : 'jogador';
 const membros = fac === 'inimigo'
 ? (window.listaInimigos || [])
 : [window.player].concat(window.parceiro ? [window.parceiro] : []).concat(window.listaAliados || []);
 for (let i = 1; i <= 6; i++) {
 const x = ator.gridX + dx * i, y = ator.gridY + dy * i;
 for (const m of membros) {
 if (!m || m === ator || m.estaMorrendo) continue;
 if (m.gridX === x && m.gridY === y) return m;
 }
 }
 return null;
 }

 // =========================================================================
 // MOTOR MATEMÃTICO: Processa alcances, linhas de visÃ£o e fÃ³rmulas de dano
 // =========================================================================
 calcularEExecutarAtaque(idSkill, atacante, alvo, opcoes = {}) {
 if (!atacante || atacante.estaMorrendo) return false;

 // PMDO: SleepEvent / FreezeEvent / ParalysisEvent bloqueiam a aÃ§Ã£o antes de qualquer coisa
 // (BeforeActions). O "FORCED_SLOT" (forced charge) estÃ¡ fora do escopo â€” nÃ£o hÃ¡ charges.
 if (window.statusEngine && typeof window.statusEngine.podeAgir === "function") {
  const ctxPoke = CONTEXT_STATES[Number(idSkill)] || null;
  const bloqueio = window.statusEngine.podeAgir(atacante, {
    silencioso: false,
    ignoraSleep: !!(ctxPoke && ctxPoke.sleepAttack) || !!(opcoes && opcoes.ignoraSleep),
    ignoraFreeze: !!(ctxPoke && ctxPoke.cureAttack) || !!(opcoes && opcoes.ignoraFreeze)
  });
 if (!bloqueio.pode) return false;
 }
 // Choice items (MoveLockEvent): o primeiro golpe usado travá o slot. A
 // checagem vem antes de qualquer custo/animacao para nao consumir a vez.
 if (atacante && window.HeldSystem && typeof window.HeldSystem.canUseMove === 'function' && Array.isArray(atacante.equipadas)) {
  const slotHeld = atacante.equipadas.findIndex(s => s != null && Number(s) === Number(idSkill));
  if (slotHeld >= 0) {
   if (!window.HeldSystem.canUseMove(atacante, slotHeld)) return false;
   if (typeof window.HeldSystem.registrarMove === 'function') window.HeldSystem.registrarMove(atacante, slotHeld);
  }
 }
  // CONSULTA DE SINCRO: Puxa os dados puros do arquivo SkillData.js
  if (!window.skillDataBank) {
  console.error(" Erro Critico: O arquivo 'SkillData.js' nao foi carregado na memoria.");
  return false;
  }

  let dadosGolpe = window.skillDataBank.obterFichaTecnica(idSkill);
  if (!dadosGolpe) {
  console.warn(`? Golpe com ID ${idSkill} nao foi encontrado no banco de dados SkillData.js.`);
  return false;
  }

  // StatusStackDifferentEvent (PMDC ReplaceEffectBattleEvent.cs): o OnActions roda
  // ANTES de resolver alcance/area e troca a ficha pelo StackPair do stack atual.
  // Sem isso o range base (1) descartaria o alvo do Spit Up mesmo com 2/3 stacks.
  dadosGolpe = this._aplicarStackPairPreAcao(atacante, dadosGolpe);

  // Fase 1: usabilidade canonica unica (status/volateis + enabled/sealed/released + PP).
  const ignorarPP = !!(opcoes && (opcoes.pularCustoPP || opcoes.forcado));
  const ignorarRestricoes = !!(opcoes && (opcoes.forcado || opcoes.ignorarRestricoes));
  if (window.skillSchema && typeof window.skillSchema.podeUsarSkill === 'function') {
   const disp = window.skillSchema.podeUsarSkill(atacante, idSkill, { ignoraPP: ignorarPP, ignorarStatus: !!(opcoes && opcoes.ignorarStatus), ignorarRestricoes: ignorarRestricoes, forcado: !!(opcoes && opcoes.forcado) });
   if (!disp.ok) {
    if (!(opcoes && opcoes.silencioso)) {
     if (disp.motivo === 'taunted') window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> esta provocado e so pode atacar!`);
     else if (disp.motivo === 'encore') window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> esta preso no Encore!`);
     else if (disp.motivo === 'disable') window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> teve esse golpe desabilitado!`);
     else if (disp.motivo !== 'sem_pp' && atacante && atacante.ehLider && window.hud && typeof window.hud.enviarMensagemLog === 'function') {
      const fichaD = disp.ficha || dadosGolpe;
      const nomeSkill = String((fichaD && (fichaD.nomePt || fichaD.nome)) || idSkill).toUpperCase();
      const mapaMotivo = { nao_lancada: 'indisponivel', desabilitada: 'desabilitada', selada: 'selada', inexistente: 'indisponivel' };
      const motivo = mapaMotivo[disp.motivo] || 'indisponivel';
      window.hud.enviarMensagemLog(` <b>${String(atacante.nome || '').toUpperCase()}</b>: ${nomeSkill} esta ${motivo}!`);
     }
    }
    // 'sem_pp' continua sendo reportado pelo _cobrarCargas para manter mensagem canonica existente
    if (disp.motivo !== 'sem_pp') return false;
   }
  } else {
   if (window.statusEngine && typeof window.statusEngine.podeUsarSkill === 'function') {
    const uso = window.statusEngine.podeUsarSkill(atacante, idSkill);
    if (uso && uso.pode === false) {
     if (!(opcoes && opcoes.silencioso)) {
      if (uso.motivo === 'taunted') window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> esta provocado e so pode atacar!`);
      else if (uso.motivo === 'encore') window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> esta preso no Encore!`);
      else if (uso.motivo === 'disable') window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> teve esse golpe desabilitado!`);
     }
     return false;
    }
   }
   if (dadosGolpe.isReleased === false || dadosGolpe.enabled === false || dadosGolpe.sealed === true) {
    if (atacante && atacante.ehLider && window.hud && typeof window.hud.enviarMensagemLog === 'function') {
     const nomeSkill = String(dadosGolpe.nomePt || dadosGolpe.nome || idSkill).toUpperCase();
     const motivo = dadosGolpe.sealed === true ? 'selada' : (dadosGolpe.enabled === false ? 'desabilitada' : 'indisponivel');
     window.hud.enviarMensagemLog(` <b>${String(atacante.nome || '').toUpperCase()}</b>: ${nomeSkill} esta ${motivo}!`);
    }
    return false;
   }
  }

 // Fase 5 (onda 1): hooks iniciais do pipeline de eventos de batalha.
 // Antes da resoluÃ§Ã£o de alvo/execuÃ§Ã£o principal; fallback seguro se sem eventos/dispatcher.
 if (typeof window !== 'undefined' && window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === 'function') {
  const _ctxBattle = window.battleEventDispatcher.criarContexto({ atacante, alvo, ficha: dadosGolpe, skillId: Number(idSkill), strikes: Number(dadosGolpe.strikes) || 1 });
  window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.BEFORE_TRY_ACTIONS, _ctxBattle);
  if (!_ctxBattle.cancelado) window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.BEFORE_ACTIONS, _ctxBattle);
  if (_ctxBattle.cancelado) { if (atacante) atacante._hitboxOverridesTemp = null; return false; }
  if (atacante) atacante._hitboxOverridesTemp = _ctxBattle.hitboxOverrides || null;
  // Fase 5 (aprox): eventos InvokeMove podem definir ctx.invokedMoveId/invokedFicha.
  // PP/custo: ja cobrado da skill original (aprox. PMDO); invoked move nao cobra PP extra.
  if (_ctxBattle && _ctxBattle.invokedMoveId != null) {
   const invId = Number(_ctxBattle.invokedMoveId);
   const invFicha = _ctxBattle.invokedFicha || (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function' ? window.skillDataBank.obterFichaTecnica(invId) : null);
   if (Number.isFinite(invId) && invId > 0 && invFicha) {
    _ctxBattle.invokedMoveOriginalId = Number(_ctxBattle.skillId || idSkill);
    idSkill = invId;
    dadosGolpe = invFicha;
    _ctxBattle.skillId = invId;
    _ctxBattle.ficha = invFicha;
    _ctxBattle.invokedMove = true;
   }
  }
  // Fase 5 (aprox): dados alternativos de eventos (Weather/ElementDifferent/ChargeCustom).
  const _altData = _ctxBattle._elementDifferentData || _ctxBattle._chargeCustomData || _ctxBattle._weatherBattleData || null;
  if (_altData && typeof _altData === 'object') {
   const nd = { ...dadosGolpe };
   if (_altData.Element) nd.element = _altData.Element;
   if (_altData.Category != null) nd.category = _altData.Category;
   if (_altData.HitRate != null) nd.hitRate = _altData.HitRate;
   const bp = _altData.SkillStates && _altData.SkillStates.BasePowerState ? _altData.SkillStates.BasePowerState.Power : null;
   if (Number.isFinite(Number(bp))) nd.basePower = Number(bp);
   dadosGolpe = nd;
  }
  const _altHit = _ctxBattle._elementDifferentHitbox || _ctxBattle._chargeCustomHitbox || null;
  if (_altHit && typeof _altHit === 'object') {
   const h = _altHit;
   dadosGolpe = { ...dadosGolpe, hitbox: { ...(dadosGolpe.hitbox||{}), ...h }, range: (h.Range != null ? h.Range : (h.range != null ? h.range : dadosGolpe.range)) };
  }
  const _altExp = _ctxBattle._elementDifferentExplosion || _ctxBattle._chargeCustomExplosion || null;
  if (_altExp && typeof _altExp === 'object') {
   dadosGolpe = { ...dadosGolpe, explosion: { ...(dadosGolpe.explosion||{}), ..._altExp } };
  }
 } else if (atacante) {
  atacante._hitboxOverridesTemp = null;
 }

 // =====================================================================
 // MIRA CANÃ”NICA POR FACÃ‡ÃƒO (TargetAlignments do golpe) - Fase 2
 // Bitmask: 1=self, 2=aliado (mesma facÃ§Ã£o, excl. self), 4=oponente.
 // Resolve o alvo primÃ¡rio conforme alinhamento/facÃ§Ã£o sem quebrar o ataque "no ar".
 // =====================================================================
 const faDados = (window.skillSchema && typeof window.skillSchema.obterTargetAlignments === 'function')
  ? window.skillSchema.obterTargetAlignments(dadosGolpe)
  : (Number.isFinite(Number(dadosGolpe.targetAlignments)) ? Number(dadosGolpe.targetAlignments) : 4);
 const facAtacante = (Array.isArray(window.listaInimigos) && window.listaInimigos.includes(atacante)) ? 'inimigo' : 'jogador';
 const ehMembroFac = (ent, fac) => {
  if (!ent) return false;
  if (fac === 'inimigo') return Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ent);
  if (ent === window.player || ent === window.pika) return true;
  if (window.parceiro && ent === window.parceiro) return true;
  return Array.isArray(window.listaAliados) && window.listaAliados.includes(ent);
 };
 const alvoCompativel = (cand) => {
  if (!cand || cand.estaMorrendo) return false;
  if (cand === atacante) return (faDados & 1) !== 0;
  const mesmaFac = ehMembroFac(cand, facAtacante);
  if (mesmaFac) return (faDados & 2) !== 0;
  return (faDados & 4) !== 0;
 };
 if (!alvoCompativel(alvo)) {
  if (faDados === 1 || (faDados & 4) === 0 && (faDados & 2) === 0 && (faDados & 1) !== 0) {
   alvo = atacante;
  } else if ((faDados & 2) !== 0 && (faDados & 4) === 0) {
   const aliadoNaVisao = this._aliadoNaVisao(atacante);
   alvo = aliadoNaVisao || ((faDados & 1) !== 0 ? atacante : null);
  } else if ((faDados & 4) !== 0) {
   // MantÃ©m alvo nulo/atual invÃ¡lido como "sem alvo direto" (ataque no ar/AoE conforme hitbox)
   if (alvo === atacante || (alvo && ehMembroFac(alvo, facAtacante))) alvo = null;
  } else if ((faDados & 1) !== 0) {
   alvo = atacante;
  } else {
   alvo = null;
  }
 }

 // =========================================================================
 // SEM BLOQUEIO DE ALCANCE (canÃ´nico PMDO):
 // Apertar F (ou ALT + direÃ§Ã£o) dispara o golpe SEMPRE â€” a aÃ§Ã£o acontece
 // (VFX, pose, PP), nem que o inimigo esteja longe demais para ser atingido.
 // Se o alvo estiver alÃ©m do range do golpe, o golpe passa no ar e ninguÃ©m
 // Ã© atingido â€” mas a aÃ§Ã£o consome a vez como uma aÃ§Ã£o normal de ataque.
 // =========================================================================
 // Follow Me / Decoy (BeforeExplosions DrawAttackEvent): o alvo do golpe e
 // trocado pelo portador do status que chamou a atencao (raio do JSON). O
 // canÃ´nico reancora a explosao no tile do portador ANTES do hitbox, entao o
 // redirecionamento vem antes da checagem de alcance.
 if (alvo && alvo !== atacante && window.statusEngine && typeof window.statusEngine.redirecionarAlvo === 'function') {
  try {
   const redir = window.statusEngine.redirecionarAlvo(atacante, alvo, dadosGolpe);
   if (redir && !redir.estaMorrendo) alvo = redir;
  } catch (_) {}
 }

 if (alvo && alvo !== atacante) {
 const dx = Math.abs(atacante.gridX - alvo.gridX);
 const dy = Math.abs(atacante.gridY - alvo.gridY);
 const distanciaCalculada = Math.max(dx, dy);
 if (distanciaCalculada > dadosGolpe.range) {
 // Fora do range do golpe: nÃ£o toca o alvo, mas o golpe executa na direÃ§Ã£o (atacar o ar)
 alvo = null;
 }
 }

 // PP canÃ´nico: ÃšNICO limitador permitido â€” sem PP, a skill nÃ£o dispara.
 const cobranca = (opcoes && opcoes.pularCustoPP) ? { bloqueada: false } : this._cobrarCargas(atacante, idSkill, dadosGolpe);
 if (cobranca && cobranca.bloqueada) return false;

 // Fase 3: registra o slot do ultimo golpe usado. Encore (MoveLockEvent
 // LockOthers) e Disable (DisableEvent) selam a partir desse slot.
 if (atacante && Array.isArray(atacante.equipadas)) {
  const idNumSlot = Number(idSkill);
  for (let i = 0; i < atacante.equipadas.length; i++) {
   const eq = atacante.equipadas[i];
   if (eq !== null && eq !== undefined && Number(eq) === idNumSlot) {
    atacante._ultimoSlotUsado = i;
    atacante._ultimaSkillUsada = idNumSlot;
    break;
   }
  }
 }

 // Sleep Talk (id 214, canonico: "the user performs the strongest move it knows"):
 // executa o seu golpe conhecido de maior poder de base (exceto o proprio Sleep Talk).
 if (Number(idSkill) === 214 && atacante) {
 const conhecidasEquipadas = Array.isArray(atacante.equipadas) ? atacante.equipadas.filter(s => s != null && s !== undefined) : [];
  const conhecidas = conhecidasEquipadas.length ? conhecidasEquipadas : (Array.isArray(atacante.learnedSkillIds) ? atacante.learnedSkillIds : []);
 let melhorId = -1, melhorPoder = -1;
 for (const sid of conhecidas) {
 if (Number(sid) === 214) continue;
 const fichaCand = (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === "function")
 ? window.skillDataBank.obterFichaTecnica(Number(sid)) : null;
 const poder = fichaCand ? (Number(fichaCand.basePower) || 0) : 0;
 // Empate de poder: preferir a skill aprendida por Ãºltimo (que, no learnset, Ã© a mais forte)
  if (poder > melhorPoder) { melhorPoder = poder; melhorId = Number(sid); } else if (poder === melhorPoder) { melhorId = Number(sid); }
 }
 if (melhorId < 0 || melhorPoder <= 0) {
 if (atacante.ehLider) window.hud?.enviarMensagemLog(`<b>${String(atacante.nome || "").toUpperCase()}</b> nÃ£o conseguiu emitir um golpe dormindo!`);
 return true; // consome o turno, mas sem efeito
 }
 return this.calcularEExecutarAtaque(melhorId, atacante, alvo, { pularCustoPP: true, ignoraSleep: true, ignoraFreeze: true });
 }
 // Bide (id 117, canonico: BideOrReleaseEvent â€” charges ou unleash):
 if (Number(idSkill) === 117 && atacante) {
  const nomeCamp = String(atacante.nome || '').toUpperCase();
  if (atacante.acumulaBiding) {
   // Ja esta em biding: solta com BP = acumulado * 2 (BasePowerDamageEvent)
   const acumulado = Math.max(0, Number(atacante.acumulaBiding.hp) || 0);
   const ficha = (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function') ? window.skillDataBank.obterFichaTecnica(117) : null;
   const dadosDin = { ...(ficha || { nome: 'Bide', internalName: 'bide', element: 'normal', category: 1, basePower: 0, strikes: 1 }), basePower: Math.max(1, acumulado * 2), ehBideDinamico: acumulado };
   atacante._bideDinamico = acumulado; // capa do biding ate o fim do golpe
   atacante.acumulaBiding = null; // solta a carga
   let alvoBide = alvo || ((typeof window !== 'undefined' && typeof window.alvoNaVisaoDoOlhar === 'function') ? window.alvoNaVisaoDoOlhar(atacante) : null);
   if (!alvoBide && Array.isArray(window.listaInimigos)) {
    alvoBide = window.listaInimigos.find(e => e && !e.estaMorrendo) || null;
   }
   if (!alvoBide) {
    window.hud?.enviarMensagemLog(`<b>${nomeCamp}</b> liberou BIDE, mas nao ha alvo!`);
    return true;
   }
   return this._executarFinalDeGolpe(idSkill, atacante, alvoBide, dadosDin, null, false);
  } else {
   // Entra em biding: 2 rodadas acumulando dano recebido (AfterBeingHits -> BideEvent)
   atacante.acumulaBiding = { hp: 0, restante: 2 };
   window.hud?.enviarMensagemLog(`<b>${nomeCamp}</b> esta se preparando!`);
   return true;
  }
 }

 // RepeatHitEvent (Fury Cutter / Echoed Voice): usos consecutivos do MESMO golpe
 // alimentam a cadeia de repeticoes; Attack basico ou outra skill quebram.
 if (atacante) {
 const idNumRep = Number(idSkill) || 0;
 if (idNumRep === Number(atacante._ultimaSkillRepetida)) {
 atacante._repeticaoSkill = (Number(atacante._repeticaoSkill) || 0) + 1;
 } else {
 atacante._ultimaSkillRepetida = idNumRep;
 atacante._repeticaoSkill = 0;
 }
 atacante._usouSkillNestaRodada = true;
 }

 // =====================================================================
 // === ChargeOrReleaseEvent (canonico PMDC: skills de dois turnos) ===
 // Turno 1: sem status -> aplica o status de charge (oculta o sprite, toca o FX)
 // e NAO acerta; Turno 2: remove o status e ataca normalmente.
 const chargeInfo = (() => {
 const fx = (typeof window !== "undefined" && window.SKILLS_EMITTER_FX) ? window.SKILLS_EMITTER_FX[String(idSkill)] : null;
 return (fx && fx.charge) || null;
 })();
 // no_charger descarrega no mesmo turno (o PP extra ja foi cobrado em _cobrarCargas).
 let ignorarCarga = false;
 if (chargeInfo && typeof window !== 'undefined' && window.iqSkillsHooks
  && typeof window.iqSkillsHooks.aplicar === 'function') {
  const ctxCarga = { quantidade: 1, idSkill: Number(idSkill), ehCarga: true, ignorarCarga: false };
  window.iqSkillsHooks.aplicar('custoPP', atacante, ctxCarga);
  ignorarCarga = !!ctxCarga.ignorarCarga;
 }
 if (chargeInfo && chargeInfo.chargeStatus && !ignorarCarga && window.statusEngine && typeof window.statusEngine.temStatus === "function") {
   if (!window.statusEngine.temStatus(atacante, chargeInfo.chargeStatus)) {
       // ComposiÃ§Ã£o especial do charge: APENAS para Razor Wind (id 13):
       //   Turno 1 (charge): pose Rotate (AnimData do PokÃ©mon; actionType 42),
       //     animaÃ§Ã£o finita. Quando a pose termina, atualizarEAnimar troca
       //     para a pose Charge (actionType 6) em loop.
       //   Turno 2 (release): pose Shoot (SpAttack/Chargeâ†’Shoot) com FX Razor_Wind.
       //   Demais charges (Solar Beam, Fly, etc.) vÃ£o direto para pose Charge loop.
       const PRE_CHARGE_POSE = (Number(idSkill) === 13 ? 42 : null);
       const CHARGE_POSE = Number(chargeInfo.chargePose) || 6;
       if (PRE_CHARGE_POSE != null) {
         atacante.acaoChargeStatus = chargeInfo.chargeStatus;
         atacante.acaoChargePendente = Number(idSkill);
         atacante._chargePoseDefinida = PRE_CHARGE_POSE; // pre-charge (loop:false)
         atacante.pendenteOcultoCharge = chargeInfo.chargeStatus;
         if (typeof atacante.definirAnimacaoParaGolpe === "function") {
           try { atacante.definirAnimacaoParaGolpe(PRE_CHARGE_POSE, { loop: false }); } catch (e) { /* tolera ausencia da pose */ }
         }
         atacante._chargePoseAlvoCharge = CHARGE_POSE;
         atacante.pendenteChargeFx = chargeInfo;
         // Fase 5 (onda 4): ON_ACTIONS no inÃ­cio do turno de carga (charge).
         if (typeof window !== "undefined" && window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === "function") {
           const _ctxOAC = window.battleEventDispatcher.criarContexto({ atacante, alvo, ficha: dadosGolpe, skillId: Number(idSkill), strikes: Number(dadosGolpe && dadosGolpe.strikes) || 1, flags: { chargeStart: true } });
           window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.ON_ACTIONS, _ctxOAC);
         }
         return true;
       }
       // Caminho padrÃ£o (nÃ£o Razor Wind): pose Charge loop direto
       atacante.acaoChargeStatus = chargeInfo.chargeStatus;
       atacante.acaoChargePendente = Number(idSkill);
       atacante._chargePoseDefinida = CHARGE_POSE;
       atacante.pendenteOcultoCharge = chargeInfo.chargeStatus;
       if (typeof atacante.definirAnimacaoParaGolpe === "function") {
         try { atacante.definirAnimacaoParaGolpe(CHARGE_POSE, { loop: true }); } catch (e) { /* tolera ausencia da pose */ }
       }
       atacante.pendenteChargeFx = chargeInfo;
       // Fase 5 (onda 4): ON_ACTIONS no inÃ­cio do turno de carga (charge).
       if (typeof window !== "undefined" && window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === "function") {
         const _ctxOAC2 = window.battleEventDispatcher.criarContexto({ atacante, alvo, ficha: dadosGolpe, skillId: Number(idSkill), strikes: Number(dadosGolpe && dadosGolpe.strikes) || 1, flags: { chargeStart: true } });
         window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.ON_ACTIONS, _ctxOAC2);
       }
       return true;
   }
   window.statusEngine.removerStatus(atacante, chargeInfo.chargeStatus, { silencioso: false });
   // Fly e Bounce: o caster desceu do ar; acerta o alvo em queda (canonico)
   const _statusRelease = String(chargeInfo.chargeStatus);
   if ((_statusRelease === 'flying' || _statusRelease === 'bouncing') && typeof atacante.iniciarDescentePraAtaque === 'function') {
     atacante.iniciarDescentePraAtaque(900, 24, 'Attack');
   }
 }

 // BRANCH INVESTIDA (DashAction): o corpo se desloca ANTES do golpe acertar.
 // Pose, matemÃ¡tica de dano e VFX disparam na ATERRISSAGEM (atraso pelo rush).
 // A ROM sempre anima o rush (BeginAction), mesmo no ar; aqui mantemos a
 // mesma regra. Se o corpo nÃ£o pode andar nem 1 SQM (parede ou bloqueio
 // logo Ã  frente), cai no fluxo normal (ataque no lugar). Com alvo adjacente
 // (passos=0) o corpo nao muda de SQM, mas o rush animado ainda avanca ate o
 // alvo e recua (RecoilLoc canonico do DashAction).
 // =====================================================================
 if (dadosGolpe && String(dadosGolpe.hitboxType) === 'DashAction' && typeof window !== "undefined" && typeof window.calcularRotaDash === "function" && (typeof atacante.iniciarInvestida === "function" || typeof atacante.iniciarLungeVisual === "function")) {
 const dadosRota = { ...dadosGolpe, id: Number(idSkill) };
 const rota = window.calcularRotaDash(atacante, alvo, dadosRota);
 const alvosRota = (rota && Array.isArray(rota.alvos)) ? rota.alvos.filter(a => a && !a.estaMorrendo) : [];
 // PMDO: o rush sÃ³ comeÃ§a quando hÃ¡ pelo menos um alvo no caminho (U-Turn/Bullet Punch sem alvo = fica parado)
 // Sem isto, o U-Turn avanÃ§ando atÃ© o alcance mesmo sem alvo terminaria com o lÃ­der se movendo por nada
 if (rota && alvosRota.length > 0 && (rota.passos > 0 || typeof atacante.iniciarLungeVisual === "function")) {
  // Fase 5 (onda 4): ON_ACTIONS ao confirmar investida (dash).
  if (typeof window !== "undefined" && window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === "function") {
   const _ctxOAD = window.battleEventDispatcher.criarContexto({ atacante, alvo, alvos: alvosRota, ficha: dadosGolpe, skillId: Number(idSkill), strikes: Number(dadosGolpe && dadosGolpe.strikes) || 1, flags: { dash: true } });
   window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.ON_ACTIONS, _ctxOAD);
    // HPActionCheckEvent no dash: cancela antes de mover o corpo.
    if (_ctxOAD && _ctxOAD.cancelado) {
     atacante.alvoParaDarDano = null;
     return true;
    }
  }
 // PreActions canÃ´nico (Sound tocado no INÃCIO da investida, Delay 0 â€”
 // ex.: Quick Attack toca DUN_Move_Start; Tackle nÃ£o tem e fica mudo, como na ROM)
 const invest = (typeof window !== "undefined" && typeof window.dadosInvestidaDeSkill === "function")
 ? window.dadosInvestidaDeSkill(Number(idSkill))
 : null;
 if (invest && invest.preActionsSound && window.audio && typeof window.audio.tocarSFX === "function") {
 window.audio.tocarSFX(invest.preActionsSound);
 }
 atacante.rushPendente = { idSkill: Number(idSkill), alvo, alvos: alvosRota, tiles: Array.isArray(rota.tiles) ? rota.tiles.slice() : [], strikeStartTile: { x: atacante.gridX, y: atacante.gridY } };
 // SnapDashBackEvent (immobilized/ingrain, OnActions): DashAction.SnapBack = true
 // -> RecoilLoc = startLoc; o sprite avanca e volta, sem trocar de SQM.
 const snapBack = !!((window.statusEngine && typeof window.statusEngine.snapDashBack === 'function' && window.statusEngine.snapDashBack(atacante))
    || (rota && rota.snapBack) || (invest && invest.snapBack) || (dadosGolpe && dadosGolpe.hitbox && dadosGolpe.hitbox.snapBack));
  if (!snapBack && rota.passos > 0 && typeof atacante.iniciarInvestida === "function") {
 // Alvo a 2+ SQM: o corpo avanca ate a ultima SQM livre (RecoilLoc) e bate.
 atacante.iniciarInvestida(rota.tileFinal.x, rota.tileFinal.y, invest ? invest.afterImage : null);
 } else {
 // Lunge visual: ToLoc e a ULTIMA SQM LIVRE (tileFinal), nunca a SQM do
 // alvo (tileContato). Com a SQM intermediaria ocupada, passos cai a 0 e o
 // antigo tileContato fazia o sprite entrar no tile do outro monstro.
 const contato = rota.tileFinal || rota.tileContato;
 atacante.iniciarLungeVisual(contato.x, contato.y, invest ? invest.afterImage : null);
 }
 return true; // a aÃ§Ã£o consome o turno; dano/pose aplicados na aterrissagem
 }
 }

        // Habilidades de ESTADO (categoria 3): mesmo pipeline, mas dano 0.
        // Skills de dano sem alvo direto: se for AoE, resolve alvos pela Ã¡rea; se houver acerto, segue para cÃ¡lculo de dano.
        const ehStatus = Number(dadosGolpe.category) === 3;
        const ehAoECand = !!(window.hitboxEngine && typeof window.hitboxEngine.ehAoE === "function" && window.hitboxEngine.ehAoE(dadosGolpe));
        if (!ehStatus && !alvo && ehAoECand) {
            const alvosAoESemAlvo = window.hitboxEngine.obterAlvosAfetados(atacante, null, dadosGolpe);
            if (alvosAoESemAlvo.length > 0) {
                alvo = alvosAoESemAlvo[0];
            }
        }
        // Fase 4: skill de explosao sem alvo direto (Self-Destruct/Explosion/etc.)
        // resolve os alvos pela explosao (o hitbox decide apenas o centro).
        if (!ehStatus && !alvo && dadosGolpe && dadosGolpe.explosion
            && Number(dadosGolpe.explosion.range) > 0
            && window.hitboxEngine && typeof window.hitboxEngine.aplicarExplosao === 'function') {
            const alvosExpSemAlvo = window.hitboxEngine.aplicarExplosao(atacante, null, [], dadosGolpe);
            if (alvosExpSemAlvo.length > 0) alvo = alvosExpSemAlvo[0];
        }

        if (ehStatus || !alvo) {
            let alvos3 = ehAoECand
                ? window.hitboxEngine.obterAlvosAfetados(atacante, alvo, dadosGolpe)
                : (alvo ? [alvo] : []);
            // SelfAction (ou targetAlignments Self puro): afeta SEMPRE o usuÃ¡rio
            if (dadosGolpe.hitboxType === 'SelfAction' || (Number(dadosGolpe.targetAlignments) || 0) === 1) {
                alvos3 = [atacante];
            }
            // Fase 4: explosao canonica tambem no ramo de status/sem alvo direto.
            if (window.hitboxEngine && typeof window.hitboxEngine.aplicarExplosao === 'function') {
                alvos3 = window.hitboxEngine.aplicarExplosao(atacante, alvo, alvos3, dadosGolpe);
            }
            // Fase 4: BeforeExplosion + OnHitTiles tambem neste ramo (skill de
            // explosao usada sem alvo direto / status com explosao).
            this._despacharTilesAtingidos(atacante, alvo, alvos3, dadosGolpe, idSkill, opcoes);
            if (alvos3.length === 0) {
                 // Sem alvo no alcance: PMDO canone - a habilidade E usada no ar (VFX/SFX),
                 // mas nao causa dano (nao ha alvo) e o turno e consumido como no ataque ao vento.
                 atacante.alvoParaDarDano = null;
                 alvos3 = [];
                 // Nao da early return - segue com o bloco padrao (animaï¿½ï¿½o + VFX + AfterActions).
             }
             atacante.alvoParaDarDano = alvo || alvos3[0];
             let animacaoIniciada = false;
             if (typeof atacante.definirAnimacaoParaGolpe === "function") {
                 animacaoIniciada = this._definirAnimacaoDeGolpe(atacante, dadosGolpe);
             }
             atacante.travadoNoAtaque = Boolean(animacaoIniciada);
             // Fase 5 (onda 3): ON_ACTIONS ANTES da criacao da acao. Skills de status
             // como Swallow (256) e Spit Up (255) trocam a ficha pelo StackPair no
             // StatusStackDifferentEvent; a acao precisa nascer com a ficha efetiva
             // para os OnHits/AfterActions canonicos do stack.
             if (typeof window !== 'undefined' && window.battleEventDispatcher && typeof window.battleEventDispatcher.despacharFase === 'function') {
              const _ctxOAS = window.battleEventDispatcher.criarContexto({ atacante, alvo: alvo || (alvos3 && alvos3[0]) || null, alvos: alvos3 || [], ficha: dadosGolpe, skillId: Number(idSkill), strikes: Number(dadosGolpe && dadosGolpe.strikes) || 1 });
              const _rOAS = window.battleEventDispatcher.despacharFase(window.battleEventDispatcher.FASES.ON_ACTIONS, _ctxOAS);
              const _ctxOASEf = (_rOAS && _rOAS.ctx) ? _rOAS.ctx : _ctxOAS;
              if (_ctxOASEf && _ctxOASEf.fichaSubstituta) dadosGolpe = _ctxOASEf.fichaSubstituta;
              // HPActionCheckEvent (Belly Drum 187 e afins): CancelState.Cancel
              // aborta a acao; o turno continua consumido e nada e animado.
              if (_ctxOASEf && _ctxOASEf.cancelado) {
                  atacante.travadoNoAtaque = false;
                  atacante.alvoParaDarDano = null;
                  return true;
              }
             }
             atacante.action = this._criarActionDeGolpe(dadosGolpe, idSkill);
             atacante.action.alvo = alvo || alvos3[0];
             atacante.action.alvos = alvos3;
             atacante.action.dano = 0;
             atacante.action.danosPorAlvo = alvos3.map(() => 0);
             // Tempo canonico: OnIntro (wind-up) + LagBehindTime + expansao por Speed.
             // A fila so comeca a contar no ActionPassed da pose, entao o introTicks
             // entra como atraso para o hit cair no mesmo instante do PMDO.
             const tempoStatus = _tempoCanonicoDeSkill(idSkill, dadosGolpe);
             const axStatus = Number(atacante.gridX) || 0;
             const ayStatus = Number(atacante.gridY) || 0;
             atacante.action.atrasoPorAlvo = alvos3.map(t => {
                 const dx = Math.abs((Number(t && t.gridX) || 0) - axStatus);
                 const dy = Math.abs((Number(t && t.gridY) || 0) - ayStatus);
                 const d = dx + dy;
                 return tempoStatus.introTicks + tempoStatus.lagBehind
                     + (tempoStatus.speed > 0 ? Math.floor(d * 60 / tempoStatus.speed) : 0);
             });
             // ExplodeFX.Delay: a explosao comeca no instante do hitbox e o hit real
             // (cura/status/HitFX) so cai quando o projetil pousa (Healing Wish = 24).
             atacante.action.delayExplosao = tempoStatus.delayExplosao;
             atacante.action.speed = tempoStatus.speed;
             atacante.action.atrasoDanoTicks = (Number(idSkill) === 449 ? 120 : tempoStatus.introTicks + tempoStatus.lagBehind + (tempoStatus.linger || 0));
             if (Number(idSkill) !== 0) window.hud.enviarMensagemLog(` <b>${atacante.nome.toUpperCase()}</b> usou <span style="color:#ffcc00;">${dadosGolpe.nome.toUpperCase()}</span>!`);
             // ThrowAction de status: arremessa atÃ© o alvo e sÃ³ aplica o efeito na aterrissagem
             const arremessoStatus = String(dadosGolpe.hitboxType) === 'ThrowAction';
             if (arremessoStatus) {
                 this._prepararArremessoPendente(idSkill, atacante, alvo || alvos3[0], dadosGolpe, atacante.action, true);
             }
             const opcoesStatus = { pularExplosao: true };
             if (arremessoStatus) opcoesStatus.pularStream = true;
             if (window.effectManager && typeof window.effectManager.playSkillVfx === "function") {
                 window.effectManager.playSkillVfx(idSkill, atacante, alvo || alvos3[0], opcoesStatus);
             }
             return true;
         }

         return this._executarFinalDeGolpe(idSkill, atacante, alvo, dadosGolpe, null);
  }


  
// FINAL DO GOLPE (pose + matemÃ¡tica de dano + action + VFX)
 // ExtraÃ­do de calcularEExecutarAtaque para ser reusado na ATERRISSAGEM da
 // investida (DashAction). alvosPreCalculados congela a rota do rush â€”
 // recalcular no tile de chegada devolveria uma rota errada (o atacante jÃ¡
 // se deslocou).
 // =====================================================================
 // =====================================================================
 // FASE 4 â€” TILES ATINGIDOS (canonico RogueEssence)
 // BattleContext.TargetTileWithExplosion dispara DungeonScene.BeforeExplosion
 // e ReleaseExplosion; cada tile coberto chama ProcessHitLoc (com personagem
 // elegivel) ou ProcessHitTile, e ambos executam Character.HitTile â€” a lista
 // OnHitTiles da skill. Aqui os eventos sao despachados por tile com
 // ctx.tile = {x,y} (TargetTile do BattleContext).
 // =====================================================================
 _despacharTilesAtingidos(atacante, alvo, alvosAoE, dadosGolpe, idSkill, opcoes) {
  if (typeof window === 'undefined' || !window.battleEventDispatcher || !window.hitboxEngine) return [];
  const d = window.battleEventDispatcher;
  const motor = window.hitboxEngine;
  if (!d.FASES || typeof d.despacharFase !== 'function') return [];
  const exp = (dadosGolpe && dadosGolpe.explosion && Number(dadosGolpe.explosion.range) > 0) ? dadosGolpe.explosion : null;
  const burstTiles = !!(dadosGolpe && ((dadosGolpe.hitbox && Number(dadosGolpe.hitbox.burstTiles)) || Number(dadosGolpe.burstTiles)));
  const caminhoDash = (opcoes && Array.isArray(opcoes.tiles) && opcoes.tiles.length) ? opcoes.tiles : null;
  let tiles = [];
  if (exp) {
   // Com BurstTiles, os centros canônicos são os tiles/targets elegíveis do hitbox.
   let centros = null;
   if (burstTiles && typeof motor.tilesDoHitbox === 'function') {
     const tilesHitbox = caminhoDash ? caminhoDash.slice() : motor.tilesDoHitbox(atacante, alvo, dadosGolpe);
     if (typeof motor.centrosBurstTiles === 'function') centros = motor.centrosBurstTiles(atacante, alvo, alvosAoE, dadosGolpe, tilesHitbox);
   }
   tiles = (typeof motor.tilesDaExplosao === 'function')
    ? motor.tilesDaExplosao(atacante, alvo, alvosAoE, dadosGolpe, centros || caminhoDash)
    : [];
  } else if (dadosGolpe && dadosGolpe.hitTiles) {
   tiles = caminhoDash ? caminhoDash.slice()
    : ((typeof motor.tilesDoHitbox === 'function') ? motor.tilesDoHitbox(atacante, alvo, dadosGolpe) : []);
  }
  if (!Array.isArray(tiles) || !tiles.length) return [];
  // tilesDaExplosao devolve chaves "x,y"; tilesDoHitbox devolve {x,y}. Aceita
  // os dois formatos (e o caminho do rush, que tambem e {x,y}).
  const normalizarTile = (t) => {
   if (typeof t === 'string') {
    const p = t.split(',');
    if (p.length !== 2) return null;
    const sx = Number(p[0]), sy = Number(p[1]);
    return (Number.isInteger(sx) && Number.isInteger(sy)) ? { x: sx, y: sy } : null;
   }
   if (!t || typeof t !== 'object') return null;
   const tx = Number(t.x != null ? t.x : t.X);
   const ty = Number(t.y != null ? t.y : t.Y);
   return (Number.isInteger(tx) && Number.isInteger(ty)) ? { x: tx, y: ty } : null;
  };
  const chaves = [];
  const vistos = new Set();
  for (const bruto of tiles) {
   const t = normalizarTile(bruto);
   if (!t) continue;
   const k = t.x + ',' + t.y;
   if (vistos.has(k)) continue;
   vistos.add(k);
   chaves.push(k);
  }
  if (!chaves.length) return [];
  // DungeonScene.BeforeExplosion (only when the skill explodes).
  if (exp) {
   const ctxExp = d.criarContexto({ atacante, alvo, alvos: alvosAoE || [], ficha: dadosGolpe, skillId: Number(idSkill), tiles: chaves, explosao: true });
   d.despacharFase(d.FASES.BEFORE_EXPLOSIONS, ctxExp);
  }
  const personagemNoTile = (x, y) => {
   for (const p of (alvosAoE || [])) {
    if (p && !p.estaMorrendo && p.gridX === x && p.gridY === y) return p;
   }
   return null;
  };
  for (const k of chaves) {
   const partes = k.split(',');
   const x = Number(partes[0]), y = Number(partes[1]);
   const ctxTile = d.criarContexto({
    atacante,
    alvo: personagemNoTile(x, y),
    alvos: alvosAoE || [],
    ficha: dadosGolpe,
    skillId: Number(idSkill),
    tiles: chaves,
    tile: { x, y },
    explosao: !!exp
   });
   ctxTile.fase = d.FASES.ON_HIT_TILES;
   d.despacharFase(d.FASES.ON_HIT_TILES, ctxTile);
  }
  return chaves;
 }

 _tocarChargeFx(charge, atacante) {
   if (!charge) return;
   const px = (atacante && Number.isFinite(atacante.pixelX)) ? atacante.pixelX + 12 : 12;
   const py = (atacante && Number.isFinite(atacante.pixelY)) ? atacante.pixelY + 12 : 12;
   const pos = { x: px, y: py, dir: atacante.linha != null ? atacante.linha : 2, atacante };
   if (Array.isArray(charge.chargePreActions) && charge.chargePreActions.length) {
     for (const pre of charge.chargePreActions) {
       if (pre.sound && window.audio && typeof window.audio.tocarSFX === "function") window.audio.tocarSFX(pre.sound);
       if (Array.isArray(pre.emitters) && pre.emitters.length && window.effectManager && typeof window.effectManager._dispararListEmitters === "function") {
         window.effectManager._dispararListEmitters(pre.emitters, { srcPos: pos, dstPos: pos, atacante: pos }, Math.max(0, Math.floor(Number(pre.delay) || 0)));
       }
     }
   }
   const fx = charge.actionFx;
   if (fx) {
     if (fx.sound && window.audio && typeof window.audio.tocarSFX === "function") window.audio.tocarSFX(fx.sound);
     if (Array.isArray(fx.emitters) && fx.emitters.length && window.effectManager && typeof window.effectManager._dispararListEmitters === "function") {
       window.effectManager._dispararListEmitters(fx.emitters, { srcPos: pos, dstPos: pos, atacante: pos }, Math.max(0, Math.floor(Number(fx.delay) || 0)));
     }
   }
 }

 _executarFinalDeGolpe(idSkill, atacante, alvo, dadosGolpe, alvosPreCalculados, opcoes = {}) {
 if (!atacante || atacante.estaMorrendo) return false;
 // Spit Up (PMDC StackPair): exige stockpile acumulado. Substitui range e basePower
 // da ficha pelo valor dinï¿½mico do dump (1->2/BP80, 2->3/BP80, 3->4/BP80).
 if (Number(idSkill) === 255) {
  const stk = Math.max(0, Math.floor(Number(atacante && atacante.stockpileCount) || 0));
  if (stk === 0) {
   if (typeof window !== 'undefined' && window.hud) window.hud.enviarMensagemLog(' <b>' + String(atacante.nome || '').toUpperCase() + '</b> nao tem energia acumulada!');
   return false;
  }
  dadosGolpe = {
   ...dadosGolpe,
   basePower: 80,
   range: stk + 1,
   hitboxType: 'AreaAction', // dump substitui o HitboxAction pelo AreaAction do StackPair correspondente
   speed: stk === 1 ? 10 : stk === 2 ? 14 : 18
  };
 }
 // CharAnimFrameType vem dos dados do golpe do PMDODump. O personagem
 // resolve esse tipo para uma animaÃ§Ã£o que exista no seu AnimData.
 let animacaoIniciada = false;
 if (typeof atacante.definirAnimacaoParaGolpe === "function") {
 animacaoIniciada = this._definirAnimacaoDeGolpe(atacante, dadosGolpe);
 } else {
 animacaoIniciada = atacante.definirAnimacao?.("Attack", { loop: false }) === true;
 }
 atacante.travadoNoAtaque = Boolean(animacaoIniciada);

 // 3. MATEMÃTICA DE DANO & ÃREA (canÃ´nico PMDO):
 // Ãrea resolvida pelo HitboxEngine â€” cobre todos os alvos afetados pela habilidade
 const _hbOv = (atacante && atacante._hitboxOverridesTemp && typeof atacante._hitboxOverridesTemp === 'object') ? atacante._hitboxOverridesTemp : null;
 const dadosGolpeHitbox = _hbOv ? { ...dadosGolpe, ..._hbOv, hitbox: { ...(dadosGolpe && dadosGolpe.hitbox ? dadosGolpe.hitbox : {}), ..._hbOv } } : dadosGolpe;
 if (atacante) atacante._hitboxOverridesTemp = null;
 dadosGolpe = dadosGolpeHitbox;
 const ehAoE = !!(window.hitboxEngine && typeof window.hitboxEngine.ehAoE === "function" && window.hitboxEngine.ehAoE(dadosGolpe));
 const alvosHitbox = Array.isArray(alvosPreCalculados)
 ? alvosPreCalculados.filter(a => a && !a.estaMorrendo)
 : (ehAoE
 ? window.hitboxEngine.obterAlvosAfetados(atacante, alvo, dadosGolpe)
 : (alvo ? [alvo] : []));
 // Fase 4: explosao canonica (ExplosionData). O HitboxAction decide ONDE
 // explode; a explosao decide QUEM apanha (TargetAlignments) num quadrado
 // Chebyshev de Range tiles, sem atravessar paredes.
 const alvosAoE = (window.hitboxEngine && typeof window.hitboxEngine.aplicarExplosao === 'function')
 ? window.hitboxEngine.aplicarExplosao(atacante, alvo, alvosHitbox, dadosGolpe)
 : alvosHitbox;
 // Fase 4: BeforeExplosion + OnHitTiles por tile atingido (Character.HitTile).
 this._despacharTilesAtingidos(atacante, alvo, alvosAoE, dadosGolpe, idSkill, opcoes);
 if (alvosAoE.length > 0) {
 atacante.alvoParaDarDano = alvo || alvosAoE[0];

 // Fila de tiles (canÃ´nico RogueEssence): quando a skill tem Speed (tiles/seg),
 // a Ã¡rea se expande do Origin â€” os alvos sÃ£o ordenados do mais prÃ³ximo ao mais
 // distante. O atraso por tile Ã© (distÃ¢ncia * FPS / Speed) + LagBehindTime.
 const FXskill = (typeof window !== 'undefined' && window.SKILLS_EMITTER_FX) ? window.SKILLS_EMITTER_FX[String(idSkill)] : null;
 // ExplosionData.Speed (tiles/seg) governa a expansao quando ha explosao.
 const expCanonica = (dadosGolpe && dadosGolpe.explosion && Number(dadosGolpe.explosion.range) > 0)
 ? dadosGolpe.explosion : null;
 const speed = expCanonica
 ? Math.max(0, Number(expCanonica.speed) || 0)
 : Math.max(0, Number(FXskill && FXskill.speed) || 0);
 const lagBehind = Math.max(0, Number(FXskill && FXskill.lagBehind) || 0);
 // OnIntro canÃ´nico: soma dos Delay das PreActions â€” o golpe sÃ³ chega apÃ³s o
 // wind-up; a cura/dano acompanha esse atraso (PMDO espera o yield do OnIntro
 // antes de ReleaseHitboxes).
 const preTicks = (FXskill && Array.isArray(FXskill.preActions))
  ? FXskill.preActions.reduce((s, p) => s + Math.max(0, Number(p && p.delay) || 0), 0)
  : 0;
 const actionFxDelay = Math.max(0,
  Number(FXskill && FXskill.actionFxDelay) || 0,
  Number(dadosGolpe && dadosGolpe.hitbox && dadosGolpe.hitbox.actionFxDelay) || 0,
  Number(dadosGolpe && dadosGolpe.actionFxDelay) || 0);
 const introTicks = preTicks + actionFxDelay;
 if (speed > 0 && alvosAoE.length > 1) {
  const ox = atacante.gridX, oy = atacante.gridY;
  alvosAoE.sort((a, b) =>
   (Math.abs(a.gridX - ox) + Math.abs(a.gridY - oy)) - (Math.abs(b.gridX - ox) + Math.abs(b.gridY - oy)));
 }
 const atrasoPorAlvo = alvosAoE.map(t => {
  const d = Math.abs(t.gridX - atacante.gridX) + Math.abs(t.gridY - atacante.gridY);
  return introTicks + lagBehind + (speed > 0 ? Math.floor(d * 60 / speed) : 0);
 });

 // CharAnimProcess Process=2 (Sky Drop): o(s) alvo(s) sobem ao ar no Idle
 // junto com o salto do atacante e descem rÃ¡pido (voo). Fall-back silencioso
 // caso o alvo nÃ£o tenha a rotina de voo.
 if (dadosGolpe && String(dadosGolpe.actionProcess) === '2') {
 for (const alvoVoo of alvosAoE) {
 if (alvoVoo && typeof alvoVoo.iniciarVooProcess === "function" && !alvoVoo.estaMorrendo) {
 alvoVoo.iniciarVooProcess();
 }
 }
 }

 // Strikes canÃ´nicos do PMDO (multi-hit): 1 = golpe de acerto Ãºnico.
 const strikes = Math.max(1, Number(dadosGolpe.strikes) || 1);

 // FÃ³rmula canÃ´nica PMDO por alvo (DirectDamageBattleEvent DamageFormulaEvent).
 // Em golpes multi-hit cada strike refaz este cÃ¡lculo individualmente.
 const danosPorAlvo = alvosAoE.map(t => this.calcularDanoDeStrike(atacante, dadosGolpe, t, opcoes));
 const danoFinal = danosPorAlvo[0] != null ? danosPorAlvo[0] : 1;


 // Registra o pendente no atacante para ser aplicado no hitFrame (mesma
 // mÃ¡quina de estados do `dispararAtaque`).
 atacante.danoPendenteParaAplicar = danoFinal;
 const statusExtra = (window.SKILLS_STATUSES && window.SKILLS_STATUSES[String(idSkill)]) || null;
 const elementoSkill = dadosGolpe && dadosGolpe.element ? dadosGolpe.element : null;
 atacante.action = this._criarActionDeGolpe(dadosGolpe, idSkill);
 atacante.action.alvo = alvo || alvosAoE[0];
 atacante.action.alvos = alvosAoE;
 atacante.action.dano = danoFinal;
 atacante.action.danosPorAlvo = danosPorAlvo;
 atacante.action.statusExtra = statusExtra;
 atacante.action.elementoSkill = elementoSkill;
 atacante.action.strikes = strikes;
 atacante.action.hitboxType = String(dadosGolpe.hitboxType || "AttackAction");
 atacante.action.atrasoDanoTicks = (Number(idSkill) === 449 ? 120 : _atrasoMoveToDe(idSkill)) + introTicks;
 atacante.action.speed = speed;
 atacante.action.atrasoPorAlvo = atrasoPorAlvo;
 // ExplosionData.ExplodeFX.Delay: quando a explosao tem projetil caindo, o hit
 // real acontece so no pouso â€” a fila dispara o VFX da explosao antes e espera
 // esse tanto de ticks para resolver cura/dano/HitFX.
 atacante.action.delayExplosao = _tempoCanonicoDeSkill(idSkill, dadosGolpe).delayExplosao;

 // THROW (arremesso): o projÃ©til sobe em arco e o dano/HitFX sÃ³ caem no
 // onLanding. Em multi-hit (Barrage), cada strike dispara o prÃ³prio arremesso
 // em dispararVfxDeStrike e a Fase B de entidades.js espera o voo.
 const ehArremesso = String(dadosGolpe.hitboxType || '') === 'ThrowAction';
 if (ehArremesso && strikes <= 1) {
 // dispararExplosaoNoImpacto=true: a explosÃ£o da skill NAO dispara no playSkillVfx
 // â€” fica agendada para o onLanding (quando o objeto chega ao alvo).
 this._prepararArremessoPendente(idSkill, atacante, alvo || alvosAoE[0], dadosGolpe, atacante.action, true);
 }

 // Cospe a mensagem tipogrÃ¡fica de madeira, indicando quantos alvos foram atingidos se AoE
 // Mensagem de Ã¡rea lapidada (sem tag de alvos)
 if (Number(idSkill) !== 0) window.hud.enviarMensagemLog(` <b>${atacante.nome.toUpperCase()}</b> usou <span style="color:#ffcc00;">${dadosGolpe.nome.toUpperCase()}</span>!`);

 // 4.5 EFEITOS (VFX): timeline parcial.
 // HitFX/TileFX disparam somente em acerto confirmado (entidades.js).
 // Explosão global é adiada aqui (pularExplosao); explosão por strike/alvo ocorre na fila quando delayExplosao>0.
 // LIMITACAO: não existe timeline única canônica completa (PreActions absoluteDelay, ActionFX, TileEmitter, ExplodeFX, HitCharAction).
 const opcoesVfx = { ...(opcoes || {}), pularExplosao: true };
 if (ehArremesso) { opcoesVfx.pularStream = true; opcoesVfx.pularExplosao = true; }
 if (strikes > 1 && String(dadosGolpe.hitboxType) === 'ProjectileAction') {
  opcoesVfx.pularStream = true;
  opcoesVfx.pularSonsDeTiro = true;
 }
 if (window.effectManager && typeof window.effectManager.playSkillVfx === "function") {
 window.effectManager.playSkillVfx(idSkill, atacante, alvo || alvosAoE[0], opcoesVfx);
 }
 return true;
 }

  // Fallback: sem alvos - erra o alcance (nao acontece no destino atual, mas defensivo)

  return false;
 }

 // =========================================================================
 // ATERRISSAGEM DA INVESTIDA (DashAction): chamada por entidades.js quando o
 // rush fÃ­sico termina (bloco de chegada em atualizarEAnimar). Dispara a pose
 // do golpe, a matemÃ¡tica de dano e o VFX, congelando a rota calculada antes
 // do rush (os tiles do caminho nÃ£o sÃ£o recalculados na aterrissagem).
 // =========================================================================
 _finalizarInvestida(atacante) {
 if (!atacante) return false;
 const rp = atacante.rushPendente;
 atacante.rushPendente = null;
 if (!rp || atacante.estaMorrendo) return false;
 let dadosGolpe = null;
 if (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === "function") {
 dadosGolpe = window.skillDataBank.obterFichaTecnica(rp.idSkill);
 }
 if (!dadosGolpe) return false;
 const alvo = (rp.alvo && !rp.alvo.estaMorrendo) ? rp.alvo : null;
 return this._executarFinalDeGolpe(rp.idSkill, atacante, alvo, dadosGolpe, Array.isArray(rp.alvos) ? rp.alvos : null, { pularPreActionsSound: true, tiles: Array.isArray(rp.tiles) ? rp.tiles : null, origem: rp.strikeStartTile || null });
 }
}

// Vincula o motor lÃ³gico no escopo global
// Mapas canÃ´nicos expostos para turnos/entidades (AddContextStateEvent, RepeatHitEvent)
window.REPEAT_HIT = REPEAT_HIT;
window.CONTEXT_STATES = CONTEXT_STATES;
window.HP_BASE_POWER = HP_BASE_POWER;

window.skillLogicEngine = new SkillLogicEngine();
