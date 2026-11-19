// Gera data/monster_weight_data.js (window.MONSTER_WEIGHTS).
// Fonte canonica: third_party/PMDOSetup/PMDO/Data/Monster/<especie>.json
//   Object.Forms[0].Weight  (PMDC MonsterFormData.Weight)
// WeightBasePowerEvent (Low Kick 67 / Grass Knot 447) usa o peso do alvo.
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'third_party', 'PMDOSetup', 'PMDO', 'Data', 'Monster');
const DEST = path.join(__dirname, '..', 'data', 'monster_weight_data.js');

const out = {};
let total = 0;
for (const arq of fs.readdirSync(DIR)) {
  if (!arq.toLowerCase().endsWith('.json')) continue;
  const chave = arq.slice(0, -5).toLowerCase();
  let json;
  try {
    json = JSON.parse(fs.readFileSync(path.join(DIR, arq), 'utf8').replace(/^\uFEFF/, ''));
  } catch (_) {
    console.warn('JSON invalido:', arq);
    continue;
  }
  const obj = json && json.Object ? json.Object : json;
  const forms = obj && Array.isArray(obj.Forms) ? obj.Forms : null;
  const form = forms && forms.length ? forms[0] : null;
  if (!form || typeof form.Weight !== 'number') continue;
  out[chave] = form.Weight;
  total++;
}

const conteudo = `// PESO CANONICO POR ESPECIE (gerado por tools/export_monster_weight.js a partir de third_party/PMDOSetup/PMDO/Data/Monster/*.json)\n` +
  `// NÃO EDITAR À MÃO — regenere com: node tools/export_monster_weight.js\n` +
  `// Campo Field: PMDC MonsterFormData.Weight (Forms[0]); usado por WeightBasePowerEvent (Low Kick 67, Grass Knot 447).\n` +
  `window.MONSTER_WEIGHTS = ${JSON.stringify(out, null, 0)};\n`;

fs.writeFileSync(DEST, conteudo);
console.log('Especies:', total, '| bytes:', conteudo.length);
console.log('Gerado:', DEST);
