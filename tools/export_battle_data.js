// Exportador de dados de batalha canônicos (PMDC BattleData) por skill
// Uso: node tools/export_battle_data.js
//
// Saída: data/skills_battle_data.json
// Saída: data/skills_battle_data_data.js (window.SKILLS_BATTLE_DATA)
//
// Os eventos (PriorityList no dump) são mantidos crus, com a prioridade
// extraída de Key.str (ordenação hierárquica do RogueElements.Priority).

const fs = require('fs');
const path = require('path');

const SRC = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/Skill';
const DEST_JSON = path.join(__dirname, '..', 'data', 'skills_battle_data.json');
const DEST_JS = path.join(__dirname, '..', 'data', 'skills_battle_data_data.js');

const FASES = ['BeforeTryActions', 'BeforeActions', 'OnActions', 'BeforeExplosions', 'BeforeHits', 'OnHits', 'OnHitTiles', 'AfterActions', 'ElementEffects'];

function lerJson(f) {
  const raw = fs.readFileSync(f, 'utf8');
  return JSON.parse(raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw);
}

// Priority é hierárquica de inteiros: [-1] => [-1]; [0] => [0]; [2, -1] => ordem comparada em cascata
function compararPrioridade(a, b) {
  const x = Array.isArray(a) ? a : [0];
  const y = Array.isArray(b) ? b : [0];
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

function normalizarTipoCLR(s) {
  if (typeof s !== 'string') return s;
  const i = s.indexOf(',');
  return i >= 0 ? s.slice(0, i).trim() : s.trim();
}

function normalizarEvento(ev) {
  if (!ev || typeof ev !== 'object') return ev;
  const copia = {};
  for (const k of Object.keys(ev)) {
    let v = ev[k];
    if (k === '$type') { copia[k] = normalizarTipoCLR(v); continue; }
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const sub = {};
      for (const kk of Object.keys(v)) {
        if (kk === '$type') sub[kk] = normalizarTipoCLR(v[kk]);
        else sub[kk] = v[kk];
      }
      copia[k] = normalizarEvento(sub);
    } else if (Array.isArray(v)) {
      copia[k] = v.map(normalizarEvento);
    } else {
      copia[k] = v;
    }
  }
  return copia;
}

function normalizarListaEventos(list) {
  const saida = [];
  for (const item of Array.isArray(list) ? list : []) {
    const key = item && item.Key;
    const str = (key && Array.isArray(key.str)) ? key.str.slice() : [0];
    const value = item && item.Value;
    if (!value || typeof value !== 'object') continue;
    const ev = normalizarEvento(value);
    ev.__priority = str;
    saida.push(ev);
  }
  saida.sort((a, b) => compararPrioridade(a.__priority, b.__priority));
  return saida;
}

function normalizarSkillState(s) {
  if (!s) return null;
  const out = normalizarEvento(s);
  return out;
}

const out = {};
const stats = { total: 0, comEventos: 0, eventosPorFase: {}, porTipo: {} };
for (const file of fs.readdirSync(SRC).filter(f => f.endsWith('.json'))) {
  const json = lerJson(path.join(SRC, file));
  const skill = json && json.Object;
  if (!skill) continue;
  const id = Number(skill.IndexNum);
  if (!Number.isFinite(id)) continue;
  const data = skill.Data || {};
  const eventos = {};
  let temEventos = false;
  for (const fase of FASES) {
    const list = normalizarListaEventos(data[fase]);
    eventos[fase[0].toLowerCase() + fase.slice(1)] = list;
    if (list.length) { temEventos = true; stats.eventosPorFase[fase] = (stats.eventosPorFase[fase] || 0) + list.length; }
    for (const ev of list) {
      const t = String(ev.$type || '').split('.').pop() || '(sem $type)';
      stats.porTipo[t] = (stats.porTipo[t] || 0) + 1;
    }
  }
  const skillStates = Array.isArray(data.SkillStates) ? data.SkillStates.map(normalizarSkillState).filter(Boolean) : [];
  out[String(id)] = {
    id,
    name: skill.Name && (skill.Name.DefaultText || skill.Name) || '',
    released: !!skill.Released,
    baseCharges: Number(skill.BaseCharges) || 0,
    strikes: Number(skill.Strikes) || 1,
    data: {
      element: data.Element || null,
      category: Number(data.Category) || 0,
      hitRate: Number(data.HitRate),
      skillStates,
      events: eventos,
      introFX: Array.isArray(data.IntroFX) ? data.IntroFX : [],
      hitFX: data.HitFX || null,
      hitCharAction: data.HitCharAction || null,
      introFXAction: null
    }
  };
  stats.total++;
  if (temEventos) stats.comEventos++;
}

fs.writeFileSync(DEST_JSON, JSON.stringify(out), 'utf8');
// JS runtime: um objeto indexado por id
const js = 'window.SKILLS_BATTLE_DATA = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(DEST_JS, js, 'utf8');

console.log('skills exportadas:', stats.total);
console.log('skills com eventos:', stats.comEventos);
console.log('eventos por fase:', JSON.stringify(stats.eventosPorFase));
const top = Object.entries(stats.porTipo).sort((a, b) => b[1] - a[1]);
console.log('top 45 $type:', JSON.stringify(Object.fromEntries(top.slice(0, 45))));
