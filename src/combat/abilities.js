// ============================================================================
// HABILIDADES (Intrinsic do PMDO) - motor de intrinsics Gen 1
// Fonte canonica: third_party/PMDOSetup/PMDO/Data/Intrinsic/*.json (PMDO 0.8.12)
// Dados compactados: data/gen1_intrinsics_data.js (window.GEN1_INTRINSIC_DATA)
// Mapeamento especie->intrinsic: data/gen1_species_intrinsics.js
//
// Escopo: intrinsics usados pelos 151 Pokemon da Gen 1 (132 intrinsics).
// Implementacao pragmatica e data-driven: interpreta os principais event types
// do PMDO presentes no dump Gen 1; eventos sem equivalente no motor atual sao
// ignorados com seguranca (no-op), sem quebrar combate.
// ============================================================================
window.abilities = (() => {
  const DATA = () => (typeof window !== 'undefined' && window.GEN1_INTRINSIC_DATA) ? window.GEN1_INTRINSIC_DATA : {};
  const SPECIES = () => (typeof window !== 'undefined' && window.GEN1_SPECIES_INTRINSICS) ? window.GEN1_SPECIES_INTRINSICS : {};
  const EL_PT = { FOGO:'fire', AGUA:'water', PLANTA:'grass', ELETRICO:'electric', GELO:'ice', LUTADOR:'fighting', VENENOSO:'poison', TERRA:'ground', VOADOR:'flying', PSIQUICO:'psychic', INSETO:'bug', PEDRA:'rock', FANTASMA:'ghost', DRAGAO:'dragon', SOMBRIO:'dark', METAL:'steel', FADA:'fairy', NORMAL:'normal' };
  const CANON_TO_PT = Object.fromEntries(Object.entries(EL_PT).map(([pt,c])=>[c,pt]));

  function normId(x){ return String(x||'').toLowerCase().trim().replace(/[^a-z0-9_]/g,''); }
  function intrinsicOf(actor){
    if (!actor) return null;
    let id = normId(actor.intrinsic || actor.ability || actor.habilidade || '');
    if (id && id !== 'none') return id;
    const nome = normId(actor.nome || actor.species || actor.especie || '');
    const sp = SPECIES()[nome];
    if (sp && sp.i1) { actor.intrinsic = sp.i1; return sp.i1; }
    return null;
  }
  function has(actor, id){ return intrinsicOf(actor) === normId(id); }
  function dataOf(actor){ const id = intrinsicOf(actor); return id ? DATA()[id] : null; }
  function eventsOf(actor, hook, type){
    const d = dataOf(actor); if (!d || !Array.isArray(d.ev)) return [];
    return d.ev.filter(e => (!hook || e.h === hook) && (!type || e.t === type));
  }
  function hpAtual(actor){
    if (!actor) return 0;
    if (actor === window.player && typeof window.heroiHP === 'number') return Math.max(0, Number(window.heroiHP)||0);
    if (typeof actor._hpAtualDe === 'function') return Math.max(0, Number(actor._hpAtualDe(actor))||0);
    if (typeof actor.hpAtual === 'number') return Math.max(0, Number(actor.hpAtual)||0);
    if (typeof actor.hp === 'number') return Math.max(0, Number(actor.hp)||0);
    return 0;
  }
  function hpMax(actor){
    if (!actor) return 1;
    if (typeof actor.obterVidaMaxima === 'function') return Math.max(1, Number(actor.obterVidaMaxima())||1);
    return Math.max(1, Number(actor.vidaMaximaBase || actor.hpMaximo || actor.maxHp || 1)||1);
  }
  function hpFrac(actor){ const m=hpMax(actor); return m>0 ? hpAtual(actor)/m : 1; }
  function setHp(actor, v){
    const max=hpMax(actor); const nv=Math.max(0, Math.min(max, Math.floor(Number(v)||0)));
    if (actor === window.player) { window.heroiHP = nv; if (window.player) window.player.hpAtual = nv; }
    else if (typeof actor._setHP === 'function') actor._setHP(actor, nv);
    else actor.hpAtual = nv;
    try { window.hud?.atualizarHPDisplay?.(); } catch(_) {}
  }
  function heal(actor, amount, silent){
    const before=hpAtual(actor), max=hpMax(actor);
    if (before<=0 || before>=max) return 0;
    const a=Math.max(0, Math.floor(Number(amount)||0));
    setHp(actor, before+a);
    const done=hpAtual(actor)-before;
    if (!silent && done>0) log(`<b>${nome(actor)}</b> recuperou HP com ${label(intrinsicOf(actor))}!`);
    return done;
  }
  function damage(actor, amount, fonte){
    const before=hpAtual(actor); if (before<=0) return 0;
    const a=Math.max(0, Math.floor(Number(amount)||0));
    if (typeof actor.receberDano === 'function') actor.receberDano(a, { atacante: fonte, contact: false, intrinsicDamage: true });
    else setHp(actor, before-a);
    return Math.max(0, before-hpAtual(actor));
  }
  function nome(a){ return String(a?.nome || a?.species || 'Pokemon').toUpperCase(); }
  function label(id){ return String(id||'').replace(/_/g,' ').replace(/\b\w/g,m=>m.toUpperCase()); }
  function log(msg){ try { window.hud?.enviarMensagemLog?.(msg); } catch(_) {} }
  function randChance(pct){ return Math.random()*100 < (Number(pct)||0); }
  function tipoCanon(tipoPtOrCanon){
    const s = String(tipoPtOrCanon||'').trim();
    if (!s) return '';
    const up = s.toUpperCase();
    if (EL_PT[up]) return EL_PT[up];
    const low = s.toLowerCase();
    if (Object.values(EL_PT).includes(low)) return low;
    return low;
  }
  function tipoPt(tipoCanonId){ return CANON_TO_PT[String(tipoCanonId||'').toLowerCase()] || String(tipoCanonId||'').toUpperCase(); }
  function moveCategory(dados){ return Number(dados?.category || dados?.categoria || 0); } // 1 phys,2 special,3 status
  function moveElementCanon(dados, fallbackPt){
    const el = String(dados?.element || dados?.tipo || '').toLowerCase();
    if (el) return tipoCanon(el);
    return tipoCanon(fallbackPt);
  }
  function isContact(dados, opcoes){
    if (opcoes && opcoes.contact === false) return false;
    if (opcoes && opcoes.contact === true) return true;
    const flags = dados?.flags || dados?.Flags || {};
    if (flags.contact === true || flags.make_contact === true) return true;
    const cat = moveCategory(dados);
    const range = Number(dados?.range ?? dados?.alcance ?? 1);
    return cat === 1 && range <= 1;
  }
  function applyStatus(target, id, opts={}){
    if (!target || target.estaMorrendo) return false;
    const se = window.statusEngine;
    if (!se || typeof se.aplicarStatus !== 'function') return false;
    try { const r = se.aplicarStatus(target, id, opts); return !!(r && r.ok !== false); } catch(_) { return false; }
  }
  function hasStatus(target, id){ return !!(target && (target.statusAtual === id || (target.volateis && target.volateis[id]))); }
  function applyStage(target, stat, delta, silent=false){
    const se = window.statStageEngine;
    if (!se || typeof se.aplicarEstagio !== 'function') return false;
    try { const r = se.aplicarEstagio(target, stat, delta, { silencioso: !!silent }); return !!(r && r.ok !== false && r.mudou !== false); } catch(_) { return false; }
  }
  function weatherId(){ try { return window.climaEngine?.get?.() || window.mapStatus?.id || null; } catch(_) { return null; } }
  function isWeather(ids){
    const w = String(weatherId()||'').toLowerCase();
    const arr = Array.isArray(ids) ? ids : [ids];
    return arr.some(x => {
      const s=String(x||'').toLowerCase();
      if (!s) return false;
      if (s===w) return true;
      if (s==='sunny' && (w==='sun' || w==='sunny' || w==='harsh_sun')) return true;
      if (s==='rain' && (w==='rain' || w==='rainy' || w==='heavy_rain')) return true;
      if (s==='sandstorm' && w==='sandstorm') return true;
      if (s==='hail' && (w==='hail' || w==='snow')) return true;
      if (s==='snow' && (w==='snow' || w==='hail')) return true;
      return false;
    });
  }
  function allActors(){
    const out=[]; const seen=new Set();
    for (const a of [window.player, ...(window.listaAliados||[]), ...(window.listaInimigos||[])]) {
      if (!a || seen.has(a)) continue; seen.add(a); out.push(a);
    }
    return out;
  }
  function foesOf(actor){
    if (!actor) return [];
    const player = window.player;
    const aliados = Array.isArray(window.listaAliados) ? window.listaAliados.filter(Boolean) : [];
    const inimigos = Array.isArray(window.listaInimigos) ? window.listaInimigos.filter(Boolean) : [];
    const isPlayerSide = actor === player || aliados.includes(actor);
    return (isPlayerSide ? inimigos : [player, ...aliados]).filter(a => a && !a.estaMorrendo);
  }
  function hasFoeInRange(actor, range){
    for (const f of foesOf(actor)) { const d=Math.max(Math.abs(actor.gridX-f.gridX), Math.abs(actor.gridY-f.gridY)); if (d<=range) return true; }
    return false;
  }

  // ========== API existente / compatibilidade ==========
  function pinchGolpe(atacante, tipoGolpePt) {
    const pinches = eventsOf(atacante, 'OnActions', 'PinchEvent');
    for (const e of pinches) {
      const el = tipoPt(e.PinchElement || e.Element);
      if (el && String(tipoGolpePt||'').toUpperCase() === String(el).toUpperCase() && hpFrac(atacante) <= (1/3)) return 2;
    }
    return 1;
  }

  function noGuard(atacante, alvo) {
    return has(atacante,'no_guard') || has(alvo,'no_guard');
  }

  function sturdySegura(alvo, hpAntes, dano) {
    if (!has(alvo,'sturdy')) return false;
    return Number(hpAntes) > 0 && Number(dano) >= Number(hpAntes);
  }

  // ========== BeforeStatusAdds / imunidades ==========
  function onBeforeStatusAdd(alvo, statusId, ctx={}){
    const id = intrinsicOf(alvo);
    if (!id) return { block:false };
    const sid = String(statusId||'').toLowerCase();
    // PreventStatusCheck data-driven
    for (const e of eventsOf(alvo,'BeforeStatusAdds','PreventStatusCheck')) {
      const blocked = String(e.StatusID||'').toLowerCase();
      if (blocked && blocked === sid) {
        if (!ctx.silencioso) log(`<b>${nome(alvo)}</b>: ${label(id)} impediu ${sid}!`);
        return { block:true, reason:id };
      }
    }
    // Fallbacks comuns
    if (id === 'immunity' && (sid==='poison' || sid==='poison_toxic')) return { block:true, reason:id };
    if (id === 'limber' && sid==='paralyze') return { block:true, reason:id };
    if ((id === 'insomnia' || id === 'vital_spirit') && (sid==='sleep' || sid==='yawning')) return { block:true, reason:id };
    if (id === 'water_veil' && sid==='burn') return { block:true, reason:id };
    if (id === 'magma_armor' && (sid==='freeze' || sid==='frozen')) return { block:true, reason:id };
    if (id === 'own_tempo' && sid==='confuse') return { block:true, reason:id };
    if (id === 'oblivious' && (sid==='in_love' || sid==='taunt')) return { block:true, reason:id };
    if (id === 'inner_focus' && sid==='flinch') return { block:true, reason:id };
    return { block:false };
  }

  // ========== Dano recebido (BeforeBeingHits / TargetElementEffects) ==========
  function modifyDamageTaken(defensor, atacante, dadosGolpe, tipoAtaquePt, dano, ctx={}){
    const id = intrinsicOf(defensor);
    const precheck = !!ctx.precheck;
    const el = moveElementCanon(dadosGolpe, tipoAtaquePt);
    const cat = moveCategory(dadosGolpe);
    if (!id) return { dano, absorbed:false, immune:false, msg:null };

    // Data-driven immunities/absorptions
    for (const e of eventsOf(defensor, null, 'TypeImmuneEvent')) {
      const eEl = tipoCanon(e.Element || e.ElementID);
      if (eEl && eEl === el) return { dano:0, absorbed:false, immune:true, msg:`${nome(defensor)} e imune!` };
    }
    for (const e of eventsOf(defensor, null, 'AbsorbElementEvent')) {
      const eEl = tipoCanon(e.Element || e.ElementID);
      // Many AbsorbElementEvent entries are in ElementNeededEvent wrappers; fallback by intrinsic id
      if (eEl && eEl === el && !precheck) heal(defensor, Math.max(1, Math.floor(hpMax(defensor)/4)));
      if (eEl && eEl === el) return { dano:0, absorbed:true, immune:true, msg:`${nome(defensor)} absorveu o golpe!` };
    }

    // Known intrinsic-specific immunities/absorptions
    if (id === 'levitate' && el === 'ground') return { dano:0, absorbed:false, immune:true, msg:`${nome(defensor)} levita!` };
    if (id === 'flash_fire' && el === 'fire') { if (!precheck && defensor) defensor.boostTipoFire = true; return { dano:0, absorbed:true, immune:true, msg:`${nome(defensor)} absorveu o fogo!` }; }
    if ((id === 'water_absorb' || id === 'dry_skin') && el === 'water') { if (!precheck) heal(defensor, Math.max(1, Math.floor(hpMax(defensor)/4))); return { dano:0, absorbed:true, immune:true, msg:`${nome(defensor)} absorveu a agua!` }; }
    if (id === 'volt_absorb' && el === 'electric') { if (!precheck) heal(defensor, Math.max(1, Math.floor(hpMax(defensor)/4))); return { dano:0, absorbed:true, immune:true, msg:`${nome(defensor)} absorveu eletricidade!` }; }
    if (id === 'lightning_rod' && el === 'electric') { if (!precheck) applyStage(defensor,'spAtk',1,true); return { dano:0, absorbed:true, immune:true, msg:`${nome(defensor)} atraiu o raio!` }; }
    if (id === 'sap_sipper' && el === 'grass') { if (!precheck) applyStage(defensor,'atk',1,true); return { dano:0, absorbed:true, immune:true, msg:`${nome(defensor)} absorveu o golpe de planta!` }; }
    if (id === 'motor_drive' && el === 'electric') { if (!precheck) applyStage(defensor,'spd',1,true); return { dano:0, absorbed:true, immune:true, msg:`${nome(defensor)} acelerou!` }; }

    if (precheck) return { dano, absorbed:false, immune:false, msg:null };
    if (dano <= 0) return { dano, absorbed:false, immune:false, msg:null };

    let mult = 1;
    for (const e of eventsOf(defensor,'BeforeBeingHits','MultiplyElementEvent')) {
      const eEl = tipoCanon(e.Element);
      if (eEl && eEl === el) {
        const n = Number(e.Numerator||1), d = Number(e.Denominator||1);
        if (d) mult *= n/d;
      }
    }
    if (id === 'dry_skin' && el === 'fire') mult *= 1.25;
    if ((id === 'filter' || id === 'solid_rock') && Number(ctx.efetividade) > 1) mult *= 0.75;
    if (id === 'multiscale' && hpAtual(defensor) >= hpMax(defensor)) mult *= 0.5;
    if (id === 'fur_coat' && cat === 1) mult *= 0.5;
    if (id === 'marvel_scale' && cat === 1 && defensor.statusAtual) mult *= 2/3;
    if (mult !== 1) {
      const ehBasico = Number(dadosGolpe && dadosGolpe.idGolpe) === 0;
      dano = ehBasico ? Math.floor(dano * mult) : Math.max(1, Math.floor(dano * mult));
    }
    return { dano, absorbed:false, immune:false, msg:null };
  }

  // ========== Dano causado (OnActions / damage mods) ==========
  function modifyDamageDealt(atacante, defensor, dadosGolpe, tipoAtaquePt, dano, ctx={}){
    const id = intrinsicOf(atacante);
    if (!id || dano <= 0) return { dano };
    const el = moveElementCanon(dadosGolpe, tipoAtaquePt);
    const cat = moveCategory(dadosGolpe);
    let mult = 1;
    if (id === 'huge_power' || id === 'pure_power') { if (cat === 1) mult *= 2; }
    if ((id === 'guts') && cat === 1 && atacante.statusAtual) mult *= 1.5;
    for (const e of eventsOf(atacante,'OnActions','PinchEvent')) {
      const eEl = tipoCanon(e.PinchElement || e.Element);
      if (eEl && eEl === el && hpFrac(atacante) <= 1/3) mult *= 2;
    }
    if (id === 'technician' && cat !== 3 && (Number(dadosGolpe?.basePower)||0) <= 60) mult *= 1.5;
    if (id === 'tinted_lens' && Number(ctx.efetividade) > 0 && Number(ctx.efetividade) < 1) mult *= 1.5;
    if (id === 'reckless' && ctx.recoil) mult *= 1.2;
    if (id === 'iron_fist' && dadosGolpe?.flags?.punch) mult *= 1.2;
    if (id === 'adaptability' && Number(ctx.stab) > 1) mult *= 5/4;
    if (atacante.boostTipoFire && el==='fire') mult *= 1.5;
    // Data-driven MultiplyCategoryEvent
    for (const e of eventsOf(atacante,'OnActions','MultiplyCategoryEvent')) {
      const ec = Number(e.Category);
      if (ec && ec === cat) {
        const n=Number(e.Numerator||1), d=Number(e.Denominator||1);
        if (d) mult *= n/d;
      }
    }
    if (mult !== 1) {
      const ehBasico = Number(dadosGolpe && dadosGolpe.idGolpe) === 0;
      dano = ehBasico ? Math.floor(dano * mult) : Math.max(1, Math.floor(dano * mult));
    }
    return { dano };
  }

  // ========== Precisao / evasao ==========
  function modifyAccuracy(atacante, alvo, dadosGolpe, acc){
    let a = Number(acc);
    if (!Number.isFinite(a)) a = 100;
    if (has(atacante,'no_guard') || has(alvo,'no_guard')) return 100;
    if (has(atacante,'compound_eyes')) a = Math.floor(a * 1.3);
    if (has(alvo,'sand_veil') && isWeather('sandstorm')) a = Math.floor(a * 0.8);
    if (has(alvo,'snow_cloak') && (isWeather('hail') || isWeather('snow'))) a = Math.floor(a * 0.8);
    if (has(alvo,'tangled_feet') && hasStatus(alvo,'confuse')) a = Math.floor(a * 0.5);
    return Math.max(1, a);
  }

  function canHit(atacante, alvo, dadosGolpe, tipoAtaquePt, ctx={}){
    const defId = intrinsicOf(alvo);
    const el = moveElementCanon(dadosGolpe, tipoAtaquePt);
    const cat = moveCategory(dadosGolpe);
    if (defId === 'soundproof' && (dadosGolpe?.flags?.sound || dadosGolpe?.soundBased)) return { ok:false, msg:`${nome(alvo)} bloqueou o som!` };
    if (defId === 'wonder_skin' && cat === 3 && (Number(dadosGolpe?.hitRate)||100) < 100) {
      if (Math.random() < 0.5) return { ok:false, msg:`${nome(alvo)} evitou com Wonder Skin!` };
    }
    for (const e of eventsOf(alvo,'TargetElementEffects','TypeImmuneEvent')) {
      const eEl = tipoCanon(e.Element || e.ElementID);
      if (eEl && eEl === el) return { ok:false, msg:`${nome(alvo)} e imune!` };
    }
    return { ok:true };
  }

  // ========== Contato / after being hit ==========
  function afterBeingHit(alvo, atacante, opcoes={}) {
    if (!alvo || !atacante) return;
    const contact = !(opcoes && opcoes.contact === false);
    const id = intrinsicOf(alvo);
    if (!id || id === 'none' || !contact) return;
    const dados = opcoes.dadosGolpe || {};
    if (id === 'static' && randChance(30)) { applyStatus(atacante,'paralyze',{silencioso:false}); return; }
    if (id === 'poison_point' && randChance(30)) { applyStatus(atacante,'poison',{silencioso:false}); return; }
    if (id === 'flame_body' && randChance(30)) { applyStatus(atacante,'burn',{silencioso:false}); return; }
    if (id === 'effect_spore' && randChance(30)) {
      const r = Math.random(); applyStatus(atacante, r<1/3?'poison':(r<2/3?'sleep':'paralyze'), {silencioso:false}); return;
    }
    if (id === 'cute_charm' && randChance(30)) { applyStatus(atacante,'in_love',{silencioso:false}); return; }
    if (id === 'rough_skin' || id === 'iron_barbs') { damage(atacante, Math.max(1, Math.floor(hpMax(atacante)/8)), alvo); return; }
    if (id === 'cursed_body' && randChance(30) && dados?.id != null) {
      atacante.disabledSkillId = Number(dados.id); atacante.disabledSkillTurns = 4;
      log(`<b>${nome(alvo)}</b>: Cursed Body desabilitou um golpe!`);
      return;
    }
    if (id === 'tangling_hair' && randChance(30)) { applyStage(atacante,'spd',-1,false); return; }
    if (id === 'weak_armor' && moveCategory(dados)===1) { applyStage(alvo,'def',-1,true); applyStage(alvo,'spd',2,true); return; }
    if (id === 'rattled' && ['dark','ghost','bug'].includes(moveElementCanon(dados, opcoes.tipoAtaquePt))) { applyStage(alvo,'spd',1,true); }
    if (id === 'color_change' && opcoes.tipoAtaquePt) { alvo.tiposElementais = [String(opcoes.tipoAtaquePt).toUpperCase()]; }
    // Pickpocket (canonico: HitCounterEvent + StealItemEvent, RequireContact/RequireDamage, 100%):
    // rouba o item equipado do atacante; seed_decoy tem prioridade (PriorityItem do dump).
    if (id === 'pickpocket' && !alvo.equipadoItem && !atacante.itemSticky) {
      const item = (atacante.equipadoItem === 'seed_decoy') ? 'seed_decoy' : atacante.equipadoItem;
      if (item) {
        atacante.equipadoItem = null;
        if (atacante.itemSticky) atacante.itemSticky = false;
        alvo.equipadoItem = item;
        log(`<b>${nome(alvo)}</b> roubou ${item} de <b>${nome(atacante)}</b>!`);
      }
    }
  }

  function tickEndTurn(actor){
    const id = intrinsicOf(actor);
    if (!id || !actor || actor.estaMorrendo) return;
    if (id === 'speed_boost') applyStage(actor,'spd',1,true);
    if (id === 'shed_skin' && actor.statusAtual && randChance(33)) {
      try { window.statusEngine?.removerStatus?.(actor, actor.statusAtual, {silencioso:false}); } catch(_) {}
    }
    if (id === 'hydration' && isWeather('rain') && actor.statusAtual) {
      try { window.statusEngine?.removerStatus?.(actor, actor.statusAtual, {silencioso:false}); } catch(_) {}
    }
    if (id === 'rain_dish' && isWeather('rain')) heal(actor, Math.max(1, Math.floor(hpMax(actor)/16)), true);
    if (id === 'ice_body' && (isWeather('hail')||isWeather('snow'))) heal(actor, Math.max(1, Math.floor(hpMax(actor)/16)), true);
    if (id === 'dry_skin' && isWeather('rain')) heal(actor, Math.max(1, Math.floor(hpMax(actor)/8)), true);
    if (id === 'dry_skin' && isWeather('sunny')) damage(actor, Math.max(1, Math.floor(hpMax(actor)/8)), null);
    if (id === 'solar_power' && isWeather('sunny')) damage(actor, Math.max(1, Math.floor(hpMax(actor)/8)), null);
    if (id === 'slush_rush' && (isWeather('hail')||isWeather('snow'))) applyStage(actor,'spd',1,true);
    // Moody (canonico: MoodyEvent em AfterBeingHits/AfterActions): +2 em um
    // atributo aleatorio e -1 em outro, entre ataque/defesa/especiais.
    if (id === 'moody' && window.statStageEngine && typeof window.statStageEngine.aplicarEstagio === 'function') {
      const stats = ['atk','def','spAtk','spDef'];
      const up = stats[Math.floor(Math.random()*stats.length)];
      const outras = stats.filter(s => s !== up);
      const down = outras[Math.floor(Math.random()*outras.length)];
      window.statStageEngine.aplicarEstagio(actor, up, 2, {});
      window.statStageEngine.aplicarEstagio(actor, down, -1, {});
    }
  }

  function tickRegenerator(alvo) {
    if (!alvo || alvo.estaMorrendo) return;
    if (!has(alvo,'regenerator')) return;
    const max = hpMax(alvo), hp = hpAtual(alvo);
    if (hp <= 0 || hp >= max) return;
    if (hasFoeInRange(alvo, 5)) return;
    heal(alvo, Math.max(1, Math.floor(max / 16)), false);
  }

  function tickNaturalCure(alvo) {
    if (!alvo || alvo.estaMorrendo) return;
    if (!has(alvo,'natural_cure')) return;
    const max = hpMax(alvo), hp = hpAtual(alvo);
    if (hp < max) return;
    if (alvo.statusAtual && window.statusEngine?.removerStatus) {
      window.statusEngine.removerStatus(alvo, alvo.statusAtual, { silencioso: false });
    }
  }

  // Hooks de turno do PMDO (OnTurnEnds/OnTurnStarts). Mantidos em um unico
  // ponto para que o coordenador de turnos nao replique efeitos de clima.
  function onTurnEnds(actor, ctx={}){
    if (!actor || actor.estaMorrendo) return;
    // tickEndTurn ja cobre Dry Skin em 1/8, Slush Rush e os demais eventos de
    // clima/fim de rodada; nao repetir aqui.
    tickEndTurn(actor);
    tickRegenerator(actor);
  }

  function onTurnStarts(actor, ctx={}){
    if (!actor || actor.estaMorrendo) return;
    tickNaturalCure(actor);
  }

  function onMoveUsed(atacante, dadosGolpe, alvo){
    const id = intrinsicOf(atacante);
    if (!id) return;
    if (id === 'poison_touch' && randChance(30) && alvo && !alvo.estaMorrendo && isContact(dadosGolpe,{})) {
      applyStatus(alvo,'poison',{silencioso:false});
    }
  }

  function onFoeFainted(atacante, alvo){
    const id = intrinsicOf(atacante); if (!id) return;
    if (id === 'moxie') applyStage(atacante,'atk',1,false);
    if (id === 'beast_boost') applyStage(atacante,'atk',1,true);
  }

  function onBeforeStatStage(alvo, stat, delta, ctx={}){
    const id = intrinsicOf(alvo); if (!id) return { block:false };
    if (delta < 0) {
      if (id === 'keen_eye' && String(stat)==='acc') return { block:true, reason:id };
      if (id === 'hyper_cutter' && String(stat)==='atk') return { block:true, reason:id };
      if (id === 'big_pecks' && String(stat)==='def') return { block:true, reason:id };
      if (id === 'clear_body' || id === 'white_smoke' || id === 'full_metal_body') return { block:true, reason:id };
      // Data-driven StatChangeCheck
      for (const e of eventsOf(alvo,'BeforeStatusAdds','StatChangeCheck')) {
        if (e.Boost === false) return { block:true, reason:id };
      }
    }
    return { block:false };
  }

  function onStatStageChanged(alvo, stat, delta, antes, depois, ctx={}){
    const id = intrinsicOf(alvo); if (!id) return;
    if (delta < 0) {
      if (id === 'defiant') applyStage(alvo,'atk',2,!!ctx.silencioso);
      if (id === 'competitive') applyStage(alvo,'spAtk',2,!!ctx.silencioso);
    }
  }

  function preventsCrit(alvo){ const id=intrinsicOf(alvo); return id==='battle_armor' || id==='shell_armor'; }
  function isImmuneToCrit(alvo){ return preventsCrit(alvo); }
  function blocksRecoil(atacante){ return has(atacante,'rock_head') || has(atacante,'magic_guard'); }
  function ignoresWeatherDamage(actor){ return has(actor,'magic_guard') || has(actor,'overcoat'); }

  function speedMultiplier(actor){
    const id = intrinsicOf(actor);
    let m = 1;
    if (id === 'swift_swim' && isWeather('rain')) m *= 2;
    if (id === 'chlorophyll' && isWeather('sunny')) m *= 2;
    if (id === 'sand_rush' && isWeather('sandstorm')) m *= 2;
    if (id === 'slush_rush' && (isWeather('hail')||isWeather('snow'))) m *= 2;
    if (id === 'unburden' && actor._unburdenActive) m *= 2;
    if (id === 'quick_feet' && actor.statusAtual) m *= 1.5;
    return m;
  }

  // Prankster (canonico: CategoryAddRangeEvent Category=3 Range=2): +2 no
  // alcance dos moves de status (categoria 3 do dump).
  function statusRangeBonus(actor){ return has(actor,'prankster') ? 2 : 0; }

  // Expose for debugging / future hooks
  return {
    intrinsicOf, has, dataOf, eventsOf, label,
    pinchGolpe, noGuard, sturdySegura,
    onBeforeStatusAdd,
    modifyDamageTaken, modifyDamageDealt, modifyAccuracy, canHit,
    afterBeingHit,
    tickEndTurn, tickRegenerator, tickNaturalCure,
    onTurnEnds, onTurnStarts,
    onMoveUsed, onFoeFainted,
    onBeforeStatStage, onStatStageChanged,
    preventsCrit, isImmuneToCrit, blocksRecoil, ignoresWeatherDamage, speedMultiplier,
    statusRangeBonus,
  };
})();