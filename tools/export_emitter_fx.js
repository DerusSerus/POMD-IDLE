// Exportador rico de FX/SFX — extrai ACTION fx E EXPLOSÉM FX por golpe
// Uso: node tools/export_emitter_fx.js
//
// Saída: data/skills_emitter_fx.json
// Saída: data/skill_stats_auto.json
// Saída: data/skill_stats_auto_data.js (window.SKILLS_AUTO)

const fs = require('fs');
const path = require('path');

const SRC = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Skill';
const DEST = path.join(__dirname, '..', 'data', 'skills_emitter_fx.json');
const DEST_STATS_JSON = path.join(__dirname, '..', 'data', 'skill_stats_auto.json');
const DEST_STATS_JS = path.join(__dirname, '..', 'data', 'skill_stats_auto_data.js');

// Overrides visuais aprovados pelo dono do jogo — persistem a regeneração.
// Arremessos físicos (ThrowAction): a pose canônica é Rotate (42) — o corpo
// gira para soltar o objeto (confirmado no PMDO em Rock Throw, Barrage,
// Leech Seed etc.).
// 198 Bone Rush: pose canônica Rotate (42) e o osso Bonemarang voando do
// atacante até o alvo, um disparo por strike do multi-hit.
const OVERRIDES_ANIM_FRAME = {
    73: 42,  // Leech Seed
    88: 42,  // Rock Throw
    121: 42, // Egg Bomb
    124: 42, // Sludge
    135: 42, // Soft-Boiled
    140: 42, // Barrage
    188: 42, // Sludge Bomb
    198: 42, // Bone Rush
    402: 42, // Seed Bomb
    426: 42, // Mud Bomb
    443: 7, // Magnet Bomb
    446: 42  // Stealth Rock
};
// Overrides de hitbox: 198 Bone Rush arremessa o osso em arco (ThrowAction),
// alcance 3 (Range do PMDO) e 5 strikes canônicos.
const OVERRIDES_HITBOX = {
    198: { hitboxType: 'ThrowAction', range: 3, strikes: 5 },
    18: { targetAlignments: 4 } // Whirlwind: só afeta oponentes (decisão do dono do jogo — ver CHANGELOG 2026-11-15)
};
const OVERRIDES_FX = {
    198: {
        actionType: 42,
        stream: {
            animIndex: 'Bonemarang',
            animType: 'ParticleAnim',
            frameTime: 3,
            alpha: 255,
            layer: 2,
            locHeight: 0,
            useDest: false,
            shots: 5,
            burstTime: 22,
            startDistance: 16,
            endDiff: 0
        }
    }
};

function summarizeEmitter(node, parentUseDest, parentCycles, parentTotalTime, parentOverlay, parentLocHeight, parentOffset, parentLayer, parentGatherCtx, parentBursts, parentBurstTime, parentMoveToCtx, parentAnimDir) {
    if (!node || typeof node !== 'object') return null;
    // Folha com AnimIndex (ParticleAnim / ColumnAnim leaf)
    if (node.AnimIndex) {
        const anim = node.Anim || node; // ColumnAnim embrulha Anim dentro
        // AnimIndex pode vir dentro de ColumnAnim.Anim, ParticleAnim.Anim, ou nó mais externo
        const aAnimIndex = node.AnimIndex || (node.Anim && node.Anim.AnimIndex);
        const aT = (node.$type && node.$type.split(',')[0].trim());
        // UseDest pode vir na folha OU no pai (SingleEmitter/ColumnAnim/etc.).
        // Padrão do PMDO: false (636 × 19) — spawn no origin/atacante, não no alvo.
        let useDest = parentUseDest;
        if (node.UseDest !== undefined) useDest = !!node.UseDest;
        if (useDest === undefined) useDest = false;
        // Cycles e TotalTime: no PMDO ficam no nó da Anim (StaticAnim/ParticleAnim/ColumnAnim) que embrulha a AnimIndex.
        // Passados para cá pelos walkEmitters.
        const cycles = parentCycles != null ? parentCycles : (node.Cycles != null ? Number(node.Cycles) : 1);
        const totalTime = parentTotalTime != null ? parentTotalTime : (node.TotalTime != null ? Number(node.TotalTime) : 0);
        // LocHeight e Offset também ficam no nó do emitter pai (SingleEmitter com LocHeight=24, por ex.) —
        // o nó mais próximo vence (folha > pai mais interno > pai externo).
        const locHeight = (node.LocHeight !== undefined) ? Number(node.LocHeight)
            : (parentLocHeight != null ? parentLocHeight : 0);
        const offset = (node.Offset !== undefined) ? Number(node.Offset)
            : (parentOffset != null ? parentOffset : 0);
        return {
            animIndex: aAnimIndex || null,
            animType: aT || (node.Anim && node.Anim.$type ? node.Anim.$type.split(',')[0].trim() : 'ParticleAnim'),
            frameTime: (anim.FrameTime ?? node.FrameTime ?? 1) | 0,
            startFrame: (anim.StartFrame ?? node.StartFrame ?? -1) | 0,
            endFrame: (anim.EndFrame ?? node.EndFrame ?? -1) | 0,
            alpha: (anim.Alpha ?? node.Alpha ?? 255) | 0,
            // AnimDir do dump: -1 (ou indefinido) = usa a direcao do ator; outro valor = direcao absoluta da particle
            animDir: (node.AnimDir !== undefined && node.AnimDir !== null) ? Number(node.AnimDir)
                : (anim && anim.AnimDir !== undefined && anim.AnimDir !== null) ? Number(anim.AnimDir)
                : (parentAnimDir != null ? Number(parentAnimDir) : -1),
            layer: (node.Layer ?? parentLayer ?? 2) | 0,
            useDest: !!useDest,
            offset: (offset | 0),
            locHeight: (locHeight | 0),
            cycles: cycles,
            totalTime: totalTime,
            overlay: parentOverlay || undefined,
            bursts: parentBursts,
            burstTime: parentBurstTime,
            ...(parentGatherCtx || {}),
            ...(parentMoveToCtx || {})
        };
    }
    return null;
}

