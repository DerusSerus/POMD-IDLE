// Exportador de HitboxAction completo (dados meteorológicos do dump do PMDO)
// Uso: node tools/export_hitbox_full.js
//
// Saída: data/skills_hitbox_full.json
// Saída: data/skills_hitbox_full_data.js (window.SKILLS_HITBOX_FULL)

const fs = require('fs');
const path = require('path');

const SRC = 'F:/POMD IDLE/third_party/PMDOSetup/PMDO/Data/Skill';
const DEST_JSON = path.join(__dirname, '..', 'data', 'skills_hitbox_full.json');
const DEST_JS = path.join(__dirname, '..', 'data', 'skills_hitbox_full_data.js');

function lerJson(f) {
  const raw = fs.readFileSync(f, 'utf8');
  const c = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;
  return JSON.parse(c);
}

const OUT = { geradoEm: new Date().toISOString().slice(0, 10), fonte: 'PMDO 0.8.12 Data/Skill/*.json', skills: {} };

for (const f of fs.readdirSync(SRC).filter(n => n.endsWith('.json'))) {
  const j = lerJson(path.join(SRC, f));
  const obj = j.Object;
  if (!obj || !obj.IndexNum && obj.IndexNum !== 0) continue;
  const id = Number(obj.IndexNum);
  const hb = obj.HitboxAction || {};
  // ExplosionData (RogueEssence.Dungeon.ExplosionData): fica em obj.Explosion.
  // Range=0 nas skills sem splash; Speed em tiles/seg; TargetAlignments e a
  // faction da explosao (independente do HitboxAction); HitTiles liga os OnHitTiles.
  const exp = obj.Explosion && typeof obj.Explosion === 'object' ? obj.Explosion : null;
  OUT.skills[String(id)] = {
    id,
    name: obj.Name ? obj.Name.DefaultText : f.replace(/.json$/, ''),
    $type: hb.$type || null,
    hitTiles: hb.HitTiles === undefined ? null : !!hb.HitTiles,
    burstTiles: hb.BurstTiles === undefined ? null : Number(hb.BurstTiles) || 0,
    hitArea: hb.HitArea === undefined ? null : Number(hb.HitArea) || 0,
    wideAngle: hb.WideAngle === undefined ? null : Number(hb.WideAngle) || 0,
    range: hb.Range === undefined ? null : Number(hb.Range) || null,
    speed: hb.Speed === undefined ? null : Number(hb.Speed) || null,
    charAnimActionType: (hb.CharAnimData && hb.CharAnimData.ActionType !== undefined) ? Number(hb.CharAnimData.ActionType) : null,
    targetAlignments: hb.TargetAlignments === undefined ? null : Number(hb.TargetAlignments) || 0,
    lagBehindTime: hb.LagBehindTime === undefined ? null : Number(hb.LagBehindTime) || 0,
    // LinearAction (LinearAction/ProjectileAction/DashAction): parada no alvo e na parede
    stopAtHit: hb.StopAtHit === undefined ? null : !!hb.StopAtHit,
    stopAtWall: hb.StopAtWall === undefined ? null : !!hb.StopAtWall,
    // ProjectileAction.RayCount: 0=One, 1=Three, 2=FourCross, 3=Five, 4=Eight
    rays: hb.Rays === undefined ? null : Number(hb.Rays) || 0,
    // ProjectileAction.Boomerang: ida e volta com a hitbox viva (Bonemerang)
    boomerang: hb.Boomerang === undefined ? null : !!hb.Boomerang,
    hasTileEmitter: !!(hb.TileEmitter && !String(JSON.stringify(hb.TileEmitter)).includes('Empty')),
    preActionsCount: Array.isArray(hb.PreActions) ? hb.PreActions.length : 0,
    hitboxEmitter: hb.Emitter ? hb.Emitter.$type || null : null,
    // Anim do HitboxAction (RogueEssence AnimData/BeamAnimData): e o sprite da
    // acao em si. Em WaveMotionAction (Hyper Beam/Solar Beam/Light of Ruin) e um
    // BeamAnimData desenhado pela BeamSweepHitbox; nas demais acoes e a anim que
    // viaja com a hitbox (AttackAction/ProjectileAction/ThrowAction).
    anim: hb.Anim ? {
      animIndex: hb.Anim.AnimIndex === undefined ? null : String(hb.Anim.AnimIndex || ''),
      frameTime: hb.Anim.FrameTime === undefined ? null : Number(hb.Anim.FrameTime) || 0,
      startFrame: hb.Anim.StartFrame === undefined ? null : Number(hb.Anim.StartFrame) || 0,
      endFrame: hb.Anim.EndFrame === undefined ? null : Number(hb.Anim.EndFrame) || 0,
      animDir: hb.Anim.AnimDir === undefined ? null : Number(hb.Anim.AnimDir) || 0,
      animFlip: hb.Anim.AnimFlip === undefined ? null : Number(hb.Anim.AnimFlip) || 0,
      alpha: hb.Anim.Alpha === undefined ? null : Number(hb.Anim.Alpha) || 0
    } : null,
    // WaveMotionAction.Wide (3 tiles de largura) e .Linger (ticks parado no fim)
    wide: hb.Wide === undefined ? null : !!hb.Wide,
    linger: hb.Linger === undefined ? null : Number(hb.Linger) || 0,
    actionFxSound: hb.ActionFX && hb.ActionFX.Sound ? hb.ActionFX.Sound : null,
    actionFxDelay: hb.ActionFX && hb.ActionFX.Delay !== undefined ? Number(hb.ActionFX.Delay) : 0,
    hasExplosion: !!(hb.Explosion || obj.Explosion),
    explosionTileEmitters: (hb.Explosion && hb.Explosion.TileEmitters)
      ? hb.Explosion.TileEmitters.length
      : (obj.Explosion && obj.Explosion.TileEmitters ? obj.Explosion.TileEmitters.length : 0),
    // Dados logicos canonicos da explosao (Fase 4): quem ela atinge, ate onde
    // se espalha (Range), em que velocidade (Speed, tiles/s) e se cobre tiles.
    explosion: exp ? {
      targetAlignments: exp.TargetAlignments === undefined ? null : Number(exp.TargetAlignments) || 0,
      hitTiles: exp.HitTiles === undefined ? null : !!exp.HitTiles,
      range: exp.Range === undefined ? null : Number(exp.Range) || 0,
      speed: exp.Speed === undefined ? null : Number(exp.Speed) || 0
    } : null
  };
}

fs.writeFileSync(DEST_JSON, JSON.stringify(OUT, null, 2), 'latin1');
const js = '// Gerado por tools/export_hitbox_full.js (nao edite a mao)\nwindow.SKILLS_HITBOX_FULL = ' + JSON.stringify(OUT.skills, null, 0) + ';\n';
fs.writeFileSync(DEST_JS, js, 'latin1');
const total = Object.keys(OUT.skills).length;
const comTile = Object.values(OUT.skills).filter(s => s.hasTileEmitter).length;
const comExplosion = Object.values(OUT.skills).filter(s => s.hasExplosion).length;
console.log('skill hitboxes exportados:', total);
console.log('skills com tileEmitter nao-vazio:', comTile);
console.log('skills com explosion:', comExplosion);
