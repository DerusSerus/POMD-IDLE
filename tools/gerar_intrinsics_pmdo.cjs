// Gerador canonico de dados de Intrinsics (Habilidades), Especies->Intrinsics e SkillStates do PMDO.
// Fontes:
//   third_party/PMDOSetup/PMDO/Data/Intrinsic/*.json (298 intrinsics)
//   third_party/PMDOSetup/PMDO/Data/Monster/*.json   (1011 especies, i1/i2/i3)
//   third_party/PMDOSetup/PMDO/Data/Skill/*.json     (883 skills -> SkillStates + Recoil/Additional)
// Saidas:
//   data/gen1_intrinsics_data.js     (window.GEN1_INTRINSIC_DATA, window.INTRINSICS_PMDO, window.SKILL_STATES_PMDO)
//   data/gen1_species_intrinsics.js  (window.GEN1_SPECIES_INTRINSICS, window.SPECIES_INTRINSICS_PMDO)
// Uso: node tools/gerar_intrinsics_pmdo.cjs
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const PMDO_DATA = path.join(ROOT, 'third_party', 'PMDOSetup', 'PMDO', 'Data');

const HOOKS = [
  'BeforeStatusAdds', 'BeforeStatusAddings', 'OnStatusAdds', 'OnStatusRemoves',
  'OnMapStatusAdds', 'OnMapStatusRemoves',
  'OnMapStarts', 'OnTurnStarts', 'OnTurnEnds', 'OnMapTurnEnds', 'OnWalks',
  'OnDeaths', 'OnRefresh', 'BeforeTryActions', 'BeforeActions', 'OnActions',
  'BeforeExplosions', 'BeforeHittings', 'BeforeBeingHits', 'AfterHittings',
  'AfterBeingHits', 'OnHitTiles', 'AfterActions',
  'UserElementEffects', 'TargetElementEffects', 'ModifyHPs', 'RestoreHPs'
];

function lerJson(fp) {
  return JSON.parse(fs.readFileSync(fp, 'utf8').replace(/^\uFEFF/, ''));
}

function shortType(t) {
  return String(t || '').split(',')[0].split('.').pop();
}

// Compacta recursivamente um evento preservando TODOS os parametros logicos,
// listas de FlagType (States -> ['FistState', ...]) e sub-eventos (BaseEvents/BaseEvent).
function compactEvent(ev) {
  if (!ev || typeof ev !== 'object') return null;
  if (ev.type && ev.assembly && !ev.$type) {
    return shortType(ev.type);
  }
  const t = shortType(ev.$type);
  if (!t || /Emitter|Anim|CharAnimProcess/.test(t)) return null;
  const out = { t };
  for (const [k, v] of Object.entries(ev)) {
    if (
      k === '$type' || k === 'Emitter' || k === 'Anims' || k === 'IntroFX' ||
      k === 'HitFX' || k === 'ActionFX' || k === 'ExplodeFX' ||
      k === 'Msg' || k === 'Message' || k === 'TriggerMsg' || k === 'Sound' || k === 'SE'
    ) continue;
    if (v === null || v === undefined || v === '') continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
    } else if (Array.isArray(v)) {
      if (v.length === 0) continue;
      if (typeof v[0] === 'object' && v[0]) {
        if (v[0].type && v[0].assembly && !v[0].$type) {
          out[k] = v.map(x => shortType(x.type)).filter(Boolean);
        } else if (v[0].$type) {
          const sub = v.map(compactEvent).filter(Boolean);
          if (sub.length) out[k] = sub;
        }
      } else {
        out[k] = v;
      }
    } else if (typeof v === 'object') {
      if (v.type && v.assembly && !v.$type) {
        out[k] = shortType(v.type);
      } else if (v.$type) {
        const sub = compactEvent(v);
        if (sub) out[k] = sub;
      }
    }
  }
  return out;
}

