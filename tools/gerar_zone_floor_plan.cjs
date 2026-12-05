// Gera data/zone_floor_plan.json a partir dos ZoneSteps canonicos do PMDO.
// B2: plano por zona/segmento com ranges de passos relevantes (layout/spawn/meta).
// Uso: node scripts/gerar_zone_floor_plan.cjs  (ou node tools/gerar_zone_floor_plan.cjs)
const fs = require('fs');
const path = require('path');
const PMDO = path.join(__dirname, '..', 'third_party', 'PMDOSetup', 'PMDO', 'Data', 'Zone');
const SAIDA = path.join(__dirname, '..', 'data', 'zone_floor_plan.json');

function tipo(t) { return String(t || '').replace(/,.*/, '').replace(/^.*\./, ''); }
function load(p) { let s = fs.readFileSync(p, 'utf8'); if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1); return JSON.parse(s); }
function num(v, def = null) { const n = Number(v); return Number.isFinite(n) ? n : def; }
function rangeObj(r) {
  if (!r || typeof r !== 'object') return null;
  const min = num(r.Min);
  const max = num(r.Max);
  if (min == null && max == null) return null;
  return { min: min == null ? 0 : min, max: max == null ? min : max };
}

function innerTypes(node, limit = 20) {
  const found = [];
  const seen = new Set();
  function walk(v) {
    if (found.length >= limit || !v || typeof v !== 'object') return;
    if (Array.isArray(v)) { for (const x of v) walk(x); return; }
    const t = tipo(v.$type);
    if (t && (t.endsWith('Step') || t.endsWith('Spawner') || t.endsWith('Plan') || t.endsWith('Filter'))) {
      if (!seen.has(t)) { seen.add(t); found.push(t); }
    }
    for (const val of Object.values(v)) walk(val);
  }
  walk(node);
  return found;
}