function isFiniteOverlay(node) {
    return node && !!node.$type && node.$type.includes('FiniteOverlayEmitter');
}

function readOverlay(node) {
    if (!isFiniteOverlay(node)) return null;
    const M = node.Movement || {};
    return {
        isOverlay: true,
        movementX: Number(M.X) || 0,
        movementY: Number(M.Y) || 0,
        repeatX: !!node.RepeatX,
        repeatY: !!node.RepeatY,
        totalTime: Number(node.TotalTime) || 60,
        layer: Number(node.Layer) || 0,
        fadeIn: Number(node.FadeIn) || 0,
        fadeOut: Number(node.FadeOut) || 0,
        color: node.Color || null
    };
}

function* walkEmitters(node, parentUseDest = undefined, parentCycles = null, parentTotalTime = null, parentOverlay = null, parentLocHeight = null, parentOffset = null, parentLayer = undefined, parentGatherCtx = undefined, parentBursts = null, parentBurstTime = null, parentMoveToCtx = null, parentAnimDir = null) { // MoveTo/AnimDir: contexto herdado
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
        for (const v of node) { const myParentAnimDir = parentAnimDir; yield* walkEmitters(v, parentUseDest, parentCycles, parentTotalTime, parentOverlay, parentLocHeight, parentOffset, parentLayer, parentGatherCtx, parentBursts, parentBurstTime, parentMoveToCtx, myParentAnimDir); }
        return;
    }
    const myParentUseDest = (node.UseDest !== undefined) ? node.UseDest : parentUseDest;
    const myParentCycles = (node.Cycles !== undefined && node.Cycles !== null) ? Number(node.Cycles) : parentCycles;
    const myParentTotalTime = (node.TotalTime !== undefined && node.TotalTime !== null) ? Number(node.TotalTime) : parentTotalTime;
    const myParentLocHeight = (node.LocHeight !== undefined) ? Number(node.LocHeight) : parentLocHeight;
    const myParentOffset = (node.Offset !== undefined) ? Number(node.Offset) : parentOffset;
    // Layer (DrawLayer canônico): fica no nó do emitter raiz (SingleEmitter etc.), não na folha AnimIndex.
    // Propagar para a folha, como UseDest/Cycles — senão tudo volta para o padrão 2 (Middle).
    const myParentLayer = (node.Layer !== undefined) ? Number(node.Layer) : parentLayer;
 // RepeatEmitter (canonico RogueEssence): repete o burst N vezes com intervalo BurstTime (ticks).
 // Propaga o contexto ate a folha.
    const myParentBursts = (node.Bursts !== undefined && node.Bursts !== null) ? Number(node.Bursts) : parentBursts;
    const myParentBurstTime = (node.BurstTime !== undefined && node.BurstTime !== null) ? Number(node.BurstTime) : parentBurstTime;
    // FiniteGatherEmitter (canonico RogueEssence/PMDO): as particulas nascem no alvo e viajam
    // ate o Destination (UseDest: true → caster) em TravelTime ticks. Propaga o contexto ate a folha.
    // AnimDir do dump: -1 (ou indefinido) = direcao do ator; outro = direcao absoluta da particle.
    const myParentAnimDir = (node.AnimDir !== undefined && node.AnimDir !== null) ? Number(node.AnimDir) : parentAnimDir;
    // MoveToEmitter (canonico RogueEssence/PMDO): a folha herda altura/offset/tempo do no pai.
    const ehMoveTo = String(node.$type || '').includes('MoveToEmitter') || String(node.$type || '').includes('MoveToDirEmitter');
    const myMoveToCtx = ehMoveTo ? {
        emitterType: 'MoveTo',
        heightStart: Number(node.HeightStart || 0),
        heightEnd: Number(node.HeightEnd || 0),
        moveTime: Number(node.MoveTime || 0),
        lingerStart: Number(node.LingerStart || 0),
        lingerEnd: Number(node.LingerEnd || 0),
        offsetStart: { x: Number((node.OffsetStart && node.OffsetStart.X) || 0), y: Number((node.OffsetStart && node.OffsetStart.Y) || 0) },
        offsetEnd: { x: Number((node.OffsetEnd && node.OffsetEnd.X) || 0), y: Number((node.OffsetEnd && node.OffsetEnd.Y) || 0) },
        locHeight: Number(node.LocHeight || 0)
    } : parentMoveToCtx;
    const ehGather = String(node.$type || '').includes('FiniteGatherEmitter');
    const myGatherCtx = ehGather ? {
        gather: true,
        travelTime: Number(node.TravelTime) || 30,
        bursts: Number(node.Bursts) || 1,
        particlesPerBurst: Number(node.ParticlesPerBurst) || 1,
        burstTime: Number(node.BurstTime) || 0,
        startDistance: Number(node.StartDistance) || 0,
        endDistance: Number(node.EndDistance) || 0,
        startVariance: Number(node.StartVariance) || 0
    } : parentGatherCtx;
    const myOverlay = isFiniteOverlay(node) ? readOverlay(node) : parentOverlay;
    const s = summarizeEmitter(node, myParentUseDest, myParentCycles, myParentTotalTime, myOverlay, myParentLocHeight, myParentOffset, myParentLayer, myGatherCtx, myParentBursts, myParentBurstTime, myMoveToCtx, myParentAnimDir);
    if (s) {
        yield s;
        if (s.emitterType === 'MoveTo') return;
    }
    // BetweenEmitter (canonico RogueEssence/PMDO): AnimBack desenha ATRAS dos atores
    // (DrawLayer.Back = 1) e AnimFront NA FRENTE (Middle = 2) — a regra vem do no,
    // nao de um Layer explicito (o megahorn.json canonico nao traz Layer).
    const ehBetween = String(node.$type || '').includes('BetweenEmitter');
    for (const [k, v] of Object.entries(node)) {
        if (!v || typeof v !== 'object') continue;
        let camadaFilha = myParentLayer;
        if (ehBetween) {
            if (k === 'AnimBack') camadaFilha = 1;
            else if (k === 'AnimFront') camadaFilha = 2;
        }
        yield* walkEmitters(v, myParentUseDest, myParentCycles, myParentTotalTime, myOverlay, myParentLocHeight, myParentOffset, camadaFilha, myGatherCtx, myParentBursts, myParentBurstTime, myMoveToCtx, myParentAnimDir);
    }
}
const out = {};
const skillStats = {};
let total = 0, semFx = 0, falhou = 0;

