// Gera data/zone_floor_plan.json a partir dos ZoneSteps e Floors canonicos do PMDO.
// B2/B3/B4/B5: plano completo por zona/segmento (ZoneSteps, FloorGens, ShopStep,
// SpreadVaultZoneStep, SpreadBossZoneStep, SpreadRoomZoneStep, SpreadHouseZoneStep).
// Uso: node tools/gerar_zone_floor_plan.cjs
const fs = require('fs');
const path = require('path');

const PMDO_ZONE = path.join(__dirname, '..', 'third_party', 'PMDOSetup', 'PMDO', 'Data', 'Zone');
const PMDO_MAP = path.join(__dirname, '..', 'third_party', 'PMDOSetup', 'PMDO', 'Data', 'Map');
const SAIDA = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..', 'data', 'zone_floor_plan.json');

function tipo(t) {
  return String(t || '').replace(/`.*$/, '').replace(/,.*$/, '').replace(/^.*\./, '');
}
function load(p) {
  let s = fs.readFileSync(p, 'utf8');
  if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
  return JSON.parse(s);
}
function num(v, def = null) {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}
function rangeObj(r) {
  if (!r || typeof r !== 'object') return null;
  const min = num(r.Min);
  const max = num(r.Max);
  if (min == null && max == null) return null;
  return { min: min == null ? 0 : min, max: max == null ? min : max };
}
function minMaxObj(r, defMin = 0, defMax = 0) {
  if (!r || typeof r !== 'object') return { min: defMin, max: defMax };
  const min = num(r.Min, defMin);
  const max = num(r.Max, min);
  return { min, max };
}
function arrayLike(v) {
  if (Array.isArray(v)) return v;
  if (v && Array.isArray(v.$values)) return v.$values;
  return [];
}
function walk(node, cb) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const x of node) walk(x, cb); return; }
  cb(node);
  for (const v of Object.values(node)) walk(v, cb);
}

// Cache de mapas de boss (.rsmap) para enriquecer SpreadBossZoneStep
const bossMapCache = new Map();
function carregarMapaBoss(mapId) {
  if (!mapId) return null;
  if (bossMapCache.has(mapId)) return bossMapCache.get(mapId);
  const arq = path.join(PMDO_MAP, String(mapId) + '.rsmap');
  if (!fs.existsSync(arq)) {
    bossMapCache.set(mapId, null);
    return null;
  }
  try {
    const obj = load(arq).Object || {};
    const bosses = [];
    for (const mt of (obj.MapTeams || [])) {
      for (const ch of (mt.Players || [])) {
        const sp = ch.CurrentForm && ch.CurrentForm.Species;
        if (!sp) continue;
        bosses.push({
          species: sp,
          form: num(ch.CurrentForm.Form, 0),
          level: num(ch.Level, 1),
          tactic: (ch.Tactic && ch.Tactic.ID) || 'boss',
          intrinsic: Array.isArray(ch.BaseIntrinsics) && ch.BaseIntrinsics[0] ? ch.BaseIntrinsics[0] : null,
          skills: Array.isArray(ch.BaseSkills) ? ch.BaseSkills.map(s => s && s.SkillNum).filter(Boolean) : [],
          loc: ch.serializationLoc ? { x: num(ch.serializationLoc.X, 0), y: num(ch.serializationLoc.Y, 0) } : null
        });
      }
    }
    const w = Array.isArray(obj.Tiles) ? obj.Tiles.length : 0;
    const h = (w && Array.isArray(obj.Tiles[0])) ? obj.Tiles[0].length : 0;
    const res = { mapId, width: w, height: h, bosses };
    bossMapCache.set(mapId, res);
    return res;
  } catch (_) {
    bossMapCache.set(mapId, null);
    return null;
  }
}

function innerTypes(node, limit = 20) {
  const found = [];
  const seen = new Set();
  walk(node, (v) => {
    if (found.length >= limit) return;
    const t = tipo(v.$type);
    if (t && (t.endsWith('Step') || t.endsWith('Spawner') || t.endsWith('Plan') || t.endsWith('Filter'))) {
      if (!seen.has(t)) { seen.add(t); found.push(t); }
    }
  });
  return found;
}

function serializeItemTheme(node) {
  if (!node || typeof node !== 'object') return null;
  const t = tipo(node.$type);
  const amount = minMaxObj(node.Amount, 0, 0);
  if (t === 'ItemThemeMultiple') {
    return {
      type: t,
      themes: arrayLike(node.Themes).map(serializeItemTheme).filter(Boolean)
    };
  }
  if (t === 'ItemThemeNone') {
    return { type: t, specialRatio: num(node.SpecialRatio, 0), amount };
  }
  if (t === 'ItemThemeType') {
    return { type: t, useType: num(node.UseType, 0), useMapItems: !!node.UseMapItems, useSpecialItems: !!node.UseSpecialItems, amount };
  }
  if (t === 'ItemStateType') {
    return {
      type: t,
      stateType: tipo(node.UseType && (node.UseType.FullType || node.UseType)),
      useMapItems: !!node.UseMapItems,
      useSpecialItems: !!node.UseSpecialItems,
      amount
    };
  }
  if (t === 'ItemThemeDirect') {
    const list = arrayLike(node.DirectList).map((it) => {
      const sp = it && it.Spawn ? it.Spawn : {};
      return { value: sp.Value || null, amount: num(sp.Amount, 0), rate: num(it.Rate, 1), isMoney: !!sp.IsMoney };
    }).filter(x => x.value || x.isMoney);
    return { type: t, amount, directList: list };
  }
  if (t === 'ItemThemeRange') {
    return { type: t, range: Array.isArray(node.Range) ? node.Range : [], useMapItems: !!node.UseMapItems, useSpecialItems: !!node.UseSpecialItems, amount };
  }
  if (t === 'ItemThemeMoney') {
    return { type: t, multiplier: num(node.Multiplier, 100), amount };
  }
  if (t === 'ItemThemeBox') {
    return { type: t, amount };
  }
  return { type: t, amount };
}

function serializeMobTheme(node) {
  if (!node || typeof node !== 'object') return null;
  const t = tipo(node.$type);
  const amount = minMaxObj(node.Amount, 0, 0);
  if (t === 'MobThemeNone') {
    return { type: t, specialRatio: num(node.SpecialRatio, 0), amount };
  }
  if (t === 'MobThemeTypingSeeded') {
    return { type: t, evoAllowance: num(node.EvoAllowance, 7), amount };
  }
  if (t === 'MobThemeTypingChosen') {
    return { type: t, types: Array.isArray(node.Types) ? node.Types : [], evoAllowance: num(node.EvoAllowance, 7), amount };
  }
  return { type: t, amount };
}

function extractMobPoolEntry(m) {
  const sp = m && m.Spawn ? m.Spawn : {};
  const form = sp.BaseForm || {};
  const features = Array.isArray(sp.SpawnFeatures) ? sp.SpawnFeatures : [];
  const movesOff = features.find(f => String(f.$type || '').includes('MobSpawnMovesOff'));
  const unrecruitable = features.some(f => String(f.$type || '').includes('MobSpawnUnrecruitable'));
  const weak = features.some(f => String(f.$type || '').includes('MobSpawnWeak'));
  const lvlScale = features.find(f => String(f.$type || '').includes('MobSpawnLevelScale'));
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
    weak,
    levelScale: lvlScale ? {
      minLevel: num(lvlScale.MinLevel, 1),
      num: num(lvlScale.AddNumerator, 1),
      den: num(lvlScale.AddDenominator, 1)
    } : null
  };
}

function extractItemPoolEntry(it) {
  const sp = it && it.Spawn ? it.Spawn : {};
  return {
    value: sp.Value || null,
    amount: num(sp.Amount, 0),
    price: num(sp.Price, 0),
    isMoney: !!sp.IsMoney,
    rate: num(it.Rate, 1),
    range: rangeObj(it.Range)
  };
}

function serializeRangeDictAmount(rd) {
  if (!rd || !Array.isArray(rd.nodes)) return [];
  return rd.nodes.map((n) => ({
    range: rangeObj(n && n.Range),
    min: num(n && n.Item && n.Item.Min, 1),
    max: num(n && n.Item && n.Item.Max, num(n && n.Item && n.Item.Min, 1))
  }));
}

function serializeShopStep(sh, rate = 1, range = null) {
  return {
    rate: num(rate, 1),
    range: range || null,
    securityStatus: sh.SecurityStatus || 'shop_security',
    personality: num(sh.Personality, 0),
    startMob: sh.StartMob ? {
      species: sh.StartMob.BaseForm && sh.StartMob.BaseForm.Species || 'kecleon',
      levelMin: num(sh.StartMob.Level && sh.StartMob.Level.Min, 100),
      tactic: sh.StartMob.Tactic || 'shopkeeper',
      intrinsic: sh.StartMob.Intrinsic || null,
      skills: Array.isArray(sh.StartMob.SpecifiedSkills) ? sh.StartMob.SpecifiedSkills.filter(Boolean) : []
    } : null,
    items: arrayLike(sh.Items).map(extractItemPoolEntry).filter(x => x.value),
    itemThemes: arrayLike(sh.ItemThemes).map(t => ({
      rate: num(t.Rate, 1),
      range: rangeObj(t.Range),
      theme: serializeItemTheme(t.Spawn)
    })).filter(x => x.theme),
    mobs: arrayLike(sh.Mobs).map(extractMobPoolEntry).filter(x => x.species)
  };
}

function collectSteps(node, out, ctxRange) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) { for (const v of node) collectSteps(v, out, ctxRange); return; }
  const t = tipo(node.$type);
  const ownRange = rangeObj(node.Range) || rangeObj(node.FloorRange) || ctxRange || null;

  if (t === 'RangeStepZoneStep') {
    const rr = rangeObj(node.Range) || ctxRange || null;
    const spawns = arrayLike(node.Spawns);
    for (const sp of spawns) collectSteps(sp, out, rangeObj(sp && sp.Range) || rr);
    for (const [k, v] of Object.entries(node)) {
      if (k === 'Spawns' || k === '$type' || k === 'Range') continue;
      collectSteps(v, out, rr);
    }
    return;
  }

  if (t === 'SpreadCombinedZoneStep') {
    const innerSteps = [];
    for (const sub of (Array.isArray(node.Steps) ? node.Steps : [])) {
      collectSteps(sub, innerSteps, ownRange);
    }
    out.push({ type: t, range: ownRange, combinedSteps: innerSteps });
    return;
  }

  if (t === 'SpreadStepRangeZoneStep') {
    const fr = rangeObj(node.SpreadPlan && node.SpreadPlan.FloorRange) || ctxRange || null;
    const chance = num(node.SpreadPlan && node.SpreadPlan.Chance);
    const quotaMin = num(node.SpreadPlan && node.SpreadPlan.Min);
    const quotaMax = num(node.SpreadPlan && node.SpreadPlan.Max);
    const spawns = arrayLike(node.Spawns);
    const shops = [];
    const extraItems = [];
    for (const sp of spawns) {
      const spRange = rangeObj(sp && sp.Range) || fr;
      const inner = sp && sp.Spawn ? sp.Spawn : sp;
      const it = tipo(inner && inner.$type);
      if (it === 'ShopStep') {
        shops.push(serializeShopStep(inner, sp && sp.Rate, spRange));
      } else {
        walk(inner, (sub) => {
          const st = tipo(sub.$type);
          if (st === 'ShopStep') shops.push(serializeShopStep(sub, sp && sp.Rate, spRange));
          if (st === 'MapItem' && sub.Value) {
            extraItems.push({ value: sub.Value, amount: num(sub.Amount, 0), isMoney: !!sub.IsMoney, range: spRange, rate: num(sp && sp.Rate, 1) });
          }
        });
      }
    }
    const entry = {
      type: t,
      range: fr,
      spreadPlan: node.SpreadPlan ? tipo(node.SpreadPlan.$type) : null,
      priority: node.StepPriority || node.Priority || null,
      inner: innerTypes(node, 12)
    };
    if (chance != null) entry.chance = chance;
    if (quotaMin != null) { entry.quotaMin = quotaMin; entry.quotaMax = quotaMax; }
    if (shops.length) entry.shops = shops;
    if (extraItems.length) entry.extraItems = extraItems;
    out.push(entry);
    return;
  }

  if (t === 'SpreadStepZoneStep' || t === 'SpreadHouseZoneStep' || t === 'SpreadVaultZoneStep'
      || t === 'SpreadBossZoneStep' || t === 'SpreadRoomZoneStep') {
    const sp = node.SpreadPlan || {};
    const planRange = rangeObj(sp.FloorRange) || ownRange;
    const chance = num(sp.Chance);
    const quotaMin = num(sp.Min);
    const quotaMax = num(sp.Max);
    const entry = {
      type: t,
      range: planRange,
      spreadPlan: sp.$type ? tipo(sp.$type) : null,
      priority: node.StepPriority || node.Priority || null
    };
    if (chance != null) entry.chance = chance;
    if (quotaMin != null) { entry.quotaMin = quotaMin; entry.quotaMax = quotaMax; }

    if (t === 'SpreadStepZoneStep') {
      const shops = [];
      const extraItems = [];
      for (const s of arrayLike(node.Spawns)) {
        const inner = s && s.Spawn ? s.Spawn : s;
        const st = tipo(inner && inner.$type);
        if (st === 'ShopStep') {
          shops.push(serializeShopStep(inner, s && s.Rate, rangeObj(s && s.Range) || planRange));
        } else {
          walk(inner, (sub) => {
            const subT = tipo(sub.$type);
            if (subT === 'ShopStep') shops.push(serializeShopStep(sub, s && s.Rate, rangeObj(s && s.Range) || planRange));
            if (subT === 'MapItem' && sub.Value) {
              extraItems.push({ value: sub.Value, amount: num(sub.Amount, 0), isMoney: !!sub.IsMoney, range: rangeObj(s && s.Range) || planRange, rate: num(s && s.Rate, 1) });
            }
          });
        }
      }
      if (shops.length) entry.shops = shops;
      if (extraItems.length) entry.extraItems = extraItems;
    }

    if (t === 'SpreadHouseZoneStep') {
      entry.items = Array.isArray(node.Items) ? node.Items.length : 0;
      entry.mobs = Array.isArray(node.Mobs) ? node.Mobs.length : 0;
      entry.houseSpawns = Array.isArray(node.HouseStepSpawns) ? node.HouseStepSpawns.length : 0;
      const houseStepTypes = [];
      walk(node.HouseStepSpawns, (sub) => {
        const st = tipo(sub.$type);
        if (st === 'MonsterHouseStep' || st === 'MonsterHallStep') {
          if (!houseStepTypes.includes(st)) houseStepTypes.push(st);
        }
      });
      entry.houseType = houseStepTypes[0] || 'MonsterHouseStep';
      entry.itemPool = (Array.isArray(node.Items) ? node.Items : []).map(extractItemPoolEntry).filter(x => x.value);
      entry.mobPool = (Array.isArray(node.Mobs) ? node.Mobs : []).map(extractMobPoolEntry).filter(x => x.species);
      entry.itemThemes = arrayLike(node.ItemThemes).map(x => ({
        rate: num(x.Rate, 1),
        range: rangeObj(x.Range),
        theme: serializeItemTheme(x.Spawn)
      })).filter(x => x.theme);
      entry.mobThemes = arrayLike(node.MobThemes).map(x => ({
        rate: num(x.Rate, 1),
        range: rangeObj(x.Range),
        theme: serializeMobTheme(x.Spawn)
      })).filter(x => x.theme);
    }

    if (t === 'SpreadVaultZoneStep') {
      entry.vaultSteps = Array.isArray(node.VaultSteps) ? node.VaultSteps.length : 0;
      const sealTypes = [];
      walk(node.VaultSteps, (sub) => {
        const st = tipo(sub.$type);
        if (st.endsWith('SealStep') && !sealTypes.includes(st)) sealTypes.push(st);
      });
      entry.sealType = sealTypes[0] || 'SwitchSealStep';
      const itemList = arrayLike(node.Items);
      const mobList = arrayLike(node.Mobs);
      entry.items = itemList.length;
      entry.mobs = mobList.length;
      entry.itemPool = itemList.map(extractItemPoolEntry).filter(x => x.value);
      entry.itemAmount = serializeRangeDictAmount(node.ItemAmount);
      entry.mobPool = mobList.map(extractMobPoolEntry).filter(x => x.species);
      entry.mobAmount = serializeRangeDictAmount(node.MobAmount);
    }

    if (t === 'SpreadBossZoneStep') {
      const bossPool = [];
      for (const b of arrayLike(node.BossSteps)) {
        const addStep = b && b.Spawn ? b.Spawn : b;
        const bRange = rangeObj(b && b.Range) || planRange;
        for (const br of arrayLike(addStep && addStep.BossRooms)) {
          const room = br && br.Spawn ? br.Spawn : br;
          const mapId = room && room.MapID ? String(room.MapID) : null;
          if (!mapId) continue;
          const details = Array.isArray(room.SpawnDetails) ? room.SpawnDetails : [];
          const lvlScale = details.find(d => String(d.$type || '').includes('MobSpawnLevelScale'));
          const boost = details.find(d => String(d.$type || '').includes('MobSpawnScaledBoost'));
          const mapInfo = carregarMapaBoss(mapId);
          bossPool.push({
            mapId,
            trigger: room.TriggerTile || 'tile_boss',
            rate: num(br && br.Rate, 1) * num(b && b.Rate, 1),
            range: bRange,
            levelScale: lvlScale ? {
              minLevel: num(lvlScale.MinLevel, 3),
              num: num(lvlScale.AddNumerator, 4),
              den: num(lvlScale.AddDenominator, 3)
            } : null,
            maxHpBonus: boost && boost.MaxHPBonus ? minMaxObj(boost.MaxHPBonus, 16, 64) : null,
            width: mapInfo ? mapInfo.width : 9,
            height: mapInfo ? mapInfo.height : 9,
            bosses: mapInfo ? mapInfo.bosses : []
          });
        }
      }
      entry.bossPool = bossPool;
      entry.itemPool = arrayLike(node.Items).map(extractItemPoolEntry).filter(x => x.value);
      entry.itemAmount = serializeRangeDictAmount(node.ItemAmount);
    }

    if (t === 'SpreadRoomZoneStep') {
      const rooms = [];
      for (const opt of arrayLike(node.Spawns)) {
        const sp = opt && opt.Spawn ? opt.Spawn : opt;
        const gridRoom = sp && sp.GridRoom ? sp.GridRoom : sp;
        const rt = tipo(gridRoom && gridRoom.$type);
        rooms.push({
          type: rt,
          mapId: gridRoom && gridRoom.MapID ? String(gridRoom.MapID) : null,
          trigger: gridRoom && gridRoom.TriggerTile ? String(gridRoom.TriggerTile) : null,
          rate: num(opt && opt.Rate, 1),
          range: rangeObj(opt && opt.Range) || planRange
        });
      }
      entry.rooms = rooms;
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
    const spawns = arrayLike(node.Spawns);
    out.push({ type: t, range: ownRange, maxItems: node.MaxItems || null, spawns: spawns.length });
    return;
  }
  if (t === 'TeamSpawnZoneStep') {
    const spawns = arrayLike(node.Spawns);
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

function summarizeRoomGen(rg, rate = 1) {
  if (!rg || typeof rg !== 'object') return null;
  const rt = tipo(rg.$type);
  const res = { type: rt, rate: num(rate, 1) };
  if (rg.Width) res.width = minMaxObj(rg.Width, 4, 8);
  if (rg.Height) res.height = minMaxObj(rg.Height, 4, 8);
  if (rg.MajorWidth) res.majorWidth = minMaxObj(rg.MajorWidth, 4, 10);
  if (rg.MajorHeight) res.majorHeight = minMaxObj(rg.MajorHeight, 4, 10);
  if (rg.MinorWidth) res.minorWidth = minMaxObj(rg.MinorWidth, 2, 6);
  if (rg.MinorHeight) res.minorHeight = minMaxObj(rg.MinorHeight, 2, 6);
  if (rg.BlockWidth) res.blockWidth = minMaxObj(rg.BlockWidth, 2, 4);
  if (rg.BlockHeight) res.blockHeight = minMaxObj(rg.BlockHeight, 2, 4);
  if (rg.BlockTerrain && rg.BlockTerrain.Data && rg.BlockTerrain.Data.ID) {
    res.blockTerrain = String(rg.BlockTerrain.Data.ID);
  }
  return res;
}

function summarizeFloorGen(fl) {
  if (!fl || typeof fl !== 'object') return null;
  const ft = tipo(fl.$type);
  if (ft === 'ChanceFloorGen') {
    const variants = arrayLike(fl.Spawns).map((sp) => ({
      rate: num(sp && sp.Rate, 1),
      floor: summarizeFloorGen(sp && sp.Spawn)
    })).filter(v => v.floor);
    return { floorType: ft, variants };
  }

  const info = { floorType: ft };
  const gss = arrayLike(fl.GenSteps);
  const waterSteps = [];
  const roomTypes = [];
  let path = null;
  let connectPercent = null;
  let hallTurnBias = 50;
  let hallWidth = 1;

  for (const gs of gss) {
    const st = (gs && gs.Value) ? gs.Value : gs;
    if (!st || typeof st !== 'object') continue;
    const t = tipo(st.$type);

    if (t === 'InitGridPlanStep') {
      info.grid = {
        cellX: num(st.CellX, 3),
        cellY: num(st.CellY, 3),
        cellWidth: num(st.CellWidth, 10),
        cellHeight: num(st.CellHeight, 10),
        cellWall: num(st.CellWall, 1),
        wrap: !!st.Wrap
      };
    } else if (t === 'InitFloorPlanStep') {
      info.list = {
        width: num(st.Width, 48),
        height: num(st.Height, 38),
        wrap: !!st.Wrap
      };
    } else if (t.startsWith('GridPath') || t.startsWith('FloorPath')) {
      path = {
        type: t,
        roomRatioMin: num(st.RoomRatio && st.RoomRatio.Min, 80),
        roomRatioMax: num(st.RoomRatio && st.RoomRatio.Max, 80),
        branchRatioMin: num(st.BranchRatio && st.BranchRatio.Min, 0),
        branchRatioMax: num(st.BranchRatio && st.BranchRatio.Max, 50),
        noForcedBranches: !!st.NoForcedBranches,
        vertical: !!st.Vertical
      };
      for (const r of arrayLike(st.GenericRooms)) {
        const sr = summarizeRoomGen(r && r.Spawn ? r.Spawn : r, r && r.Rate);
        if (sr) roomTypes.push(sr);
      }
      const halls = arrayLike(st.GenericHalls);
      if (halls.length && halls[0]) {
        const h = halls[0].Spawn || halls[0];
        if (h.HallTurnBias != null) hallTurnBias = num(h.HallTurnBias, 50);
        if (h.Brush && h.Brush.Dims && h.Brush.Dims.X) hallWidth = Math.max(1, num(h.Brush.Dims.X, 1));
      }
    } else if (t === 'ConnectGridBranchStep' || t === 'ConnectBranchStep') {
      connectPercent = num(st.ConnectPercent, num(st.BranchRatio && st.BranchRatio.Min, 30));
    } else if (t === 'FloorStairsStep') {
      info.stairMinDist = num(st.MinDistance, 0);
    } else if (t === 'PerlinWaterStep') {
      const terr = (st.Terrain && st.Terrain.Data && st.Terrain.Data.ID) ? String(st.Terrain.Data.ID) : 'water';
      waterSteps.push({
        type: t,
        terrain: terr,
        percentMin: num(st.WaterPercent && st.WaterPercent.Min, 15),
        percentMax: num(st.WaterPercent && st.WaterPercent.Max, 30),
        bowl: !!st.Bowl,
        softness: num(st.OrderSoftness, 1)
      });
    } else if (t === 'BlobWaterStep') {
      const terr = (st.Terrain && st.Terrain.Data && st.Terrain.Data.ID) ? String(st.Terrain.Data.ID) : 'water';
      const blobsRange = st.Blobs || st.Amount || null;
      waterSteps.push({
        type: t,
        terrain: terr,
        amountMin: num(blobsRange && blobsRange.Min, 2),
        amountMax: num(blobsRange && blobsRange.Max, 4),
        sizeMin: num(st.AreaScale && st.AreaScale.Min, num(st.Size && st.Size.Min, 8)),
        sizeMax: num(st.AreaScale && st.AreaScale.Max, num(st.Size && st.Size.Max, 16))
      });
    } else if (t === 'PatternTerrainStep') {
      const terr = (st.Terrain && st.Terrain.Data && st.Terrain.Data.ID) ? String(st.Terrain.Data.ID) : 'water';
      const maps = arrayLike(st.Maps).map((m) => ({
        mapId: (m && m.Spawn && m.Spawn.MapID) ? String(m.Spawn.MapID) : '',
        pattern: (m && m.Spawn) ? num(m.Spawn.Pattern, 0) : 0,
        rate: num(m && m.Rate, 1)
      })).filter(x => x.mapId);
      waterSteps.push({
        type: t,
        terrain: terr,
        amountMin: num(st.Amount && st.Amount.Min, 1),
        amountMax: num(st.Amount && st.Amount.Max, 3),
        includeHalls: !!st.IncludeHalls,
        allowTerminal: st.AllowTerminal !== false,
        maps
      });
    } else if (t === 'DueSpawnStep') {
      const sp = st.Spawn && st.Spawn.Amount ? st.Spawn.Amount : null;
      if (sp) {
        info.dueItems = {
          min: num(sp.Min, 3),
          max: num(sp.Max, num(sp.Min, 3)),
          successPercent: num(st.SuccessPercent, 25),
          includeHalls: !!st.IncludeHalls
        };
      }
    } else if (t === 'DefaultMapStatusStep') {
      const statuses = Array.isArray(st.DefaultMapStatus) ? st.DefaultMapStatus.filter(Boolean) : [];
      if (statuses.length) {
        info.defaultMapStatus = {
          setterId: st.SetterID || 'default_weather',
          statuses
        };
      }
    } else if (t === 'MobSpawnSettingsStep') {
      const ev = st.Spawn;
      if (ev) {
        info.respawnType = tipo(ev.$type);
        if (ev.Radius != null) info.respawnRadius = num(ev.Radius, 0);
      }
    }
  }

  if (path) {
    if (connectPercent != null) path.connectPercent = connectPercent;
    path.hallTurnBias = hallTurnBias;
    path.hallWidth = hallWidth;
    if (roomTypes.length) path.roomTypes = roomTypes;
    info.path = path;
  }
  if (waterSteps.length) info.waterSteps = waterSteps;
  return info;
}

const zonas = [];
for (const f of fs.readdirSync(PMDO_ZONE).filter(x => x.endsWith('.json')).sort()) {
  let z;
  try { z = load(path.join(PMDO_ZONE, f)); } catch { continue; }
  const obj = z.Object || {};
  const segs = (obj.Segments || []).map((seg, idx) => {
    const steps = [];
    for (const st of (seg.ZoneSteps || [])) collectSteps(st, steps, null);
    const rawFloors = Array.isArray(seg.Floors) ? seg.Floors
      : (seg.Floors && Array.isArray(seg.Floors.$values) ? seg.Floors.$values
      : (seg.BaseFloor ? [seg.BaseFloor] : []));
    const floorsRaw = rawFloors.map(summarizeFloorGen).filter(Boolean);
    // Deduplica definicoes identicas de FloorGen dentro do segmento para manter o JSON enxuto
    const floorDefs = [];
    const floorMap = [];
    const seenFloor = new Map();
    for (const fl of floorsRaw) {
      const key = JSON.stringify(fl);
      let refIdx = seenFloor.get(key);
      if (refIdx === undefined) {
        refIdx = floorDefs.length;
        seenFloor.set(key, refIdx);
        floorDefs.push(fl);
      }
      floorMap.push(refIdx);
    }
    return {
      index: idx,
      floorCount: num(seg.FloorCount) || floorsRaw.length,
      baseFloor: num(seg.BaseFloor),
      floorSpan: num(seg.FloorSpan),
      steps,
      floorDefs,
      floorMap
    };
  });
  zonas.push({
    id: f.replace(/\.json$/, ''),
    name: (obj.Name && obj.Name.DefaultText) || '',
    released: !!obj.Released,
    segments: segs
  });
}

const out = {
  geradoEm: new Date().toISOString(),
  fonte: 'PMDO 0.8.12 Data/Zone ZoneSteps + Floors + Data/Map boss_*.rsmap',
  totalZonas: zonas.length,
  zonas
};
fs.writeFileSync(SAIDA, JSON.stringify(out));
console.log('zonas', zonas.length, 'bytes', fs.statSync(SAIDA).size);