// Retrocompatibilidade: gera tambem lista plana `ev` para consumidores antigos
function flattenHookEvents(hookName, list, out) {
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const flat = { t: item.t, h: hookName };
    for (const [k, v] of Object.entries(item)) {
      if (k === 't' || k === 'BaseEvents' || k === 'BaseEvent' || k === 'States') continue;
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') flat[k] = v;
    }
    if (Array.isArray(item.States)) {
      const prim = item.States.filter(x => typeof x === 'string');
      if (prim.length) flat.States = prim;
    }
    out.push(flat);
    if (Array.isArray(item.BaseEvents)) flattenHookEvents(hookName, item.BaseEvents, out);
    if (item.BaseEvent && typeof item.BaseEvent === 'object') flattenHookEvents(hookName, [item.BaseEvent], out);
    if (Array.isArray(item.States)) {
      const objs = item.States.filter(x => x && typeof x === 'object');
      if (objs.length) flattenHookEvents(hookName, objs, out);
    }
  }
}

// 1. Extrai todas as 298 Intrinsics
const intrDir = path.join(PMDO_DATA, 'Intrinsic');
const intrFiles = fs.readdirSync(intrDir).filter(f => f.endsWith('.json') && f !== 'none.json').sort();
const intrinsics = {};
let countReleased = 0;

for (const f of intrFiles) {
  const j = lerJson(path.join(intrDir, f));
  const o = j.Object;
  const id = f.replace(/\.json$/, '');
  const isRel = !!o.Released;
  if (isRel) countReleased++;
  const name = (o.Name && (o.Name.LocalTexts?.pt || o.Name.DefaultText)) || id;
  const desc = (o.Desc && (o.Desc.LocalTexts?.pt || o.Desc.DefaultText)) || '';
  const hooks = {};
  const evFlat = [];
  for (const h of HOOKS) {
    if (Array.isArray(o[h]) && o[h].length) {
      const evs = o[h].map(e => compactEvent(e.Value || e)).filter(Boolean);
      if (evs.length) {
        hooks[h] = evs;
        flattenHookEvents(h, evs, evFlat);
      }
    }
  }
  let prox = null;
  if (o.ProximityEvent && Number(o.ProximityEvent.Radius) >= 0) {
    const pHooks = {};
    let temProx = false;
    for (const h of HOOKS) {
      if (Array.isArray(o.ProximityEvent[h]) && o.ProximityEvent[h].length) {
        const evs = o.ProximityEvent[h].map(e => compactEvent(e.Value || e)).filter(Boolean);
        if (evs.length) {
          pHooks[h] = evs;
          temProx = true;
          flattenHookEvents('ProximityEvent', evs, evFlat);
        }
      }
    }
    if (temProx) {
      prox = {
        rad: Number(o.ProximityEvent.Radius),
        ta: Number(o.ProximityEvent.TargetAlignments) || 0,
        hooks: pHooks
      };
    }
  }
  const rec = { r: isRel, name, desc, hooks, ev: evFlat };
  if (prox) rec.prox = prox;
  intrinsics[id] = rec;
}

// 2. Extrai todas as 1011 Especies -> Intrinsics (i1, i2, i3)
const monDir = path.join(PMDO_DATA, 'Monster');
const monFiles = fs.readdirSync(monDir).filter(f => f.endsWith('.json') && f !== 'missingno.json').sort();
const speciesIntr = {};
for (const f of monFiles) {
  const j = lerJson(path.join(monDir, f));
  const o = j.Object;
  const id = f.replace(/\.json$/, '');
  const form0 = Array.isArray(o.Forms) && o.Forms[0] ? o.Forms[0] : null;
  if (!form0) continue;
  const norm = v => (!v || v === 'none') ? null : String(v).toLowerCase();
  const entry = {
    dex: Number(o.IndexNum) || 0,
    i1: norm(form0.Intrinsic1),
    i2: norm(form0.Intrinsic2),
    i3: norm(form0.Intrinsic3)
  };
  speciesIntr[id] = entry;
  // Alias sem underscore para lookup normalizado (ex.: mr_mime -> mrmime)
  const semUnder = id.replace(/_/g, '');
  if (semUnder !== id && !speciesIntr[semUnder]) speciesIntr[semUnder] = entry;
}

