// Exportador do VFX canonico das armadilhas (EffectTile) - PMDO Data/Tile.
// Uso: node tools/export_trap_fx.js
//
// Extrai, de cada trap implementada:
//   - HitboxAction.Emitter      (AreaFX: CircleSquareArea/Sprinkle, Between, Empty)
//   - HitboxAction.ActionFX     (som, emitter BetweenEmitter, ScreenMovement)
//   - InvokeTrapEvent.Explosion (ExplosionData: Emitter de area, Range, Speed, ExplodeFX)
//
// Saida: data/trap_fx.json
// Saida: data/trap_fx_data.js (window.TRAPS_FX)
//
// A ordem dos campos segue o que o effectManager.js consome: emitter usa os mesmos
// nomes do export_area_fx.js (emitterType/anims/animsDetalhe/particlesPerTile/...),
// e a explosao usa o mesmo schema de skills_emitter_fx (areaFx/emitters/...).

const fs = require('fs');
const path = require('path');

const SRC = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Tile';
const DEST_JSON = path.join(__dirname, '..', 'data', 'trap_fx.json');
const DEST_JS = path.join(__dirname, '..', 'data', 'trap_fx_data.js');

// Mesma lista de IDs do exportador de dados, para manter TRAPS_DATA e TRAPS_FX
// sempre alinhados (inclusive as armadilhas orfas, sem efeito).
const TRAPS = Object.keys(require('../data/traps_data.json').traps);

const num = (v, padrao = 0) => (Number.isFinite(Number(v)) ? Number(v) : padrao);

function tipoDe(node) {
    return String((node && node.$type) || '').split(',')[0].trim().split('.').pop();
}

// Normaliza um anim do dump. Aceita:
//   StaticAnim / ParticleAnim / ColumnAnim  (com .Anim = AnimData)
//   SingleEmitter                            (wrapper: .Anim = *Anim, .LocHeight, .Offset, .Layer)
// O motor usa animsDetalhe[] em _animAreaCfg e _dispararCircleSquareEmitter.
function normAnim(node) {
    if (!node || typeof node !== 'object') return null;
    const tNo = tipoDe(node);
    const wrapper = (tNo === 'SingleEmitter') ? node : null;
    const animNode = wrapper ? node.Anim : node;
    if (!animNode || typeof animNode !== 'object') return null;
    const tAnim = tipoDe(animNode);
    const data = animNode.Anim || {};
    if (!data.AnimIndex) return null;
    return {
        animIndex: data.AnimIndex,
        animType: tAnim || 'ParticleAnim',
        frameTime: num(data.FrameTime, 1),
        startFrame: num(data.StartFrame, -1),
        endFrame: num(data.EndFrame, -1),
        animDir: num(data.AnimDir, -1),
        alpha: num(data.Alpha, 255),
        animFlip: num(data.AnimFlip, 0),
        frameOffset: num(animNode.FrameOffset, 0),
        cycles: num(animNode.Cycles, 0),
        totalTime: num(animNode.TotalTime, 0),
        // Altura/camada do SingleEmitter: no CircleSquareAreaEmitter cada particula
        // carrega o proprio LocHeight (ex.: trap_poison = 24).
        locHeight: wrapper ? num(wrapper.LocHeight, 0) : 0,
        offset: wrapper ? num(wrapper.Offset, 0) : 0,
        layer: wrapper ? num(wrapper.Layer, 2) : 2,
        estatico: tAnim === 'StaticAnim',
        columnAnim: tAnim === 'ColumnAnim'
    };
}

// Nomes identicos ao AreaEmitter.cs. O dump usa PascalCase; o motor usa camelCase.
const CAMPOS_EMITTER = {
    ParticlesPerTile: 'particlesPerTile',
    RangeDiff: 'rangeDiff',
    Bursts: 'bursts',
    ParticlesPerBurst: 'particlesPerBurst',
    BurstTime: 'burstTime',
    StartDistance: 'startDistance',
    Speed: 'emitterSpeed',
    TotalParticles: 'totalParticles',
    Range: 'emitterRange',
    StartHeight: 'startHeight',
    HeightSpeed: 'heightSpeed',
    SpeedDiff: 'speedDiff',
    HeightDiff: 'heightDiff',
    HeightRatio: 'heightRatio',
    AddHeight: 'addHeight'
};

function normEmitter(node) {
    if (!node || typeof node !== 'object') return null;
    const tipo = tipoDe(node);

    // BetweenEmitter.cs: AnimBack desenha atras dos atores (DrawLayer.Back = 1),
    // AnimFront na frente (DrawLayer.Front = 3), com HeightBack/HeightFront e
    // Offset na direcao do olhar.
    if (tipo === 'BetweenEmitter') {
        return {
            emitterType: 'BetweenEmitter',
            locHeight: num(node.LocHeight, 0),
            offset: num(node.Offset, 0),
            heightBack: num(node.HeightBack, 0),
            heightFront: num(node.HeightFront, 0),
            animBack: normAnim(node.AnimBack),
            animFront: normAnim(node.AnimFront)
        };
    }

    const anims = (Array.isArray(node.Anims) ? node.Anims : []).map(normAnim).filter(Boolean);
    const out = {
        emitterType: tipo,
        layer: num(node.Layer, 2),
        locHeight: num(node.LocHeight, 0),
        anims,
        animsDetalhe: anims
    };
    for (const [origem, destino] of Object.entries(CAMPOS_EMITTER)) {
        if (node[origem] !== undefined) out[destino] = num(node[origem], 0);
    }
    return out;
}

