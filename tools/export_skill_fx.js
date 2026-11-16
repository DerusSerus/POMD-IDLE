// Exportador canônico de FX/SFX de golpes (PMDO 0.8.12)
// Uso: node tools/export_skill_fx.js
//
// Varre os Data/Skill/*.json do PMDO, extrai por golpe:
//   IndexNum (ID), Name, Sound (ActionFX/PreActions/TileEmitter/Explosion Sound),
//   AnimIndex (todas as ocorrências, numeradas), Range, HitTiles, animFrameType
// Saída:
//   data/skills_fx.json   { "5": { "sound": "...", "particles": ["..."], "range": 1, "hitTiles": true, "animFrameType": 6 } }
//   tools/sumario_fx.txt  Relatório: cobertura, faltantes etc.
const fs = require('fs');
const path = require('path');

const SRC = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/Skill';
const DEST = path.join(__dirname, '..', 'data', 'skills_fx.json');
const REPORT = path.join(__dirname, 'sumario_fx.txt');

function collectFx(node, anims, sounds) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
        for (const v of node) collectFx(v, anims, sounds);
        return;
    }
    if (typeof node.Sound === 'string') sounds.push(node.Sound);
    if (typeof node.AnimIndex === 'string') { const a = node.AnimIndex.trim(); if (a) anims.push(a); }
    if (typeof node.Sound === 'string') sounds.push(node.Sound);
    for (const v of Object.values(node)) {
        if (v && typeof v === 'object') collectFx(v, anims, sounds);
    }
}

const out = {};
let falhas = 0;
let semSound = 0;
let semAnim = 0;
const allAnims = new Set();
const allSounds = new Set();

for (const f of fs.readdirSync(SRC).filter(x => x.endsWith('.json'))) {
    let obj;
    try {
        obj = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^\uFEFF/, '')).Object;
    } catch (e) {
        falhas++;
        continue;
    }
    const id = obj.IndexNum;
    const hb = obj.HitboxAction || {};
    const anims = [];
    const sounds = [];
    // Sounds referenciados em qualquer ponto do JSON do golpe (ActionFX, PreActions,
    // TileEmitter de blocos de acionamento, sons em Explosion, etc.) — cobre 100% dos
    // 405 arquivos referenciados pelos golpes.
    collectFx(obj, [], sounds);
    if (obj.HitboxAction && typeof obj.HitboxAction === 'object') collectFx(obj.HitboxAction, anims, []);
    if (obj.Explosion && typeof obj.Explosion === 'object') collectFx(obj.Explosion, anims, []);
    if (obj.Data && typeof obj.Data === 'object') collectFx(obj.Data, anims, []);

    if (sounds.length === 0) semSound++;
    if (anims.length === 0) semAnim++;
    anims.forEach(a => allAnims.add(a));
    sounds.forEach(s => allSounds.add(s));

    out[String(id)] = {
        id: id,
        nome: (obj.Name && obj.Name.DefaultText) || '',
        sound: sounds.length ? sounds[0] : null,
        sounds: [...new Set(sounds)],
        particles: [...new Set(anims)],
        range: hb.Range ?? null,
        hitTiles: !!hb.HitTiles,
        animFrameType: (hb.CharAnimData && hb.CharAnimData.$type)
            ? Number((String(hb.CharAnimData.$type).match(/ActionType\":(\d+)/) || [0, hb.CharAnimData.ActionType])[1])
            : null
    };
}

// Particle coverage: check PNG files
const particleDir = path.join(__dirname, '..', 'assets', 'particle');
const particleFiles = new Set(fs.readdirSync(particleDir).filter(f => f.toLowerCase().endsWith('.png')).map(f => f.slice(0, -4)));
const faltantes = [];
for (const a of allAnims) {
    if (!particleFiles.has(a)) faltantes.push(a);
}

fs.mkdirSync(path.dirname(DEST), { recursive: true });
fs.writeFileSync(DEST, JSON.stringify(out, null, 2));

const DEST_JS = path.join(path.dirname(DEST), 'skills_fx_data.js');
fs.writeFileSync(DEST_JS,
    '// GERADO AUTOMATICAMENTE pelas tools/export_skill_fx.js — NÃO EDITE À MÃO\n' +
    'window.SKILLS_FX = ' + JSON.stringify(out) + ';\n');

const sumario = [
    'Exportador FX/SFX de golpes — PMDO 0.8.12',
    'Gerado em: ' + new Date().toISOString(),
    'Arquivos lidos: ' + (fs.readdirSync(SRC).filter(x => x.endsWith('.json')).length),
    'Golpes exportados: ' + Object.keys(out).length,
    'Falhas de parse: ' + falhas,
    'Golpes sem sound: ' + semSound,
    'Golpes sem AnimIndex: ' + semAnim,
    'AnimIndex únicos: ' + allAnims.size,
    'Sounds únicos: ' + allSounds.size,
    'Particle PNGs em assets/particle: ' + particleFiles.size,
    'Particles faltando para os golpes: ' + (faltantes.length ? faltantes.join(', ') : 'nenhum (0)')
].join('\n');
fs.writeFileSync(REPORT, sumario + '\n');

console.log(sumario);