for (const f of fs.readdirSync(SRC).filter(x => x.endsWith('.json'))) {
    let obj;
    try {
        obj = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^\uFEFF/, '')).Object;
    } catch (e) { falhou++; continue; }
    total++;
    const id = obj.IndexNum;
    const hb = obj.HitboxAction || {};
    const explosion = obj.Explosion || {};

    // Coletar emitters de: TileEmitter, Emitters aninhados em PreActions/ActionFX/Explosion.TileEmitter
    const preActions = [];
    for (const pa of (hb.PreActions || [])) {
        const emitters = [...walkEmitters(pa.Emitter)].filter(Boolean);
        preActions.push({
            delay: (pa.Delay ?? 0) | 0,
            absoluteDelay: !!pa.AbsoluteDelay,
            sound: pa.Sound || null,
            emitters
        });
    }

    // Cancela stream fantasma: EmptyShootingEmitter é canônico de "disparo vazio"
    // (sem partícula na trajetória — a animação vem do Anim do ator ou do HitFX)
    const streamEmitter = hb.StreamEmitter || (hb.Emitter && hb.Emitter.$type && /StreamEmitter/.test(hb.Emitter.$type) && !/EmptyShootingEmitter/.test(hb.Emitter.$type) ? hb.Emitter : null);
    const streamEhVazio = streamEmitter && /EmptyShootingEmitter/.test(streamEmitter.$type || '');
    const streaming = (() => {
        if (!streamEmitter || streamEhVazio) return null;
        // StreamEmitter embrulha array de ParticleAnim { Anim: { AnimIndex, ... } }
        const anims = [...walkEmitters(streamEmitter.Anims || [])].filter(Boolean);
        return {
            animIndex: anims[0] ? anims[0].animIndex : null,
            animType: anims[0] ? anims[0].animType : null,
            frameTime: anims[0] ? anims[0].frameTime : 2,
            // StartFrame/EndFrame canonicos de StreamEmitter.Anims[].Anim
            // (ex.: Aromatherapy usa 3..30). Sem isso a particle nasce no frame 0.
            startFrame: anims[0] ? anims[0].startFrame : -1,
            endFrame: anims[0] ? anims[0].endFrame : -1,
            alpha: anims[0] ? anims[0].alpha : 255,
            layer: streamEmitter.Layer ?? 2,
            locHeight: streamEmitter.LocHeight ?? 0,
            useDest: anims[0] ? !!anims[0].useDest : false,
            shots: streamEmitter.Shots ?? 1,
            burstTime: streamEmitter.BurstTime ?? 5,
            startDistance: streamEmitter.StartDistance ?? 8,
            endDiff: streamEmitter.EndDiff ?? 0
        };
    })();

    const explosionFx = explosion.ExplodeFX || {};
    const explosionEmitters = [...walkEmitters(explosionFx.Emitter || [])].filter(Boolean);
    const explosionTileEmitters = [...walkEmitters(explosion.TileEmitter || [])].filter(Boolean);
    const explosionDirectEmitters = [...walkEmitters(explosion.Emitter || [])].filter(Boolean);
    const explosionEmittersDelay = (explosionFx.Delay != null ? Number(explosionFx.Delay) : 0) | 0;
    // Prioridade para anim principal: ExplodeFX.Emitter > TileEmitter > Explosion.Emitter
    const animation = explosionEmitters[0] || explosionTileEmitters[0] || explosionDirectEmitters[0] || null;

    // ChargeOrReleaseEvent (skills de dois turnos): turno 1 aplica o status de carga e
    // toca o FX de carga (o ataque não acontece); turno 2 executa a skill de verdade e
    // remove o status (RemoveOnActionEvent). Extrair o conteudo completo do evento.
    // Fica em Data.BeforeTryActions, não em HitboxAction.
    let charge = null;
    const dataObj = obj.Data || {};
    const antesObj = dataObj.BeforeTryActions || [];
    const chargeEntry = (Array.isArray(antesObj) ? antesObj : []).find(a => a && a.Value && a.Value['$type'] && (a.Value['$type'].includes('ChargeOrReleaseEvent') || a.Value['$type'].includes('BideOrReleaseEvent') || a.Value['$type'].includes('WatchOrStrikeEvent')));
    if (chargeEntry && chargeEntry.Value) {
        const ev = chargeEntry.Value;
        const evtType = ev['$type'] ? String(ev['$type']).split(',')[0].split('.').pop() : 'ChargeOrReleaseEvent';
        const chb = ev.HitboxAction || {};
        const chActionFx = chb.ActionFX || null;
        const introEmitter = ev.IntroEmitter || null;
        const introEmitters = introEmitter ? [...walkEmitters(introEmitter)].filter(Boolean) : [];
        const chEmitters = chActionFx ? [...walkEmitters(chActionFx.Emitter || [])].filter(Boolean) : [];
        const chPreActions = (chb.PreActions || []).map(pa => ({
            delay: (pa.Delay ?? 0) | 0,
            absoluteDelay: !!pa.AbsoluteDelay,
            sound: pa.Sound || null,
            emitters: [...walkEmitters(pa.Emitter || [])].filter(Boolean)
        })).filter(pa => pa.sound || pa.emitters.length);
        charge = {
            chargeStatus: ev.ChargeStatus || null,
            eventType: evtType,
            chargeHitboxType: chb['$type'] ? String(chb['$type']).split(',')[0].split('.').pop() : (introEmitter ? 'IntroEmitter' : null),
            chargePose: (chb.CharAnimData && chb.CharAnimData.ActionType != null) ? Number(chb.CharAnimData.ActionType)
                : (chb.CharAnim !== undefined && chb.CharAnim !== null) ? Number(chb.CharAnim) : 43,
            chargePreActions: chPreActions,
            actionFx: chActionFx ? {
                sound: chActionFx.Sound || null,
                delay: (chActionFx.Delay ?? 0) | 0,
                absoluteDelay: !!chActionFx.AbsoluteDelay,
                emitters: chEmitters
            } : (introEmitter ? {
                sound: ev.IntroSound || null,
                delay: 0,
                absoluteDelay: false,
                emitters: introEmitters
            } : null)
        };
    }

    const dataSection = obj.Data || {};
    const hitFx = dataSection.HitFX || null;
    const hitFxSound = hitFx && hitFx.Sound ? hitFx.Sound : null;
    const hitFxEmitters = hitFx && hitFx.Emitter ? [...walkEmitters(hitFx.Emitter)].filter(Boolean) : [];
    const breakoutFx = dataSection.BreakthroughFX || null;
    const breakoutFxSound = breakoutFx && breakoutFx.Sound ? breakoutFx.Sound : null;
    const breakoutFxEmitters = breakoutFx && breakoutFx.Emitter ? [...walkEmitters(breakoutFx.Emitter)].filter(Boolean) : [];

    // BotsCriticalEvent: habilidades com alta chance de critico (AddCrit > 0).
    // Implementado no nosso combate.js: cada AddCrit dobra a chance critica base.
    let critBoost = 0;
    for (const entry of (dataSection.OnActions || [])) {
        const ev = entry && entry.Value;
        if (ev && String(ev.$type || '').includes('BoostCriticalEvent')) {
            critBoost += (Number(ev.AddCrit) || 1);
        }
    }
    // AdditionalEffectState + AdditionalEvent (interpretador generico) —
    // extrai os dados do efeito secundario do golpe (chance e baseEvents)
    // para o motor implementar sozinho, sem precisar de codificacao manual.
    // Só StatusBattleEvent e StatusStackBattleEvent são interpretados; outros
    // BaseEvents ficam de fora do interpretador (implementar caso a caso).
    const onHits = (dataSection.OnHits || []);
    const envelope = onHits.find(h => h && h.Key && h.Key.str && h.Key.str[0] === 0);
    let additionalEffect = null;
    if (envelope && envelope.Value) {
        const val = envelope.Value;
        const valType = String(val.$type || '');
        if (valType.includes('AdditionalEvent')) {
            const stateChance = (dataSection.SkillStates || [])
                .find(s => s && String(s.$type || '').includes('AdditionalEffectState'));
            const effectChance = stateChance && stateChance.EffectChance !== undefined
                ? (Number(stateChance.EffectChance) || 100)
                : 100;
            const baseEvents = [];
            for (const base of (val.BaseEvents || [])) {
                if (!base) continue;
                const short = String(base.$type || '').split(',')[0].split('.').pop();
                if (short === 'StatusBattleEvent' || short === 'StatusStackBattleEvent') {
                    baseEvents.push({
                        type: short,
                        StatusID: base.StatusID || null,
                        Stack: base.Stack !== undefined ? Number(base.Stack) : null,
                        AffectTarget: base.AffectTarget !== undefined ? !!base.AffectTarget : true
                    });
                }
            }
            additionalEffect = { effectChance, baseEvents, targetAlignments: (hb && typeof hb.TargetAlignments === 'number') ? hb.TargetAlignments : 4 };
        }
    }

    const actionFxSound = hb.ActionFX && hb.ActionFX.Sound ? hb.ActionFX.Sound : null;
    // hb.Emitter canônico de "ação visual que desce sobre o alvo" (MoveToEmitter;
    // só 4 skills no dump: Crush Grip 462 (Crush_Grip_Hand), Gigaton Hammer 893 (Gigaton_Hammer_PMDO),
    // Hammer Arm 359 (Hammer_Arm_Fist), Stomp 23 (Print_Foot)). Não é StreamEmitter —
    // entra como actionFx (a própria ação), tocando no alvo.
    const hbMoveToEmitter = (hb.Emitter && hb.Emitter.$type && /MoveTo(?:Dir)?Emitter/.test(String(hb.Emitter.$type)))
        ? hb.Emitter : null;
    const actionFxEmitters = [
        ...(hb.ActionFX ? [...walkEmitters(hb.ActionFX.Emitter || [])].filter(Boolean) : []),
        ...(hbMoveToEmitter ? [...walkEmitters(hbMoveToEmitter)].filter(Boolean) : [])
    ];

    const hasAnything = (actionFxSound || actionFxEmitters.length || preActions.length || streaming || explosionEmitters.length || explosionTileEmitters.length || animation || hitFxSound || hitFxEmitters.length || breakoutFxSound || breakoutFxEmitters.length);
    if (!hasAnything) semFx++;

    // TileFX: TileEmitter (Lightning de Shock Wave/Thunder) + Attach/CircleSquareArea emitters
    // — colunas de luz que caem nos tiles atingidos (AttachAreaEmitter do Thunderbolt / Column_* do Aurora)
    const tileFxEmitters = [];
    const hbEmitter = hb.Emitter;
    if (hbEmitter) {
        const et = String(hbEmitter.$type || '');
        if (et.includes('SingleEmitter') && hbEmitter.Anim && hbEmitter.Anim.Anim && hbEmitter.Anim.Anim.AnimIndex) {
            // SingleEmitter: dump embrulha AnimIndex dentro de `Anim` como {AnimIndex, FrameTime} quando o nó é ParticleAnim; senão dentro de {Anim: {AnimIndex}} quando é StaticAnim
            const idx = (hbEmitter.Anim.Anim && hbEmitter.Anim.Anim.AnimIndex) || hbEmitter.Anim.AnimIndex;
            tileFxPushRaw(hbEmitter.Anim, idx, hbEmitter.UseDest ?? false, hbEmitter.Layer ?? 2, hbEmitter.LocHeight ?? 0);
        } else if (et.includes('BetweenEmitter')) {
            for (const key of ['AnimBack', 'AnimFront']) {
                const wrap = hbEmitter[key];
                const anim = wrap && wrap.Anim;
                if (!anim) continue;
                const idx = (anim.Anim && anim.Anim.AnimIndex) || anim.AnimIndex;
                if (idx) tileFxPushRaw(anim, idx, hbEmitter.UseDest ?? false, (key === 'AnimBack') ? 1 : 2, hbEmitter.LocHeight ?? 0);
            }
        }
    }
    function tileFxPushRaw(animRef, idx, useDest, layer, locHeightPai, extra) {
        if (!idx) return;
        const source = animRef.Anim || animRef;
        // LocHeight: o nó mais próximo vence (folha > wrapper Anim > pai emitter)
        const lh = (source && source.LocHeight !== undefined) ? Number(source.LocHeight)
            : (animRef && animRef.LocHeight !== undefined) ? Number(animRef.LocHeight)
            : (locHeightPai != null ? locHeightPai : 0);
        tileFxEmitters.push({
            animIndex: idx,
            animType: 'StaticAnim',
            frameTime: (source.FrameTime ?? 3) | 0,
            startFrame: (source.StartFrame ?? -1) | 0,
            endFrame: (source.EndFrame ?? -1) | 0,
            alpha: (source.Alpha ?? 255) | 0,
            layer: (layer ?? 2) | 0,
            useDest: !!useDest,
            offset: 0,
            locHeight: (Number.isFinite(lh) ? lh : 0) | 0,
            cycles: (animRef.Cycles != null ? Number(animRef.Cycles) : (source.Cycles != null ? Number(source.Cycles) : 1)),
            totalTime: (animRef.TotalTime != null ? Number(animRef.TotalTime) : (source.TotalTime != null ? Number(source.TotalTime) : 0)),
            overlay: (typeof isFiniteOverlay === 'function' && typeof readOverlay === 'function' && isFiniteOverlay(animRef)) ? readOverlay(animRef) : undefined,
            ...(extra || {})
        });
    }
    function meleePush(wrapper, useDest, layer) {
        const anim = wrapper && wrapper.Anim;
        if (!anim) return;
        tileFxPushRaw(anim, (anim.Anim && anim.Anim.AnimIndex) || anim.AnimIndex, useDest, layer);
    }

    // TileEmitter: BetweenEmitter (Rock Tomb) e FiniteGatherEmitter (Absorb/Giga Drain — partículas baixadas no alvo)
    const tileEm = hb.TileEmitter;
    if (tileEm) {
        const te = String(tileEm.$type || '');
        if (te.includes('BetweenEmitter')) {
            for (const key of ['AnimBack', 'AnimFront']) {
                const wrap = tileEm[key];
                const anim = wrap && wrap.Anim;
                const idx = anim && ((anim.Anim && anim.Anim.AnimIndex) || anim.AnimIndex);
                if (idx) tileFxPushRaw(anim, idx, true, (key === 'AnimBack') ? 1 : 2, tileEm.LocHeight ?? 0);
            }
        } else if (te.includes('FiniteGatherEmitter')) {
            // Canônico FiniteGatherEmitter (Absorb/Giga Drain/...): partículas nascem no
            // Origin (alvo) e viajam até o Destination (caster) em TravelTime ticks.
            const gather = {
                gather: true,
                travelTime: Number(tileEm.TravelTime) || 30,
                bursts: Number(tileEm.Bursts) || 1,
                particlesPerBurst: Number(tileEm.ParticlesPerBurst) || 1,
                burstTime: Number(tileEm.BurstTime) || 0,
                startDistance: Number(tileEm.StartDistance) || 0,
                endDistance: Number(tileEm.EndDistance) || 0,
                startVariance: Number(tileEm.StartVariance) || 0
            };
            for (const a of (tileEm.Anims || [])) {
                const idx = a && a.AnimIndex;
                if (idx) tileFxPushRaw(a, idx, true, tileEm.Layer ?? 2, tileEm.LocHeight ?? 0, gather);
            }
        } else if (te.includes('SingleEmitter')) {
            const a = tileEm.Anim;
            const idx = a && ((a.Anim && a.Anim.AnimIndex) || a.AnimIndex);
            // UseDest e um campo do SingleEmitter (ex.: thunder.json:83 = false).
            // O fixo em true fazia o TileFX cair no caster em vez do alvo.
            const useDest = (a && a.UseDest !== undefined) ? !!a.UseDest : (tileEm.UseDest ?? false);
            if (idx) tileFxPushRaw(a, idx, useDest, 2, tileEm.LocHeight ?? 0);
        }
    }
    // IntroFX da explosao (sequencia com delays, ex.: Draco Meteor meteoro caindo)
    const explosionIntroFx = (Array.isArray(explosion.IntroFX) ? explosion.IntroFX : []).map(fx => ({
        delay: (fx.Delay ?? 0) | 0,
        absoluteDelay: !!fx.AbsoluteDelay,
        sound: fx.Sound || null,
        emitters: fx.Emitter ? [...walkEmitters(fx.Emitter)].filter(Boolean) : []
    })).filter(fx => fx.sound || fx.emitters.length);

    // CircleSquareAreaEmitter no hitbox: area de particulas (sprinkle) canonica
    let actionAreaFx = null;
    const hbEmitterNode = hb.Emitter;
    if (hbEmitterNode && String(hbEmitterNode.$type || '').includes('CircleSquareAreaEmitter')) {
        const anims = [...walkEmitters(hbEmitterNode)].filter(Boolean);
        if (anims.length) {
            actionAreaFx = {
                anims: anims.map(a => a.animIndex).filter(Boolean),
                frameTimes: anims.map(a => (a.frameTime || 2)),
                alphas: anims.map(a => (a.alpha != null ? a.alpha : 255)),
                particlesPerTile: Number(hbEmitterNode.ParticlesPerTile) || 1,
                rangeDiff: Number(hbEmitterNode.RangeDiff) || 0,
                locHeight: Number(hbEmitterNode.LocHeight) || 0,
                layer: Number(hbEmitterNode.Layer) || 2,
                range: Number(hb.Range) || 1,
                hitArea: Number(hb.HitArea) || 0,
                totalTime: Number(hbEmitterNode.Anims && hbEmitterNode.Anims[0] && hbEmitterNode.Anims[0].TotalTime) || 60,
                cycles: Number(hbEmitterNode.Anims && hbEmitterNode.Anims[0] && hbEmitterNode.Anims[0].Cycles) || 1
            };
        }
    }

    // CircleSquareAreaEmitter na explosao (ex.: Draco Meteor)
    let explosionAreaFx = null;
    const exEmitterNode = explosion.Emitter;
    if (exEmitterNode && String(exEmitterNode.$type || '').includes('CircleSquareAreaEmitter')) {
        const anims = [...walkEmitters(exEmitterNode)].filter(Boolean);
        if (anims.length) {
            explosionAreaFx = {
                anims: anims.map(a => a.animIndex).filter(Boolean),
                frameTimes: anims.map(a => (a.frameTime || 2)),
                alphas: anims.map(a => (a.alpha != null ? a.alpha : 255)),
                particlesPerTile: Number(exEmitterNode.ParticlesPerTile) || 1,
                rangeDiff: Number(exEmitterNode.RangeDiff) || 0,
                locHeight: Number(exEmitterNode.LocHeight) || 0,
                layer: Number(exEmitterNode.Layer) || 2,
                range: Number(explosion.Range) || 1,
                hitArea: 0,
                totalTime: Number(exEmitterNode.Anims && exEmitterNode.Anims[0] && exEmitterNode.Anims[0].TotalTime) || 60,
                cycles: Number(exEmitterNode.Anims && exEmitterNode.Anims[0] && exEmitterNode.Anims[0].Cycles) || 1
            };
        }
    }

    // IntroFX canônico da SkillData (obj.Data.IntroFX): FX de ABERTURA do golpe —
    // toca no início da ação (wind-up), antes do hitbox. Seções {Delay, AbsoluteDelay, Sound, Emitter}.
    // Mesmo formato dos introFx da explosão do dump (explosion.ExplodeFX de ThrowAction).
    const introFx = (Array.isArray(dataObj.IntroFX) ? dataObj.IntroFX : []).map(sec => ({
        delay: Number(sec && sec.Delay) || 0,
        absoluteDelay: !!(sec && sec.AbsoluteDelay),
        sound: (sec && sec.Sound) || null,
        emitters: [...walkEmitters((sec && sec.Emitter) || [])].filter(Boolean)
    })).filter(sec => sec.sound || sec.emitters.length);

    const attachEm = hb.Emitter;
    if (attachEm && attachEm.$type && /(AttachArea|Attach\d|CircleSquareArea|AttachedCircle)/.test(String(attachEm.$type))) {
        const isCircleArea = String(attachEm.$type || '').includes('CircleSquareAreaEmitter');
        if (!isCircleArea || !actionAreaFx) {
            const anims = [...walkEmitters(attachEm)].filter(Boolean);
            for (const e of anims) tileFxEmitters.push({ ...e, useDest: true });
        }
    }

    // Pose canônica: ProjectileAction/ThrowAction/SelfAction/etc. usa CharAnimData.ActionType;
    // DashAction/AttackAction usa CharAnim (inteiro direto).
    // CharAnimProcess (Flail, Hurricane, Rapid Spin, Sky Drop, Sparkly Swirl, Tearful Look,
    // Mortal Spin) é uma pose de PROCESSO (Spin/Fly/Drop) sem ActionType numérico — registrada à parte.
    const ehProcess = hb.CharAnimData && hb.CharAnimData.$type && hb.CharAnimData.$type.includes('CharAnimProcess');
    const poseCanonica = ehProcess ? null
        : (hb.CharAnimData && hb.CharAnimData.ActionType != null) ? Number(hb.CharAnimData.ActionType)
        : (hb.CharAnim != null ? Number(hb.CharAnim) : null);
    const actionProcess = ehProcess ? String(hb.CharAnimData.Process ?? 'Process') : null;
    const out_hab = {
        id: id,
        nome: (obj.Name && obj.Name.DefaultText) || '',
        actionType: poseCanonica,
        actionProcess: actionProcess,
        critBoost,
        sfx: actionFxSound,
        lagBehind: (hb && Number.isFinite(hb.LagBehindTime)) ? (hb.LagBehindTime | 0) : 0,
        // Speed canônico (Hitbox.cs): tiles/segundo com que o hitbox se expande/viaja — define a fila de tiles
        speed: (hb && Number.isFinite(hb.Speed)) ? (Number(hb.Speed) | 0) : null,
        // ScreenMovement canonico do ActionFX (ex.: Earthquake/Aftermath/Fissure): a tela treme durante a acao.
        // Extraido e exposto para o efeito visual de tremor no effectManager.
        actionFx: (actionFxSound || actionFxEmitters.length || (hb.ActionFX && hb.ActionFX.ScreenMovement && (Number(hb.ActionFX.ScreenMovement.MaxShake) || 0) > 0)) ? {
            sound: actionFxSound || null,
            delay: (hb.ActionFX && Number.isFinite(hb.ActionFX.Delay)) ? (hb.ActionFX.Delay | 0) : 0,
            absoluteDelay: !!(hb.ActionFX && hb.ActionFX.AbsoluteDelay),
            emitters: actionFxEmitters,
            screenMovement: (hb.ActionFX && hb.ActionFX.ScreenMovement) ? {
                minShake: Number(hb.ActionFX.ScreenMovement.MinShake) || 0,
                maxShake: Number(hb.ActionFX.ScreenMovement.MaxShake) || 0,
                maxShakeTime: Number(hb.ActionFX.ScreenMovement.MaxShakeTime) || 0
            } : null
        } : null,
        preActions,
        stream: streaming,
        tileFx: tileFxEmitters,
        charge,
        introFx,
        additionalEffect,
        actionAreaFx: actionAreaFx,
        // Mantém emitters com OU sem sound (ROM usa HitFX.Sound vazio com Emitter preenchido em muitos golpes)
        hitFx: (hitFxSound || hitFxEmitters.length) ? {
            sound: hitFxSound || null,
            emitters: hitFxEmitters
        } : null,
        breakoutFx: breakoutFxSound ? {
            sound: breakoutFxSound,
            emitters: breakoutFxEmitters
        } : null,
        explosion: {
            sound: explosionFx.Sound || null,
            anim: animation,
            emitters: explosionEmitters,
            emittersDelay: explosionEmittersDelay,
            tileEmitters: explosionTileEmitters,
            introFx: explosionIntroFx,
            areaFx: explosionAreaFx,
            screenMovement: (explosionFx.ScreenMovement && (Number(explosionFx.ScreenMovement.maxShake) || Number(explosionFx.ScreenMovement.MaxShake) || 0) > 0) ? {
                minShake: Number(explosionFx.ScreenMovement.MinShake) || 0,
                maxShake: Number(explosionFx.ScreenMovement.MaxShake) || 0,
                maxShakeTime: Number(explosionFx.ScreenMovement.MaxShakeTime) || 0
            } : null
        }
    };

    let habEntry = out_hab;
    // Override visual canônico do projeto: Judgment usa a folha Judgment sobre o caster (disparo/Shoot)
    if (Number(id) === 449) {
        habEntry = {
            ...out_hab,
            actionType: 7,
            lagBehind: 120,
            actionAreaFx: null,
            tileFx: [],
            actionFx: {
                sound: actionFxSound || 'DUN_Judgment',
                delay: 0,
                absoluteDelay: false,
                emitters: [{
                    animIndex: 'Judgment',
                    animType: 'StaticAnim',
                    frameTime: 2,
                    startFrame: -1,
                    endFrame: -1,
                    alpha: 255,
                    layer: 2,
                    useDest: true,
                    offset: 0,
                    locHeight: 40,
                    cycles: 1,
                    totalTime: 0
                }]
            }
        };
    }
    // Overrides visuais persistidos (pose/stream) — aplicados após as regras gerais.
    if (OVERRIDES_FX[String(id)]) {
        habEntry = { ...habEntry, ...OVERRIDES_FX[String(id)] };
    }
    out[String(id)] = habEntry;

    // --- Gera também a tabela de stats unificada (nome, element, charges, power, etc.) ---
    {
        const data = obj.Data || {};
        const basePower = ((data.SkillStates || []).find(s => s && s.$type && s.$type.includes('BasePower')) || {}).Power || 0;
        const preSound = (hb.PreActions || []).map(p => p.Sound).filter(Boolean)[0];
        const fxSound = (hb.ActionFX && hb.ActionFX.Sound) || null;
        const hitSound = (data.HitFX && data.HitFX.Sound) || null;
        const sound = preSound || fxSound || hitSound || null;
        const nomeEn = (obj.Name && obj.Name.DefaultText) || '';
        const nomePt = (obj.Name && obj.Name.LocalTexts && obj.Name.LocalTexts.pt) || '';
        const descSrc = obj.Desc || {};
        const descEn = descSrc.DefaultText || '';
        const descPt = (descSrc.LocalTexts && descSrc.LocalTexts.pt) || descEn;
        const hbType = (hb && hb.$type) ? String(hb.$type).split(',')[0].split('.').pop() : 'AttackAction';
        const coverage = (typeof hb.Coverage === 'number') ? Number(hb.Coverage) : 0;
        const targetAlignments = (typeof hb.TargetAlignments === 'number') ? Number(hb.TargetAlignments) : 4;
        skillStats[String(id)] = {
            id: id,
            nome: nomeEn,
            nomePt: nomePt || nomeEn,
            desc: descEn,
            descPt: descPt,
            internalName: f.replace(/\.json$/, ''),
            element: data.Element || 'none',
            category: Number(data.Category) || 1,
            hitRate: Number(data.HitRate) || 100,
            basePower: Number(basePower) || 0,
            charges: Number(obj.BaseCharges) || 0,
            // Strikes canonicos do PMDO (multi-hit): campe em Object.Strikes.
            // Ausente no dump = golpe de acerto unico.
            strikes: Number((obj.Object && obj.Object.Strikes) || obj.Strikes) || 1,
            animFrameType: OVERRIDES_ANIM_FRAME[String(id)] != null
                ? OVERRIDES_ANIM_FRAME[String(id)]
                : (Number(id) === 449 ? 7 : ((hb.CharAnimData && Number(hb.CharAnimData.ActionType)) || (hb.CharAnim != null ? Number(hb.CharAnim) : 0))),
            range: Number(hb.Range) || 1,
            sound: sound,
            hitTiles: !!hb.HitTiles,
            hitboxType: hbType,
            actionProcess: poseCanonica === null && ehProcess ? String(hb.CharAnimData.Process ?? '0') : null,
            coverage: coverage,
            targetAlignments: targetAlignments,
            isReleased: !!obj.Released,
            ...(OVERRIDES_HITBOX[String(id)] || {})
        };
    }
}

fs.writeFileSync(DEST, JSON.stringify(out, null, 2));
const DEST_JS = path.join(path.dirname(DEST), 'skills_emitter_fx_data.js');
fs.writeFileSync(DEST_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_emitter_fx.js — NÃO EDITE À MÃO\n' +
    'window.SKILLS_EMITTER_FX = ' + JSON.stringify(out) + ';\n');

fs.writeFileSync(DEST_STATS_JSON, JSON.stringify(skillStats, null, 2));
fs.writeFileSync(DEST_STATS_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_emitter_fx.js — NÃO EDITE À MÃO\n' +
    'window.SKILLS_AUTO = ' + JSON.stringify(skillStats) + ';\n');

console.log('Demo: skills parsed:', total, '| sem FX:', semFx, '| parse errors:', falhou);
console.log('Skill stats:', Object.keys(skillStats).length, '(released+unreleased)');
console.log('Gerado:', DEST, '(' + fs.statSync(DEST).size + ' bytes) | Stats:', DEST_STATS_JSON, '(' + fs.statSync(DEST_STATS_JSON).size + ' bytes)');