function collectSteps(node, out, ctxRange) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const v of node) collectSteps(v, out, ctxRange); return; }
  const t = tipo(node.$type);
  const ownRange = rangeObj(node.Range) || rangeObj(node.FloorRange) || ctxRange || null;

  if (t === 'RangeStepZoneStep') {
    const rr = rangeObj(node.Range) || ctxRange || null;
    const spawns = node.Spawns && node.Spawns.$values ? node.Spawns.$values
      : (Array.isArray(node.Spawns) ? node.Spawns : []);
    for (const sp of spawns) collectSteps(sp, out, rangeObj(sp && sp.Range) || rr);
    for (const [k, v] of Object.entries(node)) {
      if (k === 'Spawns' || k === '$type' || k === 'Range') continue;
      collectSteps(v, out, rr);
    }
    return;
  }
  if (t === 'SpreadStepRangeZoneStep') {
    const fr = rangeObj(node.SpreadPlan && node.SpreadPlan.FloorRange) || ctxRange || null;
    const spawns = Array.isArray(node.Spawns) ? node.Spawns
      : (node.Spawns && node.Spawns.$values ? node.Spawns.$values : []);
    for (const sp of spawns) collectSteps(sp, out, rangeObj(sp && sp.Range) || fr);
    out.push({ type: t, range: fr, spreadPlan: node.SpreadPlan ? tipo(node.SpreadPlan.$type) : null, inner: innerTypes(node, 12) });
    return;
  }
  if (t === 'SpreadStepZoneStep' || t === 'SpreadHouseZoneStep' || t === 'SpreadVaultZoneStep'
      || t === 'SpreadBossZoneStep' || t === 'SpreadRoomZoneStep' || t === 'SpreadCombinedZoneStep') {
    const sp = node.SpreadPlan || {};
    const planRange = rangeObj(sp.FloorRange) || ownRange;
    const chance = num(sp.Chance);
    const entry = {
      type: t,
      range: planRange,
      priority: node.StepPriority || node.Priority || null
    };
    if (chance != null) entry.chance = chance;
    if (t === 'SpreadHouseZoneStep') {
      entry.items = Array.isArray(node.Items) ? node.Items.length : 0;
      entry.mobs = Array.isArray(node.Mobs) ? node.Mobs.length : 0;
      entry.houseSpawns = Array.isArray(node.HouseStepSpawns) ? node.HouseStepSpawns.length : 0;
      // Pools canonicas (para executor de monster house B3/B5).
      entry.itemPool = (Array.isArray(node.Items) ? node.Items : []).map((it) => {
        const sp = it && it.Spawn ? it.Spawn : {};
        return {
          value: sp.Value || null,
          amount: num(sp.Amount, 0),
          price: num(sp.Price, 0),
          rate: num(it.Rate, 1),
          range: rangeObj(it.Range)
        };
      }).filter(x => x.value);
      entry.mobPool = (Array.isArray(node.Mobs) ? node.Mobs : []).map((m) => {
        const sp = m && m.Spawn ? m.Spawn : {};
        const form = sp.BaseForm || {};
        const features = Array.isArray(sp.SpawnFeatures) ? sp.SpawnFeatures : [];
        const movesOff = features.find(f => String(f.$type || '').includes('MobSpawnMovesOff'));
        const unrecruitable = features.some(f => String(f.$type || '').includes('MobSpawnUnrecruitable'));
        const weak = features.some(f => String(f.$type || '').includes('MobSpawnWeak'));
        return {
          species: form.Species || null,
          levelMin: num(sp.Level && sp.Level.Min, 1),
          levelMax: num(sp.Level && sp.Level.Max, num(sp.Level && sp.Level.Min, 1)),
          rate: num(m.Rate, 1),
          range: rangeObj(m.Range),
          tactic: sp.Tactic || null,
          skills: Array.isArray(sp.SpecifiedSkills) ? sp.SpecifiedSkills.filter(Boolean) : [],
          intrinsic: sp.Intrinsic || null,
          movesOffStartAt: num(movesOff && movesOff.StartAt, null),
          movesOffRemove: movesOff ? !!movesOff.Remove : null,
          unrecruitable,
          weak
        };
      }).filter(x => x.species);
    }
    if (t === 'SpreadVaultZoneStep') {
      entry.vaultSteps = Array.isArray(node.VaultSteps) ? node.VaultSteps.length : 0;
      entry.items = Array.isArray(node.Items) ? node.Items.length : 0;
      entry.mobs = Array.isArray(node.Mobs) ? node.Mobs.length : 0;
    }
    out.push(entry);
    return;
  }
  if (t === 'FloorNameDropZoneStep') {
    out.push({ type: t, range: ownRange, name: (node.Name && node.Name.DefaultText) || null, priority: node.Priority || null });
    return;
  }
  if (t === 'MoneySpawnZoneStep') {
    out.push({ type: t, range: ownRange, start: node.StartAmount || null, add: node.AddAmount || null });
    return;
  }
  if (t === 'ItemSpawnZoneStep') {
    const spawns = node.Spawns && node.Spawns.$values ? node.Spawns.$values : [];
    out.push({ type: t, range: ownRange, maxItems: node.MaxItems || null, spawns: spawns.length });
    return;
  }
  if (t === 'TeamSpawnZoneStep') {
    const spawns = node.Spawns && node.Spawns.$values ? node.Spawns.$values : [];
    out.push({ type: t, range: ownRange, maxFoes: node.MaxFoes || null, respawnTime: node.RespawnTime || null, spawns: spawns.length });
    return;
  }
  if (t === 'TileSpawnZoneStep') {
    out.push({ type: t, range: ownRange, maxTraps: node.MaxTraps || null });
    return;
  }
  if (t === 'SaveVarsZoneStep' || t === 'ScriptZoneStep') {
    out.push({ type: t, range: ownRange, script: node.Script || null, resuming: node.Resuming || null });
    return;
  }
  if (t.endsWith('ZoneStep') || t.endsWith('GenStep')) {
    out.push({ type: t, range: ownRange });
    return;
  }
  for (const v of Object.values(node)) collectSteps(v, out, ownRange);
}

const zonas = [];
for (const f of fs.readdirSync(PMDO).filter(x => x.endsWith('.json')).sort()) {
  let z;
  try { z = load(path.join(PMDO, f)); } catch { continue; }
  const obj = z.Object || {};
  const segs = (obj.Segments || []).map((seg, idx) => {
    const steps = [];
    for (const st of (seg.ZoneSteps || [])) collectSteps(st, steps, null);
    return {
      index: idx,
      floorCount: num(seg.FloorCount) || (Array.isArray(seg.Floors) ? seg.Floors.length : 0),
      baseFloor: num(seg.BaseFloor),
      floorSpan: num(seg.FloorSpan),
      steps
    };
  });
  zonas.push({ id: f.replace(/\.json$/, ''), name: (obj.Name && obj.Name.DefaultText) || '', released: !!obj.Released, segments: segs });
}

const out = { geradoEm: new Date().toISOString(), fonte: 'PMDO 0.8.12 Data/Zone ZoneSteps', totalZonas: zonas.length, zonas };
fs.writeFileSync(SAIDA, JSON.stringify(out));
console.log('zonas', zonas.length, 'bytes', fs.statSync(SAIDA).size);
