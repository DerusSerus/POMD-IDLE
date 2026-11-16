// Re-gera data/monster_gen1_auto.json (1 entrada por espécie — form principal)
// Inclui expTable (não estava antes) para o motor de stats próximo.
const fs = require('fs');
const SRC = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/Monster';
const DEST = __dirname + '/../data/monster_gen1_auto.json';
const out = {};

function formPrincipal(forms) {
    const released = forms.filter(f => f && f.Released);
    if (!released.length) return null;
    // forma base (preferida): Temporary=false e PromoteForm=0/undefined
    const base = released.find(f => !f.Temporary && (f.PromoteForm === undefined || f.PromoteForm === 0));
    return base || released[0];
}

let arquivos = 0;
for (const f of fs.readdirSync(SRC).filter(x => x.endsWith('.json'))) {
    let j;
    try { j = JSON.parse(fs.readFileSync(SRC + '/' + f, 'utf8').replace(/^﻿/, '')); } catch (e) { continue; }
    const o = j.Object || {};
    if (!o.Released) continue;
    const form = formPrincipal(o.Forms || []);
    if (!form) continue;
    arquivos++;
    const speciesFile = f.replace('.json', '');
    out[speciesFile] = {
        id: o.IndexNum,
        nome: (form.FormName && form.FormName.DefaultText) || o.Name.DefaultText || speciesFile,
        speciesFile,
        expTable: o.EXPTable || 'medium_fast',
        element1: form.Element1 || null,
        element2: form.Element2 || null,
        baseHP: form.BaseHP, baseAtk: form.BaseAtk, baseDef: form.BaseDef,
        baseMAtk: form.BaseMAtk, baseMDef: form.BaseMDef, baseSpeed: form.BaseSpeed,
        expYield: form.ExpYield || 0,
        levelSkills: (form.LevelSkills || []).map(l => ({ level: l.Level, skill: l.Skill }))
    };
}
console.log('especies:', arquivos);
console.log('bytes:', JSON.stringify(out).length);
fs.writeFileSync(DEST, JSON.stringify(out, null, 2));
console.log('Gerado:', DEST);
