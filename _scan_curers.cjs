const fs = require('fs');
const path = require('path');
const dir = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/Item';
const curados = [];
for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    let raw, j;
    try {
        raw = fs.readFileSync(path.join(dir, f), 'utf8');
        j = JSON.parse(raw.replace(/^﻿/, '')).Object;
    } catch (e) { continue; }
    const states = j.ItemStates || [];
    const curer = states.some(s => (s.$type || '').includes('CurerState'));
    if (curer) curados.push({ file: f.replace('.json', ''), nome: (j.Name && j.Name.DefaultText) || '', Released: !!j.Released });
}
curators: for (const c of curados) console.log(c.file.padEnd(35), c.nome);
console.log('total curadores:', curados.length);