function normScreenMovement(node) {
    if (!node) return null;
    return {
        minShake: num(node.MinShake, 0),
        maxShake: num(node.MaxShake, 0),
        maxShakeTime: num(node.MaxShakeTime, 0)
    };
}

function normBattleFx(node) {
    if (!node) return null;
    return {
        delay: num(node.Delay, 0),
        absoluteDelay: !!node.AbsoluteDelay,
        sound: node.Sound || null,
        emitter: normEmitter(node.Emitter),
        screenMovement: normScreenMovement(node.ScreenMovement)
    };
}

// ExplosionData.cs: Range/Speed do hitbox de explosao (em SQMs / tiles por segundo)
// precisam ir dentro do emitter para o _dispararAreaFx sem skillId.
function normExplosion(node, hitArea) {
    if (!node || typeof node !== 'object') return null;
    const em = normEmitter(node.Emitter);
    if (em && !/^Empty/.test(String(em.emitterType))) {
        em.range = num(node.Range, 1);
        em.speed = num(node.Speed, 10);
        em.hitArea = num(hitArea, 0);
    }
    const explodeFx = node.ExplodeFX || {};
    const areaTemAnim = !!(em && Array.isArray(em.anims) && em.anims.length);
    const screen = normScreenMovement(explodeFx.ScreenMovement);
    const relevante = areaTemAnim || explodeFx.Sound || (screen && screen.maxShake > 0);
    if (!relevante) return null;
    return {
        // Range canônico de ExplosionData, espelhado em areaFx.range para o motor.
        range: num(node.Range, 1),
        sound: explodeFx.Sound || null,
        anim: null,
        emitters: [],
        emittersDelay: num(explodeFx.Delay, 0),
        tileEmitters: [],
        introFx: [],
        areaFx: areaTemAnim ? em : null,
        screenMovement: screen
    };
}

const out = {};
for (const id of TRAPS) {
    const arquivo = path.join(SRC, id + '.json');
    if (!fs.existsSync(arquivo)) {
        console.warn('Ausente:', arquivo);
        continue;
    }
    const obj = JSON.parse(fs.readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, '')).Object;
    const inv = (obj.InteractWithTiles || []).map((t) => t.Value)
        .find((v) => v && /InvokeTrapEvent/.test(v.$type || ''));
    if (!inv) {
        console.warn('Sem InvokeTrapEvent:', id);
        continue;
    }
    const hb = inv.HitboxAction || {};
    const hitArea = num(hb.HitArea, 0);
    const emitter = normEmitter(hb.Emitter);

    // AreaAction.ReleaseHitboxes usa (Range, Speed) do proprio hitbox; injetar no
    // emitter permite reusar _dispararAreaFx sem id de skill.
    if (emitter && !/^Empty/.test(String(emitter.emitterType))) {
        emitter.range = num(hb.Range, 1);
        emitter.speed = num(hb.Speed, 10);
        emitter.hitArea = hitArea;
    }

    out[id] = {
        id,
        nome: (obj.Name && obj.Name.DefaultText) || id,
        hitboxType: tipoDe(hb),
        hitArea,
        range: num(hb.Range, 0),
        speed: num(hb.Speed, 0),
        hitTiles: !!hb.HitTiles,
        burstTiles: num(hb.BurstTiles, 0),
        targetAlignments: num(hb.TargetAlignments, 0),
        lagBehind: num(hb.LagBehindTime, 0),
        oneTime: !!inv.OneTime,
        emitter,
        actionFx: normBattleFx(hb.ActionFX),
        explosion: normExplosion(inv.Explosion, hitArea)
    };
}

fs.writeFileSync(DEST_JSON, JSON.stringify(out, null, 2));
fs.writeFileSync(DEST_JS,
    '// GERADO AUTOMATICAMENTE por tools/export_trap_fx.js - NAO EDITE A MAO\n' +
    '// Fonte: Data/Tile/*.json (InvokeTrapEvent) - VFX canonico das armadilhas (PMDO)\n' +
    'window.TRAPS_FX = ' + JSON.stringify(out) + ';\n');

console.log('Traps com VFX extraidos:', Object.keys(out).length);
for (const [id, f] of Object.entries(out)) {
    const partes = [];
    if (f.emitter) partes.push('emitter=' + f.emitter.emitterType + '(' + (f.emitter.anims || []).map((a) => a.animIndex).join(',') + ')');
    if (f.actionFx && f.actionFx.emitter) partes.push('actionFx=' + f.actionFx.emitter.emitterType);
    if (f.actionFx && f.actionFx.sound) partes.push('som=' + f.actionFx.sound);
    if (f.explosion) partes.push('explosion=' + (f.explosion.areaFx ? (f.explosion.areaFx.anims || []).map((a) => a.animIndex).join(',') : 'som'));
    console.log('  ' + id + ': ' + partes.join(' | '));
}
console.log('Gerado:', DEST_JSON, '|', DEST_JS);