// 3. Extrai SkillStates (ContactState, FistState, JawState, PulseState, SoundState, BladeState, AdditionalEffectState, RecoilState)
const skillDir = path.join(PMDO_DATA, 'Skill');
const skillFiles = fs.readdirSync(skillDir).filter(f => f.endsWith('.json') && f !== 'none.json').sort();
const skillStates = {};
const recoilIds = new Set();

function temRecoilRecursivo(obj) {
  if (!obj || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) return obj.some(temRecoilRecursivo);
  const t = shortType(obj.$type);
  if (t === 'DamageRecoilEvent' || t === 'HPRecoilEvent' || t === 'CrashLandEvent') return true;
  return Object.values(obj).some(v => v && typeof v === 'object' && temRecoilRecursivo(v));
}

for (const f of skillFiles) {
  const j = lerJson(path.join(skillDir, f));
  const o = j.Object;
  const idx = Number(o.IndexNum);
  if (!Number.isFinite(idx) || idx <= 0) continue;
  const data = o.Data || {};
  const states = Array.isArray(data.SkillStates) ? data.SkillStates : [];
  for (const st of states) {
    const stName = shortType(st.$type);
    if (!stName || stName === 'BasePowerState') continue;
    if (!skillStates[stName]) skillStates[stName] = [];
    skillStates[stName].push(idx);
  }
  if (temRecoilRecursivo(data)) recoilIds.add(idx);
}
skillStates.RecoilState = Array.from(recoilIds).sort((a, b) => a - b);
for (const k of Object.keys(skillStates)) {
  skillStates[k] = Array.from(new Set(skillStates[k])).sort((a, b) => a - b);
}

const outDirArgIdx = process.argv.indexOf('--out-dir');
const outDir = (outDirArgIdx >= 0 && process.argv[outDirArgIdx + 1])
  ? path.resolve(process.argv[outDirArgIdx + 1])
  : path.join(ROOT, 'data');
const outIntr = path.join(outDir, 'gen1_intrinsics_data.js');
const outSpec = path.join(outDir, 'gen1_species_intrinsics.js');

const headerIntr = '// Catalogo canonico completo de Intrinsics (298) e SkillStates do PMDO v0.8.12.\n'
  + '// Gerado por tools/gerar_intrinsics_pmdo.cjs. Mantem window.GEN1_INTRINSIC_DATA por retrocompatibilidade.\n';
fs.writeFileSync(
  outIntr,
  headerIntr
    + 'window.GEN1_INTRINSIC_DATA = ' + JSON.stringify(intrinsics) + ';\n'
    + 'window.INTRINSICS_PMDO = window.GEN1_INTRINSIC_DATA;\n'
    + 'window.SKILL_STATES_PMDO = ' + JSON.stringify(skillStates) + ';\n',
  'utf8'
);

const headerSpec = '// Mapeamento canonico especie -> intrinsics (i1, i2, i3) de todas as 1010 especies do PMDO v0.8.12.\n'
  + '// Gerado por tools/gerar_intrinsics_pmdo.cjs. Mantem window.GEN1_SPECIES_INTRINSICS por retrocompatibilidade.\n';
fs.writeFileSync(
  outSpec,
  headerSpec
    + 'window.GEN1_SPECIES_INTRINSICS = ' + JSON.stringify(speciesIntr) + ';\n'
    + 'window.SPECIES_INTRINSICS_PMDO = window.GEN1_SPECIES_INTRINSICS;\n',
  'utf8'
);

console.log('Gerado com sucesso:');
console.log(' - Intrinsics:', Object.keys(intrinsics).length, '(Released:', countReleased + ')');
console.log(' - Especies:', Object.keys(speciesIntr).length);
console.log(' - SkillStates:', Object.entries(skillStates).map(([k, v]) => k + ':' + v.length).join(', '));
